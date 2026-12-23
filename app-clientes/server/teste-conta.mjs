/** Semana grátis, bloqueio, rotina de avisos da conta e painel de assinaturas. Rodar: node server/teste-conta.mjs */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { criarServidor } from './app.mjs'
import { abrirBanco } from './banco.mjs'
import { ESQUEMA_KIWIFY } from './kiwify.mjs'
import { ESQUEMA_CONTA, acessoDaConta, fimDoGratis, paradaDaConta, rodarRotinaConta } from './conta.mjs'
import { guardarLembretes } from './lembretes.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-conta-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const TOKEN = 'token-teste'
const enviados = []
const enviarPush = async (insc, conteudo) => { enviados.push({ insc, conteudo }); return 'ok' }

async function subir(env, nome) {
  const dataDir = path.join(tmp, nome)
  const s = criarServidor({ dataDir, dist, env, enviarPush })
  await new Promise((r) => s.listen(0, '127.0.0.1', r))
  return { s, dataDir, base: `http://127.0.0.1:${s.address().port}` }
}
function aparelho(base) {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(base + rota, { method: metodo, headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}
async function cadastrar(base, email) {
  const a = aparelho(base)
  const r = await a('POST', '/api/cadastro', { email, senha: 'SenhaBoa#2026', nome: 'Cliente Teste', aceite: true })
  assert.equal(r.status, 201, JSON.stringify(r.corpo))
  return a
}
const diaHa = (n) => new Date(Date.now() - 3 * 3_600_000 - n * 86_400_000).toISOString().slice(0, 10)
const hoje = diaHa(0)
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)
const servidores = []

try {
  /* ---------- cobrança desligada: ninguém é bloqueado ---------- */
  {
    const sv = await subir({}, 'sem-cobranca'); servidores.push(sv.s)
    const a = await cadastrar(sv.base, 'livre@exemplo.com')
    const eu = (await a('GET', '/api/eu')).corpo
    assert.equal(eu.acesso.liberado, true); assert.equal(eu.acesso.motivo, 'aberto'); assert.equal(eu.acesso.cobranca, false)
    ok('sem o webhook da Kiwify configurado, a cobrança fica desligada e tudo segue liberado')
  }

  /* ---------- cobrança ligada ---------- */
  const sv = await subir({ KIWIFY_TOKEN: TOKEN, ADMIN_EMAILS: 'equipe@exemplo.com' }, 'com-cobranca'); servidores.push(sv.s)
  const banco = new DatabaseSync(path.join(sv.dataDir, 'meuliso.db'))
  const maria = await cadastrar(sv.base, 'maria@exemplo.com')
  let ac = (await maria('GET', '/api/eu')).corpo.acesso
  assert.equal(ac.motivo, 'gratis'); assert.equal(ac.diasRestantes, 7); assert.equal(ac.liberado, true)
  ok('conta nova começa com 7 dias grátis')

  banco.prepare('UPDATE usuarios SET criado_em = ? WHERE email = ?').run(`${diaHa(6)}T15:00:00.000Z`, 'maria@exemplo.com')
  banco.prepare("UPDATE config SET valor = ? WHERE chave = 'cobranca_desde'").run(diaHa(30))
  ac = (await maria('GET', '/api/eu')).corpo.acesso
  assert.equal(ac.diasRestantes, 1)
  banco.prepare('UPDATE usuarios SET criado_em = ? WHERE email = ?').run(`${diaHa(7)}T15:00:00.000Z`, 'maria@exemplo.com')
  ac = (await maria('GET', '/api/eu')).corpo.acesso
  assert.equal(ac.liberado, false); assert.equal(ac.motivo, 'bloqueado')
  assert.equal((await maria('POST', '/api/assistente', { pergunta: 'oi' })).status, 402)
  ok('no 8º dia sem assinatura o acesso fecha (e a assistente responde que é da assinatura)')

  const sig = (t) => crypto.createHmac('sha1', TOKEN).update(t).digest('hex')
  const compra = JSON.stringify({ order_id: 'p1', order_status: 'paid', webhook_event_type: 'order_approved', Customer: { email: 'maria@exemplo.com' }, Product: { product_id: 'x' }, Subscription: { next_payment: `${diaHa(-30)} 10:00:00`, plan: { name: 'Mensal' } } })
  await maria('POST', '/api/push/inscricao', { inscricao: { endpoint: 'https://fcm.googleapis.com/fcm/send/maria', keys: { p256dh: 'B' + 'a'.repeat(86), auth: 'c'.repeat(22) } } })
  const antes = enviados.length
  assert.equal((await fetch(`${sv.base}/api/kiwify/webhook?signature=${sig(compra)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: compra })).status, 200)
  const eu = (await maria('GET', '/api/eu')).corpo
  assert.equal(eu.acesso.motivo, 'assinatura'); assert.equal(eu.acesso.liberado, true)
  assert.ok(eu.notificacoes.some((x) => x.titulo === 'Assinatura confirmada'))
  assert.equal(enviados.length, antes + 1); assert.equal(enviados.at(-1).conteudo.titulo, 'Assinatura confirmada')
  ok('a compra na Kiwify libera na hora e agradece no app e no celular')

  const antiga = await cadastrar(sv.base, 'antiga@exemplo.com')
  banco.prepare('UPDATE usuarios SET criado_em = ? WHERE email = ?').run(`${diaHa(90)}T15:00:00.000Z`, 'antiga@exemplo.com')
  banco.prepare("UPDATE config SET valor = ? WHERE chave = 'cobranca_desde'").run(diaHa(2))
  ac = (await antiga('GET', '/api/eu')).corpo.acesso
  assert.equal(ac.motivo, 'gratis'); assert.equal(ac.diasRestantes, 5)
  ok('quem já tinha conta antes da cobrança ganha a semana grátis a partir do dia em que ela ligou')

  const equipe = await cadastrar(sv.base, 'equipe@exemplo.com')
  banco.prepare('UPDATE usuarios SET criado_em = ? WHERE email = ?').run(`${diaHa(90)}T15:00:00.000Z`, 'equipe@exemplo.com')
  banco.prepare("UPDATE config SET valor = ? WHERE chave = 'cobranca_desde'").run(diaHa(60))
  assert.equal((await equipe('GET', '/api/eu')).corpo.acesso.motivo, 'equipe')
  const vitrine = aparelho(sv.base)
  await new Promise((r) => setTimeout(r, 300))
  assert.equal((await vitrine('POST', '/api/entrar', { email: 'demo@meuliso.app', senha: 'meuliso2026' })).status, 200)
  assert.equal((await vitrine('GET', '/api/eu')).corpo.acesso.liberado, true)
  ok('equipe e conta de demonstração nunca são bloqueadas')

  /* ---------- painel ---------- */
  assert.equal((await maria('GET', '/api/painel/assinaturas')).status, 404)
  const painel = (await equipe('GET', '/api/painel/assinaturas')).corpo
  assert.equal(painel.cobranca.ligada, true); assert.equal(painel.cobranca.webhook, true)
  assert.equal(painel.contas.assinantes, 1); assert.equal(painel.porPlano.Mensal, 1); assert.equal(painel.receitaMensal, 19.9)
  assert.equal(painel.contas.bloqueadas, 1, 'a antiga ficou sem semana grátis com a cobrança há 60 dias')
  assert.match(painel.eventos[0].email, /^m•••@exemplo\.com$/)
  ok('painel da equipe: contas, assinantes, receita mensal estimada e vendas (e-mail mascarado); cliente não vê')

  banco.prepare('INSERT OR REPLACE INTO cronogramas (usuario_id, perfil, feitos, inicio, atualizado_em) VALUES ((SELECT id FROM usuarios WHERE email = ?),?,?,?,?)')
    .run('maria@exemplo.com', JSON.stringify({ estado: 'danificado', lavagens: 2, inicio: diaHa(20), lembretes: true, ciclos: [] }), '[]', diaHa(20), new Date().toISOString())
  assert.equal((await maria('PUT', '/api/lembretes', { ativo: true, agenda: [{ data: diaHa(9), etapa: 'H' }, { data: diaHa(5), etapa: 'R' }, { data: diaHa(-2), etapa: 'H' }] })).status, 200)
  assert.equal((await maria('GET', '/api/painel/cronogramas')).status, 404)
  const pc = (await equipe('GET', '/api/painel/cronogramas')).corpo
  assert.equal(pc.total, 1); assert.equal(pc.fases.resgate, 1); assert.equal(pc.totalParados, 1)
  assert.equal(pc.parados[0].email, 'maria@exemplo.com'); assert.equal(pc.parados[0].perdidas, 2); assert.equal(pc.parados[0].desde, diaHa(9))
  ok('painel da equipe: clientes por fase do fio e a lista de quem parou o cronograma; cliente não vê')

  const busca = (await equipe('GET', '/api/painel/cliente?email=antiga@exemplo.com')).corpo
  assert.equal(busca.conta, true); assert.equal(busca.acesso.motivo, 'bloqueado')
  assert.equal((await equipe('POST', '/api/painel/acesso', { email: 'antiga@exemplo.com', dias: 30 })).status, 200)
  const depois = (await antiga('GET', '/api/eu')).corpo.acesso
  assert.equal(depois.motivo, 'assinatura'); assert.equal(depois.assinatura.plano, 'Cortesia')
  assert.equal((await maria('POST', '/api/painel/acesso', { email: 'maria@exemplo.com', dias: 300 })).status, 404)
  ok('a equipe busca uma cliente pelo e-mail e libera dias de cortesia (para suporte)')

  /* ---------- rotina da conta (direto no banco, com relógio controlado) ---------- */
  const dir = path.join(tmp, 'rotina')
  const db = abrirBanco(dir); db.exec(ESQUEMA_KIWIFY); db.exec(ESQUEMA_CONTA)
  const nova = (id, criado) => db.prepare("INSERT INTO usuarios (id, email, senha_hash, nome, consentimento_lgpd_em, criado_em) VALUES (?,?,'x','C',?,?)").run(id, `${id}@exemplo.com`, criado, criado)
  const ms = Date.parse(`${hoje}T13:00:00.000Z`) // 10h em Salvador
  nova('ana', `${diaHa(5)}T13:00:00.000Z`) // 6º dia: termina amanhã
  nova('bia', `${diaHa(9)}T13:00:00.000Z`) // já venceu
  nova('cris', `${diaHa(9)}T13:00:00.000Z`) // venceu mas assinou e sumiu
  db.prepare("INSERT INTO assinaturas (email, situacao, plano, valida_ate, atualizado_em) VALUES ('cris@exemplo.com','atrasada','Mensal',?,?)").run(diaHa(-2), new Date().toISOString())
  const push = []
  const env = async (i, c) => { push.push(c); return 'ok' }
  db.prepare('INSERT INTO push_inscricoes (endpoint, usuario_id, p256dh, auth, criado_em) VALUES (?,?,?,?,?)').run('https://x/ana', 'ana', 'p', 'a', new Date().toISOString())
  const opts = { cobrancaDesde: diaHa(60), ehEquipe: () => false, usouDesde: () => false }
  assert.equal(await rodarRotinaConta(db, env, { ...opts, ms: Date.parse(`${hoje}T11:00:00.000Z`) }), 0, 'antes das 10h não avisa a semana grátis')
  const criados = await rodarRotinaConta(db, env, { ...opts, ms })
  const caixa = (id) => db.prepare('SELECT titulo FROM notificacoes WHERE usuario_id = ?').all(id).map((r) => r.titulo)
  assert.deepEqual(caixa('ana'), ['Sua semana grátis termina amanhã'])
  assert.deepEqual(caixa('bia'), ['Sua rotina está esperando por você'])
  assert.deepEqual(caixa('cris'), ['Pagamento pendente'])
  assert.equal(criados, 3); assert.equal(push.length, 1, 'só a ana tem aparelho com avisos')
  assert.equal(await rodarRotinaConta(db, env, { ...opts, ms: ms + 3_600_000 }), 0)
  ok('rotina: avisa fim da semana grátis (véspera e depois) e pagamento pendente, na caixa do app e no celular, sem repetir')

  const msNoite = Date.parse(`${hoje}T21:30:00.000Z`) // 18h30 em Salvador
  assert.equal(await rodarRotinaConta(db, env, { ...opts, usouDesde: () => true, ms: msNoite }), 0)
  await rodarRotinaConta(db, env, { ...opts, ms: msNoite })
  assert.ok(caixa('ana').includes('Seu cabelo sentiu sua falta'))
  assert.ok(caixa('cris').includes('Seu cabelo sentiu sua falta'))
  assert.equal(caixa('bia').includes('Seu cabelo sentiu sua falta'), false, 'bloqueada não recebe convite para o diário')
  assert.equal(await rodarRotinaConta(db, env, { ...opts, ms: msNoite + 86_400_000 }), 0, 'falta: no máximo 1 a cada 7 dias')
  ok('rotina: quem some 3 dias recebe um convite às 18h, no máximo 1 por semana; quem usou não recebe')

  /* ---------- parou o cronograma ---------- */
  nova('duda', `${diaHa(40)}T13:00:00.000Z`)
  db.prepare("INSERT INTO assinaturas (email, situacao, plano, valida_ate, atualizado_em) VALUES ('duda@exemplo.com','ativa','Anual',?,?)").run(diaHa(-200), new Date().toISOString())
  const cron = (id, feitos) => db.prepare('INSERT OR REPLACE INTO cronogramas (usuario_id, perfil, feitos, inicio, atualizado_em) VALUES (?,?,?,?,?)').run(id, JSON.stringify({ estado: 'ressecado', lavagens: 3, inicio: diaHa(12), lembretes: true }), JSON.stringify(feitos), diaHa(12), new Date().toISOString())
  // agenda mandada pelo app há 12 dias; ela fez a primeira sessão e parou
  guardarLembretes(db, 'duda', { ativo: true, hora: 9, agenda: [12, 10, 7, 5, 2, -1].map((d) => ({ data: diaHa(d), etapa: 'H' })) }, new Date().toISOString())
  cron('duda', [diaHa(12)])
  assert.deepEqual(paradaDaConta(db, 'duda', hoje), { desde: diaHa(10), perdidas: 4, ultimoFeito: diaHa(12) })
  const msParou = Date.parse(`${hoje}T14:30:00.000Z`) // 11h30 em Salvador
  await rodarRotinaConta(db, env, { ...opts, ms: msParou })
  assert.ok(caixa('duda').includes('Seu cronograma ficou parado'))
  assert.equal(caixa('duda').includes('Seu cabelo sentiu sua falta'), false, 'um aviso de cada vez')
  assert.equal(await rodarRotinaConta(db, env, { ...opts, ms: msParou + 86_400_000 }), 0, 'parou: no máximo 1 a cada 5 dias')
  cron('duda', [diaHa(12), diaHa(2)])
  assert.equal(paradaDaConta(db, 'duda', hoje), null, 'marcou uma etapa depois: não está mais parada')
  cron('duda', [diaHa(12), diaHa(5)])
  assert.equal(paradaDaConta(db, 'duda', hoje), null, 'só 1 etapa perdida no fim não conta como parada')
  ok('rotina: quem deixa 2 etapas seguidas passarem recebe "cronograma parado" às 11h, no máximo a cada 5 dias')

  assert.equal(fimDoGratis(`${hoje}T02:00:00.000Z`, null), new Date(Date.parse(diaHa(1) + 'T12:00:00Z') + 6 * 86_400_000).toISOString().slice(0, 10))
  assert.equal(acessoDaConta(db, { email: 'x@y.com', criado_em: new Date().toISOString() }, { cobrancaDesde: null, hoje }).motivo, 'aberto')
  ok('a semana grátis conta pelo dia em Salvador (cadastro às 23h ainda é o mesmo dia)')
  db.close(); banco.close()

  console.log(`\nConta: ${n} grupos passaram.`)
} finally {
  servidores.forEach((s) => s.close())
  fs.rmSync(tmp, { recursive: true, force: true })
}
