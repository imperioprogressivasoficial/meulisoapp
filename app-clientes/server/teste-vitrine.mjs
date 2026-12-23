/** Conta de vitrine (demo com e-mail e senha). Rodar: node server/teste-vitrine.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-vitrine-'))
const dist = path.join(tmp, 'dist'), dataDir = path.join(tmp, 'dados')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const enviados = []
const servidor = criarServidor({ dataDir, dist, env: {}, enviarPush: async (insc, conteudo) => { enviados.push({ insc, conteudo }); return 'ok' } })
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

try {
  await new Promise((r) => setTimeout(r, 400)) // a vitrine é preparada logo depois de subir
  const bruno = aparelho()
  const e = await bruno('POST', '/api/entrar', { email: 'demo@meuliso.app', senha: 'meuliso2026' })
  assert.equal(e.status, 200, JSON.stringify(e.corpo))
  const eu = (await bruno('GET', '/api/eu')).corpo
  assert.equal(eu.nome, 'Linda Souza'); assert.equal(eu.onboarding.apelido, 'Linda')
  const diario = (await bruno('GET', '/api/diario')).corpo
  assert.ok((diario.dias ?? diario).length >= 9)
  ok('entra com demo@meuliso.app e a senha pública, já com perfil e diário de 45 dias')
  assert.equal((await bruno('PUT', '/api/senha', { atual: 'meuliso2026', nova: 'outra-senha-123' })).status, 403)
  assert.equal((await bruno('DELETE', '/api/conta')).status, 403)
  assert.equal((await bruno('POST', '/api/entrar', { email: 'demo@meuliso.app', senha: 'meuliso2026' })).status, 200)
  ok('não troca a senha nem exclui a conta')
  assert.equal((await bruno('POST', '/api/assistente', { pergunta: 'oi' })).status >= 400, true)
  ok('a assistente fica de fora, como nas outras demonstrações')
  const inscricao = { endpoint: 'https://fcm.googleapis.com/fcm/send/aparelho-do-bruno', keys: { p256dh: 'B' + 'a'.repeat(86), auth: 'c'.repeat(22) } }
  assert.equal((await bruno('POST', '/api/push/inscricao', { inscricao })).status, 200)
  const t = await bruno('POST', '/api/avisos/teste')
  assert.equal(t.status, 200); assert.equal(t.corpo.enviados, 1)
  assert.equal(enviados.at(-1).insc.endpoint, inscricao.endpoint); assert.equal(enviados.at(-1).conteudo.tag, 'teste')
  ok('a conta demo recebe avisos no celular (aviso de teste chega ao aparelho)')
  const rapida = aparelho()
  assert.equal((await rapida('POST', '/api/demo')).status < 300, true)
  const r1 = await rapida('POST', '/api/push/inscricao', { inscricao: { ...inscricao, endpoint: inscricao.endpoint + '-2' } })
  assert.equal(r1.status, 403); assert.match(r1.corpo.erro, /Crie sua conta/)
  assert.equal((await rapida('POST', '/api/avisos/teste')).status, 403)
  ok('a demonstração rápida explica que os avisos são só com conta, em vez de fingir que ativou')
  console.log(`\nVitrine: ${n} grupos passaram.`)
} finally {
  servidor.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
