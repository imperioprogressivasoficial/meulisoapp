/**
 * Acesso ao app e rotina de avisos da conta.
 *
 * Acesso: toda conta nova tem o primeiro mês grátis (DIAS_GRATIS). Depois, vale a assinatura da Kiwify
 * (kiwify.mjs). A cobrança só liga com o webhook configurado (KIWIFY_TOKEN) e pode ser desligada com
 * COBRANCA=0: sem isso, ninguém fica bloqueado. Contas que já existiam ganham a semana a partir do dia em
 * que a cobrança ligou. Equipe (ADMIN_EMAILS) e demonstrações nunca são bloqueadas.
 *
 * Rotina (roda a cada 5 minutos, junto com os lembretes): avisa no celular e na caixa de notificações do app
 * quando o mês grátis está acabando, quando acabou, quando o pagamento ficou pendente e quando a cliente
 * some por alguns dias. Nada depois das 21h, cada aviso com o seu intervalo mínimo.
 */
import crypto from 'node:crypto'
import { acessoDe } from './kiwify.mjs'
import { relogioSalvador } from './lembretes.mjs'
import { enviarParaAparelhos, lerPreferencias } from './avisos.mjs'

export const DIAS_GRATIS = 30
/** Clientes da Império Progressivas (link ou QR Code da unidade) ganham 60 dias. */
export const DIAS_IMPERIO = 60
export const UNIDADES_IMPERIO = ['norte', 'sumare', 'feira']
export const diasGratisDe = (u) => (u?.origem === 'imperio' ? DIAS_IMPERIO : DIAS_GRATIS)
export const ESQUEMA_CONTA = `
CREATE TABLE IF NOT EXISTS config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
`

const somaDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)
const diasEntre = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86_400_000)
/** Dia em Salvador de um instante ISO (criado_em é guardado em UTC). */
const diaLocal = (iso) => new Date(Date.parse(iso) - 3 * 3_600_000).toISOString().slice(0, 10)

/** Liga a cobrança (uma vez) e devolve desde quando ela vale; null quando está desligada. */
export function prepararCobranca(db, env, hoje) {
  const ligada = !!env.KIWIFY_TOKEN && env.COBRANCA !== '0'
  if (!ligada) return null
  db.prepare('INSERT OR IGNORE INTO config (chave, valor) VALUES (?, ?)').run('cobranca_desde', hoje)
  return db.prepare("SELECT valor FROM config WHERE chave = 'cobranca_desde'").get().valor
}

/** Último dia do período grátis da conta. */
export function fimDoGratis(criadoEm, cobrancaDesde, dias = DIAS_GRATIS) {
  const criada = diaLocal(criadoEm)
  const inicio = cobrancaDesde && cobrancaDesde > criada ? cobrancaDesde : criada
  return somaDias(inicio, dias - 1)
}

/**
 * O que o app precisa saber para liberar ou não as telas.
 * motivo: aberto (cobrança desligada) | equipe | demo | assinatura | gratis | bloqueado
 */
export function acessoDaConta(db, u, { cobrancaDesde, equipe = false, demo = false, hoje }) {
  const assinatura = acessoDe(db, u.email, hoje)
  const base = { assinatura, cobranca: !!cobrancaDesde }
  if (!cobrancaDesde) return { ...base, liberado: true, motivo: 'aberto' }
  if (equipe) return { ...base, liberado: true, motivo: 'equipe' }
  if (demo) return { ...base, liberado: true, motivo: 'demo' }
  if (assinatura.ativo) return { ...base, liberado: true, motivo: 'assinatura' }
  // usada pelo app das lojas: lá o app é grátis e nenhuma conta fica bloqueada
  if (u.loja) return { ...base, liberado: true, motivo: 'loja' }
  const diasGratis = diasGratisDe(u)
  const gratisAte = fimDoGratis(u.criado_em, cobrancaDesde, diasGratis)
  if (hoje <= gratisAte) return { ...base, liberado: true, motivo: 'gratis', gratisAte, diasGratis, diasRestantes: diasEntre(hoje, gratisAte) + 1 }
  return { ...base, liberado: false, motivo: 'bloqueado', gratisAte, diasGratis }
}

/* ---------- rotina de avisos da conta ---------- */
export const TEXTOS_CONTA = {
  'gratis-amanha': { titulo: 'Seu período grátis termina amanhã', texto: 'Seu cronograma, diário e fotos continuam guardados. Veja como seguir com a rotina.', rota: '/assinatura', tag: 'conta' },
  'gratis-fim': { titulo: 'Sua rotina está esperando por você', texto: 'O período grátis terminou. Tudo o que você registrou continua guardado na sua conta.', rota: '/assinatura', tag: 'conta' },
  'pagamento-pendente': { titulo: 'Pagamento pendente', texto: 'Não recebemos a confirmação do pagamento da sua assinatura. Seu acesso continua por enquanto.', rota: '/assinatura', tag: 'conta' },
  'sentimos-falta': { titulo: 'Seu cabelo sentiu sua falta', texto: 'Faz alguns dias. Um minuto no diário já ajuda a ver a evolução.', rota: '/diario', tag: 'retorno' },
  'parou-cronograma': { titulo: 'Seu cronograma ficou parado', texto: 'Duas etapas passaram sem marcar. Abra o app: ele reorganiza o ciclo a partir de hoje, sem perder a fase do seu fio.', rota: '/cuidados', tag: 'cronograma' },
  'assinatura-ativa': { titulo: 'Assinatura confirmada', texto: 'Obrigada por assinar o Meu Liso. Sua rotina completa está liberada.', rota: '/inicio', tag: 'conta' },
}
/** Intervalo mínimo entre dois avisos do mesmo tipo, em dias (Infinity = uma vez só). */
const INTERVALO = { 'gratis-amanha': Infinity, 'gratis-fim': Infinity, 'pagamento-pendente': 3, 'sentimos-falta': 7, 'parou-cronograma': 5 }
const HORA = { 'gratis-amanha': 10, 'gratis-fim': 10, 'pagamento-pendente': 10, 'sentimos-falta': 18, 'parou-cronograma': 11 }

/**
 * Parou o cronograma? Olha a agenda que o app mandou (sessões ainda não feitas) e o que foi marcado:
 * as 2 últimas sessões que já passaram ficaram sem fazer e nada foi marcado depois delas.
 * Mesma regra do app (paradaNoCiclo em src/data/cronograma.ts).
 */
export function paradaDaConta(db, usuarioId, dia) {
  const l = db.prepare('SELECT l.agenda, c.feitos FROM lembretes l LEFT JOIN cronogramas c ON c.usuario_id = l.usuario_id WHERE l.usuario_id = ?').get(usuarioId)
  if (!l) return null
  let agenda, feitos
  try { agenda = JSON.parse(l.agenda); feitos = JSON.parse(l.feitos ?? '[]') } catch { return null }
  if (!Array.isArray(agenda) || !Array.isArray(feitos)) return null
  const passadas = agenda.map((x) => x?.data).filter((d) => typeof d === 'string' && d < dia).sort()
  let perdidas = 0
  for (let i = passadas.length - 1; i >= 0 && !feitos.includes(passadas[i]); i--) perdidas++
  if (perdidas < 2) return null
  const desde = passadas[passadas.length - perdidas]
  if (feitos.some((d) => d >= desde)) return null
  return { desde, perdidas, ultimoFeito: [...feitos].sort().pop() ?? null }
}

/** Põe o aviso na caixa de notificações do app e manda para os aparelhos com avisos ativos. */
export async function avisarConta(db, enviar, usuarioId, tipo, quando = new Date().toISOString()) {
  const t = TEXTOS_CONTA[tipo]
  db.prepare('INSERT INTO notificacoes (id, usuario_id, titulo, texto, rota, chave, criado_em) VALUES (?,?,?,?,?,?,?)')
    .run(crypto.randomUUID(), usuarioId, t.titulo, t.texto, t.rota, `conta:${tipo}:${quando.slice(0, 10)}`, quando)
  return enviarParaAparelhos(db, enviar, usuarioId, t)
}

/**
 * Uma rodada da rotina. `usouDesde(usuarioId, dia)` diz se a conta abriu o app desde aquele dia
 * (a contagem de uso não guarda o id da cliente, por isso vem de fora). Devolve quantos avisos foram criados.
 */
export async function rodarRotinaConta(db, enviar, { cobrancaDesde, ehEquipe, usouDesde, ms = Date.now() }) {
  const { dia, hora } = relogioSalvador(ms)
  if (hora >= 21) return 0
  const quando = new Date(ms).toISOString()
  const ultimo = db.prepare('SELECT MAX(dia) AS d FROM avisos_enviados WHERE usuario_id = ? AND tipo = ?')
  const marcar = db.prepare('INSERT OR IGNORE INTO avisos_enviados (usuario_id, tipo, dia) VALUES (?,?,?)')
  const pode = (u, tipo) => {
    if (hora < HORA[tipo]) return false
    const d = ultimo.get(u, tipo)?.d
    return !d || (INTERVALO[tipo] !== Infinity && diasEntre(d, dia) >= INTERVALO[tipo])
  }
  let n = 0
  const contas = db.prepare("SELECT id, email, criado_em, origem, loja FROM usuarios WHERE email NOT LIKE '%@demo.meuliso.invalid' AND email <> 'demo@meuliso.app'").all()
  for (const u of contas) {
    if (ehEquipe(u)) continue
    const devidos = []
    const acesso = acessoDaConta(db, u, { cobrancaDesde, hoje: dia })
    if (acesso.motivo === 'gratis' && acesso.diasRestantes === 2) devidos.push('gratis-amanha') // amanhã é o último dia grátis
    if (acesso.motivo === 'bloqueado') devidos.push('gratis-fim')
    if (acesso.assinatura.situacao === 'atrasada' && acesso.assinatura.ativo) devidos.push('pagamento-pendente')
    // sumiu: conta com 3 dias ou mais, acesso liberado, não abriu o app nos últimos 3 dias (respeita o liga/desliga do diário)
    // parou o cronograma: avisa e o app reorganiza quando ela abrir (respeita o liga/desliga do cronograma)
    const parou = acesso.liberado && lerPreferencias(db, u.id).cronograma && paradaDaConta(db, u.id, dia)
    if (parou) devidos.push('parou-cronograma')
    else if (acesso.liberado && diasEntre(diaLocal(u.criado_em), dia) >= 3 && lerPreferencias(db, u.id).diario && !usouDesde(u.id, somaDias(dia, -2))) devidos.push('sentimos-falta')
    for (const tipo of devidos) {
      if (!pode(u.id, tipo)) continue
      marcar.run(u.id, tipo, dia)
      await avisarConta(db, enviar, u.id, tipo, quando)
      n++
    }
  }
  return n
}
