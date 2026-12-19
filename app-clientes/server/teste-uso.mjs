/** Teste dos números de uso: contagens sem dados pessoais e painel só para quem é admin. Rodar: node server/teste-uso.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-uso-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const servidor = criarServidor({ dataDir: path.join(tmp, 'dados'), dist, env: { ADMIN_EMAILS: ' Contato@Exemplo.com , outro@exemplo.com' } })
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}`

function aparelho() {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(BASE + rota, {
      method: metodo,
      headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)
const conta = (email) => ({ email, senha: 'senha-forte-1', nome: 'Teste', aceite: true })

try {
  const ana = aparelho(), bia = aparelho(), admin = aparelho()
  await ana('POST', '/api/cadastro', conta('ana@exemplo.com'))
  await bia('POST', '/api/cadastro', conta('bia@exemplo.com'))
  await admin('POST', '/api/cadastro', conta('contato@exemplo.com'))
  await ana('GET', '/api/eu'); await ana('GET', '/api/eu')
  await ana('PUT', '/api/diario', { dias: [{ data: '2026-12-01', frizz: 3, brilho: 3, maciez: 3 }] })
  await bia('GET', '/api/eu')

  /* cliente comum não vê o painel nem a marca de admin */
  assert.equal((await ana('GET', '/api/painel/uso')).status, 404)
  assert.equal((await ana('GET', '/api/eu')).corpo.admin, undefined)
  assert.equal((await aparelho()('GET', '/api/painel/uso')).status, 401)
  ok('painel escondido de quem não é admin (404) e de quem não entrou (401)')

  /* admin vê */
  const eu = await admin('GET', '/api/eu')
  assert.equal(eu.corpo.admin, true)
  const p = await admin('GET', '/api/painel/uso')
  assert.equal(p.status, 200)
  assert.equal(p.corpo.contas, 3); assert.equal(p.corpo.novas7, 3)
  assert.equal(p.corpo.ativasHoje, 3); assert.equal(p.corpo.ativas7, 3)
  assert.equal(p.corpo.totais.cadastro, 3); assert.equal(p.corpo.totais.diario, 1)
  assert.equal(p.corpo.dias.length, 14); assert.equal(p.corpo.dias.at(-1).ativas, 3)
  ok('admin vê contas, ativas (cada pessoa conta 1 vez por dia) e eventos do dia')

  /* nada pessoal na resposta */
  const texto = JSON.stringify(p.corpo)
  for (const proibido of ['ana@', 'bia@', 'Teste', '2026-12-01']) assert.ok(!texto.includes(proibido), proibido)
  ok('números sem nome, e-mail nem conteúdo do diário')

  /* excluir a conta apaga também o rastro de uso */
  await bia('DELETE', '/api/conta')
  const depois = (await admin('GET', '/api/painel/uso')).corpo
  assert.equal(depois.contas, 2); assert.equal(depois.ativasHoje, 2); assert.equal(depois.totais.exclusao, 1)
  ok('conta excluída sai também das ativas')

  console.log(`\nTODOS OS ${n} TESTES DE NÚMEROS DE USO PASSARAM`)
} finally {
  servidor.close(); fs.rmSync(tmp, { recursive: true, force: true })
}
