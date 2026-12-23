/** Link da Império (60 dias grátis, unidade) e avisos do pós-progressiva. Rodar: node server/teste-imperio.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'
import { abrirBanco } from './banco.mjs'
import { ESQUEMA_KIWIFY } from './kiwify.mjs'
import { ESQUEMA_CONTA, acessoDaConta } from './conta.mjs'
import { AVISOS_POS, avisoPosDoDia, rodarPosProgressiva } from './posprogressiva.mjs'
import { conteudoDoAviso, guardarPreferencias } from './avisos.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-imperio-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
const ok = (m) => console.log('ok -', m)
const hoje = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10)
const diaHa = (n) => new Date(Date.parse(hoje + 'T12:00:00Z') - n * 86_400_000).toISOString().slice(0, 10)

function aparelho(base) {
  let cookie = ''
  return async (metodo, rota, corpo) => {
    const r = await fetch(base + rota, { method: metodo, headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: corpo !== undefined ? JSON.stringify(corpo) : undefined })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}

try {
  /* ---------- cadastro pelo link: origem e unidade guardadas, 60 dias grátis ---------- */
  const dataDir = path.join(tmp, 'app')
  const s = criarServidor({ dataDir, dist, env: { KIWIFY_TOKEN: 'x' }, enviarPush: async () => 'ok' })
  await new Promise((r) => s.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${s.address().port}/api`
  const onboarding = { objetivos: [], ultimaProgressiva: 'semana', tipoCabelo: 'cacheado', pos: { dataProgressiva: hoje, casa: ['shampoo'] }, imperio: { unidade: 'sumare', atendimento: 5, resultado: 'amei', comprou: false } }
  const imp = aparelho(base)
  assert.equal((await imp('POST', '/cadastro', { email: 'imp@exemplo.com', senha: 'SenhaBoa#2026', nome: 'Cliente Império', aceite: true, origem: 'imperio', unidade: 'sumare', onboarding })).status, 201)
  const eu = (await imp('GET', '/eu')).corpo
  assert.equal(eu.origem, 'imperio'); assert.equal(eu.unidade, 'sumare')
  assert.equal(eu.acesso.motivo, 'gratis'); assert.equal(eu.acesso.diasGratis, 60); assert.equal(eu.acesso.diasRestantes, 60)
  assert.deepEqual(eu.onboarding.imperio, onboarding.imperio)
  const comum = aparelho(base)
  assert.equal((await comum('POST', '/cadastro', { email: 'comum@exemplo.com', senha: 'SenhaBoa#2026', nome: 'Cliente Comum', aceite: true })).status, 201)
  const eu2 = (await comum('GET', '/eu')).corpo
  assert.equal(eu2.origem, undefined); assert.equal(eu2.acesso.diasGratis, 30)
  const estranha = aparelho(base)
  assert.equal((await estranha('POST', '/cadastro', { email: 'x@exemplo.com', senha: 'SenhaBoa#2026', nome: 'Outra', aceite: true, origem: 'imperio', unidade: 'lua' })).status, 201)
  const eu3 = (await estranha('GET', '/eu')).corpo
  assert.equal(eu3.unidade, undefined, 'unidade desconhecida não é guardada'); assert.equal(eu3.acesso.diasGratis, 60)
  s.close()
  ok('cadastro pelo link da Império: guarda origem e unidade e dá 60 dias grátis (as outras contas seguem com 30)')

  /* ---------- banco antigo ganha as colunas novas ---------- */
  const db = abrirBanco(path.join(tmp, 'rotina')); db.exec(ESQUEMA_KIWIFY); db.exec(ESQUEMA_CONTA)
  const cols = db.prepare('PRAGMA table_info(usuarios)').all().map((c) => c.name)
  assert.ok(cols.includes('origem') && cols.includes('unidade'))
  const criado = `${diaHa(45)}T13:00:00.000Z`
  assert.equal(acessoDaConta(db, { email: 'a@a', criado_em: criado, origem: 'imperio' }, { cobrancaDesde: diaHa(90), hoje }).motivo, 'gratis')
  assert.equal(acessoDaConta(db, { email: 'a@a', criado_em: criado }, { cobrancaDesde: diaHa(90), hoje }).motivo, 'bloqueado')
  ok('com 45 dias de conta: cliente da Império ainda no grátis, conta comum já precisa assinar')

  /* ---------- avisos do pós-progressiva ---------- */
  assert.equal(avisoPosDoDia(diaHa(0), hoje), null)
  assert.equal(avisoPosDoDia(diaHa(1), hoje).dia, 1)
  assert.equal(avisoPosDoDia(diaHa(32), hoje).dia, 30)
  assert.equal(avisoPosDoDia(diaHa(40), hoje), null, 'fora da janela de 2 dias não manda atrasado')
  assert.equal(avisoPosDoDia('lixo', hoje), null)
  assert.ok(AVISOS_POS.every((a) => a.titulo.length < 45 && a.texto.length < 120))
  const nova = (id, data) => db.prepare("INSERT INTO usuarios (id, email, senha_hash, nome, consentimento_lgpd_em, criado_em, onboarding) VALUES (?,?,'x','C',?,?,?)")
    .run(id, `${id}@exemplo.com`, criado, criado, JSON.stringify({ objetivos: [], ultimaProgressiva: '', tipoCabelo: '', pos: { dataProgressiva: data } }))
  nova('ana', diaHa(7)); nova('bia', diaHa(3)); nova('cris', diaHa(7))
  guardarPreferencias(db, 'cris', { dicas: false }, new Date().toISOString())
  db.prepare('INSERT INTO push_inscricoes (endpoint, usuario_id, p256dh, auth, criado_em) VALUES (?,?,?,?,?)').run('https://x/ana', 'ana', 'p', 'a', new Date().toISOString())
  const push = []
  const env = async (i, c) => { push.push(c); return 'ok' }
  assert.equal(await rodarPosProgressiva(db, env, Date.parse(`${hoje}T11:00:00.000Z`)), 0, 'antes das 10h não manda')
  const ms = Date.parse(`${hoje}T14:00:00.000Z`)
  assert.equal(await rodarPosProgressiva(db, env, ms), 2)
  const caixa = (id) => db.prepare('SELECT titulo, rota FROM notificacoes WHERE usuario_id = ?').all(id)
  assert.deepEqual(caixa('ana').map((x) => x.titulo), ['Uma semana de liso'])
  assert.deepEqual(caixa('bia').map((x) => x.rota), ['/dicas'])
  assert.equal(caixa('cris').length, 0, 'quem desligou as dicas não recebe')
  assert.equal(push.length, 1, 'só a ana tem aparelho')
  assert.equal(await rodarPosProgressiva(db, env, ms + 3_600_000), 0, 'não repete')
  ok('pós-progressiva: aviso do marco certo, na caixa do app e no celular, uma vez só, respeitando o desligar')

  assert.match(conteudoDoAviso('dica', '2026-12-26').titulo, /^Dica da semana/)
  ok('dica da semana tem título e texto')
  fs.rmSync(tmp, { recursive: true, force: true })
} catch (e) { console.error(e); process.exitCode = 1 }
