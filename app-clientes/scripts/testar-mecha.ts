/**
 * Confere a leitura do teste da mecha (src/data/testeMecha.ts).
 * Rodar: node scripts/testar-mecha.ts   (Node 22.18+)
 */
import assert from 'node:assert/strict'
import { lerMecha } from '../src/data/testeMecha.ts'

let n = 0
const caso = (nome: string, fn: () => void) => { fn(); n++; console.log('ok ', nome) }

caso('tudo bem: fio saudável, foco em hidratação', () => {
  const r = lerMecha({ toque: 'liso', agua: 'media', elastico: 'volta', pontas: 'inteiras' })
  assert.equal(r.estado, 'saudavel'); assert.equal(r.foco, 'H'); assert.equal(r.porosidade, 'Média')
})
caso('estica como chiclete: danificado, foco em reconstrução', () => {
  const r = lerMecha({ toque: 'liso', agua: 'media', elastico: 'chiclete', pontas: 'inteiras' })
  assert.equal(r.estado, 'danificado'); assert.equal(r.foco, 'R')
  assert.ok(r.observacoes.some((o) => /reconstrução/.test(o)))
})
caso('quebra sem esticar: ressecado, foco em hidratação', () => {
  const r = lerMecha({ toque: 'medio', agua: 'media', elastico: 'quebra', pontas: 'algumas' })
  assert.equal(r.estado, 'ressecado'); assert.equal(r.foco, 'H')
})
caso('áspero e pontas muito abertas: danificado, foco em nutrição e corte', () => {
  const r = lerMecha({ toque: 'aspero', agua: 'alta', elastico: 'volta', pontas: 'muitas' })
  assert.equal(r.estado, 'danificado'); assert.equal(r.foco, 'N'); assert.equal(r.porosidade, 'Alta')
  assert.ok(r.observacoes.some((o) => /corte/.test(o)))
})
caso('só porosa: ressecado', () => {
  assert.equal(lerMecha({ toque: 'liso', agua: 'alta', elastico: 'volta', pontas: 'inteiras' }).estado, 'ressecado')
})
caso('toda combinação dá um resultado com observação e sem promessa', () => {
  for (const toque of ['liso', 'medio', 'aspero']) for (const agua of ['baixa', 'media', 'alta'])
    for (const elastico of ['volta', 'chiclete', 'quebra']) for (const pontas of ['inteiras', 'algumas', 'muitas']) {
      const r = lerMecha({ toque, agua, elastico, pontas })
      assert.ok(r.observacoes.length > 0)
      for (const o of r.observacoes) assert.doesNotMatch(o, /garant|cura|100% |milagr/i)
    }
})
console.log(`\n${n} verificações do teste da mecha passaram`)
