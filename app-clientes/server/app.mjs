/**
 * Servidor do Meu Liso: API (/api) + o app compilado (dist), num processo só. Dependências: o SDK da
 * Anthropic, usado só pela assistente (server/assistente.mjs), e web-push, para os lembretes (server/lembretes.mjs).
 * Conta com e-mail e senha (scrypt), sessão em cookie HttpOnly e dados da cliente em SQLite.
 * Cada rota só enxerga os dados da própria cliente (o id vem sempre da sessão, nunca do pedido).
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { promisify } from 'node:util'
import { abrirBanco, copiaDoBanco } from './banco.mjs'
import { configEmail, emailExclusao, emailRedefinicao, enviarEmail } from './email.mjs'
import { criarAssistente, perfilDaCliente, validarPedido } from './assistente.mjs'
import { PERGUNTAS_TESTE } from './perguntas-teste.mjs'
import { configProvedores, conferirAcessoGoogle, conferirToken, criarChaveiro } from './provedores.mjs'
import { conteudoDoAviso, enviarParaAparelhos, guardarPreferencias, lerPreferencias, rodarAvisos, validarPreferencias } from './avisos.mjs'
import { ESQUEMA_CONTA, UNIDADES_IMPERIO, acessoDaConta, avisarConta, paradaDaConta, prepararCobranca, rodarRotinaConta } from './conta.mjs'
import { rodarPosProgressiva } from './posprogressiva.mjs'
import { ESQUEMA_KIWIFY, acessoDe, aplicarEvento, assinaturaValida, lerEvento } from './kiwify.mjs'
import { HORA_PADRAO, chavesVapid, criarEnvioPush, guardarInscricao, guardarLembretes, rodarLembretes, validarAgenda, validarInscricao } from './lembretes.mjs'

/** Rótulos de "Esperava mais" (os mesmos de ESPERAVA em src/data/imperio.ts). */
const ESPERAVA = { 'mais-liso': 'esperava mais liso', frizz: 'frizz ou volume', brilho: 'faltou brilho', desigual: 'raiz e pontas diferentes', 'sem-movimento': 'sem movimento', outro: 'outra coisa' }

const scrypt = promisify(crypto.scrypt)
const COOKIE = 'ml_sessao'
const DIAS_SESSAO = 60
const MINUTOS_REDEFINICAO = 60
const LIMITE_JSON = 256 * 1024
const LIMITE_FOTO = 8 * 1024 * 1024 // corpo (base64) de uma foto
const agora = () => new Date().toISOString()
// dias no fuso de Salvador (UTC-3), para as contagens baterem com o dia da cliente
const diaHa = (n) => new Date(Date.now() - 3 * 3_600_000 - n * 86_400_000).toISOString().slice(0, 10)
const hoje = () => diaHa(0)
/** Contas de demonstração usam este domínio, que não recebe e-mail; são apagadas 24 h depois. */
const DOMINIO_DEMO = 'demo.meuliso.invalid'
/**
 * Conta de vitrine: entra com e-mail e senha públicos para mostrar o app. Os dados dela são fictícios
 * e voltam ao estado inicial a cada reinício e todo dia; não troca senha, não é excluída e não usa a assistente.
 */
const EMAIL_VITRINE = 'demo@meuliso.app'
const SENHA_VITRINE = 'meuliso2026'
/** Filtro SQL: só contas de clientes de verdade (fora as demonstrações e a vitrine), para os números do painel. */
const SO_REAIS = `email NOT LIKE '%@${DOMINIO_DEMO}' AND email <> '${EMAIL_VITRINE}'`
const ehDemo = (e) => String(e).endsWith(`@${DOMINIO_DEMO}`) || e === EMAIL_VITRINE
const ATALHOS_PUBLICOS = new Set(['/privacidade', '/termos', '/excluir-conta'])
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex')

class Erro extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status }
}
const ruim = (m) => new Erro(400, m)

/* ---------- senha ---------- */
async function gerarHash(senha) {
  const sal = crypto.randomBytes(16)
  const h = await scrypt(senha, sal, 64)
  return `scrypt$${sal.toString('hex')}$${h.toString('hex')}`
}
async function conferirSenha(senha, guardado) {
  const [tipo, sal, h] = String(guardado).split('$')
  if (tipo !== 'scrypt' || !sal || !h) return false
  const calc = await scrypt(senha, Buffer.from(sal, 'hex'), 64)
  const esperado = Buffer.from(h, 'hex')
  return calc.length === esperado.length && crypto.timingSafeEqual(calc, esperado)
}
const HASH_FALSO = await gerarHash('senha-que-nunca-existe') // iguala o tempo quando o e-mail não existe

/* ---------- limite de tentativas ---------- */
class Limite {
  constructor(max, janelaMs) { this.max = max; this.janela = janelaMs; this.m = new Map() }
  /** Registra uma tentativa; lança 429 se passou do limite. */
  bate(chave) {
    const t = Date.now()
    const l = (this.m.get(chave) ?? []).filter((x) => t - x < this.janela)
    if (l.length >= this.max) throw new Erro(429, 'Muitas tentativas. Espere alguns minutos e tente de novo.')
    l.push(t); this.m.set(chave, l)
  }
  limpa() { const t = Date.now(); for (const [k, l] of this.m) if (!l.some((x) => t - x < this.janela)) this.m.delete(k) }
}

/* ---------- validação ---------- */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const DATA = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function email(v) {
  const e = String(v ?? '').trim().toLowerCase()
  if (!EMAIL.test(e) || e.length > 254) throw ruim('Digite um e-mail válido.')
  return e
}
function senha(v) {
  const s = String(v ?? '')
  if (s.length < 8) throw ruim('A senha precisa ter pelo menos 8 caracteres.')
  if (s.length > 128) throw ruim('A senha é longa demais (máximo 128 caracteres).')
  return s
}
function nome(v) {
  const n = String(v ?? '').trim().replace(/\s+/g, ' ')
  if (n.length < 2 || n.length > 100) throw ruim('Digite o seu nome.')
  return n
}
function aniversario(v) {
  if (v === undefined || v === null || v === '') return null
  const m = /^(\d{2})-(\d{2})$/.exec(String(v))
  const mes = m && +m[1], dia = m && +m[2]
  if (!m || mes < 1 || mes > 12 || dia < 1 || dia > 31) throw ruim('Aniversário inválido.')
  return String(v)
}
function telefone(v) {
  const d = String(v ?? '').replace(/\D/g, '')
  if (!d) return null
  if (d.length < 10 || d.length > 11) throw ruim('WhatsApp inválido. Digite o DDD e o número.')
  return d
}
const objeto = (v, nomeCampo, maxBytes = 50_000) => {
  if (v === null || v === undefined) return null
  if (typeof v !== 'object' || Array.isArray(v)) throw ruim(`${nomeCampo} inválido.`)
  if (JSON.stringify(v).length > maxBytes) throw ruim(`${nomeCampo} grande demais.`)
  return v
}

/* ---------- HTTP ---------- */
function resposta(res, status, corpo, extra = {}) {
  const dados = corpo === undefined ? '' : JSON.stringify(corpo)
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra })
  res.end(dados)
}
async function lerCorpo(req, limite = LIMITE_JSON) {
  const partes = []
  let total = 0
  for await (const p of req) {
    total += p.length
    if (total > limite) throw new Erro(413, 'Arquivo grande demais.')
    partes.push(p)
  }
  if (!total) return {}
  if (!/application\/json/i.test(req.headers['content-type'] ?? '')) throw new Erro(415, 'Formato não aceito.')
  try { return JSON.parse(Buffer.concat(partes).toString('utf8')) } catch { throw ruim('Pedido inválido.') }
}
const cookies = (req) => Object.fromEntries((req.headers.cookie ?? '').split(';').map((c) => c.trim().split(/=(.*)/s).slice(0, 2)).filter(([k]) => k))
const ip = (req) => String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket.remoteAddress || '?'
const https = (req) => req.headers['x-forwarded-proto'] === 'https'

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' }
const COMPRIMIVEL = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.txt', '.xml'])
const SEGURANCA = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY' }

export function criarServidor({ dataDir, dist, env = process.env, enviar = enviarEmail, opcoesAssistente, enviarPush, buscarChavesProvedor, consultarGoogle }) {
  const db = abrirBanco(dataDir)
  db.exec(ESQUEMA_KIWIFY)
  db.exec(ESQUEMA_CONTA)
  // cobrança: liga sozinha quando o webhook da Kiwify está configurado (KIWIFY_TOKEN); COBRANCA=0 desliga
  const cobrancaLigada = !!prepararCobranca(db, env, hoje())
  const cobrancaDesde = () => (cobrancaLigada ? q("SELECT valor FROM config WHERE chave = 'cobranca_desde'").get()?.valor ?? null : null)
  const produtosKiwify = String(env.KIWIFY_PRODUTOS || '').split(',').map((x) => x.trim()).filter(Boolean)
  const smtp = configEmail(env)
  // endereço público do app para os links dos e-mails; sem ele, usa o domínio do pedido
  const urlApp = (env.APP_URL || '').replace(/\/+$/, '')
  const limiteRedefinicao = new Limite(5, 60 * 60_000) // pedidos de link por e-mail
  const limiteTroca = new Limite(10, 15 * 60_000) // tentativas de usar um link
  // quem pode ver os números do app (e-mails separados por vírgula, só na VPS)
  /** Faixas de "quanto pagaria por mês" no questionário do teste. */
  const PAGARIA = ['nada', 'ate-10', '10-20', '20-30', 'mais-30']
  const admins = new Set(String(env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean))
  const ehAdmin = (u) => admins.has(String(u.email).toLowerCase())
  const limiteOpiniao = new Limite(10, 24 * 60 * 60_000)
  const limiteErro = new Limite(30, 60 * 60_000)
  const limiteLogin = new Limite(10, 15 * 60_000)
  const limiteCadastro = new Limite(10, 60 * 60_000)
  const limitePush = new Limite(30, 60 * 60_000) // aparelhos ativando avisos
  const limiteKiwify = new Limite(600, 60 * 60_000) // avisos de venda por IP
  const q = (sql) => db.prepare(sql)
  /* ---------- entrar com Google / Apple (só com GOOGLE_CLIENT_ID / APPLE_CLIENT_ID na VPS) ---------- */
  const idsProvedor = configProvedores(env)
  const chaveiro = criarChaveiro(buscarChavesProvedor)

  /* ---------- assistente (só com ANTHROPIC_API_KEY na VPS) ---------- */
  const ia = criarAssistente({ apiKey: env.ANTHROPIC_API_KEY, opcoesCliente: opcoesAssistente })
  // aberta para as clientes só depois que a Tássia aprovar as 30 perguntas de teste; a equipe usa antes
  const iaLiberada = env.ASSISTENTE_LIBERADO === '1'
  const IA_LIMITE_DIA = Math.max(1, Number(env.ASSISTENTE_LIMITE_DIA) || 5) // perguntas por cliente por dia
  const IA_LIMITE_TOTAL = Math.max(1, Number(env.ASSISTENTE_LIMITE_TOTAL) || 500) // teto do app por dia (custo)
  const limiteIaRajada = new Limite(6, 60_000)
  const iaDisponivel = (u) => !!ia && !ehDemo(u.email) && (iaLiberada || ehAdmin(u))
  const inicioDoDia = () => `${hoje()}T03:00:00.000Z` // meia-noite em Salvador
  const iaUsadasHoje = (u) => q('SELECT COUNT(*) AS n FROM assistente WHERE usuario_id = ? AND criado_em >= ?').get(u.id, inicioDoDia()).n
  const iaRestantes = (u) => (ehAdmin(u) ? 99 : Math.max(0, IA_LIMITE_DIA - iaUsadasHoje(u)))
  const ERRO_IA = 'A assistente não respondeu agora. Tente de novo em instantes.'

  const limpar = () => {
    q('DELETE FROM sessoes WHERE expira_em < ?').run(agora())
    for (const d of q('SELECT id FROM usuarios WHERE email LIKE ? AND consentimento_lgpd_em < ?').all(`%@${DOMINIO_DEMO}`, new Date(Date.now() - 86_400_000).toISOString())) {
      q('DELETE FROM usuarios WHERE id = ?').run(d.id)
      fs.rmSync(path.join(dataDir, 'fotos', d.id), { recursive: true, force: true })
    }
    q('DELETE FROM redefinicoes WHERE expira_em < ?').run(new Date(Date.now() - 86_400_000).toISOString())
    q('DELETE FROM exclusoes WHERE expira_em < ?').run(new Date(Date.now() - 86_400_000).toISOString())
    q('DELETE FROM uso_ativos WHERE dia < ?').run(diaHa(90))
    limiteLogin.limpa(); limiteCadastro.limpa(); limiteRedefinicao.limpa(); limiteTroca.limpa(); limiteOpiniao.limpa(); limiteErro.limpa()
    q('DELETE FROM erros_app WHERE criado_em < ?').run(diaHa(60))
    q('DELETE FROM assistente WHERE criado_em < ?').run(diaHa(90))
    limiteIaRajada.limpa(); limitePush.limpa()
  }
  const copiar = () => { try { copiaDoBanco(db, dataDir) } catch (e) { console.error('Falha na cópia do banco', e) } }
  limpar(); copiar()
  /** Dados fictícios das contas de demonstração (a Linda, 45 dias de app). Apaga o que houver antes. */
  const semearDemo = (id, aviso = 'Esta é uma conta de demonstração: mexa à vontade, ela some sozinha amanhã.') => {
    // avisos_enviados fica: a vitrine é refeita a cada reinício do servidor e não pode repetir o aviso do dia
    for (const t of ['diario', 'diagnosticos', 'notificacoes', 'cronogramas', 'assistente']) q(`DELETE FROM ${t} WHERE usuario_id = ?`).run(id)
    const dia = (n) => diaHa(-n)
    const quando = (n) => new Date(Date.now() + n * 86_400_000).toISOString()
    const onboarding = {
      objetivos: ['hidratar', 'frizz'], ultimaProgressiva: '1-3-meses', tipoCabelo: 'ondulado', apelido: 'Linda',
      comprimento: 'longo', quimicas: ['coloracao'], estado: 'ressecado', incomodos: ['frizz', 'pontas'], lavagens: 3,
      calor: 'as-vezes', lembretes: true, atualizadoEm: dia(-45),
    }
    const ins = q('INSERT INTO diario (usuario_id, dia, frizz, brilho, maciez, atualizado_em) VALUES (?,?,?,?,?,?)')
    for (const [d, frizz, brilho, maciez] of [[-12, 4, 2, 2], [-11, 4, 3, 2], [-9, 4, 3, 3], [-8, 3, 3, 3], [-6, 3, 3, 3], [-5, 3, 4, 3], [-4, 2, 4, 4], [-2, 2, 4, 4], [-1, 2, 4, 4]])
      ins.run(id, dia(d), frizz, brilho, maciez, agora())
    const resultado = {
      data: dia(-44), fio: 'Ondulado, médio', porosidade: 'Média', danos: 'Médio', foco: 'H',
      rotina: ['Hidratação toda semana', 'Nutrição a cada 10 dias', 'Finalizador leve com o cabelo úmido'],
      observacoes: ['Fio com coloração perde água mais rápido: a hidratação é a base do seu cronograma.'],
    }
    q('INSERT INTO diagnosticos (id, usuario_id, respostas, resultado, foto_id, criado_em) VALUES (?,?,?,?,?,?)')
      .run(crypto.randomUUID(), id, JSON.stringify({ tipo: 'ondulado', espessura: 'medio', quimica: 'coloracao', sensacao: 'ressecado', objetivo: 'hidratar' }), JSON.stringify(resultado), null, quando(-44))
    q('INSERT INTO notificacoes (id, usuario_id, titulo, texto, lida, rota, chave, criado_em) VALUES (?,?,?,?,?,?,?,?)')
      .run(crypto.randomUUID(), id, 'Bem-vinda ao Meu Liso!', aviso, 0, '/cuidados', 'boas-vindas', agora())
    q('UPDATE usuarios SET onboarding = ?, criado_em = ? WHERE id = ?').run(JSON.stringify(onboarding), quando(-45), id)
  }
  /** Garante a conta de vitrine com a senha pública e os dados do zero (a sessão aberta continua valendo). */
  let diaVitrine = ''
  const prepararVitrine = async () => {
    if (diaVitrine === hoje()) return
    diaVitrine = hoje()
    let v = q('SELECT id FROM usuarios WHERE email = ?').get(EMAIL_VITRINE)
    const senhaHash = await gerarHash(SENHA_VITRINE)
    if (!v) {
      v = { id: crypto.randomUUID() }
      q('INSERT INTO usuarios (id, email, senha_hash, nome, telefone, aniversario, consentimento_marketing, consentimento_lgpd_em, onboarding, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(v.id, EMAIL_VITRINE, senhaHash, 'Linda Souza', null, null, 0, agora(), null, agora())
    } else q('UPDATE usuarios SET senha_hash = ?, nome = ?, consentimento_lgpd_em = ? WHERE id = ?').run(senhaHash, 'Linda Souza', agora(), v.id)
    q('DELETE FROM fotos WHERE usuario_id = ?').run(v.id)
    fs.rmSync(path.join(dataDir, 'fotos', v.id), { recursive: true, force: true })
    semearDemo(v.id, 'Esta é a conta de demonstração do Meu Liso: mexa à vontade. Tudo volta ao início todo dia.')
  }
  prepararVitrine().catch((e) => { if (db.isOpen) console.error('Falha na conta de vitrine', e) })

  /* ---------- lembretes com o app fechado (Web Push) ---------- */
  const vapid = chavesVapid(dataDir, env)
  const empurrar = enviarPush ?? criarEnvioPush({ chaves: vapid, contato: env.VAPID_SUBJECT || urlApp || 'https://meuliso.n8nimperio.tech' })
  let lembrando = false
  const lembrar = async () => {
    if (lembrando) return
    lembrando = true
    try {
      await rodarLembretes(db, empurrar); await rodarAvisos(db, empurrar); await rodarPosProgressiva(db, empurrar)
      await rodarRotinaConta(db, empurrar, { cobrancaDesde: cobrancaDesde(), ehEquipe: ehAdmin, usouDesde: (id, dia) => !!q('SELECT 1 FROM uso_ativos WHERE chave = ? AND dia >= ?').get(chaveUso(id), dia) })
    } catch (e) { console.error('Falha nos lembretes', e) } finally { lembrando = false }
  }

  const timers = [setInterval(() => { limpar(); prepararVitrine().catch(() => {}) }, 3_600_000), setInterval(copiar, 6 * 3_600_000), setInterval(lembrar, 5 * 60_000)]
  timers.forEach((t) => t.unref())

  /** Apaga a conta e tudo dela (em cascata: sessões, cronograma, diário, fotos, diagnósticos, avisos, aparelhos) e a pasta de fotos. */
  function apagarConta(id) {
    q('DELETE FROM uso_ativos WHERE chave = ?').run(chaveUso(id))
    contar('exclusao')
    q('DELETE FROM usuarios WHERE id = ?').run(id)
    fs.rmSync(path.join(dataDir, 'fotos', id), { recursive: true, force: true })
  }

  /* ---------- sessão ---------- */
  function abrirSessao(res, req, usuarioId) {
    const token = crypto.randomBytes(32).toString('base64url')
    const expira = new Date(Date.now() + DIAS_SESSAO * 86_400_000).toISOString()
    q('INSERT INTO sessoes (token_hash, usuario_id, criada_em, expira_em) VALUES (?,?,?,?)').run(hash(token), usuarioId, agora(), expira)
    res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DIAS_SESSAO * 86400}${https(req) ? '; Secure' : ''}`)
  }
  const fecharCookie = (res, req) => res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${https(req) ? '; Secure' : ''}`)
  function usuario(req) {
    const token = cookies(req)[COOKIE]
    if (!token) return null
    return q('SELECT u.* FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token_hash = ? AND s.expira_em > ?').get(hash(token), agora()) ?? null
  }
  /* ---------- números de uso (sem dados pessoais) ---------- */
  const contar = (evento) => { try { q('INSERT INTO uso (dia, evento, total) VALUES (?,?,1) ON CONFLICT(dia, evento) DO UPDATE SET total = total + 1').run(hoje(), evento) } catch { /* contagem nunca derruba o pedido */ } }
  const chaveUso = (id) => hash(`uso:${id}`).slice(0, 32)
  const marcarAtiva = (u) => { try { q('INSERT OR IGNORE INTO uso_ativos (dia, chave) VALUES (?,?)').run(hoje(), chaveUso(u.id)) } catch { /* idem */ } }
  function numerosDeUso() {
    const um = (sql, ...a) => Object.values(q(sql).get(...a) ?? { n: 0 })[0] ?? 0
    const ativos = (desde) => um('SELECT COUNT(DISTINCT chave) AS n FROM uso_ativos WHERE dia >= ?', desde)
    // retenção: das contas criadas entre 14 e 21 dias atrás, quantas usaram o app nos últimos 7 dias
    const turma = q(`SELECT id FROM usuarios WHERE ${SO_REAIS} AND criado_em >= ? AND criado_em < ?`).all(diaHa(21), diaHa(14))
    const voltaram = turma.filter((t) => q('SELECT 1 FROM uso_ativos WHERE chave = ? AND dia >= ?').get(chaveUso(t.id), diaHa(6))).length
    const dias = []
    for (let i = 29; i >= 0; i--) {
      const d = diaHa(i)
      const ev = Object.fromEntries(q('SELECT evento, total FROM uso WHERE dia = ?').all(d).map((r) => [r.evento, r.total]))
      dias.push({
        dia: d, ...ev,
        ativas: um('SELECT COUNT(*) AS n FROM uso_ativos WHERE dia = ?', d),
        contasNovas: um(`SELECT COUNT(*) AS n FROM usuarios WHERE ${SO_REAIS} AND substr(datetime(criado_em, '-3 hours'), 1, 10) = ?`, d),
        avisos: um('SELECT COUNT(*) AS n FROM avisos_enviados WHERE dia = ?', d),
        vendas: um("SELECT COUNT(*) AS n FROM kiwify_eventos WHERE aplicado = 1 AND tipo IN ('order_approved', 'subscription_renewed') AND substr(datetime(recebido_em, '-3 hours'), 1, 10) = ?", d),
      })
    }
    // perfil das clientes (sem identificar ninguém): tipo de cabelo, química e lavagens, das respostas do primeiro acesso
    const perfis = { tipoCabelo: {}, estado: {}, quimicas: {}, incomodos: {}, comprimento: {} }
    for (const r of q(`SELECT onboarding FROM usuarios WHERE ${SO_REAIS} AND onboarding IS NOT NULL`).all()) {
      try {
        const o = JSON.parse(r.onboarding)
        for (const k of Object.keys(perfis)) {
          for (const v of [o[k]].flat()) if (typeof v === 'string' && v) perfis[k][v] = (perfis[k][v] ?? 0) + 1
        }
      } catch { /* resposta antiga */ }
    }
    // os 3 números do teste fechado
    const perfilCompleto = q(`SELECT onboarding FROM usuarios WHERE ${SO_REAIS} AND onboarding IS NOT NULL`).all()
      .filter((r) => { try { const o = JSON.parse(r.onboarding); return !!(o.tipoCabelo && o.estado && o.lavagens) } catch { return false } }).length
    // contas com 14 dias ou mais: marcou alguma etapa do cronograma entre o 8º e o 14º dia?
    const turma2 = q(`SELECT u.criado_em, c.feitos FROM usuarios u LEFT JOIN cronogramas c ON c.usuario_id = u.id WHERE u.${SO_REAIS.replace(' AND ', ' AND u.')} AND u.criado_em < ?`).all(diaHa(13))
    const etapaSemana2 = turma2.filter((r) => {
      const ini = Date.parse(r.criado_em.slice(0, 10) + 'T12:00:00Z')
      let feitos = []
      try { feitos = JSON.parse(r.feitos ?? '[]') } catch { /* vazio */ }
      return feitos.some((d) => { const dias = Math.round((Date.parse(d + 'T12:00:00Z') - ini) / 86_400_000); return dias >= 7 && dias <= 13 })
    }).length
    const diario3 = um(`SELECT COUNT(*) AS n FROM (SELECT d.usuario_id FROM diario d JOIN usuarios u ON u.id = d.usuario_id WHERE u.${SO_REAIS.replace(' AND ', ' AND u.')} GROUP BY d.usuario_id HAVING COUNT(*) >= 3)`)
    return {
      contas: um(`SELECT COUNT(*) AS n FROM usuarios WHERE ${SO_REAIS}`),
      teste: { perfilCompleto, turmaSemana2: turma2.length, etapaSemana2, diario3 },
      novas7: um(`SELECT COUNT(*) AS n FROM usuarios WHERE ${SO_REAIS} AND criado_em >= ?`, diaHa(6)),
      novas30: um(`SELECT COUNT(*) AS n FROM usuarios WHERE ${SO_REAIS} AND criado_em >= ?`, diaHa(29)),
      ativasHoje: ativos(hoje()), ativas7: ativos(diaHa(6)), ativas14: ativos(diaHa(13)), ativas30: ativos(diaHa(29)),
      retencao3aSemana: { turma: turma.length, voltaram },
      totais: Object.fromEntries(q('SELECT evento, SUM(total) AS t FROM uso GROUP BY evento').all().map((r) => [r.evento, r.t])),
      dias, perfis,
    }
  }

  function logada(req) {
    const u = usuario(req)
    if (!u) throw new Erro(401, 'Entre na sua conta para continuar.')
    return u
  }

  /** Conta criada pelo link da Império (QR Code da unidade): 60 dias grátis. */
  const origemDe = (b) => (b.origem === 'imperio' ? { origem: 'imperio', unidade: UNIDADES_IMPERIO.includes(b.unidade) ? b.unidade : null } : { origem: null, unidade: null })

  /* ---------- dados da cliente no formato do app ---------- */
  const acessoPara = (u) => acessoDaConta(db, u, { cobrancaDesde: cobrancaDesde(), equipe: ehAdmin(u), demo: ehDemo(u.email), hoje: hoje() })
  function clienteDoApp(u) {
    const fotos = q('SELECT * FROM fotos WHERE usuario_id = ? ORDER BY criado_em DESC').all(u.id)
    const diags = q('SELECT * FROM diagnosticos WHERE usuario_id = ? ORDER BY criado_em DESC').all(u.id)
    const notifs = q('SELECT * FROM notificacoes WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT 60').all(u.id)
    return {
      id: u.id, nome: u.nome, email: u.email, telefone: u.telefone ?? '', aniversario: u.aniversario ?? undefined, cidade: u.cidade ?? undefined,
      criadoEm: u.criado_em.slice(0, 10), consentimentoMarketing: !!u.consentimento_marketing, consentimentoLgpdEm: u.consentimento_lgpd_em,
      onboarding: u.onboarding ? JSON.parse(u.onboarding) : undefined,
      pesquisas: q('SELECT semana FROM pesquisas WHERE usuario_id = ? ORDER BY semana').all(u.id).map((r) => r.semana),
      fotos: fotos.filter((f) => f.tipo === 'evolucao').map((f) => ({ id: `nuvem:${f.id}`, data: f.criado_em.slice(0, 10), tipo: 'evolucao' })),
      diagnosticos: diags.map((d) => {
        const r = JSON.parse(d.resultado)
        return { ...r, id: d.id, data: r.data ?? d.criado_em.slice(0, 10), respostas: d.respostas ? JSON.parse(d.respostas) : undefined, fotoId: d.foto_id ? `nuvem:${d.foto_id}` : undefined }
      }),
      notificacoes: notifs.map((n) => ({ id: n.id, data: n.criado_em, titulo: n.titulo, texto: n.texto, lida: !!n.lida, rota: n.rota ?? undefined, chave: n.chave ?? undefined })),
      assinatura: acessoDe(db, u.email),
      acesso: acessoPara(u),
      origem: u.origem ?? undefined, unidade: u.unidade ?? undefined,
    }
  }

  /* ---------- fotos ---------- */
  const MAGIA = { 'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8, 'image/png': (b) => b.subarray(0, 4).toString('hex') === '89504e47', 'image/webp': (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' }
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
  function guardarFoto(usuarioId, tipo, dataUrl) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? ''))
    if (!m) throw ruim('Imagem inválida.')
    const bytes = Buffer.from(m[2], 'base64')
    if (bytes.length < 100 || !MAGIA[m[1]](bytes)) throw ruim('Imagem inválida.')
    const id = crypto.randomUUID()
    const arquivo = `${id}.${EXT[m[1]]}`
    const pasta = path.join(dataDir, 'fotos', usuarioId)
    fs.mkdirSync(pasta, { recursive: true })
    fs.writeFileSync(path.join(pasta, arquivo), bytes)
    q('INSERT INTO fotos (id, usuario_id, tipo, arquivo, mime, criado_em) VALUES (?,?,?,?,?,?)').run(id, usuarioId, tipo, arquivo, m[1], agora())
    return id
  }
  function apagarFoto(usuarioId, id) {
    const f = q('SELECT * FROM fotos WHERE id = ? AND usuario_id = ?').get(id, usuarioId)
    if (!f) return
    q('DELETE FROM fotos WHERE id = ?').run(id)
    fs.rmSync(path.join(dataDir, 'fotos', usuarioId, f.arquivo), { force: true })
  }

  /* ---------- rotas da API ---------- */
  async function api(req, res, rota) {
    const m = req.method
    // pedidos que alteram dados só valem vindos do próprio site
    if (m !== 'GET' && m !== 'HEAD') {
      const origem = req.headers.origin
      if (origem) { let host; try { host = new URL(origem).host } catch { /* inválido */ } if (host !== req.headers.host) throw new Erro(403, 'Pedido não permitido.') }
    }

    if (rota === '/saude' && m === 'GET') return resposta(res, 200, { ok: true })

    if (rota === '/cadastro' && m === 'POST') {
      limiteCadastro.bate(ip(req))
      const b = await lerCorpo(req)
      const e = email(b.email), s = senha(b.senha), n = nome(b.nome)
      const niver = aniversario(b.aniversario), tel = telefone(b.telefone)
      if (b.aceite !== true) throw ruim('É preciso aceitar os Termos de Uso e a Política de Privacidade.')
      const onboarding = objeto(b.onboarding, 'Respostas', 20_000)
      if (q('SELECT 1 FROM usuarios WHERE email = ?').get(e)) throw new Erro(409, 'Este e-mail já tem cadastro. Toque em "Já tenho conta" para entrar.')
      const id = crypto.randomUUID()
      const o = origemDe(b)
      q('INSERT INTO usuarios (id, email, senha_hash, nome, telefone, aniversario, consentimento_marketing, consentimento_lgpd_em, onboarding, criado_em, origem, unidade) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, e, await gerarHash(s), n, tel, niver, b.marketing === true ? 1 : 0, agora(), onboarding ? JSON.stringify(onboarding) : null, agora(), o.origem, o.unidade)
      q('INSERT INTO notificacoes (id, usuario_id, titulo, texto, rota, chave, criado_em) VALUES (?,?,?,?,?,?,?)')
        .run(crypto.randomUUID(), id, 'Bem-vinda ao Meu Liso!', 'Seu cronograma, seu diário e sua evolução ficam todos aqui.', '/cuidados', 'boas-vindas', agora())
      abrirSessao(res, req, id)
      contar('cadastro')
      return resposta(res, 201, { id })
    }

    /* Demonstração: cada visita ganha uma conta de exemplo já preenchida, que some sozinha em 24 h. */
    if (rota === '/demo' && m === 'POST') {
      limiteCadastro.bate(ip(req))
      const id = crypto.randomUUID()
      q('INSERT INTO usuarios (id, email, senha_hash, nome, telefone, aniversario, consentimento_marketing, consentimento_lgpd_em, onboarding, criado_em) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(id, `demo-${id}@${DOMINIO_DEMO}`, await gerarHash(crypto.randomBytes(32).toString('base64url')), 'Linda Souza', null, null, 0, agora(), null, agora())
      semearDemo(id)
      abrirSessao(res, req, id)
      return resposta(res, 201, { id })
    }

    if (rota === '/entrar' && m === 'POST') {
      const b = await lerCorpo(req)
      const e = String(b.email ?? '').trim().toLowerCase()
      limiteLogin.bate(`ip:${ip(req)}`); limiteLogin.bate(`email:${e}`)
      const u = EMAIL.test(e) ? q('SELECT * FROM usuarios WHERE email = ?').get(e) : null
      const ok = await conferirSenha(String(b.senha ?? ''), u?.senha_hash ?? HASH_FALSO)
      if (!u || !ok) throw new Erro(401, 'E-mail ou senha incorretos.')
      abrirSessao(res, req, u.id)
      contar('entrada')
      return resposta(res, 200, { id: u.id })
    }

    if (rota === '/provedores' && m === 'GET') return resposta(res, 200, idsProvedor)
    // razão social e CNPJ da empresa responsável, mostrados nos Termos e na Política (preenchidos na VPS)
    if (rota === '/empresa' && m === 'GET') return resposta(res, 200, { razaoSocial: env.EMPRESA_RAZAO_SOCIAL?.trim() || null, cnpj: env.EMPRESA_CNPJ?.trim() || null })

    if (rota === '/entrar/provedor' && m === 'POST') {
      limiteLogin.bate(`ip:${ip(req)}`)
      const b = await lerCorpo(req)
      const provedor = b.provedor === 'google' || b.provedor === 'apple' ? b.provedor : null
      if (!provedor || !idsProvedor[provedor]) throw ruim('Esta forma de entrar não está disponível.')
      const marca = provedor === 'google' ? 'Google' : 'Apple'
      let dados
      try {
        dados = provedor === 'google' && b.acesso
          ? await conferirAcessoGoogle(b.acesso, { clientId: idsProvedor.google, consultar: consultarGoogle })
          : await conferirToken(provedor, b.token, { clientId: idsProvedor[provedor], chaveiro })
      }
      catch { throw new Erro(401, `Não conseguimos confirmar a sua conta ${marca}. Tente de novo.`) }
      const vinculo = q('SELECT usuario_id FROM provedores WHERE provedor = ? AND sub = ?').get(provedor, dados.sub)
      let u = vinculo ? q('SELECT id FROM usuarios WHERE id = ?').get(vinculo.usuario_id) : null
      // conta que já existe com o mesmo e-mail (confirmado pelo provedor): liga as duas
      if (!u && dados.email && dados.emailVerificado) {
        u = q('SELECT id FROM usuarios WHERE email = ?').get(dados.email) ?? null
        if (u) q('INSERT OR IGNORE INTO provedores (provedor, sub, usuario_id, criado_em) VALUES (?,?,?,?)').run(provedor, dados.sub, u.id, agora())
      }
      if (u) {
        abrirSessao(res, req, u.id)
        contar('entrada')
        return resposta(res, 200, { id: u.id, nova: false })
      }
      // conta nova
      limiteCadastro.bate(ip(req))
      if (b.aceite !== true) throw ruim('É preciso aceitar os Termos de Uso e a Política de Privacidade.')
      if (!dados.email || !dados.emailVerificado) throw ruim(`A sua conta ${marca} não informou um e-mail confirmado. Crie a conta com e-mail e senha.`)
      const e = email(dados.email)
      let n
      try { n = nome(b.nome || dados.nome || '') } catch { n = e.split('@')[0].slice(0, 100).padEnd(2, '.') }
      const onboarding = objeto(b.onboarding, 'Respostas', 20_000)
      const id = crypto.randomUUID()
      // senha aleatória que ninguém sabe: dá para criar uma depois em "Esqueci minha senha"
      const o = origemDe(b)
      q('INSERT INTO usuarios (id, email, senha_hash, nome, telefone, aniversario, consentimento_marketing, consentimento_lgpd_em, onboarding, criado_em, origem, unidade) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, e, await gerarHash(crypto.randomBytes(32).toString('base64url')), n, telefone(b.telefone), aniversario(b.aniversario), b.marketing === true ? 1 : 0, agora(), onboarding ? JSON.stringify(onboarding) : null, agora(), o.origem, o.unidade)
      q('INSERT INTO provedores (provedor, sub, usuario_id, criado_em) VALUES (?,?,?,?)').run(provedor, dados.sub, id, agora())
      q('INSERT INTO notificacoes (id, usuario_id, titulo, texto, rota, chave, criado_em) VALUES (?,?,?,?,?,?,?)')
        .run(crypto.randomUUID(), id, 'Bem-vinda ao Meu Liso!', 'Seu cronograma, seu diário e sua evolução ficam todos aqui.', '/cuidados', 'boas-vindas', agora())
      abrirSessao(res, req, id)
      contar('cadastro')
      return resposta(res, 201, { id, nova: true })
    }

    if (rota === '/sair' && m === 'POST') {
      const token = cookies(req)[COOKIE]
      if (token) q('DELETE FROM sessoes WHERE token_hash = ?').run(hash(token))
      fecharCookie(res, req)
      return resposta(res, 200, { ok: true })
    }

    /* ---------- esqueci a senha: link por e-mail, vale 1 hora, uso único ---------- */
    if (rota === '/senha/esqueci' && m === 'POST') {
      if (!smtp) throw new Erro(503, 'A recuperação de senha por e-mail ainda não está disponível. Fale com o suporte do Meu Liso.')
      const b = await lerCorpo(req)
      const e = email(b.email)
      limiteRedefinicao.bate(`ip:${ip(req)}`); limiteRedefinicao.bate(`email:${e}`)
      const conta = q('SELECT id, nome, email FROM usuarios WHERE email = ?').get(e)
      if (conta && conta.email !== EMAIL_VITRINE) {
        const token = crypto.randomBytes(32).toString('base64url')
        q('DELETE FROM redefinicoes WHERE usuario_id = ?').run(conta.id) // só o link mais novo vale
        q('INSERT INTO redefinicoes (token_hash, usuario_id, criada_em, expira_em) VALUES (?,?,?,?)')
          .run(hash(token), conta.id, agora(), new Date(Date.now() + MINUTOS_REDEFINICAO * 60_000).toISOString())
        const base = urlApp || `${https(req) ? 'https' : 'http'}://${req.headers.host}`
        const msg = emailRedefinicao({ nome: conta.nome, link: `${base}/#/redefinir-senha?t=${token}` })
        // envia sem esperar: a resposta leva o mesmo tempo com ou sem conta (não revela quem tem cadastro)
        contar('pedido_nova_senha')
        enviar(smtp, { para: conta.email, ...msg }).catch((err) => console.error('Falha ao enviar o e-mail de nova senha:', err.message))
      }
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/senha/redefinir' && m === 'POST') {
      limiteTroca.bate(ip(req))
      const b = await lerCorpo(req)
      const token = String(b.token ?? '')
      const r = /^[\w-]{20,100}$/.test(token)
        ? q('SELECT * FROM redefinicoes WHERE token_hash = ? AND usada_em IS NULL AND expira_em > ?').get(hash(token), agora())
        : null
      if (!r) throw new Erro(400, 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".')
      const nova = senha(b.senha)
      q('UPDATE usuarios SET senha_hash = ? WHERE id = ?').run(await gerarHash(nova), r.usuario_id)
      q('DELETE FROM redefinicoes WHERE usuario_id = ?').run(r.usuario_id)
      q('DELETE FROM sessoes WHERE usuario_id = ?').run(r.usuario_id) // quem estava com a conta aberta em outro aparelho sai
      abrirSessao(res, req, r.usuario_id)
      contar('nova_senha')
      return resposta(res, 200, { id: r.usuario_id })
    }

    /* ---------- exclusão pela página pública (exigência das lojas): link por e-mail, vale 1 hora ---------- */
    if (rota === '/conta/exclusao/pedir' && m === 'POST') {
      if (!smtp) throw new Erro(503, 'O pedido por e-mail ainda não está disponível. Entre no app e exclua em Perfil > Configurações e privacidade, ou fale com o suporte.')
      const e = email((await lerCorpo(req)).email)
      limiteRedefinicao.bate(`ip:${ip(req)}`); limiteRedefinicao.bate(`exclusao:${e}`)
      const conta = q('SELECT id, nome, email FROM usuarios WHERE email = ?').get(e)
      if (conta && !ehDemo(conta.email)) {
        const token = crypto.randomBytes(32).toString('base64url')
        q('DELETE FROM exclusoes WHERE usuario_id = ?').run(conta.id)
        q('INSERT INTO exclusoes (token_hash, usuario_id, criada_em, expira_em) VALUES (?,?,?,?)')
          .run(hash(token), conta.id, agora(), new Date(Date.now() + MINUTOS_REDEFINICAO * 60_000).toISOString())
        const base = urlApp || `${https(req) ? 'https' : 'http'}://${req.headers.host}`
        contar('pedido_exclusao')
        enviar(smtp, { para: conta.email, ...emailExclusao({ nome: conta.nome, link: `${base}/#/excluir-conta?t=${token}` }) })
          .catch((err) => console.error('Falha ao enviar o e-mail de exclusão:', err.message))
      }
      return resposta(res, 200, { ok: true }) // mesma resposta com ou sem conta
    }
    if (rota === '/conta/exclusao/confirmar' && m === 'POST') {
      limiteTroca.bate(ip(req))
      const token = String((await lerCorpo(req)).token ?? '')
      const r = /^[\w-]{20,100}$/.test(token) ? q('SELECT * FROM exclusoes WHERE token_hash = ? AND expira_em > ?').get(hash(token), agora()) : null
      if (!r) throw new Erro(400, 'Este link expirou ou já foi usado. Peça de novo na página de exclusão.')
      apagarConta(r.usuario_id)
      fecharCookie(res, req)
      return resposta(res, 200, { ok: true })
    }

    /* ---------- Kiwify: compra, renovação, cancelamento, reembolso (sem login; vale a assinatura HMAC) ---------- */
    if (rota === '/kiwify/webhook' && m === 'POST') {
      limiteKiwify.bate(ip(req))
      const partes = []
      let total = 0
      for await (const p of req) { total += p.length; if (total > 256_000) throw new Erro(413, 'Grande demais.'); partes.push(p) }
      const corpo = Buffer.concat(partes)
      const assinatura = new URL(req.url, 'http://x').searchParams.get('signature')
      if (!assinaturaValida(corpo, assinatura, env.KIWIFY_TOKEN)) throw new Erro(401, 'Assinatura inválida.')
      let b
      try { b = JSON.parse(corpo.toString('utf8')) } catch { throw ruim('Pedido inválido.') }
      const ev = lerEvento(b)
      const antes = acessoDe(db, ev.email, hoje()).ativo
      const mudou = aplicarEvento(db, ev, { produtos: produtosKiwify, quando: agora() })
      if (mudou) contar(`kiwify_${ev.situacao}`)
      // assinatura nova (ou de volta): agradece no app e no celular de quem já tem conta
      const dona = mudou && !antes && acessoDe(db, ev.email, hoje()).ativo ? q('SELECT id FROM usuarios WHERE email = ?').get(ev.email) : null
      if (dona) await avisarConta(db, empurrar, dona.id, 'assinatura-ativa', agora()).catch(() => 0)
      return resposta(res, 200, { ok: true })
    }

    /* ---------- erro no app: chega até sem login (o erro pode ser antes de entrar) ---------- */
    if (rota === '/erro' && m === 'POST') {
      limiteErro.bate(ip(req))
      const b = await lerCorpo(req, 16_000)
      const corta = (v, n) => (v == null ? null : String(v).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').slice(0, n))
      const mensagem = corta(b.mensagem, 300)
      if (!mensagem) throw ruim('Erro sem mensagem.')
      q('INSERT INTO erros_app (mensagem, detalhe, tela, navegador, criado_em) VALUES (?,?,?,?,?)')
        .run(mensagem, corta(b.detalhe, 2000), corta(String(b.tela ?? '').split('?')[0] || null, 80), corta(req.headers['user-agent'], 200), agora())
      contar('erro_app')
      return resposta(res, 201, { ok: true })
    }

    // daqui para baixo, só com sessão
    const u = logada(req)
    const demo = ehDemo(u.email)
    if (!demo) marcarAtiva(u)
    // demonstração: opinião e pesquisa não entram nos números das clientes; a assistente fica de fora.
    // Avisos no celular: a conta demo@meuliso.app recebe (é onde a equipe testa); a demonstração rápida, não.
    const demoRapida = demo && u.email !== EMAIL_VITRINE
    if (demo && m === 'POST' && (rota === '/opiniao' || rota === '/pesquisa')) return resposta(res, 201, { ok: true })
    if (demoRapida && rota === '/push/inscricao' && m === 'POST') throw new Erro(403, 'Na demonstração rápida os avisos no celular ficam desligados. Crie sua conta para receber.')
    if (demo && rota === '/assistente' && m === 'POST') throw new Erro(403, 'A assistente fica de fora da demonstração. Crie sua conta para conversar com ela.')

    if (rota === '/eu' && m === 'GET') return resposta(res, 200, { ...clienteDoApp(u), ...(ehAdmin(u) ? { admin: true } : {}) })
    // aberta pelo app da Google Play ou da App Store: guarda de qual loja (uma vez), para nunca bloquear nem mandar aviso de venda
    if (rota === '/app-loja' && m === 'POST') {
      const b = await lerCorpo(req)
      const loja = b.loja === 'ios' || b.loja === 'android' ? b.loja : null
      if (!loja) throw ruim('Loja inválida.')
      if (u.loja !== loja) q('UPDATE usuarios SET loja = ? WHERE id = ?').run(loja, u.id)
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/opiniao' && m === 'POST') {
      limiteOpiniao.bate(u.id)
      const b = await lerCorpo(req)
      const nota = Number(b.nota)
      if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw ruim('Escolha uma nota de 1 a 5.')
      const texto = b.texto == null ? null : String(b.texto).trim().slice(0, 2000) || null
      q('INSERT INTO opinioes (id, usuario_id, nota, texto, tela, criado_em) VALUES (?,?,?,?,?,?)')
        .run(crypto.randomUUID(), u.id, nota, texto, b.tela == null ? null : String(b.tela).slice(0, 80), agora())
      contar('opiniao')
      return resposta(res, 201, { ok: true })
    }
    if (rota === '/pesquisa' && m === 'POST') {
      limiteOpiniao.bate(u.id)
      const b = await lerCorpo(req)
      const semana = Number(b.semana)
      if (semana !== 1 && semana !== 3) throw ruim('Questionário inválido.')
      if (!PAGARIA.includes(b.pagaria)) throw ruim('Escolha quanto você pagaria por mês.')
      const texto = (v) => (v == null ? null : String(v).trim().slice(0, 1000) || null)
      const r = q('INSERT INTO pesquisas (usuario_id, semana, ajudou, confundiu, pagaria, criado_em) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING')
        .run(u.id, semana, texto(b.ajudou), texto(b.confundiu), b.pagaria, agora())
      if (!r.changes) throw new Erro(409, 'Você já respondeu este questionário. Obrigada!')
      contar(`pesquisa_${semana}`)
      return resposta(res, 201, { ok: true })
    }
    if (rota === '/painel/pesquisas' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const linhas = q('SELECT semana, ajudou, confundiu, pagaria, criado_em FROM pesquisas ORDER BY criado_em DESC LIMIT 200').all()
      const resumo = [1, 3].map((semana) => {
        const da = linhas.filter((l) => l.semana === semana)
        return { semana, total: da.length, pagaria: Object.fromEntries(PAGARIA.map((p) => [p, da.filter((l) => l.pagaria === p).length])) }
      })
      return resposta(res, 200, { resumo, respostas: linhas })
    }
    if (rota === '/painel/opinioes' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const opinioes = q('SELECT nota, texto, tela, criado_em FROM opinioes ORDER BY criado_em DESC LIMIT 100').all()
      const media = q('SELECT AVG(nota) AS m, COUNT(*) AS n FROM opinioes').get()
      const erros = q('SELECT mensagem, tela, navegador, criado_em, COUNT(*) OVER (PARTITION BY mensagem) AS vezes FROM erros_app ORDER BY criado_em DESC LIMIT 200').all()
      const unicos = []; const vistos = new Set()
      for (const e of erros) if (!vistos.has(e.mensagem)) { vistos.add(e.mensagem); unicos.push(e) }
      return resposta(res, 200, { media: media.m ? Math.round(media.m * 10) / 10 : null, total: media.n, opinioes, erros: unicos.slice(0, 30) })
    }
    /* ---------- assistente ---------- */
    const consentiuIa = () => !!q("SELECT 1 FROM consentimentos WHERE usuario_id = ? AND tipo = 'ia'").get(u.id)
    if (rota === '/assistente' && m === 'GET')
      return resposta(res, 200, iaDisponivel(u) ? { disponivel: true, limite: IA_LIMITE_DIA, restantes: iaRestantes(u), consentido: consentiuIa() } : { disponivel: false })
    if (rota === '/consentimento/ia' && m === 'PUT') {
      const b = await lerCorpo(req)
      if (typeof b.aceito !== 'boolean') throw ruim('Diga se aceita ou não.')
      if (b.aceito) q("INSERT OR IGNORE INTO consentimentos (usuario_id, tipo, aceito_em) VALUES (?, 'ia', ?)").run(u.id, agora())
      else q("DELETE FROM consentimentos WHERE usuario_id = ? AND tipo = 'ia'").run(u.id)
      return resposta(res, 200, { consentido: b.aceito })
    }
    if (rota === '/assistente/denunciar' && m === 'POST') {
      limiteOpiniao.bate(`denuncia:${u.id}`)
      const b = await lerCorpo(req)
      const motivo = ['incorreta', 'perigosa', 'ofensiva', 'outro'].includes(b.motivo) ? b.motivo : null
      if (!motivo) throw ruim('Escolha o motivo.')
      const r = q('SELECT id FROM assistente WHERE id = ? AND usuario_id = ?').get(String(b.id ?? ''), u.id)
      if (!r) throw new Erro(404, 'Resposta não encontrada.')
      q('INSERT OR REPLACE INTO denuncias_ia (assistente_id, usuario_id, motivo, criado_em) VALUES (?,?,?,?)').run(r.id, u.id, motivo, agora())
      contar('denuncia_ia')
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/assistente' && m === 'POST' && !acessoPara(u).liberado) throw new Erro(402, 'A assistente faz parte da assinatura do Meu Liso.')
    if (rota === '/assistente' && m === 'POST') {
      if (!iaDisponivel(u)) throw new Erro(404, 'A assistente ainda não está disponível.')
      if (!consentiuIa()) throw new Erro(403, 'Antes da primeira pergunta, confirme que aceita enviar a pergunta à assistente.')
      let pedido
      try { pedido = validarPedido(await lerCorpo(req, 16_000)) } catch (e) { throw e instanceof Erro ? e : ruim(e.message) }
      if (iaRestantes(u) <= 0) throw new Erro(429, `Você já fez as ${IA_LIMITE_DIA} perguntas de hoje. Amanhã tem mais!`)
      if (q('SELECT COUNT(*) AS n FROM assistente WHERE criado_em >= ?').get(inicioDoDia()).n >= IA_LIMITE_TOTAL)
        throw new Erro(503, 'A assistente descansou por hoje. Tente de novo amanhã.')
      limiteIaRajada.bate(u.id)
      let r
      try {
        r = await ia.responder({ ...pedido, perfil: perfilDaCliente(u.onboarding ? JSON.parse(u.onboarding) : null) })
      } catch (e) {
        console.error('Assistente falhou:', e?.constructor?.name, e?.status ?? '', String(e?.message ?? '').slice(0, 200))
        contar('assistente_falha')
        throw new Erro(503, ERRO_IA)
      }
      const id = crypto.randomUUID()
      q('INSERT INTO assistente (id, usuario_id, pergunta, resposta, encaminhar, origem, criado_em) VALUES (?,?,?,?,?,?,?)')
        .run(id, u.id, pedido.pergunta, r.resposta, r.encaminhar, r.origem, agora())
      contar('assistente')
      if (r.encaminhar !== 'nenhum') contar(`assistente_${r.encaminhar}`)
      return resposta(res, 201, { id, resposta: r.resposta, encaminhar: r.encaminhar, restantes: iaRestantes(u) })
    }
    if (rota === '/assistente/util' && m === 'POST') {
      const b = await lerCorpo(req)
      if (typeof b.util !== 'boolean') throw ruim('Diga se ajudou ou não.')
      const r = q('UPDATE assistente SET util = ? WHERE id = ? AND usuario_id = ?').run(b.util ? 1 : 0, String(b.id ?? ''), u.id)
      if (!r.changes) throw new Erro(404, 'Resposta não encontrada.')
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/painel/cronogramas' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      // Fases do cabelo: quantas estão em cada fase, quantas seguem e quem parou (para a equipe chamar de volta)
      const dia = hoje()
      const linhas = q(`SELECT u.id, u.nome, u.email, c.perfil, c.feitos, c.inicio FROM cronogramas c JOIN usuarios u ON u.id = c.usuario_id WHERE u.${SO_REAIS.replace(' AND ', ' AND u.')} AND c.perfil IS NOT NULL`).all()
      const fases = { resgate: 0, fortalecimento: 0, equilibrio: 0 }
      const FASE_DO_ESTADO = { danificado: 'resgate', ressecado: 'fortalecimento', saudavel: 'equilibrio' }
      let emDia = 0, ciclosFechados = 0, avancaram = 0
      const parados = []
      for (const l of linhas) {
        let p
        try { p = JSON.parse(l.perfil) } catch { continue }
        const fase = FASE_DO_ESTADO[p?.estado]
        if (!fase) continue
        fases[fase]++
        const ciclos = Array.isArray(p.ciclos) ? p.ciclos : []
        ciclosFechados += ciclos.length
        const ordem = ['resgate', 'fortalecimento', 'equilibrio']
        if (ciclos.length && ordem.indexOf(fase) > ordem.indexOf(ciclos[0]?.fase)) avancaram++
        const parada = paradaDaConta(db, l.id, dia)
        if (!parada) { emDia++; continue }
        parados.push({ nome: l.nome, email: l.email, fase, desde: parada.desde, perdidas: parada.perdidas, ultimoFeito: parada.ultimoFeito, ciclo: ciclos.length + 1 })
      }
      parados.sort((a, b) => a.desde.localeCompare(b.desde))
      return resposta(res, 200, { total: linhas.length, emDia, parados: parados.slice(0, 200), totalParados: parados.length, fases, ciclosFechados, avancaram })
    }
    if (rota === '/painel/assistente' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const um = (sql, ...a) => q(sql).get(...a).n
      return resposta(res, 200, {
        configurada: !!ia, liberada: iaLiberada, limiteDia: IA_LIMITE_DIA,
        hoje: um('SELECT COUNT(*) AS n FROM assistente WHERE criado_em >= ?', inicioDoDia()),
        semana: um('SELECT COUNT(*) AS n FROM assistente WHERE criado_em >= ?', `${diaHa(6)}T03:00:00.000Z`),
        ajudou: um('SELECT COUNT(*) AS n FROM assistente WHERE util = 1'),
        naoAjudou: um('SELECT COUNT(*) AS n FROM assistente WHERE util = 0'),
        recentes: q('SELECT pergunta, resposta, encaminhar, origem, util, criado_em FROM assistente ORDER BY criado_em DESC LIMIT 50').all(),
        teste: PERGUNTAS_TESTE.map((pergunta, i) => ({ n: i + 1, pergunta, ...(q('SELECT resposta, encaminhar, origem, aprovada, rodado_em FROM assistente_teste WHERE n = ? AND pergunta = ?').get(i + 1, pergunta) ?? {}) })),
      })
    }
    if (rota === '/painel/assistente/teste' && m === 'POST') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      if (!ia) throw new Erro(503, 'Falta a chave da assistente na VPS (ANTHROPIC_API_KEY).')
      limiteIaRajada.bate(`teste:${u.id}`)
      const b = await lerCorpo(req)
      // roda todas ou só as que ainda não têm resposta; 4 de cada vez
      const fila = PERGUNTAS_TESTE.map((pergunta, i) => ({ n: i + 1, pergunta }))
        .filter((t) => b.todas === true || !q('SELECT 1 FROM assistente_teste WHERE n = ? AND pergunta = ? AND resposta IS NOT NULL').get(t.n, t.pergunta))
      let falhas = 0
      const salvar = q(`INSERT INTO assistente_teste (n, pergunta, resposta, encaminhar, origem, aprovada, rodado_em) VALUES (?,?,?,?,?,NULL,?)
        ON CONFLICT(n) DO UPDATE SET pergunta = excluded.pergunta, resposta = excluded.resposta, encaminhar = excluded.encaminhar, origem = excluded.origem, aprovada = NULL, rodado_em = excluded.rodado_em`)
      for (let i = 0; i < fila.length; i += 4) {
        await Promise.all(fila.slice(i, i + 4).map(async (t) => {
          try {
            const r = await ia.responder({ pergunta: t.pergunta })
            salvar.run(t.n, t.pergunta, r.resposta, r.encaminhar, r.origem, agora())
          } catch (e) {
            falhas++
            console.error('Teste da assistente falhou:', t.n, e?.constructor?.name, e?.status ?? '')
          }
        }))
      }
      return resposta(res, 200, { rodadas: fila.length - falhas, falhas })
    }
    if (rota.startsWith('/painel/assistente/teste/') && m === 'PUT') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const n = Number(rota.split('/').pop())
      const b = await lerCorpo(req)
      if (b.aprovada !== true && b.aprovada !== false && b.aprovada !== null) throw ruim('Aprovada deve ser sim, não ou em branco.')
      const r = q('UPDATE assistente_teste SET aprovada = ? WHERE n = ? AND resposta IS NOT NULL').run(b.aprovada === null ? null : b.aprovada ? 1 : 0, n)
      if (!r.changes) throw new Erro(404, 'Rode as perguntas de teste antes de aprovar.')
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/painel/uso' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      return resposta(res, 200, numerosDeUso())
    }
    /* ---------- painel: clientes, assinaturas e avisos ---------- */
    if (rota === '/painel/assinaturas' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const contas = q(`SELECT id, email, criado_em FROM usuarios WHERE ${SO_REAIS}`).all()
      const conta = { total: contas.length, gratis: 0, assinantes: 0, bloqueadas: 0, gratisVencido: 0, assinaramDepoisDoGratis: 0 }
      for (const c of contas) {
        const a = acessoDaConta(db, c, { cobrancaDesde: cobrancaDesde(), equipe: ehAdmin(c), hoje: hoje() })
        if (a.motivo === 'gratis') conta.gratis++
        if (a.motivo === 'assinatura') conta.assinantes++
        if (a.motivo === 'bloqueado') conta.bloqueadas++
        if (a.gratisAte && a.gratisAte < hoje()) { conta.gratisVencido++; if (a.motivo === 'assinatura') conta.assinaramDepoisDoGratis++ }
      }
      const linhas = q('SELECT situacao, plano, valida_ate FROM assinaturas').all()
      const vigente = (l) => l.situacao !== 'encerrada' && (!l.valida_ate || l.valida_ate >= hoje())
      const porSituacao = {}, porPlano = {}
      for (const l of linhas) {
        const k = vigente(l) ? l.situacao : 'encerrada'
        porSituacao[k] = (porSituacao[k] ?? 0) + 1
        if (vigente(l) && l.situacao !== 'cancelada') porPlano[l.plano ?? 'Sem plano'] = (porPlano[l.plano ?? 'Sem plano'] ?? 0) + 1
      }
      const receitaMensal = Math.round(((porPlano.Mensal ?? 0) * 19.9 + (porPlano.Anual ?? 0) * (97.9 / 12)) * 100) / 100
      const mascara = (e) => (e ? e.replace(/^(.)[^@]*(@.*)$/, '$1•••$2') : '—')
      const eventos = q('SELECT tipo, email, aplicado, recebido_em FROM kiwify_eventos ORDER BY id DESC LIMIT 20').all().map((e) => ({ ...e, email: mascara(e.email), aplicado: !!e.aplicado }))
      const avisos7 = Object.fromEntries(q('SELECT tipo, COUNT(*) AS n FROM avisos_enviados WHERE dia >= ? GROUP BY tipo').all(diaHa(6)).map((r) => [r.tipo, r.n]))
      // clientes que vieram pelo link da Império: por unidade, nota do atendimento, resultado e produtos
      const imperio = { contas: 0, notaMedia: null, porUnidade: {}, comentarios: [] }
      let somaNotas = 0, notas = 0
      for (const c of q(`SELECT unidade, onboarding, criado_em FROM usuarios WHERE ${SO_REAIS} AND origem = 'imperio' ORDER BY criado_em DESC`).all()) {
        let i = {}
        try { i = JSON.parse(c.onboarding ?? '{}')?.imperio ?? {} } catch { /* respostas ilegíveis contam só a conta */ }
        const un = c.unidade ?? (UNIDADES_IMPERIO.includes(i.unidade) ? i.unidade : 'sem-unidade')
        const g = (imperio.porUnidade[un] ??= { contas: 0, notaMedia: null, notas: 0, soma: 0, amei: 0, gostei: 0, esperavaMais: 0, comprou: 0, outraMarca: 0, naoComprou: 0, querComprar: 0 })
        imperio.contas++; g.contas++
        if (Number.isInteger(i.atendimento) && i.atendimento >= 1 && i.atendimento <= 5) { g.notas++; g.soma += i.atendimento; notas++; somaNotas += i.atendimento }
        if (i.resultado === 'amei') g.amei++
        if (i.resultado === 'gostei') g.gostei++
        if (i.resultado === 'esperava-mais') g.esperavaMais++
        if (i.comprou === true && i.marca !== 'outra') g.comprou++
        if (i.comprou === true && i.marca === 'outra') {
          g.outraMarca++
          // qual marca (como a cliente escreveu): o relatório da unidade mostra as mais citadas
          const nomeMarca = typeof i.marcaOutra === 'string' ? i.marcaOutra.trim().replace(/\s+/g, ' ').slice(0, 60) : ''
          if (nomeMarca && nomeMarca.toLowerCase() !== 'não lembro') {
            const chave = nomeMarca.toLowerCase()
            const m = ((g.marcas ??= {})[chave] ??= { nome: nomeMarca, n: 0 }); m.n++
          }
        }
        if (i.comprou === false) g.naoComprou++
        if (i.querComprar === true) g.querComprar++
        // "Esperava mais": o que não agradou entra no começo do comentário
        const motivos = Array.isArray(i.esperava) ? i.esperava.map((m) => ESPERAVA[m]).filter(Boolean) : []
        const partes = [motivos.length ? `Esperava mais: ${motivos.join(', ')}.` : '', typeof i.esperavaTexto === 'string' ? i.esperavaTexto.trim() : '', typeof i.comentario === 'string' ? i.comentario.trim() : '']
        const texto = partes.filter(Boolean).join(' ').slice(0, 600)
        if ((texto || i.resultado === 'esperava-mais') && imperio.comentarios.length < 15)
          imperio.comentarios.push({ unidade: un, nota: i.atendimento ?? null, resultado: i.resultado ?? null, texto, dia: c.criado_em.slice(0, 10) })
      }
      for (const g of Object.values(imperio.porUnidade)) {
        g.notaMedia = g.notas ? Math.round((g.soma / g.notas) * 10) / 10 : null; delete g.soma; delete g.notas
        g.outrasMarcas = Object.values(g.marcas ?? {}).sort((a, b) => b.n - a.n).slice(0, 8); delete g.marcas
      }
      imperio.notaMedia = notas ? Math.round((somaNotas / notas) * 10) / 10 : null
      return resposta(res, 200, {
        cobranca: { ligada: cobrancaLigada, desde: cobrancaDesde(), webhook: !!env.KIWIFY_TOKEN, produtos: produtosKiwify.length },
        contas: conta, porSituacao, porPlano, receitaMensal, eventos, imperio,
        avisos: { aparelhos: q('SELECT COUNT(DISTINCT usuario_id) AS n FROM push_inscricoes').get().n, ultimos7: avisos7 },
      })
    }
    if (rota === '/painel/cliente' && m === 'GET') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const em = String(new URL(req.url, 'http://x').searchParams.get('email') ?? '').trim().toLowerCase()
      if (!em.includes('@')) throw ruim('Digite o e-mail completo da cliente.')
      const c = q('SELECT id, nome, email, criado_em FROM usuarios WHERE email = ?').get(em)
      const ultimoUso = c ? q('SELECT MAX(dia) AS d FROM uso_ativos WHERE chave = ?').get(chaveUso(c.id)).d : null
      return resposta(res, 200, c
        ? { conta: true, nome: c.nome, criadoEm: c.criado_em.slice(0, 10), ultimoUso, aparelhosComAvisos: q('SELECT COUNT(*) AS n FROM push_inscricoes WHERE usuario_id = ?').get(c.id).n, acesso: acessoDaConta(db, c, { cobrancaDesde: cobrancaDesde(), equipe: ehAdmin(c), demo: ehDemo(c.email), hoje: hoje() }) }
        : { conta: false, assinatura: acessoDe(db, em, hoje()) })
    }
    if (rota === '/painel/acesso' && m === 'POST') {
      if (!ehAdmin(u)) throw new Erro(404, 'Não encontrado.')
      const b = await lerCorpo(req)
      const em = email(b.email)
      const dias = Number(b.dias)
      if (!Number.isInteger(dias) || dias < 1 || dias > 400) throw ruim('Escolha de 1 a 400 dias.')
      const ate = new Date(Date.parse(hoje() + 'T12:00:00Z') + dias * 86_400_000).toISOString().slice(0, 10)
      q(`INSERT INTO assinaturas (email, situacao, plano, valida_ate, atualizado_em) VALUES (?, 'ativa', 'Cortesia', ?, ?)
        ON CONFLICT(email) DO UPDATE SET situacao = 'ativa', plano = 'Cortesia', valida_ate = excluded.valida_ate, atualizado_em = excluded.atualizado_em`).run(em, ate, agora())
      q('INSERT INTO kiwify_eventos (pedido_id, tipo, email, aplicado, recebido_em) VALUES (NULL, ?, ?, 1, ?)').run(`cortesia (${u.email})`, em, agora())
      return resposta(res, 200, { ok: true, validaAte: ate })
    }

    if (rota === '/perfil' && m === 'PUT') {
      const b = await lerCorpo(req)
      q('UPDATE usuarios SET nome = ?, aniversario = ?, consentimento_marketing = ? WHERE id = ?').run(nome(b.nome), aniversario(b.aniversario), b.marketing === true ? 1 : 0, u.id)
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/onboarding' && m === 'PUT') {
      const b = await lerCorpo(req)
      const o = objeto(b.onboarding, 'Respostas', 20_000)
      if (!o) throw ruim('Respostas inválidas.')
      q('UPDATE usuarios SET onboarding = ? WHERE id = ?').run(JSON.stringify(o), u.id)
      return resposta(res, 200, { ok: true })
    }
    if (u.email === EMAIL_VITRINE && ((rota === '/senha' && m === 'PUT') || (rota === '/conta' && m === 'DELETE')))
      throw new Erro(403, 'Esta é a conta de demonstração: a senha e a exclusão ficam bloqueadas. Crie sua própria conta para testar.')
    if (rota === '/senha' && m === 'PUT') {
      limiteLogin.bate(`senha:${u.id}`)
      const b = await lerCorpo(req)
      if (!(await conferirSenha(String(b.atual ?? ''), u.senha_hash))) throw new Erro(401, 'A senha atual está incorreta.')
      q('UPDATE usuarios SET senha_hash = ? WHERE id = ?').run(await gerarHash(senha(b.nova)), u.id)
      // as outras sessões caem; esta continua
      const token = cookies(req)[COOKIE]
      q('DELETE FROM sessoes WHERE usuario_id = ? AND token_hash <> ?').run(u.id, hash(token))
      return resposta(res, 200, { ok: true })
    }

    if (rota === '/exportar' && m === 'GET') {
      const { id, email: em, ...resto } = clienteDoApp(u)
      return resposta(res, 200, {
        exportadoEm: agora(), conta: { id, email: em }, cliente: resto,
        cronograma: q('SELECT perfil, feitos, inicio, atualizado_em FROM cronogramas WHERE usuario_id = ?').get(u.id) ?? null,
        diario: q('SELECT dia, frizz, brilho, maciez, atualizado_em FROM diario WHERE usuario_id = ? ORDER BY dia').all(u.id),
        assistente: q('SELECT pergunta, resposta, criado_em FROM assistente WHERE usuario_id = ? ORDER BY criado_em').all(u.id),
        lembretes: lerPreferencias(db, u.id),
        aparelhosComAvisos: q('SELECT COUNT(*) AS n FROM push_inscricoes WHERE usuario_id = ?').get(u.id).n,
        entradaPor: q('SELECT provedor, criado_em FROM provedores WHERE usuario_id = ?').all(u.id),
      })
    }
    if (rota === '/conta' && m === 'DELETE') {
      apagarConta(u.id)
      fecharCookie(res, req)
      return resposta(res, 200, { ok: true })
    }

    if (rota === '/notificacoes/lidas' && m === 'POST') {
      q('UPDATE notificacoes SET lida = 1 WHERE usuario_id = ?').run(u.id)
      return resposta(res, 200, { ok: true })
    }
    let r = /^\/notificacoes\/([\w-]{1,64})\/lida$/.exec(rota)
    if (r && m === 'POST') {
      q('UPDATE notificacoes SET lida = 1 WHERE id = ? AND usuario_id = ?').run(r[1], u.id)
      return resposta(res, 200, { ok: true })
    }

    if (rota === '/push/chave' && m === 'GET') return resposta(res, 200, { chave: vapid.publica })
    if (rota === '/push/inscricao' && m === 'POST') {
      limitePush.bate(u.id)
      const i = validarInscricao((await lerCorpo(req)).inscricao)
      if (!i) throw ruim('Não foi possível ativar os avisos neste aparelho.')
      guardarInscricao(db, u.id, i, agora())
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/push/inscricao' && m === 'DELETE') {
      const endpoint = String((await lerCorpo(req)).endpoint ?? '')
      q('DELETE FROM push_inscricoes WHERE endpoint = ? AND usuario_id = ?').run(endpoint, u.id)
      return resposta(res, 200, { ok: true })
    }
    if (rota === '/avisos' && m === 'GET') {
      return resposta(res, 200, { preferencias: lerPreferencias(db, u.id), aparelhos: q('SELECT COUNT(*) AS n FROM push_inscricoes WHERE usuario_id = ?').get(u.id).n })
    }
    if (rota === '/avisos' && m === 'PUT') {
      const mud = validarPreferencias((await lerCorpo(req)).preferencias)
      if (!mud) throw ruim('Preferências de avisos inválidas.')
      return resposta(res, 200, { preferencias: guardarPreferencias(db, u.id, mud, agora()) })
    }
    if (rota === '/avisos/teste' && m === 'POST') {
      limitePush.bate(`teste:${u.id}`)
      if (demoRapida) throw new Erro(403, 'Na demonstração rápida os avisos no celular ficam desligados. Crie sua conta para receber.')
      const n = await enviarParaAparelhos(db, empurrar, u.id, conteudoDoAviso('teste'))
      return resposta(res, 200, { enviados: n })
    }
    if (rota === '/lembretes' && m === 'PUT') {
      const b = await lerCorpo(req)
      const agenda = validarAgenda(b.agenda)
      const prefs = lerPreferencias(db, u.id)
      const hora = b.hora === undefined ? prefs.horaCronograma ?? HORA_PADRAO : Number(b.hora)
      if (!agenda || !Number.isInteger(hora) || hora < 6 || hora > 20) throw ruim('Lembretes inválidos.')
      guardarLembretes(db, u.id, { ativo: b.ativo !== false && prefs.cronograma, hora, agenda }, agora())
      return resposta(res, 200, { ok: true, aparelhos: q('SELECT COUNT(*) AS n FROM push_inscricoes WHERE usuario_id = ?').get(u.id).n })
    }

    if (rota === '/cronograma' && m === 'GET') {
      const c = q('SELECT perfil, feitos, inicio, atualizado_em FROM cronogramas WHERE usuario_id = ?').get(u.id)
      return resposta(res, 200, c ? { perfil: c.perfil ? JSON.parse(c.perfil) : null, feitos: JSON.parse(c.feitos), inicio: c.inicio, atualizado_em: c.atualizado_em } : null)
    }
    if (rota === '/cronograma' && m === 'PUT') {
      const b = await lerCorpo(req)
      const perfil = objeto(b.perfil, 'Cronograma')
      if (!Array.isArray(b.feitos) || b.feitos.length > 2000 || b.feitos.some((x) => typeof x !== 'string' || !DATA.test(x))) throw ruim('Cronograma inválido.')
      const t = agora()
      q('INSERT INTO cronogramas (usuario_id, perfil, feitos, inicio, atualizado_em) VALUES (?,?,?,?,?) ON CONFLICT(usuario_id) DO UPDATE SET perfil = excluded.perfil, feitos = excluded.feitos, inicio = excluded.inicio, atualizado_em = excluded.atualizado_em')
        .run(u.id, perfil ? JSON.stringify(perfil) : null, JSON.stringify(b.feitos), perfil && DATA.test(String(perfil.inicio)) ? perfil.inicio : null, t)
      contar('cronograma')
      return resposta(res, 200, { atualizado_em: t })
    }

    if (rota === '/diario' && m === 'GET')
      return resposta(res, 200, q('SELECT dia, frizz, brilho, maciez, atualizado_em FROM diario WHERE usuario_id = ? ORDER BY dia LIMIT 5000').all(u.id))
    if (rota === '/diario' && m === 'PUT') {
      const b = await lerCorpo(req)
      if (!Array.isArray(b.dias) || b.dias.length > 400) throw ruim('Diário inválido.')
      const t = agora(), out = {}
      const nota = (x) => { if (!Number.isInteger(x) || x < 1 || x > 5) throw ruim('As notas vão de 1 a 5.'); return x }
      const ins = q('INSERT INTO diario (usuario_id, dia, frizz, brilho, maciez, atualizado_em) VALUES (?,?,?,?,?,?) ON CONFLICT(usuario_id, dia) DO UPDATE SET frizz = excluded.frizz, brilho = excluded.brilho, maciez = excluded.maciez, atualizado_em = excluded.atualizado_em')
      for (const d of b.dias) {
        if (!DATA.test(String(d?.data))) throw ruim('Data inválida no diário.')
        ins.run(u.id, d.data, nota(d.frizz), nota(d.brilho), nota(d.maciez), t)
        out[d.data] = t
      }
      contar('diario')
      return resposta(res, 200, out)
    }

    if (rota === '/fotos' && m === 'POST') {
      const b = await lerCorpo(req, LIMITE_FOTO)
      if (b.tipo !== 'evolucao' && b.tipo !== 'diagnostico') throw ruim('Tipo de foto inválido.')
      if (q('SELECT COUNT(*) AS n FROM fotos WHERE usuario_id = ?').get(u.id).n >= 500) throw ruim('Limite de fotos atingido.')
      const fotoId = guardarFoto(u.id, b.tipo, b.imagem)
      contar('foto')
      return resposta(res, 201, { id: fotoId })
    }
    r = /^\/fotos\/([0-9a-f-]{36})$/i.exec(rota)
    if (r && m === 'GET') {
      const f = q('SELECT * FROM fotos WHERE id = ? AND usuario_id = ?').get(r[1], u.id)
      if (!f) throw new Erro(404, 'Foto não encontrada.')
      const arq = path.join(dataDir, 'fotos', u.id, f.arquivo)
      if (!fs.existsSync(arq)) throw new Erro(404, 'Foto não encontrada.')
      res.writeHead(200, { 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=3600', 'Content-Length': fs.statSync(arq).size })
      return void fs.createReadStream(arq).pipe(res)
    }
    if (r && m === 'DELETE') { apagarFoto(u.id, r[1]); return resposta(res, 200, { ok: true }) }

    if (rota === '/diagnosticos' && m === 'POST') {
      const b = await lerCorpo(req, LIMITE_FOTO)
      const resultado = objeto(b.resultado, 'Diagnóstico')
      if (!resultado) throw ruim('Diagnóstico inválido.')
      const respostas = objeto(b.respostas, 'Respostas', 20_000)
      const id = UUID.test(String(b.id ?? '')) ? String(b.id).toLowerCase() : crypto.randomUUID()
      if (q('SELECT 1 FROM diagnosticos WHERE id = ? AND usuario_id = ?').get(id, u.id)) return resposta(res, 200, { id, duplicado: true })
      if (q('SELECT 1 FROM diagnosticos WHERE id = ?').get(id)) throw ruim('Diagnóstico inválido.')
      const fotoId = b.foto ? guardarFoto(u.id, 'diagnostico', b.foto) : null
      q('INSERT INTO diagnosticos (id, usuario_id, respostas, resultado, foto_id, criado_em) VALUES (?,?,?,?,?,?)').run(id, u.id, respostas ? JSON.stringify(respostas) : null, JSON.stringify(resultado), fotoId, agora())
      contar('diagnostico')
      return resposta(res, 201, { id })
    }

    throw new Erro(404, 'Rota não encontrada.')
  }

  /* ---------- app Android (Google Play): o app abre o site em tela cheia, sem a barra do navegador ---------- */
  // ANDROID_SHA256: impressões SHA-256 da chave de assinatura (Play Console → Integridade do app), separadas por vírgula
  const pacoteAndroid = env.ANDROID_PACKAGE || 'br.com.imperioprogressivas.meuliso'
  const impressoes = String(env.ANDROID_SHA256 || '').split(',').map((x) => x.trim().toUpperCase()).filter((x) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x))
  function assetlinks(res) {
    if (!impressoes.length) throw new Erro(404, 'Não encontrado.')
    resposta(res, 200, [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: pacoteAndroid, sha256_cert_fingerprints: impressoes } }],
      { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' })
  }

  /* ---------- arquivos do app ---------- */
  const gz = new Map()
  function estatico(req, res, caminho) {
    let rel
    try { rel = decodeURIComponent(caminho) } catch { throw new Erro(400, 'Pedido inválido.') }
    if (rel.includes('\0')) throw new Erro(400, 'Pedido inválido.')
    // endereços limpos para as lojas (política de privacidade, termos e exclusão de conta)
    if (ATALHOS_PUBLICOS.has(rel.replace(/\/$/, ''))) { res.writeHead(302, { ...SEGURANCA, Location: `/#${rel.replace(/\/$/, '')}` }); return void res.end() }
    let arq = path.join(dist, path.normalize('/' + rel))
    if (arq !== dist && !arq.startsWith(dist + path.sep)) throw new Erro(403, 'Acesso negado.')
    if (!fs.existsSync(arq) || fs.statSync(arq).isDirectory()) {
      if (path.extname(rel)) throw new Erro(404, 'Não encontrado.')
      arq = path.join(dist, 'index.html') // rotas do app (hash) e atalhos
    }
    const ext = path.extname(arq).toLowerCase()
    const sem = arq.endsWith('index.html') || arq.endsWith('sw.js') || arq.endsWith('.webmanifest')
    const cabecalho = { ...SEGURANCA, 'Content-Type': TIPOS[ext] ?? 'application/octet-stream', 'Cache-Control': sem ? 'no-cache' : rel.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400' }
    const aceitaGzip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '') && COMPRIMIVEL.has(ext)
    if (aceitaGzip) {
      const chave = arq + fs.statSync(arq).mtimeMs
      if (!gz.has(chave)) gz.set(chave, zlib.gzipSync(fs.readFileSync(arq)))
      const corpo = gz.get(chave)
      res.writeHead(200, { ...cabecalho, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', 'Content-Length': corpo.length })
      return void res.end(req.method === 'HEAD' ? undefined : corpo)
    }
    res.writeHead(200, { ...cabecalho, 'Content-Length': fs.statSync(arq).size })
    if (req.method === 'HEAD') return void res.end()
    fs.createReadStream(arq).pipe(res)
  }

  const servidor = http.createServer(async (req, res) => {
    for (const [k, v] of Object.entries(SEGURANCA)) res.setHeader(k, v)
    try {
      const { pathname } = new URL(req.url, 'http://x')
      if (pathname.startsWith('/api/')) return await api(req, res, pathname.slice(4).replace(/\/+$/, '') || '/')
      if (pathname === '/.well-known/assetlinks.json') return assetlinks(res)
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new Erro(405, 'Método não permitido.')
      estatico(req, res, pathname)
    } catch (e) {
      if (res.headersSent) return void res.destroy()
      if (e instanceof Erro) return resposta(res, e.status, { erro: e.message })
      console.error(e)
      resposta(res, 500, { erro: 'Algo deu errado do nosso lado. Tente de novo em instantes.' })
    }
  })
  servidor.on('close', () => { timers.forEach(clearInterval); db.close() })
  return servidor
}
