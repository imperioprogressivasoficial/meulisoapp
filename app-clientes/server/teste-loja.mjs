/** App das lojas (Google Play e App Store): ninguém bloqueado, sem aviso de venda; e dados da empresa. Rodar: node server/teste-loja.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'
import { abrirBanco } from './banco.mjs'
import { ESQUEMA_KIWIFY } from './kiwify.mjs'
import { ESQUEMA_CONTA, acessoDaConta, rodarRotinaConta } from './conta.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-loja-'))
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
  /* ---------- empresa: só aparece quando preenchida na VPS ---------- */
  const semDados = criarServidor({ dataDir: path.join(tmp, 'a'), dist, env: {} })
  await new Promise((r) => semDados.listen(0, '127.0.0.1', r))
  let r = await fetch(`http://127.0.0.1:${semDados.address().port}/api/empresa`)
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { razaoSocial: null, cnpj: null })
  semDados.close()
  const comDados = criarServidor({ dataDir: path.join(tmp, 'b'), dist, env: { EMPRESA_RAZAO_SOCIAL: ' Exemplo Ltda ', EMPRESA_CNPJ: '00.000.000/0001-00' } })
  await new Promise((r) => comDados.listen(0, '127.0.0.1', r))
  r = await fetch(`http://127.0.0.1:${comDados.address().port}/api/empresa`)
  assert.deepEqual(await r.json(), { razaoSocial: 'Exemplo Ltda', cnpj: '00.000.000/0001-00' })
  comDados.close()
  ok('empresa: razão social e CNPJ vêm da VPS, sem login, e ficam vazios até serem preenchidos')

  /* ---------- conta aberta no app da loja ---------- */
  const s = criarServidor({ dataDir: path.join(tmp, 'app'), dist, env: { KIWIFY_TOKEN: 'x' }, enviarPush: async () => 'ok' })
  await new Promise((r) => s.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${s.address().port}/api`
  const cel = aparelho(base)
  assert.equal((await cel('POST', '/app-loja', { loja: 'ios' })).status, 401, 'sem conta não marca nada')
  assert.equal((await cel('POST', '/cadastro', { email: 'loja@exemplo.com', senha: 'SenhaBoa#2026', nome: 'Cliente Loja', aceite: true, origem: 'imperio', unidade: 'norte' })).status, 201)
  assert.equal((await cel('POST', '/app-loja', { loja: 'windows' })).status, 400)
  assert.equal((await cel('POST', '/app-loja', { loja: 'ios' })).status, 200)
  const eu = (await cel('GET', '/eu')).corpo
  assert.equal(eu.acesso.liberado, true); assert.equal(eu.acesso.motivo, 'loja')
  assert.equal(eu.unidade, 'norte', 'o QR continua guardando a unidade')
  s.close()
  ok('app da loja: a conta fica marcada (ios/android), liberada, e o QR só guarda a unidade')

  /* ---------- sem bloqueio e sem aviso de período grátis ---------- */
  const db = abrirBanco(path.join(tmp, 'rotina')); db.exec(ESQUEMA_KIWIFY); db.exec(ESQUEMA_CONTA)
  const criado = `${diaHa(90)}T13:00:00.000Z`
  assert.equal(acessoDaConta(db, { email: 'a@a', criado_em: criado, loja: 'android' }, { cobrancaDesde: diaHa(120), hoje }).motivo, 'loja')
  assert.equal(acessoDaConta(db, { email: 'a@a', criado_em: criado }, { cobrancaDesde: diaHa(120), hoje }).motivo, 'bloqueado')
  const nova = (id, loja) => db.prepare("INSERT INTO usuarios (id, email, senha_hash, nome, consentimento_lgpd_em, criado_em, loja) VALUES (?,?,'x','C',?,?,?)").run(id, `${id}@exemplo.com`, criado, criado, loja)
  nova('site', null); nova('ios', 'ios')
  await rodarRotinaConta(db, async () => 'ok', { cobrancaDesde: diaHa(120), ehEquipe: () => false, usouDesde: () => true, ms: Date.parse(`${hoje}T15:00:00.000Z`) })
  const tipos = (id) => db.prepare('SELECT tipo FROM avisos_enviados WHERE usuario_id = ?').all(id).map((x) => x.tipo)
  assert.ok(tipos('site').includes('gratis-fim'), 'conta do site sem assinatura recebe o aviso de fim do grátis')
  assert.ok(!tipos('ios').some((t) => t.startsWith('gratis') || t === 'pagamento-pendente'), 'conta do app da loja nunca recebe aviso de venda')
  ok('app da loja: 90 dias de conta e nenhum bloqueio nem aviso de período grátis ou pagamento')
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
