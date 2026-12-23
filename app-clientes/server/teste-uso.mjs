/** Teste dos números de uso: contagens sem dados pessoais e painel só para quem é admin. Rodar: node server/teste-uso.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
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
  await ana('PUT', '/api/diario', { dias: [{ data: '2026-10-01', frizz: 3, brilho: 3, maciez: 3 }] })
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
  assert.equal(p.corpo.dias.length, 30); assert.equal(p.corpo.dias.at(-1).ativas, 3); assert.equal(p.corpo.dias.at(-1).contasNovas, 3)
  assert.ok(p.corpo.perfis && typeof p.corpo.perfis.tipoCabelo === 'object', 'perfil das clientes no painel')
  ok('admin vê contas, ativas (cada pessoa conta 1 vez por dia) e eventos do dia')

  /* nada pessoal na resposta */
  const texto = JSON.stringify(p.corpo)
  for (const proibido of ['ana@', 'bia@', 'Teste', '2026-10-01']) assert.ok(!texto.includes(proibido), proibido)
  ok('números sem nome, e-mail nem conteúdo do diário')

  /* excluir a conta apaga também o rastro de uso */
  await bia('DELETE', '/api/conta')
  const depois = (await admin('GET', '/api/painel/uso')).corpo
  assert.equal(depois.contas, 2); assert.equal(depois.ativasHoje, 2); assert.equal(depois.totais.exclusao, 1)
  ok('conta excluída sai também das ativas')

  /* opinião da cliente */
  assert.equal((await ana('POST', '/api/opiniao', { nota: 7 })).status, 400)
  assert.equal((await ana('POST', '/api/opiniao', { nota: 5, texto: 'Amei o cronograma', tela: '/cuidados' })).status, 201)
  assert.equal((await ana('POST', '/api/opiniao', { nota: 3 })).status, 201)
  assert.equal((await aparelho()('POST', '/api/opiniao', { nota: 5 })).status, 401)
  assert.equal((await ana('GET', '/api/painel/opinioes')).status, 404)
  const op = (await admin('GET', '/api/painel/opinioes')).corpo
  assert.equal(op.total, 2); assert.equal(op.media, 4); assert.equal(op.opinioes[1].texto, 'Amei o cronograma')
  assert.ok(!JSON.stringify(op).includes('ana@'))
  ok('opinião: nota 1 a 5, só com conta; equipe vê média e textos sem e-mail')

  /* erro no app: chega sem login, e-mail no texto vira [e-mail] */
  const anon = aparelho()
  assert.equal((await anon('POST', '/api/erro', { mensagem: 'TypeError: x de ana@exemplo.com', tela: '/diario?t=segredo' })).status, 201)
  await anon('POST', '/api/erro', { mensagem: 'TypeError: x de ana@exemplo.com', tela: '/diario' })
  assert.equal((await anon('POST', '/api/erro', {})).status, 400)
  const er = (await admin('GET', '/api/painel/opinioes')).corpo.erros
  assert.equal(er.length, 1); assert.equal(er[0].vezes, 2); assert.equal(er[0].mensagem, 'TypeError: x de [e-mail]'); assert.equal(er[0].tela, '/diario')
  ok('erros do app: guardados sem e-mail nem parâmetros, agrupados por mensagem')

  /* questionário do teste (1ª e 3ª semana) */
  assert.equal((await ana('POST', '/api/pesquisa', { semana: 2, pagaria: 'nada' })).status, 400)
  assert.equal((await ana('POST', '/api/pesquisa', { semana: 1, pagaria: 'muito' })).status, 400)
  assert.equal((await ana('POST', '/api/pesquisa', { semana: 1, ajudou: 'O lembrete', confundiu: '', pagaria: '10-20' })).status, 201)
  assert.equal((await ana('POST', '/api/pesquisa', { semana: 1, pagaria: 'nada' })).status, 409)
  assert.deepEqual((await ana('GET', '/api/eu')).corpo.pesquisas, [1])
  assert.equal((await ana('GET', '/api/painel/pesquisas')).status, 404)
  const pq = (await admin('GET', '/api/painel/pesquisas')).corpo
  assert.equal(pq.resumo[0].total, 1); assert.equal(pq.resumo[0].pagaria['10-20'], 1); assert.equal(pq.respostas[0].ajudou, 'O lembrete')
  assert.equal(pq.respostas[0].confundiu, null)
  assert.ok(!JSON.stringify(pq).includes('ana@'))
  ok('questionário: uma resposta por semana, faixa de preço válida, equipe vê sem e-mail')

  /* os 3 números do teste fechado */
  await ana('PUT', '/api/onboarding', { onboarding: { objetivos: [], ultimaProgressiva: '', tipoCabelo: 'crespo', estado: 'ressecado', lavagens: 2 } })
  await admin('PUT', '/api/onboarding', { onboarding: { objetivos: [], ultimaProgressiva: '', tipoCabelo: 'liso' } })
  await ana('PUT', '/api/diario', { dias: [{ data: '2026-12-02', frizz: 3, brilho: 3, maciez: 3 }, { data: '2026-12-03', frizz: 4, brilho: 3, maciez: 3 }] })
  // ana entrou há 20 dias e marcou uma etapa no 10º dia; o admin entrou há 15 dias e não marcou na 2ª semana
  const banco = new DatabaseSync(path.join(tmp, 'dados', 'meuliso.db'))
  const dia = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
  banco.prepare('UPDATE usuarios SET criado_em = ? WHERE email = ?').run(dia(20) + 'T15:00:00.000Z', 'ana@exemplo.com')
  banco.prepare('UPDATE usuarios SET criado_em = ? WHERE email = ?').run(dia(15) + 'T15:00:00.000Z', 'contato@exemplo.com')
  banco.close()
  await ana('PUT', '/api/cronograma', { perfil: { estado: 'ressecado', lavagens: 2, inicio: dia(20), lembretes: true }, feitos: [dia(19), dia(10)] })
  await admin('PUT', '/api/cronograma', { perfil: { estado: 'saudavel', lavagens: 3, inicio: dia(15), lembretes: true }, feitos: [dia(14)] })
  const t = (await admin('GET', '/api/painel/uso')).corpo.teste
  assert.deepEqual(t, { perfilCompleto: 1, turmaSemana2: 2, etapaSemana2: 1, diario3: 1 })
  ok('teste fechado: perfil completo, etapa marcada na 2ª semana e diário 3 vezes ou mais')

  console.log(`\nTODOS OS ${n} TESTES DE NÚMEROS DE USO PASSARAM`)
} finally {
  servidor.close(); fs.rmSync(tmp, { recursive: true, force: true })
}
