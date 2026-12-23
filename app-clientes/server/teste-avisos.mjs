/** Teste dos avisos de rotina (diário, foto da semana, Jornada) e das preferências. Rodar: node server/teste-avisos.mjs */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { criarServidor } from './app.mjs'
import { CAPITULOS_JORNADA, conteudoDoAviso, rodarAvisos } from './avisos.mjs'
import { rodarLembretes } from './lembretes.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'meuliso-avisos-'))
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
const insc = (id) => ({ endpoint: `https://push.exemplo.com/${id}`, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } })
// 2027-01-10 é domingo; 2027-01-13 é quarta (horário de Salvador, UTC-3)
const em = (dia, h, m = 0) => Date.parse(`${dia}T00:00:00Z`) + (h + 3) * 3_600_000 + m * 60_000

try {
  const ana = aparelho()
  await ana('POST', '/api/cadastro', { email: 'ana@exemplo.com', senha: 'senha-forte-1', nome: 'Ana', aceite: true })

  /* preferências */
  assert.equal((await aparelho()('GET', '/api/avisos')).status, 401)
  const p0 = (await ana('GET', '/api/avisos')).corpo
  assert.deepEqual(p0.preferencias, { cronograma: true, horaCronograma: 9, diario: true, horaDiario: 20, evolucao: true, jornada: true, dicas: true })
  assert.equal(p0.aparelhos, 0)
  assert.equal((await ana('PUT', '/api/avisos', { preferencias: { diario: 'sim' } })).status, 400)
  assert.equal((await ana('PUT', '/api/avisos', { preferencias: { horaDiario: 23 } })).status, 400)
  const p1 = (await ana('PUT', '/api/avisos', { preferencias: { horaDiario: 19, jornada: false } })).corpo.preferencias
  assert.equal(p1.horaDiario, 19); assert.equal(p1.jornada, false); assert.equal(p1.diario, true)
  ok('preferências só com conta, validadas (liga/desliga e hora entre 6h e 20h) e guardadas')

  await ana('POST', '/api/push/inscricao', { inscricao: insc('ana') })
  const db = new DatabaseSync(path.join(dataDir, 'meuliso.db'))
  const fake = []
  const enviar = async (i, c) => { fake.push(c); return 'ok' }

  /* diário: depois da hora escolhida, só se não registrou */
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-12', 18, 50)), 0)
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-12', 19, 5)), 1)
  assert.equal(fake.at(-1).rota, '/diario')
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-12', 19, 30)), 0)
  assert.equal((await ana('PUT', '/api/diario', { dias: [{ data: '2027-01-14', frizz: 2, brilho: 4, maciez: 4 }] })).status, 200)
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-14', 19, 5)), 0)
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-15', 21, 10)), 0)
  ok('lembrete do diário sai na hora escolhida, uma vez por dia, e não sai se ela já registrou ou depois das 21h')

  /* foto da semana: domingo 10h; Jornada desligada */
  fake.length = 0
  await ana('PUT', '/api/avisos', { preferencias: { diario: false } })
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-10', 9, 30)), 0)
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-10', 10, 5)), 1)
  assert.equal(fake.at(-1).rota, '/evolucao')
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-13', 19, 5)), 0) // jornada desligada
  ok('foto da semana no domingo de manhã; tipo desligado não sai')

  /* Jornada: quarta 19h, capítulo em rodízio que existe */
  await ana('PUT', '/api/avisos', { preferencias: { jornada: true } })
  assert.equal(await rodarAvisos(db, enviar, em('2027-01-13', 19, 5)), 1)
  const j = fake.at(-1)
  assert.match(j.rota, /^\/jornada\/[a-z]+$/)
  assert.ok(CAPITULOS_JORNADA.some(([id]) => j.rota === `/jornada/${id}`))
  const ids = new Set(Array.from({ length: 9 }, (_, k) => conteudoDoAviso('jornada', new Date(Date.parse('2027-01-13') + k * 7 * 86_400_000).toISOString().slice(0, 10)).rota))
  assert.equal(ids.size, 9)
  const fonte = fs.readFileSync(new URL('../src/conhecimento/jornada.ts', import.meta.url), 'utf8')
  for (const [id, titulo] of CAPITULOS_JORNADA) {
    assert.ok(fonte.includes(`id: '${id}'`), `capítulo ${id} não existe no app`)
    assert.ok(fonte.includes(titulo), `título do capítulo ${id} diferente do app`)
  }
  ok('Jornada da semana na quarta à noite, passando pelos 9 capítulos (os mesmos do app)')

  /* textos neutros para a tela bloqueada */
  for (const t of ['diario', 'evolucao', 'jornada', 'teste']) {
    const c = conteudoDoAviso(t, '2027-01-13')
    assert.ok(c.titulo.length <= 40 && c.texto.length <= 120, t)
    assert.doesNotMatch(c.titulo + c.texto, /\bAna\b|[0-9]\/5|nota/)
  }
  ok('textos curtos e sem dado pessoal (aparecem na tela bloqueada)')

  /* cronograma desligado nas preferências desliga o lembrete do dia de cuidado */
  await ana('PUT', '/api/lembretes', { agenda: [{ data: '2027-01-12', etapa: 'H' }] })
  await ana('PUT', '/api/avisos', { preferencias: { cronograma: false } })
  assert.equal(await rodarLembretes(db, enviar, em('2027-01-12', 10)), 0)
  await ana('PUT', '/api/avisos', { preferencias: { cronograma: true, horaCronograma: 7 } })
  await ana('PUT', '/api/lembretes', { agenda: [{ data: '2027-01-12', etapa: 'H' }] })
  db.prepare('UPDATE lembretes SET enviado_dia = NULL').run()
  assert.equal(await rodarLembretes(db, enviar, em('2027-01-12', 7, 5)), 1)
  ok('lembrete do dia de cuidado segue o liga/desliga e a hora das preferências')

  /* aviso de teste */
  enviados.length = 0
  const t = await ana('POST', '/api/avisos/teste')
  assert.equal(t.status, 200); assert.equal(t.corpo.enviados, 1); assert.equal(enviados[0].c.tag, 'teste')
  ok('botão "mandar um aviso de teste" chega no aparelho')

  /* excluir a conta apaga preferências e registros */
  await ana('DELETE', '/api/conta')
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM avisos_prefs').get().n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM avisos_enviados').get().n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM push_inscricoes').get().n, 0)
  ok('excluir a conta apaga as preferências, o histórico de avisos e os aparelhos')
  db.close()
  console.log(`\nAvisos: ${n} grupos passaram.`)
} finally {
  servidor.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}
