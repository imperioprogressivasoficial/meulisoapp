/**
 * Confere a base de conhecimento: ids únicos, fontes existentes, regras 'consolidada'/'consenso' com fonte,
 * e que cada etapa do cronograma e cada tipo de cabelo tem ao menos uma regra.
 * Rodar: node scripts/testar-conhecimento.ts   (Node 22.18+)
 */
import assert from 'node:assert/strict'
import { REGRAS, regrasDaEtapa, dicaLavagem } from '../src/conhecimento/regras.ts'
import { FONTES } from '../src/conhecimento/fontes.ts'
import { CAPITULOS } from '../src/conhecimento/jornada.ts'

let n = 0
const caso = (nome: string, fn: () => void) => { fn(); n++; console.log('ok ', nome) }

caso('ids de regras e de fontes são únicos', () => {
  assert.equal(new Set(REGRAS.map((r) => r.id)).size, REGRAS.length)
  assert.equal(new Set(FONTES.map((f) => f.id)).size, FONTES.length)
})
caso('toda fonte citada existe', () => {
  const ids = new Set(FONTES.map((f) => f.id))
  for (const r of REGRAS) for (const f of r.fontes) assert.ok(ids.has(f), `${r.id} cita fonte inexistente: ${f}`)
})
caso("regra 'consolidada' ou 'consenso' tem fonte", () => {
  for (const r of REGRAS) if (r.confianca !== 'a-validar') assert.ok(r.fontes.length > 0, `${r.id} sem fonte`)
})
caso('toda etapa tem ao menos uma regra', () => {
  for (const e of ['H', 'N', 'R'] as const) assert.ok(regrasDaEtapa(e).length > 0, `etapa ${e} sem regra`)
})
caso('todo tipo de cabelo tem dica de lavagem', () => {
  for (const t of ['liso', 'ondulado', 'cacheado', 'crespo'] as const) assert.ok(dicaLavagem(t), t)
})
caso('textos sem promessa de resultado', () => {
  for (const r of REGRAS) assert.doesNotMatch(r.texto, /garant|cura|100% |milagr/i, r.id)
})
caso('Jornada do fio: todo fato cita fonte que existe', () => {
  const ids = new Set(FONTES.map((f) => f.id))
  assert.equal(new Set(CAPITULOS.map((c) => c.id)).size, CAPITULOS.length)
  for (const c of CAPITULOS) for (const f of c.fatos) {
    assert.ok(f.fontes.length > 0, `${c.id}: fato sem fonte`)
    for (const id of f.fontes) assert.ok(ids.has(id), `${c.id} cita fonte inexistente: ${id}`)
    assert.doesNotMatch(f.texto, /garant|100% |milagr/i, c.id)
  }
})
console.log(`\n${n} verificações passaram`)
