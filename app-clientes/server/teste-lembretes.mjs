/** Teste dos lembretes com o app fechado (Web Push). Rodar: node server/teste-lembretes.mjs */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { DatabaseSync } from 'node:sqlite'
import webpush from 'web-push'
import { criarServidor } from './app.mjs'
import { conteudoDoLembrete, relogioSalvador, rodarLembretes } from './lembretes.mjs'

const require = createRequire(import.meta.url)
const ece = require('http_ece') // vem junto com o web-push: decifra como o navegador faria

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-push-'))
const dist = path.join(tmp, 'dist')
const dataDir = path.join(tmp, 'dados')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const enviados = []
const servidor = criarServidor({ dataDir, dist, env: {}, enviarPush: async (i, c) => { enviados.push({ i, c }); return 'ok' } })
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
/** Inscrição como a de um navegador de verdade (chave P-256 + segredo de 16 bytes). */
function navegador(endpoint) {
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys()
  const auth = crypto.randomBytes(16)
  return { ecdh, auth, inscricao: { endpoint, keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } } }
}
// horários fixos em Salvador (UTC-3) num dia qualquer
const DIA = '2027-01-12'
const as = (h, m = 0) => Date.UTC(2027, 0, 12, h + 3, m)

try {
  const ana = aparelho(), bia = aparelho()
  await ana('POST', '/api/cadastro', conta('ana@exemplo.com'))
  await bia('POST', '/api/cadastro', conta('bia@exemplo.com'))

  /* chave pública: só com conta, e a mesma depois de reiniciar */
  assert.equal((await aparelho()('GET', '/api/push/chave')).status, 401)
  const chave = (await ana('GET', '/api/push/chave')).corpo.chave
  assert.match(chave, /^[A-Za-z0-9_-]{80,}$/)
  const vapid = JSON.parse(fs.readFileSync(path.join(dataDir, 'vapid.json'), 'utf8'))
  assert.equal(vapid.publica, chave)
  assert.equal(fs.statSync(path.join(dataDir, 'vapid.json')).mode & 0o077, 0)
  const outro = criarServidor({ dataDir, dist, env: {} })
  outro.close()
  assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, 'vapid.json'), 'utf8')).publica, chave)
  ok('chave do Meu Liso só para quem entrou, guardada fora do código e mantida entre reinícios')

  /* inscrição: só endereço https e chaves no formato do navegador */
  const celAna = navegador('https://push.exemplo.com/ana-celular')
  assert.equal((await ana('POST', '/api/push/inscricao', { inscricao: { ...celAna.inscricao, endpoint: 'http://push.exemplo.com/x' } })).status, 400)
  assert.equal((await ana('POST', '/api/push/inscricao', { inscricao: { endpoint: 'https://push.exemplo.com/x', keys: { p256dh: 'abc', auth: 'x' } } })).status, 400)
  assert.equal((await ana('POST', '/api/push/inscricao', { inscricao: celAna.inscricao })).status, 200)
  assert.equal((await ana('POST', '/api/push/inscricao', { inscricao: celAna.inscricao })).status, 200) // repetir não duplica
  assert.equal((await aparelho()('POST', '/api/push/inscricao', { inscricao: celAna.inscricao })).status, 401)
  ok('aparelho aceito só com endereço seguro e chaves válidas; repetir não duplica')

  /* agenda */
  assert.equal((await ana('PUT', '/api/lembretes', { agenda: [{ data: DIA, etapa: 'X' }] })).status, 400)
  assert.equal((await ana('PUT', '/api/lembretes', { agenda: [{ data: DIA, etapa: 'H' }], hora: 3 })).status, 400)
  assert.equal((await ana('PUT', '/api/lembretes', { agenda: Array.from({ length: 61 }, () => ({ data: DIA, etapa: 'H' })) })).status, 400)
  const r = await ana('PUT', '/api/lembretes', { agenda: [{ data: DIA, etapa: 'N' }, { data: '2027-01-15', etapa: 'H' }] })
  assert.equal(r.status, 200); assert.equal(r.corpo.aparelhos, 1)
  // bia tem agenda para hoje, mas nenhum aparelho
  await bia('PUT', '/api/lembretes', { agenda: [{ data: DIA, etapa: 'H' }] })
  ok('agenda validada (etapa, hora entre 6h e 20h, até 60 sessões)')

  const db = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
  const fake = []
  const enviar = async (i, c) => { fake.push({ i, c }); return 'ok' }

  /* horário */
  assert.equal(await rodarLembretes(db, enviar, as(8, 55)), 0)
  assert.equal(await rodarLembretes(db, enviar, as(9, 5)), 1)
  assert.equal(fake[0].i.endpoint, celAna.inscricao.endpoint)
  assert.deepEqual(fake[0].c, { titulo: 'Hoje é dia de nutrição', texto: '20 min de pausa. Toque para ver o passo a passo.', rota: '/cuidados/N', tag: 'cronograma' })
  assert.equal(await rodarLembretes(db, enviar, as(9, 10)), 0)
  assert.equal(await rodarLembretes(db, enviar, as(15)), 0)
  ok('aviso sai depois das 9h, uma vez por dia, e não vai para quem não tem aparelho')

  /* dia seguinte sem sessão; sessão já feita; hora escolhida; depois das 21h */
  assert.equal(await rodarLembretes(db, enviar, as(9, 5) + 86_400_000), 0)
  db.prepare('UPDATE lembretes SET enviado_dia = NULL').run()
  await ana('PUT', '/api/cronograma', { perfil: { estado: 'ressecado', lavagens: 3, inicio: '2027-01-11', lembretes: true }, feitos: [DIA] })
  assert.equal(await rodarLembretes(db, enviar, as(10)), 0)
  db.prepare('UPDATE lembretes SET enviado_dia = NULL').run()
  await ana('PUT', '/api/cronograma', { perfil: { estado: 'ressecado', lavagens: 3, inicio: '2027-01-11', lembretes: true }, feitos: [] })
  await ana('PUT', '/api/lembretes', { agenda: [{ data: DIA, etapa: 'R' }], hora: 18 })
  assert.equal(await rodarLembretes(db, enviar, as(17, 30)), 0)
  assert.equal(await rodarLembretes(db, enviar, as(21, 30)), 0)
  assert.equal(await rodarLembretes(db, enviar, as(18, 1)), 1)
  assert.equal(fake.at(-1).c.titulo, 'Hoje é dia de reconstrução')
  ok('sem aviso em dia sem sessão, com a etapa já feita, antes da hora escolhida ou depois das 21h')

  /* desligado e aparelho que cancelou */
  db.prepare('UPDATE lembretes SET enviado_dia = NULL').run()
  await ana('PUT', '/api/lembretes', { ativo: false, agenda: [{ data: DIA, etapa: 'H' }] })
  assert.equal(await rodarLembretes(db, enviar, as(10)), 0)
  await ana('PUT', '/api/lembretes', { agenda: [{ data: DIA, etapa: 'H' }] })
  assert.equal(await rodarLembretes(db, async () => 'expirou', as(10)), 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_inscricoes').get().n, 0)
  ok('lembretes desligados não saem; aparelho que cancelou é apagado')

  /* desativar num aparelho e apagar a conta */
  await ana('POST', '/api/push/inscricao', { inscricao: celAna.inscricao })
  const celBia = navegador('https://push.exemplo.com/bia')
  await bia('POST', '/api/push/inscricao', { inscricao: celBia.inscricao })
  await bia('DELETE', '/api/push/inscricao', { endpoint: celAna.inscricao.endpoint }) // não é dela: nada muda
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_inscricoes').get().n, 2)
  await ana('DELETE', '/api/push/inscricao', { endpoint: celAna.inscricao.endpoint })
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_inscricoes').get().n, 1)
  await bia('DELETE', '/api/conta', { senha: 'senha-forte-1' })
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_inscricoes').get().n, 0)
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM lembretes WHERE usuario_id NOT IN (SELECT id FROM usuarios)").get().n, 0)
  ok('cada cliente só desliga os próprios aparelhos; apagar a conta apaga avisos e agenda')
  db.close()

  /* o aviso de verdade: cifrado para o aparelho e assinado com a chave do Meu Liso */
  const cel = navegador('https://fcm.googleapis.com/fcm/send/teste')
  const conteudo = conteudoDoLembrete('H')
  const pedido = webpush.generateRequestDetails(cel.inscricao, JSON.stringify(conteudo), {
    vapidDetails: { subject: 'https://meuliso.n8nimperio.tech', publicKey: vapid.publica, privateKey: vapid.privada }, TTL: 6 * 3600,
  })
  assert.equal(pedido.headers['Content-Encoding'], 'aes128gcm')
  const claro = ece.decrypt(pedido.body, { version: 'aes128gcm', privateKey: cel.ecdh, authSecret: cel.auth.toString('base64url') })
  assert.deepEqual(JSON.parse(claro.toString('utf8')), conteudo)
  assert.ok(!pedido.body.includes(Buffer.from('hidratação')))
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(pedido.headers.Authorization)
  assert.equal(k, vapid.publica)
  const [cab, carga, assinatura] = jwt.split('.')
  const pub = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: Buffer.from(vapid.publica, 'base64url').subarray(1, 33).toString('base64url'), y: Buffer.from(vapid.publica, 'base64url').subarray(33).toString('base64url') }, format: 'jwk' })
  assert.ok(crypto.verify('sha256', Buffer.from(`${cab}.${carga}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(assinatura, 'base64url')))
  assert.equal(JSON.parse(Buffer.from(carga, 'base64url')).aud, 'https://fcm.googleapis.com')
  ok('aviso real: só o aparelho consegue ler, e o serviço de push confere a assinatura do Meu Liso')

  assert.deepEqual(relogioSalvador(Date.UTC(2027, 0, 13, 2, 30)), { dia: '2027-01-12', hora: 23 })
  // nomes e tempos iguais aos do app
  const etapas = fs.readFileSync(new URL('../src/data/etapas.ts', import.meta.url), 'utf8')
  for (const e of ['H', 'N', 'R']) {
    const c = conteudoDoLembrete(e)
    const m = new RegExp(`${e}: \\{\\s*nome: '([^']+)'[^}]*?tempo: '([^']+)'`).exec(etapas)
    assert.ok(m, `etapa ${e} em etapas.ts`)
    assert.equal(c.titulo, `Hoje é dia de ${m[1].toLowerCase()}`)
    assert.ok(c.texto.startsWith(m[2]))
  }
  ok('dia em Salvador certo de madrugada; textos iguais aos do app')
  assert.equal(enviados.length, 0) // o relógio do servidor não mandou nada sozinho durante o teste
  console.log(`\nLembretes: ${n} grupos de testes passaram.`)
} finally {
  servidor.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
