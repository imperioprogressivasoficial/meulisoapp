/**
 * Teste da demonstração no app de verdade: cada visita ganha uma conta de exemplo preenchida,
 * separada das outras, e ela é apagada 24 h depois.
 * Rodar: node server/teste-demo.mjs
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-demo-'))
const dist = path.join(tmp, 'dist'), dataDir = path.join(tmp, 'dados')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const subir = async () => { const s = criarServidor({ dataDir, dist, env: {} }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s }
let servidor = await subir()
const base = () => `http://127.0.0.1:${servidor.address().port}/api`
let n = 0; const ok = (m) => console.log(`  ok ${++n}. ${m}`)

async function demo(ipFalso) {
  const r = await fetch(base() + '/demo', { method: 'POST', headers: { 'X-Forwarded-For': ipFalso } })
  const cookie = (r.headers.get('set-cookie') ?? '').split(';')[0]
  return { status: r.status, cookie, corpo: await r.json(), get: (rota) => fetch(base() + rota, { headers: { cookie } }).then((x) => x.json()) }
}

const a = await demo('10.0.0.1')
assert.equal(a.status, 201)
const eu = await a.get('/eu')
assert.equal(eu.nome, 'Linda Souza')
assert.equal(eu.onboarding.tipoCabelo, 'ondulado')
assert.equal(eu.diagnosticos.length, 1)
assert.equal(eu.diagnosticos[0].fio, 'Ondulado, médio')
assert.equal((await a.get('/diario')).length, 9)
ok('demo abre uma conta já preenchida (nome, respostas, diagnóstico e 9 dias de diário)')

const post = (rota, corpo) => fetch(base() + rota, { method: 'POST', headers: { cookie: a.cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
assert.equal((await post('/opiniao', { nota: 5, texto: 'teste' })).status, 201)
assert.equal((await post('/assistente', { pergunta: 'oi' })).status, 403)
assert.equal((await a.get('/assistente')).disponivel, false)
const dbx = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
assert.equal(dbx.prepare('SELECT COUNT(*) AS n FROM opinioes').get().n, 0)
dbx.close()
ok('opinião da demo não entra nos números e a assistente fica de fora')

const b = await demo('10.0.0.2')
assert.notEqual(b.corpo.id, a.corpo.id)
assert.equal((await b.get('/eu')).id, b.corpo.id)
ok('cada visita ganha a própria conta')

let ultimo
for (let i = 0; i < 12; i++) ultimo = await demo('10.0.0.3')
assert.equal(ultimo.status, 429)
ok('muitas demos seguidas do mesmo endereço são barradas')

servidor.close()
const db = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
db.prepare('UPDATE usuarios SET consentimento_lgpd_em = ? WHERE id = ?').run(new Date(Date.now() - 25 * 3_600_000).toISOString(), a.corpo.id)
db.prepare("INSERT INTO usuarios (id, email, senha_hash, nome, consentimento_lgpd_em, criado_em) VALUES ('real', 'cliente@x.com', 'h', 'Real', ?, ?)").run(new Date(Date.now() - 90 * 86_400_000).toISOString(), new Date().toISOString())
db.close()
servidor = await subir()
const db2 = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
assert.equal(db2.prepare('SELECT 1 FROM usuarios WHERE id = ?').get(a.corpo.id), undefined)
assert.ok(db2.prepare('SELECT 1 FROM usuarios WHERE id = ?').get(b.corpo.id))
assert.ok(db2.prepare("SELECT 1 FROM usuarios WHERE id = 'real'").get())
assert.equal(db2.prepare('SELECT COUNT(*) AS n FROM diario WHERE usuario_id = ?').get(a.corpo.id).n, 0)
db2.close()
ok('depois de 24 h a demo some (com o diário); conta de cliente de verdade fica')

servidor.close()
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`\n${n} verificações da demonstração passaram`)
