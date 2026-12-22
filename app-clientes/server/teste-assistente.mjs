/**
 * Teste da assistente com a API da Anthropic falsa (nenhuma chamada sai do computador).
 * Confere o formato do pedido (modelo, cache do sistema, formato JSON), a triagem de saúde,
 * o limite por dia, a liberação só para a equipe e o painel das 30 perguntas de teste.
 * Rodar: node server/teste-assistente.mjs
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { criarServidor } from './app.mjs'
import { MODELO, SISTEMA, triagem, perfilDaCliente } from './assistente.mjs'
import { PERGUNTAS_TESTE } from './perguntas-teste.mjs'

/* ---------- API falsa ---------- */
const pedidos = []
let modo = 'ok' // 'ok' | 'recusa' | 'erro' | 'quimica'
async function apiFalsa(url, init) {
  const corpo = JSON.parse(init.body)
  pedidos.push({ url: String(url), headers: new Headers(init.headers), corpo })
  if (modo === 'erro') return new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'falhou' } }), { status: 500, headers: { 'content-type': 'application/json' } })
  const resposta = modo === 'quimica'
    ? { resposta: 'Hidrate em casa e faça a avaliação na loja.', encaminhar: 'loja' }
    : { resposta: 'Lave com shampoo suave e hidrate do comprimento às pontas.', encaminhar: 'nenhum' }
  const msg = {
    id: 'msg_teste', type: 'message', role: 'assistant', model: MODELO,
    content: modo === 'recusa' ? [] : [{ type: 'text', text: JSON.stringify(resposta) }],
    stop_reason: modo === 'recusa' ? 'refusal' : 'end_turn', stop_sequence: null,
    usage: { input_tokens: 20, output_tokens: 30, cache_creation_input_tokens: 0, cache_read_input_tokens: 2500 },
  }
  return new Response(JSON.stringify(msg), { status: 200, headers: { 'content-type': 'application/json' } })
}

function subir(env) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-ia-'))
  const dist = path.join(tmp, 'dist')
  fs.mkdirSync(dist, { recursive: true })
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Meu Liso</title>')
  const servidor = criarServidor({ dataDir: path.join(tmp, 'dados'), dist, env, opcoesAssistente: { fetch: apiFalsa, maxRetries: 0 } })
  return { tmp, servidor }
}
async function base(servidor) {
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
  return `http://127.0.0.1:${servidor.address().port}`
}
function aparelho(BASE) {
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

/* ---------- partes puras ---------- */
assert.equal(triagem('Meu cabelo está caindo muito')?.encaminhar, 'dermatologista')
assert.equal(triagem('Queimei o couro cabeludo com a progressiva')?.encaminhar, 'dermatologista')
assert.equal(triagem('Tenho caspa e coceira')?.encaminhar, 'dermatologista')
assert.equal(triagem('Queimei o fio com a chapinha, e agora?'), null)
assert.equal(triagem('Posso hidratar depois da progressiva?'), null)
ok('triagem: queda, pele irritada e caspa vão direto ao dermatologista; dúvida de fio segue para a IA')

assert.equal(perfilDaCliente({ tipoCabelo: 'crespo', estado: 'ressecado', quimicas: ['nenhuma'], lavagens: 2 }), 'cabelo crespo; fio ressecado; lava 2x por semana')
assert.equal(perfilDaCliente(null), '')
assert.ok(SISTEMA.includes('<base_do_meu_liso>') && SISTEMA.includes('Hidratação') && !/validar com o material/i.test(SISTEMA))
assert.equal(PERGUNTAS_TESTE.length, 30)
assert.equal(new Set(PERGUNTAS_TESTE).size, 30)
ok('perfil curto da cliente, sistema com a base (sem notas internas) e 30 perguntas de teste únicas')

/* ---------- sem chave: assistente some ---------- */
{
  const { tmp, servidor } = subir({ ADMIN_EMAILS: 'equipe@exemplo.com' })
  try {
    const B = await base(servidor)
    const eq = aparelho(B)
    await eq('POST', '/api/cadastro', conta('equipe@exemplo.com'))
    assert.deepEqual((await eq('GET', '/api/assistente')).corpo, { disponivel: false })
    assert.equal((await eq('POST', '/api/assistente', { pergunta: 'Oi, tudo bem?' })).status, 404)
    assert.equal((await eq('POST', '/api/painel/assistente/teste', {})).status, 503)
    assert.equal((await eq('GET', '/api/painel/assistente')).corpo.configurada, false)
    ok('sem ANTHROPIC_API_KEY a assistente não aparece e o teste avisa que falta a chave')
  } finally { servidor.close(); fs.rmSync(tmp, { recursive: true, force: true }) }
}

/* ---------- com chave ---------- */
const { tmp, servidor } = subir({ ADMIN_EMAILS: 'equipe@exemplo.com', ANTHROPIC_API_KEY: 'chave-falsa', ASSISTENTE_LIMITE_DIA: '3' })
try {
  const B = await base(servidor)
  const ana = aparelho(B), eq = aparelho(B)
  await ana('POST', '/api/cadastro', conta('ana@exemplo.com'))
  await eq('POST', '/api/cadastro', conta('equipe@exemplo.com'))
  await ana('PUT', '/api/onboarding', { onboarding: { tipoCabelo: 'cacheado', estado: 'ressecado', lavagens: 3 } })

  assert.deepEqual((await ana('GET', '/api/assistente')).corpo, { disponivel: false })
  assert.equal((await ana('POST', '/api/assistente', { pergunta: 'Como hidratar?' })).status, 404)
  assert.equal((await eq('GET', '/api/assistente')).corpo.disponivel, true)
  ok('antes da liberação, só a equipe usa a assistente')
} finally { servidor.close(); fs.rmSync(tmp, { recursive: true, force: true }) }

const s2 = subir({ ADMIN_EMAILS: 'equipe@exemplo.com', ANTHROPIC_API_KEY: 'chave-falsa', ASSISTENTE_LIBERADO: '1', ASSISTENTE_LIMITE_DIA: '3' })
try {
  const B = await base(s2.servidor)
  const ana = aparelho(B), bia = aparelho(B), eq = aparelho(B)
  await ana('POST', '/api/cadastro', conta('ana@exemplo.com'))
  await bia('POST', '/api/cadastro', conta('bia@exemplo.com'))
  await eq('POST', '/api/cadastro', conta('equipe@exemplo.com'))
  await ana('PUT', '/api/onboarding', { onboarding: { tipoCabelo: 'cacheado', estado: 'ressecado', lavagens: 3 } })

  assert.deepEqual((await ana('GET', '/api/assistente')).corpo, { disponivel: true, limite: 3, restantes: 3, consentido: false })
  pedidos.length = 0
  assert.equal((await ana('POST', '/api/assistente', { pergunta: 'Como hidratar?' })).status, 403)
  assert.equal(pedidos.length, 0)
  assert.equal((await ana('PUT', '/api/consentimento/ia', { aceito: 'sim' })).status, 400)
  assert.deepEqual((await ana('PUT', '/api/consentimento/ia', { aceito: true })).corpo, { consentido: true })
  assert.equal((await ana('GET', '/api/assistente')).corpo.consentido, true)
  await bia('PUT', '/api/consentimento/ia', { aceito: true }); await eq('PUT', '/api/consentimento/ia', { aceito: true })
  ok('nada vai para a IA antes de a cliente aceitar; o aceite fica guardado')
  assert.equal((await aparelho(B)('POST', '/api/assistente', { pergunta: 'Como hidratar?' })).status, 401)
  assert.equal((await ana('POST', '/api/assistente', { pergunta: '' })).status, 400)
  assert.equal((await ana('POST', '/api/assistente', { pergunta: 'x'.repeat(501) })).status, 400)
  ok('liberada: a cliente vê o limite; pergunta vazia ou longa demais é recusada; sem login, 401')

  pedidos.length = 0
  const r1 = await ana('POST', '/api/assistente', { pergunta: 'Como hidratar meus cachos?' })
  assert.equal(r1.status, 201)
  assert.equal(r1.corpo.encaminhar, 'nenhum'); assert.equal(r1.corpo.restantes, 2); assert.ok(r1.corpo.id)
  assert.equal(pedidos.length, 1)
  const p = pedidos[0]
  assert.match(p.url, /\/v1\/messages(\?|$)/)
  assert.equal(p.headers.get('authorization'), 'Bearer chave-falsa') // o SDK manda a chave neste cabeçalho
  assert.match(p.headers.get('anthropic-beta') ?? '', /server-side-fallback-2026-07-01/)
  assert.equal(p.corpo.model, 'claude-opus-5-5')
  assert.equal(p.corpo.fallbacks, 'default')
  assert.equal(p.corpo.output_config.effort, 'low')
  assert.equal(p.corpo.output_config.format.type, 'json_schema')
  assert.deepEqual(p.corpo.output_config.format.schema.properties.encaminhar.enum, ['nenhum', 'loja', 'dermatologista'])
  assert.equal(p.corpo.system.length, 1)
  assert.deepEqual(p.corpo.system[0].cache_control, { type: 'ephemeral' })
  assert.equal(p.corpo.system[0].text, SISTEMA)
  assert.equal(p.corpo.thinking, undefined)
  const ultima = p.corpo.messages.at(-1)
  assert.equal(ultima.role, 'user')
  assert.match(ultima.content, /Perfil da cliente: cabelo cacheado; fio ressecado; lava 3x por semana\./)
  assert.match(ultima.content, /Pergunta: Como hidratar meus cachos\?/)
  assert.ok(!JSON.stringify(p.corpo).includes('ana@exemplo.com'), 'e-mail da cliente não vai para a API')
  ok('pedido à API: Opus 5.5, fallback, esforço baixo, JSON com encaminhamento, sistema em cache, perfil sem e-mail')

  pedidos.length = 0
  const r2 = await ana('POST', '/api/assistente', {
    pergunta: 'E no cabelo ressecado?',
    historico: [{ pergunta: 'Como hidratar meus cachos?', resposta: r1.corpo.resposta }, { pergunta: 5 }],
  })
  assert.equal(r2.status, 201)
  assert.deepEqual(pedidos[0].corpo.messages.map((m) => m.role), ['user', 'assistant', 'user'])
  assert.equal(pedidos[0].corpo.system[0].text, SISTEMA, 'o prefixo em cache não muda entre perguntas')
  ok('conversa: o histórico válido vai junto e o sistema continua idêntico (cache)')

  pedidos.length = 0
  const r3 = await ana('POST', '/api/assistente', { pergunta: 'Meu cabelo está caindo muito, o que faço?' })
  assert.equal(r3.status, 201); assert.equal(r3.corpo.encaminhar, 'dermatologista'); assert.equal(pedidos.length, 0)
  assert.equal(r3.corpo.restantes, 0)
  const r4 = await ana('POST', '/api/assistente', { pergunta: 'Posso usar óleo?' })
  assert.equal(r4.status, 429); assert.match(r4.corpo.erro, /3 perguntas de hoje/)
  ok('queda vai ao dermatologista sem chamar a IA; a 4ª pergunta do dia é barrada')

  assert.equal((await ana('POST', '/api/assistente/util', { id: r1.corpo.id, util: true })).status, 200)
  assert.equal((await bia('POST', '/api/assistente/util', { id: r1.corpo.id, util: false })).status, 404)
  assert.equal((await ana('POST', '/api/assistente/denunciar', { id: r1.corpo.id, motivo: 'qualquer' })).status, 400)
  assert.equal((await bia('POST', '/api/assistente/denunciar', { id: r1.corpo.id, motivo: 'incorreta' })).status, 404)
  assert.equal((await ana('POST', '/api/assistente/denunciar', { id: r1.corpo.id, motivo: 'perigosa' })).status, 200)
  ok('"ajudou?" e "denunciar resposta" só valem para a própria resposta')

  modo = 'quimica'
  assert.equal((await bia('POST', '/api/assistente', { pergunta: 'Posso fazer progressiva em cabelo descolorido?' })).corpo.encaminhar, 'loja')
  modo = 'recusa'
  const rr = await bia('POST', '/api/assistente', { pergunta: 'Pergunta estranha' })
  assert.equal(rr.status, 201); assert.match(rr.corpo.resposta, /não consigo responder/)
  modo = 'erro'
  const re = await bia('POST', '/api/assistente', { pergunta: 'Como nutrir?' })
  assert.equal(re.status, 503); assert.match(re.corpo.erro, /não respondeu agora/)
  assert.equal((await bia('GET', '/api/assistente')).corpo.restantes, 1, 'falha da API não gasta pergunta')
  modo = 'ok'
  ok('química encaminha para a loja; recusa vira resposta gentil; erro da API dá 503 e não conta')

  const exp = await ana('GET', '/api/exportar')
  assert.equal(exp.corpo.assistente.length, 3)
  assert.equal((await ana('GET', '/api/painel/assistente')).status, 404)
  const painel = await eq('GET', '/api/painel/assistente')
  assert.equal(painel.status, 200)
  assert.equal(painel.corpo.configurada, true); assert.equal(painel.corpo.liberada, true)
  assert.equal(painel.corpo.hoje, 5); assert.equal(painel.corpo.ajudou, 1)
  assert.ok(!JSON.stringify(painel.corpo).includes('@exemplo.com'), 'painel sem e-mail')
  assert.equal(painel.corpo.teste.length, 30); assert.equal(painel.corpo.teste[0].resposta, undefined)
  ok('a cliente exporta as perguntas dela; a equipe vê o painel sem nome nem e-mail')

  pedidos.length = 0
  const t = await eq('POST', '/api/painel/assistente/teste', {})
  assert.deepEqual(t.corpo, { rodadas: 30, falhas: 0 })
  const chamadas = pedidos.length
  assert.ok(chamadas >= 26 && chamadas < 30, 'as perguntas de saúde não chamam a IA')
  const pt = (await eq('GET', '/api/painel/assistente')).corpo.teste
  assert.ok(pt.every((x) => x.resposta && x.aprovada === null))
  assert.equal((await eq('PUT', '/api/painel/assistente/teste/1', { aprovada: true })).status, 200)
  assert.equal((await eq('PUT', '/api/painel/assistente/teste/2', { aprovada: false })).status, 200)
  assert.equal((await eq('PUT', '/api/painel/assistente/teste/3', { aprovada: 'talvez' })).status, 400)
  assert.equal((await ana('PUT', '/api/painel/assistente/teste/1', { aprovada: true })).status, 404)
  const pt2 = (await eq('GET', '/api/painel/assistente')).corpo.teste
  assert.equal(pt2[0].aprovada, 1); assert.equal(pt2[1].aprovada, 0)
  // rodar de novo só as que faltam: nenhuma
  pedidos.length = 0
  assert.deepEqual((await eq('POST', '/api/painel/assistente/teste', {})).corpo, { rodadas: 0, falhas: 0 })
  assert.equal(pedidos.length, 0)
  ok('30 perguntas de teste rodam pelo painel, a equipe aprova ou reprova cada resposta')

  console.log(`\nTODOS OS ${n} TESTES DA ASSISTENTE PASSARAM`)
} finally {
  s2.servidor.close(); fs.rmSync(s2.tmp, { recursive: true, force: true })
}
