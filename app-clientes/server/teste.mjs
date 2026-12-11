/** Teste do servidor: sobe a API de verdade (banco e pasta temporários) e confere cada regra. Rodar: node server/teste.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-srv-'))
const dist = path.join(tmp, 'dist')
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true })
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
fs.writeFileSync(path.join(dist, 'assets', 'a.js'), 'console.log(1)')
fs.writeFileSync(path.join(tmp, 'segredo.txt'), 'nao-pode-vazar')

const servidor = criarServidor({ dataDir: path.join(tmp, 'dados'), dist })
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}`

/** Um "aparelho": guarda o cookie de sessão. */
function aparelho() {
  let cookie = ''
  const chamar = async (metodo, rota, corpo, extra = {}) => {
    const r = await fetch(BASE + rota, {
      method: metodo, redirect: 'manual',
      headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...extra },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
    const sc = r.headers.get('set-cookie')
    if (sc) cookie = sc.startsWith('ml_sessao=;') ? '' : sc.split(';')[0]
    const tipo = r.headers.get('content-type') ?? ''
    return { status: r.status, corpo: tipo.includes('json') ? await r.json() : tipo.startsWith('image/') ? Buffer.from(await r.arrayBuffer()) : await r.text(), cabecalhos: r.headers, cookie: () => cookie }
  }
  return chamar
}
const JPEG = 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]).toString('base64')
const dados = { email: 'Ana@Exemplo.com ', senha: 'senha-forte-1', nome: 'Ana Souza', aniversario: '03-15', telefone: '(71) 99999-1234', aceite: true, marketing: true, onboarding: { tipoCabelo: 'cacheado', objetivos: [], ultimaProgressiva: '' } }
let n = 0
const ok = (nome) => console.log(`  ok ${++n}. ${nome}`)

try {
  const a = aparelho()
  assert.equal((await a('GET', '/api/saude')).status, 200); ok('saúde')

  /* cadastro: validações */
  assert.equal((await a('POST', '/api/cadastro', { ...dados, senha: '123' })).status, 400)
  assert.equal((await a('POST', '/api/cadastro', { ...dados, email: 'sem-arroba' })).status, 400)
  assert.equal((await a('POST', '/api/cadastro', { ...dados, aceite: false })).status, 400)
  assert.equal((await a('POST', '/api/cadastro', { ...dados, aniversario: '13-40' })).status, 400)
  assert.equal((await a('POST', '/api/cadastro', { ...dados, telefone: '123' })).status, 400)
  ok('cadastro recusa senha curta, e-mail ruim, falta de aceite, data e telefone inválidos')

  /* cadastro e sessão */
  assert.equal((await a('GET', '/api/eu')).status, 401); ok('sem sessão: 401')
  const c = await a('POST', '/api/cadastro', dados)
  assert.equal(c.status, 201)
  const sc = c.cabecalhos.get('set-cookie')
  assert.match(sc, /HttpOnly/); assert.match(sc, /SameSite=Lax/)
  ok('cadastro cria a conta e a sessão (cookie HttpOnly)')
  const eu = (await a('GET', '/api/eu')).corpo
  assert.equal(eu.email, 'ana@exemplo.com'); assert.equal(eu.nome, 'Ana Souza'); assert.equal(eu.telefone, '71999991234')
  assert.equal(eu.aniversario, '03-15'); assert.equal(eu.consentimentoMarketing, true); assert.equal(eu.onboarding.tipoCabelo, 'cacheado')
  assert.equal(eu.notificacoes.length, 1); assert.ok(!('senha_hash' in eu)); assert.ok(!JSON.stringify(eu).includes('scrypt'))
  ok('/eu devolve o perfil (e nunca a senha)')
  assert.equal((await aparelho()('POST', '/api/cadastro', { ...dados, email: 'ana@exemplo.com' })).status, 409); ok('e-mail repetido: 409')

  /* login */
  const b = aparelho()
  assert.equal((await b('POST', '/api/entrar', { email: 'ana@exemplo.com', senha: 'errada-errada' })).status, 401)
  assert.equal((await b('POST', '/api/entrar', { email: 'naoexiste@exemplo.com', senha: 'senha-forte-1' })).status, 401)
  assert.equal((await b('POST', '/api/entrar', { email: 'ANA@exemplo.com', senha: 'senha-forte-1' })).status, 200)
  assert.equal((await b('GET', '/api/eu')).corpo.nome, 'Ana Souza'); ok('login: erra → 401; acerta (e-mail sem diferenciar maiúsculas) → 200')

  /* só do próprio site */
  assert.equal((await b('PUT', '/api/perfil', { nome: 'X Y' }, { Origin: 'https://outro-site.com' })).status, 403); ok('Origin de outro site é recusado (CSRF)')
  assert.equal((await b('PUT', '/api/perfil', { nome: 'X Y' }, { 'Content-Type': 'text/plain' })).status, 415); ok('corpo que não é JSON: 415')

  /* perfil e onboarding */
  assert.equal((await b('PUT', '/api/perfil', { nome: 'Ana Maria', aniversario: '04-01', marketing: false })).status, 200)
  assert.equal((await b('PUT', '/api/onboarding', { onboarding: { tipoCabelo: 'crespo', objetivos: ['brilho'], ultimaProgressiva: '' } })).status, 200)
  const e2 = (await b('GET', '/api/eu')).corpo
  assert.equal(e2.nome, 'Ana Maria'); assert.equal(e2.aniversario, '04-01'); assert.equal(e2.consentimentoMarketing, false); assert.equal(e2.onboarding.tipoCabelo, 'crespo'); ok('perfil e onboarding atualizam')

  /* cronograma e diário (dois aparelhos veem o mesmo) */
  assert.equal((await a('GET', '/api/cronograma')).corpo, null)
  const cr = await a('PUT', '/api/cronograma', { perfil: { estado: 'ressecado', lavagens: 3, inicio: '2026-12-07', lembretes: true }, feitos: ['2026-12-08'] })
  assert.equal(cr.status, 200); assert.ok(cr.corpo.atualizado_em)
  const cr2 = (await b('GET', '/api/cronograma')).corpo
  assert.deepEqual(cr2.feitos, ['2026-12-08']); assert.equal(cr2.inicio, '2026-12-07'); assert.equal(cr2.perfil.lavagens, 3)
  assert.equal((await a('PUT', '/api/cronograma', { perfil: null, feitos: ['ontem'] })).status, 400); ok('cronograma grava, lê no outro aparelho e valida')
  const di = await a('PUT', '/api/diario', { dias: [{ data: '2026-12-08', frizz: 2, brilho: 4, maciez: 3 }, { data: '2026-12-09', frizz: 1, brilho: 5, maciez: 5 }] })
  assert.equal(di.status, 200); assert.equal(Object.keys(di.corpo).length, 2)
  await a('PUT', '/api/diario', { dias: [{ data: '2026-12-08', frizz: 5, brilho: 1, maciez: 1 }] })
  const dl = (await b('GET', '/api/diario')).corpo
  assert.equal(dl.length, 2); assert.equal(dl[0].frizz, 5)
  assert.equal((await a('PUT', '/api/diario', { dias: [{ data: '2026-12-10', frizz: 9, brilho: 1, maciez: 1 }] })).status, 400)
  assert.equal((await a('PUT', '/api/diario', { dias: [{ data: 'x', frizz: 1, brilho: 1, maciez: 1 }] })).status, 400); ok('diário: um registro por dia (regrava), notas de 1 a 5')

  /* fotos */
  assert.equal((await a('POST', '/api/fotos', { tipo: 'evolucao', imagem: 'data:image/jpeg;base64,AAAA' })).status, 400)
  assert.equal((await a('POST', '/api/fotos', { tipo: 'evolucao', imagem: 'data:image/svg+xml;base64,PHN2Zz4=' })).status, 400)
  const f = await a('POST', '/api/fotos', { tipo: 'evolucao', imagem: JPEG })
  assert.equal(f.status, 201)
  const baixada = await b('GET', `/api/fotos/${f.corpo.id}`)
  assert.equal(baixada.status, 200); assert.equal(baixada.cabecalhos.get('content-type'), 'image/jpeg'); assert.equal(baixada.corpo[0], 0xff)
  assert.equal((await b('GET', '/api/eu')).corpo.fotos.length, 1)
  ok('foto: recusa o que não é imagem; guarda e devolve só para a dona')

  /* outra cliente não enxerga nada */
  const o = aparelho()
  await o('POST', '/api/cadastro', { ...dados, email: 'outra@exemplo.com', nome: 'Outra Pessoa', telefone: '' })
  assert.equal((await o('GET', `/api/fotos/${f.corpo.id}`)).status, 404)
  assert.equal((await o('DELETE', `/api/fotos/${f.corpo.id}`)).corpo.ok, true)
  assert.equal((await a('GET', `/api/fotos/${f.corpo.id}`)).status, 200)
  assert.deepEqual((await o('GET', '/api/diario')).corpo, []); assert.equal((await o('GET', '/api/cronograma')).corpo, null)
  assert.equal((await o('GET', '/api/eu')).corpo.fotos.length, 0); ok('isolamento: outra cliente não vê nem apaga fotos, diário ou cronograma')

  /* diagnóstico (idempotente) */
  const idDiag = crypto.randomUUID()
  const d1 = await a('POST', '/api/diagnosticos', { id: idDiag, respostas: { x: 1 }, resultado: { foco: 'hidratacao', data: '2026-12-10' }, foto: JPEG })
  assert.equal(d1.status, 201)
  assert.equal((await a('POST', '/api/diagnosticos', { id: idDiag, resultado: { foco: 'hidratacao' } })).corpo.duplicado, true)
  assert.equal((await o('POST', '/api/diagnosticos', { id: idDiag, resultado: { foco: 'x' } })).status, 400)
  const ee = (await a('GET', '/api/eu')).corpo
  assert.equal(ee.diagnosticos.length, 1); assert.equal(ee.diagnosticos[0].foco, 'hidratacao'); assert.match(ee.diagnosticos[0].fotoId, /^nuvem:/)
  assert.equal(ee.fotos.length, 1) // a foto do diagnóstico não aparece na Evolução
  ok('diagnóstico: repetir o envio não duplica; foto não vai para a Evolução')

  /* avisos */
  const av = (await a('GET', '/api/eu')).corpo.notificacoes[0]
  await a('POST', `/api/notificacoes/${av.id}/lida`)
  assert.equal((await a('GET', '/api/eu')).corpo.notificacoes[0].lida, true); ok('aviso marcado como lido')

  /* senha */
  assert.equal((await a('PUT', '/api/senha', { atual: 'errada', nova: 'nova-senha-123' })).status, 401)
  assert.equal((await a('PUT', '/api/senha', { atual: 'senha-forte-1', nova: 'curta' })).status, 400)
  assert.equal((await a('PUT', '/api/senha', { atual: 'senha-forte-1', nova: 'nova-senha-123' })).status, 200)
  assert.equal((await b('GET', '/api/eu')).status, 401) // a outra sessão caiu
  assert.equal((await a('GET', '/api/eu')).status, 200) // esta continua
  assert.equal((await aparelho()('POST', '/api/entrar', { email: 'ana@exemplo.com', senha: 'senha-forte-1' })).status, 401)
  assert.equal((await aparelho()('POST', '/api/entrar', { email: 'ana@exemplo.com', senha: 'nova-senha-123' })).status, 200); ok('trocar a senha derruba as outras sessões')

  /* exportar */
  const ex = (await a('GET', '/api/exportar')).corpo
  assert.equal(ex.diario.length, 2); assert.equal(ex.conta.email, 'ana@exemplo.com'); assert.ok(!JSON.stringify(ex).includes('scrypt')); ok('exportar (LGPD) traz os dados e nenhum segredo')

  /* sair e excluir conta */
  await a('POST', '/api/sair')
  assert.equal((await a('GET', '/api/eu')).status, 401)
  const re = aparelho(); await re('POST', '/api/entrar', { email: 'ana@exemplo.com', senha: 'nova-senha-123' })
  assert.equal((await re('DELETE', '/api/conta')).status, 200)
  assert.equal((await aparelho()('POST', '/api/entrar', { email: 'ana@exemplo.com', senha: 'nova-senha-123' })).status, 401)
  assert.ok(!fs.existsSync(path.join(tmp, 'dados', 'fotos', eu.id)))
  ok('sair encerra a sessão; excluir a conta apaga tudo, inclusive os arquivos de foto')

  /* limite de tentativas */
  const l = aparelho(); let ultimo
  for (let i = 0; i < 12; i++) ultimo = await l('POST', '/api/entrar', { email: 'brute@exemplo.com', senha: 'x'.repeat(10) })
  assert.equal(ultimo.status, 429); ok('muitas tentativas de login: 429')

  /* arquivos do app */
  const raiz = await aparelho()('GET', '/')
  assert.equal(raiz.status, 200); assert.match(raiz.corpo, /Meu Liso/); assert.equal(raiz.cabecalhos.get('x-content-type-options'), 'nosniff')
  assert.equal((await aparelho()('GET', '/assets/a.js')).cabecalhos.get('cache-control'), 'public, max-age=31536000, immutable')
  assert.equal((await aparelho()('GET', '/qualquer/rota')).status, 200)
  assert.equal((await aparelho()('GET', '/nao-existe.png')).status, 404)
  assert.equal((await aparelho()('GET', '/..%2fsegredo.txt')).status === 200 && (await aparelho()('GET', '/..%2fsegredo.txt')).corpo.includes('nao-pode'), false)
  const sem = await fetch(BASE + '/%2e%2e/segredo.txt'); assert.ok(!(await sem.text()).includes('nao-pode-vazar'))
  assert.equal((await aparelho()('POST', '/qualquer')).status, 405); ok('arquivos: SPA, cache, cabeçalhos de segurança, sem sair da pasta')

  console.log(`\nTODOS OS ${n} GRUPOS DE TESTE DO SERVIDOR PASSARAM`)
} finally {
  servidor.close(); fs.rmSync(tmp, { recursive: true, force: true })
}
