/**
 * Teste de "Entrar com Google / Apple": gera chaves RSA aqui, assina tokens no formato do Google
 * e da Apple e confere que a API aceita só os legítimos (assinatura, emissor, app, validade).
 * Rodar: node server/teste-provedores.mjs
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'
import { PROVEDORES } from './provedores.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-provedores-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')

const par = () => crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
const google = par(), apple = par(), intrusa = par()
const jwk = (k, kid) => ({ ...k.publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' })
let buscas = 0
const buscarChavesProvedor = async (url) => {
  buscas++
  if (url === PROVEDORES.google.chaves) return { keys: [jwk(google, 'g1')] }
  if (url === PROVEDORES.apple.chaves) return { keys: [jwk(apple, 'a1')] }
  throw new Error('url inesperada ' + url)
}
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
function assinar(chave, kid, dados) {
  const h = b64({ alg: 'RS256', kid, typ: 'JWT' }), c = b64(dados)
  return `${h}.${c}.${crypto.sign('RSA-SHA256', Buffer.from(`${h}.${c}`), chave.privateKey).toString('base64url')}`
}
const agora = () => Math.floor(Date.now() / 1000)
const GID = '123-app.apps.googleusercontent.com', AID = 'br.com.meuliso.web'
const tokGoogle = (extra = {}) => assinar(google, 'g1', { iss: 'https://accounts.google.com', aud: GID, sub: 'g-111', email: 'Ana@Gmail.com', email_verified: true, name: 'Ana Souza', iat: agora(), exp: agora() + 3600, ...extra })
const tokApple = (extra = {}) => assinar(apple, 'a1', { iss: 'https://appleid.apple.com', aud: AID, sub: 'a-222', email: 'x1y2@privaterelay.appleid.com', email_verified: 'true', iat: agora(), exp: agora() + 600, ...extra })

const env = { GOOGLE_CLIENT_ID: GID, APPLE_CLIENT_ID: AID }
// Google respondendo à conferência do token de acesso (botão próprio do app)
const ACESSOS = {
  'ya29.acesso-bom-da-lia-0001': { aud: GID, azp: GID, sub: 'g-777', email: 'lia@gmail.com', email_verified: 'true', expires_in: '3500' },
  'ya29.acesso-de-outro-app-01': { aud: 'outro.apps.googleusercontent.com', azp: 'outro.apps.googleusercontent.com', sub: 'g-888', email: 'x@gmail.com', email_verified: 'true', expires_in: '3500' },
  'ya29.acesso-vencido-000001': { aud: GID, azp: GID, sub: 'g-999', email: 'v@gmail.com', email_verified: 'true', expires_in: '0' },
}
const consultarGoogle = async (url, headers = {}) => {
  if (url.startsWith('https://oauth2.googleapis.com/tokeninfo?access_token=')) {
    const t = decodeURIComponent(url.split('=')[1]); if (!ACESSOS[t]) throw new Error('google 400'); return ACESSOS[t]
  }
  if (url === 'https://openidconnect.googleapis.com/v1/userinfo') {
    const t = String(headers.Authorization ?? '').replace('Bearer ', ''); return { sub: ACESSOS[t]?.sub, name: 'Lia Santos' }
  }
  throw new Error('url inesperada ' + url)
}
const servidor = criarServidor({ dataDir: path.join(tmp, 'dados'), dist, env, buscarChavesProvedor, consultarGoogle })
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}`
const desligado = criarServidor({ dataDir: path.join(tmp, 'dados2'), dist, env: {}, buscarChavesProvedor })
await new Promise((r) => desligado.listen(0, '127.0.0.1', r))

let ipFalso = 0
/** cada "aparelho" vem de um IP diferente, para o limite de tentativas não atrapalhar o teste */
function aparelho(base = BASE) {
  let cookie = ''
  const ipDoAparelho = `10.1.${Math.floor(++ipFalso / 250)}.${ipFalso % 250}`
  return async (metodo, rota, corpo) => {
    const r = await fetch(base + rota, {
      method: metodo,
      headers: { 'X-Forwarded-For': ipDoAparelho, ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)

try {
  const a = aparelho()
  assert.deepEqual((await a('GET', '/api/provedores')).corpo, { google: GID, apple: AID })
  assert.deepEqual((await aparelho(`http://127.0.0.1:${desligado.address().port}`)('GET', '/api/provedores')).corpo, { google: null, apple: null })
  ok('o app sabe quais formas de entrar estão ligadas')

  const r0 = await aparelho(`http://127.0.0.1:${desligado.address().port}`)('POST', '/api/entrar/provedor', { provedor: 'google', token: tokGoogle(), aceite: true })
  assert.equal(r0.status, 400)
  ok('sem o ID na VPS, o login com Google fica desligado')

  // tokens falsos ou fora das regras
  const ruins = {
    'assinado por outra chave': assinar(intrusa, 'g1', JSON.parse(Buffer.from(tokGoogle().split('.')[1], 'base64url'))),
    'feito para outro app': tokGoogle({ aud: 'outro.apps.googleusercontent.com' }),
    'emissor errado': tokGoogle({ iss: 'https://falso.com' }),
    'vencido': tokGoogle({ exp: agora() - 3600 }),
    'chave desconhecida': assinar(google, 'nao-existe', { iss: 'https://accounts.google.com', aud: GID, sub: 'x', exp: agora() + 60 }),
    'texto qualquer': 'abc.def.ghi',
    'algoritmo none': `${b64({ alg: 'none', kid: 'g1' })}.${b64({ iss: 'https://accounts.google.com', aud: GID, sub: 'x', exp: agora() + 60 })}.`,
  }
  for (const [motivo, token] of Object.entries(ruins)) {
    const r = await aparelho()('POST', '/api/entrar/provedor', { provedor: 'google', token, aceite: true })
    assert.equal(r.status, 401, motivo)
  }
  // token do Google não serve como Apple
  assert.equal((await aparelho()('POST', '/api/entrar/provedor', { provedor: 'apple', token: tokGoogle(), aceite: true })).status, 401)
  ok('tokens falsificados, vencidos, de outro app ou de outro provedor são recusados')

  // conta nova com Google
  assert.equal((await a('POST', '/api/entrar/provedor', { provedor: 'google', token: tokGoogle() })).status, 400) // sem aceite
  const r1 = await a('POST', '/api/entrar/provedor', { provedor: 'google', token: tokGoogle(), aceite: true, onboarding: { tipoCabelo: 'liso' } })
  assert.equal(r1.status, 201); assert.equal(r1.corpo.nova, true)
  const eu = (await a('GET', '/api/eu')).corpo
  assert.equal(eu.email, 'ana@gmail.com'); assert.equal(eu.nome, 'Ana Souza')
  ok('cria a conta com Google (nome e e-mail vindos do Google, com aceite dos termos)')

  // de novo, em outro aparelho: entra na mesma conta
  const b = aparelho()
  const r2 = await b('POST', '/api/entrar/provedor', { provedor: 'google', token: tokGoogle() })
  assert.equal(r2.status, 200); assert.equal(r2.corpo.id, r1.corpo.id); assert.equal(r2.corpo.nova, false)
  ok('entrar de novo com Google abre a mesma conta, sem pedir nada')

  // conta de e-mail e senha que depois entra com Google (mesmo e-mail confirmado): liga as duas
  const c = aparelho()
  assert.equal((await c('POST', '/api/cadastro', { email: 'bia@gmail.com', senha: 'senha-forte-1', nome: 'Bia', aceite: true })).status, 201)
  const r3 = await aparelho()('POST', '/api/entrar/provedor', { provedor: 'google', token: tokGoogle({ sub: 'g-333', email: 'bia@gmail.com', name: 'Bia G' }) })
  assert.equal(r3.status, 200)
  assert.equal(r3.corpo.id, (await c('GET', '/api/eu')).corpo.id)
  assert.equal((await aparelho()('POST', '/api/entrar', { email: 'bia@gmail.com', senha: 'senha-forte-1' })).status, 200)
  ok('quem já tinha conta com e-mail e senha entra com Google na mesma conta, e a senha continua valendo')

  // e-mail não confirmado pelo Google não liga contas
  const r4 = await aparelho()('POST', '/api/entrar/provedor', { provedor: 'google', token: tokGoogle({ sub: 'g-444', email: 'bia@gmail.com', email_verified: false }), aceite: true })
  assert.equal(r4.status, 400)
  ok('e-mail não confirmado pelo Google não entra em conta de outra pessoa')

  // Apple: e-mail escondido (privaterelay) e nome mandado pelo app na primeira vez
  const d = aparelho()
  const r5 = await d('POST', '/api/entrar/provedor', { provedor: 'apple', token: tokApple(), aceite: true, nome: 'Carla Dias' })
  assert.equal(r5.status, 201)
  assert.equal((await d('GET', '/api/eu')).corpo.nome, 'Carla Dias')
  const r6 = await aparelho()('POST', '/api/entrar/provedor', { provedor: 'apple', token: tokApple() })
  assert.equal(r6.corpo.id, r5.corpo.id)
  ok('cria e reabre a conta com Apple, mesmo com o e-mail escondido')

  // sem nome em lugar nenhum: usa o começo do e-mail
  const r7 = await aparelho()('POST', '/api/entrar/provedor', { provedor: 'apple', token: tokApple({ sub: 'a-999', email: 'zu@icloud.com' }), aceite: true })
  assert.equal(r7.status, 201)
  ok('sem nome, a conta nasce com o começo do e-mail (a cliente troca no perfil)')

  // excluir a conta apaga o vínculo: entrar de novo cria conta nova
  assert.equal((await d('DELETE', '/api/conta')).status, 200)
  const r8 = await aparelho()('POST', '/api/entrar/provedor', { provedor: 'apple', token: tokApple(), aceite: true, nome: 'Carla Dias' })
  assert.equal(r8.status, 201); assert.notEqual(r8.corpo.id, r5.corpo.id)
  ok('excluir a conta apaga também o vínculo com a Apple')
  ok(`chaves públicas buscadas ${buscas}x e reaproveitadas (cache)`)
  assert.ok(buscas <= 4)
  // botão próprio do Google (token de acesso conferido no Google)
  const lia = aparelho()
  const r9 = await lia('POST', '/api/entrar/provedor', { provedor: 'google', acesso: 'ya29.acesso-bom-da-lia-0001', aceite: true })
  assert.equal(r9.status, 201)
  const euLia = (await lia('GET', '/api/eu')).corpo
  assert.equal(euLia.email, 'lia@gmail.com'); assert.equal(euLia.nome, 'Lia Santos')
  assert.equal((await aparelho()('POST', '/api/entrar/provedor', { provedor: 'google', acesso: 'ya29.acesso-bom-da-lia-0001' })).corpo.id, r9.corpo.id)
  for (const t of ['ya29.acesso-de-outro-app-01', 'ya29.acesso-vencido-000001', 'ya29.inventado-que-nao-existe', 'curto'])
    assert.equal((await aparelho()('POST', '/api/entrar/provedor', { provedor: 'google', acesso: t, aceite: true })).status, 401, t)
  ok('botão próprio do Google: cria e reabre a conta; token de outro app, vencido ou inventado é recusado')

  // o limite de tentativas vale também aqui
  const insistente = aparelho()
  let ultimo
  for (let i = 0; i < 12; i++) ultimo = await insistente('POST', '/api/entrar/provedor', { provedor: 'google', token: 'abc.def.ghi' })
  assert.equal(ultimo.status, 429)
  ok('muitas tentativas seguidas do mesmo lugar são bloqueadas por um tempo')
  console.log(`\n${n} verificações de login com Google/Apple passaram`)
} finally {
  servidor.close(); desligado.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
