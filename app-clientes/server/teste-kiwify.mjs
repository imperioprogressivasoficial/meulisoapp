/** Pagamento pela Kiwify: avisos assinados liberam e cortam o acesso. Rodar: node server/teste-kiwify.mjs */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'
import { TOLERANCIA_DIAS, lerEvento } from './kiwify.mjs'

const TOKEN = 'token-do-webhook-de-teste'
const PRODUTO = 'prod-meuliso-1', OUTRO = 'prod-escala-5x2'
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-kiwify-'))
const dist = path.join(tmp, 'dist'), dataDir = path.join(tmp, 'dados')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const servidor = criarServidor({ dataDir, dist, env: { KIWIFY_TOKEN: TOKEN, KIWIFY_PRODUTOS: PRODUTO } })
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}`

const dia = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
const evento = (tipo, email, extra = {}) => ({
  order_id: crypto.randomUUID(), order_status: tipo === 'order_refunded' ? 'refunded' : 'paid', webhook_event_type: tipo,
  Product: { product_id: PRODUTO, product_name: 'Meu Liso' },
  Customer: { full_name: 'Cliente Teste', email, mobile: '+5571999999999', CPF: '00000000000' },
  subscription_id: 'sub-1', Subscription: { status: 'active', next_payment: dia(30) + ' 10:00:00', plan: { name: 'Mensal', frequency: 'monthly' } },
  ...extra,
})
async function kiwify(corpo, { assinar = true, token = TOKEN } = {}) {
  const texto = JSON.stringify(corpo)
  const sig = crypto.createHmac('sha1', token).update(texto).digest('hex')
  const r = await fetch(`${BASE}/api/kiwify/webhook${assinar ? `?signature=${sig}` : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: texto })
  return r.status
}
function aparelho() {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(BASE + rota, { method: metodo, headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}
const cadastrar = async (email) => {
  const a = aparelho()
  const r = await a('POST', '/api/cadastro', { email, senha: 'SenhaBoa#2026', nome: 'Cliente', aceite: true })
  assert.equal(r.status, 201, JSON.stringify(r.corpo))
  return a
}
const acesso = async (a) => (await a('GET', '/api/eu')).corpo.assinatura
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)

try {
  const maria = await cadastrar('maria@exemplo.com')
  assert.deepEqual(await acesso(maria), { ativo: false, situacao: 'sem-assinatura' })
  ok('conta nova começa sem assinatura')

  assert.equal(await kiwify(evento('order_approved', 'maria@exemplo.com'), { assinar: false }), 401)
  assert.equal(await kiwify(evento('order_approved', 'maria@exemplo.com'), { token: 'token-errado' }), 401)
  assert.equal((await acesso(maria)).ativo, false)
  ok('aviso sem assinatura ou com token errado é recusado e não libera nada')

  assert.equal(await kiwify(evento('order_approved', 'Maria@Exemplo.com')), 200)
  let a = await acesso(maria)
  assert.equal(a.ativo, true); assert.equal(a.situacao, 'ativa'); assert.equal(a.plano, 'Mensal')
  assert.equal(a.validaAte, new Date(Date.parse(dia(30)) + TOLERANCIA_DIAS * 86_400_000).toISOString().slice(0, 10))
  ok('compra aprovada libera o acesso pelo e-mail (sem diferença de maiúsculas), até a próxima cobrança + tolerância')

  assert.equal(await kiwify(evento('subscription_late', 'maria@exemplo.com', { Subscription: { status: 'waiting_payment' } })), 200)
  a = await acesso(maria)
  assert.equal(a.situacao, 'atrasada'); assert.equal(a.ativo, true)
  assert.equal(await kiwify(evento('subscription_canceled', 'maria@exemplo.com', { Subscription: { status: 'canceled' } })), 200)
  a = await acesso(maria)
  assert.equal(a.situacao, 'cancelada'); assert.equal(a.ativo, true, 'cancelar mantém o período já pago')
  ok('atraso e cancelamento mantêm o acesso até o fim do período já pago')

  assert.equal(await kiwify(evento('order_refunded', 'maria@exemplo.com')), 200)
  a = await acesso(maria)
  assert.equal(a.situacao, 'encerrada'); assert.equal(a.ativo, false)
  assert.equal(await kiwify(evento('subscription_renewed', 'maria@exemplo.com')), 200)
  assert.equal((await acesso(maria)).ativo, true)
  ok('reembolso corta na hora; nova cobrança aprovada libera de novo')

  assert.equal(await kiwify(evento('chargeback', 'maria@exemplo.com', { order_status: 'chargedback' })), 200)
  assert.equal((await acesso(maria)).ativo, false)
  ok('chargeback corta o acesso')

  assert.equal(await kiwify(evento('order_approved', 'ana@exemplo.com', { Product: { product_id: OUTRO, product_name: 'Sua Escala 5x2' } })), 200)
  assert.equal(await kiwify(evento('pix_created', 'ana@exemplo.com', { order_status: 'waiting_payment' })), 200)
  const ana = await cadastrar('ana@exemplo.com')
  assert.equal((await acesso(ana)).ativo, false)
  ok('venda de outro produto da loja e Pix só gerado não liberam o Meu Liso')

  assert.equal(await kiwify(evento('order_approved', 'julia@exemplo.com')), 200)
  const julia = await cadastrar('julia@exemplo.com')
  assert.equal((await acesso(julia)).ativo, true)
  ok('quem compra antes de criar a conta já entra com acesso')

  const unica = lerEvento({ webhook_event_type: 'order_approved', Customer: { email: 'x@y.com' }, Product: { product_id: PRODUTO } })
  assert.equal(unica.situacao, 'ativa'); assert.equal(unica.validaAte, null)
  ok('compra única (sem assinatura) não tem data de fim')

  const exp = (await julia('GET', '/api/exportar')).corpo
  assert.equal(exp.cliente.assinatura.ativo, true)
  const banco = Buffer.concat(fs.readdirSync(dataDir).filter((f) => f.startsWith('meuliso.db')).map((f) => fs.readFileSync(path.join(dataDir, f))))
  assert.equal(banco.includes('julia@exemplo.com'), true, 'o banco lido precisa ter os dados recentes')
  assert.equal(banco.includes('00000000000'), false); assert.equal(banco.includes('5571999999999'), false)
  ok('a situação aparece em "Baixar meus dados", e CPF e telefone da Kiwify não são guardados')

  const semToken = criarServidor({ dataDir: path.join(tmp, 'd2'), dist, env: {} })
  await new Promise((r) => semToken.listen(0, '127.0.0.1', r))
  const texto = JSON.stringify(evento('order_approved', 'z@exemplo.com'))
  const r = await fetch(`http://127.0.0.1:${semToken.address().port}/api/kiwify/webhook?signature=${crypto.createHmac('sha1', '').update(texto).digest('hex')}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: texto })
  semToken.close()
  assert.equal(r.status, 401)
  ok('sem KIWIFY_TOKEN na VPS, nenhum aviso é aceito')

  console.log(`\nKiwify: ${n} grupos passaram.`)
} finally {
  servidor.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
