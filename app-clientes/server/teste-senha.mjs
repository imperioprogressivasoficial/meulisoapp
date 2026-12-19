/**
 * Teste da recuperação de senha: sobe a API e um servidor SMTP falso (sem criptografia, só aqui)
 * e confere o caminho inteiro — pedido, e-mail, link de uso único, expiração e sessões derrubadas.
 * Rodar: node server/teste-senha.mjs
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-senha-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(dist, { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')

/* SMTP falso: guarda cada mensagem recebida */
const caixa = []
const smtp = net.createServer((s) => {
  let dados = false, buf = '', autent = 0
  const diz = (l) => s.write(l + '\r\n')
  diz('220 falso ESMTP')
  s.on('data', (d) => {
    buf += d.toString('utf8')
    if (dados) {
      const fim = buf.indexOf('\r\n.\r\n')
      if (fim < 0) return
      caixa.push(buf.slice(0, fim)); buf = buf.slice(fim + 5); dados = false; diz('250 ok')
    }
    let i
    while (!dados && (i = buf.indexOf('\r\n')) >= 0) {
      const linha = buf.slice(0, i); buf = buf.slice(i + 2)
      if (autent === 1) { autent = 2; diz('334 UGFzc3dvcmQ6'); continue }
      if (autent === 2) { autent = 0; diz(Buffer.from(linha, 'base64').toString() === 'senha-smtp' ? '235 ok' : '535 nao'); continue }
      if (/^EHLO/i.test(linha)) { diz('250-falso'); diz('250 AUTH LOGIN') }
      else if (/^AUTH LOGIN/i.test(linha)) { autent = 1; diz('334 VXNlcm5hbWU6') }
      else if (/^(MAIL|RCPT)/i.test(linha)) diz('250 ok')
      else if (/^DATA/i.test(linha)) { dados = true; diz('354 manda') }
      else if (/^QUIT/i.test(linha)) { diz('221 tchau'); s.end() }
      else diz('500 ?')
    }
  })
})
await new Promise((r) => smtp.listen(0, '127.0.0.1', r))

const env = {
  SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_USUARIO: 'nao-responda@meuliso.teste',
  SMTP_SENHA: 'senha-smtp', SMTP_INSEGURO: '1', APP_URL: 'https://app.meuliso.teste/',
}
const dataDir = path.join(tmp, 'dados')
const servidor = criarServidor({ dataDir, dist, env })
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}`
const semEmail = criarServidor({ dataDir: path.join(tmp, 'dados2'), dist, env: {} })
await new Promise((r) => semEmail.listen(0, '127.0.0.1', r))

function aparelho(base = BASE) {
  let cookie = ''
  return async (metodo, rota, corpo, extra = {}) => {
    const r = await fetch(base + rota, {
      method: metodo,
      headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...extra },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    return { status: r.status, corpo: await r.json().catch(() => null) }
  }
}
const esperarEmail = async (qtd) => { for (let i = 0; i < 100 && caixa.length < qtd; i++) await new Promise((r) => setTimeout(r, 20)); return caixa[qtd - 1] }
/** tira o link do e-mail (o corpo de texto vai em base64) */
const linkDo = (msg) => {
  const partes = msg.split(/\r\n\r\n/)
  const texto = Buffer.from(partes.find((p, i) => i > 0 && /^[A-Za-z0-9+/=\r\n]+$/.test(p.split('\r\n--')[0]))?.split('\r\n--')[0] ?? '', 'base64').toString('utf8')
  return /https:\/\/\S+/.exec(texto)?.[0]
}
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)

try {
  const conta = { email: 'bia@exemplo.com', senha: 'senha-antiga-1', nome: 'Bia Lima', aceite: true }
  const celular = aparelho(), notebook = aparelho()
  assert.equal((await celular('POST', '/api/cadastro', conta)).status, 201)
  assert.equal((await notebook('POST', '/api/entrar', { email: conta.email, senha: conta.senha })).status, 200)
  assert.equal((await notebook('GET', '/api/eu')).status, 200)

  /* sem SMTP configurado: avisa com clareza, não finge que mandou */
  const r503 = await aparelho(`http://127.0.0.1:${semEmail.address().port}`)('POST', '/api/senha/esqueci', { email: conta.email })
  assert.equal(r503.status, 503); assert.match(r503.corpo.erro, /ainda não está disponível/); ok('sem e-mail configurado: 503 com aviso claro')

  /* e-mail que não existe: mesma resposta, nenhum envio */
  const fora = aparelho()
  const r0 = await fora('POST', '/api/senha/esqueci', { email: 'ninguem@exemplo.com' })
  assert.equal(r0.status, 200); assert.deepEqual(r0.corpo, { ok: true })
  assert.equal((await fora('POST', '/api/senha/esqueci', { email: 'invalido' })).status, 400)
  await new Promise((r) => setTimeout(r, 150)); assert.equal(caixa.length, 0); ok('e-mail sem conta: responde igual e não envia nada (não revela quem tem cadastro)')

  /* pedido válido: chega o e-mail com o link */
  const r1 = await fora('POST', '/api/senha/esqueci', { email: '  BIA@exemplo.com ' })
  assert.equal(r1.status, 200); assert.deepEqual(r1.corpo, { ok: true })
  const msg1 = await esperarEmail(1)
  assert.ok(msg1, 'o e-mail chegou')
  assert.match(msg1, /^To: <bia@exemplo\.com>/m)
  assert.match(msg1, /^Subject: Crie uma nova senha no Meu Liso$/m); assert.match(msg1, /^From: Meu Liso <nao-responda@meuliso\.teste>/m)
  const link1 = linkDo(msg1)
  assert.match(link1, /^https:\/\/app\.meuliso\.teste\/#\/redefinir-senha\?t=[\w-]{40,}$/)
  ok('pedido válido: e-mail sai pelo SMTP com o link do app (APP_URL) e remetente Meu Liso')

  /* o token fica só como hash no banco */
  const token1 = new URL(link1.replace('#/', '')).searchParams.get('t')
  const db = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
  const linhas = db.prepare('SELECT token_hash FROM redefinicoes').all()
  assert.equal(linhas.length, 1); assert.notEqual(linhas[0].token_hash, token1)
  ok('banco guarda só o hash do link, nunca o link')

  /* pedir de novo invalida o link anterior */
  await fora('POST', '/api/senha/esqueci', { email: conta.email })
  const token2 = new URL(linkDo(await esperarEmail(2)).replace('#/', '')).searchParams.get('t')
  const velho = await fora('POST', '/api/senha/redefinir', { token: token1, senha: 'outra-senha-9' })
  assert.equal(velho.status, 400); assert.match(velho.corpo.erro, /expirou ou já foi usado/)
  ok('novo pedido: o link antigo deixa de valer')

  /* senha fraca: não gasta o link */
  assert.equal((await fora('POST', '/api/senha/redefinir', { token: token2, senha: '123' })).status, 400)
  assert.equal((await fora('POST', '/api/senha/redefinir', { token: 'x', senha: 'senha-nova-123' })).status, 400)

  /* redefinir: troca a senha, derruba as outras sessões, já entra */
  const nova = aparelho()
  const r2 = await nova('POST', '/api/senha/redefinir', { token: token2, senha: 'senha-nova-123' })
  assert.equal(r2.status, 200)
  assert.equal((await nova('GET', '/api/eu')).status, 200)
  assert.equal((await notebook('GET', '/api/eu')).status, 401)
  assert.equal((await celular('GET', '/api/eu')).status, 401)
  ok('nova senha: entra na hora e as sessões abertas em outros aparelhos caem')

  assert.equal((await aparelho()('POST', '/api/entrar', { email: conta.email, senha: conta.senha })).status, 401)
  assert.equal((await aparelho()('POST', '/api/entrar', { email: conta.email, senha: 'senha-nova-123' })).status, 200)
  ok('senha antiga não entra mais; a nova entra')

  /* uso único */
  assert.equal((await aparelho()('POST', '/api/senha/redefinir', { token: token2, senha: 'mais-uma-senha-1' })).status, 400)
  ok('o mesmo link não funciona duas vezes')

  /* expirado */
  await fora('POST', '/api/senha/esqueci', { email: conta.email })
  const token3 = new URL(linkDo(await esperarEmail(3)).replace('#/', '')).searchParams.get('t')
  db.prepare('UPDATE redefinicoes SET expira_em = ?').run(new Date(Date.now() - 1000).toISOString())
  assert.equal((await aparelho()('POST', '/api/senha/redefinir', { token: token3, senha: 'senha-nova-456' })).status, 400)
  ok('link com mais de 1 hora: recusado')
  db.close()

  /* limite: no máximo 5 pedidos por hora para o mesmo e-mail */
  const outro = aparelho(); let ultimo
  for (let i = 0; i < 6; i++) ultimo = await outro('POST', '/api/senha/esqueci', { email: 'alvo@exemplo.com' }, { 'X-Forwarded-For': `10.0.0.${i}` })
  assert.equal(ultimo.status, 429); ok('muitos pedidos para o mesmo e-mail: 429')

  console.log(`\nTODOS OS ${n} TESTES DE RECUPERAÇÃO DE SENHA PASSARAM`)
} finally {
  servidor.close(); semEmail.close(); smtp.close(); fs.rmSync(tmp, { recursive: true, force: true })
}
