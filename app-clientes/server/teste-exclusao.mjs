/** Teste da exclusão de conta pela página pública (pedido por e-mail). Rodar: node server/teste-exclusao.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-exclusao-'))
const dist = path.join(tmp, 'dist'), dataDir = path.join(tmp, 'dados')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const caixa = []
const env = { SMTP_HOST: '127.0.0.1', SMTP_PORT: '2525', SMTP_USUARIO: 'nao-responda@meuliso.teste', SMTP_SENHA: 'x', APP_URL: 'https://app.meuliso.teste/' }
const servidor = criarServidor({ dataDir, dist, env, enviar: async (_smtp, msg) => { caixa.push(msg) } })
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}`
function aparelho() {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(BASE + rota, { method: metodo, headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)
const espera = () => new Promise((r) => setTimeout(r, 50))

try {
  const ana = aparelho(), anonimo = aparelho()
  await ana('POST', '/api/cadastro', { email: 'ana@exemplo.com', senha: 'senha-forte-1', nome: 'Ana Lima', aceite: true })
  await ana('PUT', '/api/diario', { dias: [{ data: '2027-01-12', frizz: 2, brilho: 4, maciez: 4 }] })

  /* exportar traz tudo */
  const exp = (await ana('GET', '/api/exportar')).corpo
  assert.equal(exp.conta.email, 'ana@exemplo.com'); assert.equal(exp.diario.length, 1); assert.ok(exp.lembretes); assert.ok(Array.isArray(exp.entradaPor))
  ok('cópia dos dados traz conta, diário, lembretes e formas de entrar')

  /* pedido: mesma resposta com ou sem conta */
  assert.equal((await anonimo('POST', '/api/conta/exclusao/pedir', { email: 'ninguem@exemplo.com' })).status, 200)
  await espera(); assert.equal(caixa.length, 0)
  assert.equal((await anonimo('POST', '/api/conta/exclusao/pedir', { email: 'ANA@exemplo.com' })).status, 200)
  await espera(); assert.equal(caixa.length, 1)
  const link = /https:\/\/app\.meuliso\.teste\/#\/excluir-conta\?t=([\w-]+)/.exec(caixa[0].texto)
  assert.ok(link, 'link no e-mail'); assert.match(caixa[0].assunto, /exclus/i)
  ok('pedido pela página pública manda o link só para quem tem conta, sem revelar quem tem')

  /* link inválido não apaga nada */
  assert.equal((await anonimo('POST', '/api/conta/exclusao/confirmar', { token: 'x'.repeat(43) })).status, 400)
  assert.equal((await ana('GET', '/api/eu')).status, 200)
  ok('link inválido é recusado e a conta continua')

  /* confirmar apaga e derruba a sessão aberta */
  assert.equal((await anonimo('POST', '/api/conta/exclusao/confirmar', { token: link[1] })).status, 200)
  assert.equal((await ana('GET', '/api/eu')).status, 401)
  const db = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM usuarios WHERE email <> 'demo@meuliso.app'").get().n, 0) // a conta de vitrine fica
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM diario WHERE usuario_id IN (SELECT id FROM usuarios WHERE email <> 'demo@meuliso.app')").get().n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM exclusoes').get().n, 0)
  db.close()
  assert.equal((await anonimo('POST', '/api/conta/exclusao/confirmar', { token: link[1] })).status, 400)
  ok('confirmar pelo link apaga a conta e tudo dela, derruba a sessão aberta e o link não vale de novo')
  for (const atalho of ['/excluir-conta', '/privacidade', '/termos']) {
    const r = await fetch(BASE + atalho, { redirect: 'manual' })
    assert.equal(r.status, 302); assert.equal(r.headers.get('location'), `/#${atalho}`)
  }
  ok('endereços limpos para as lojas: /excluir-conta, /privacidade e /termos')
  console.log(`\nExclusão: ${n} grupos passaram.`)
} finally {
  servidor.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
