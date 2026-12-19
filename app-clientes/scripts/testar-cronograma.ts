/**
 * Confere a montagem do cronograma por tipo de cabelo (src/data/sequencia.ts).
 * Rodar: node scripts/testar-cronograma.ts   (Node 22.18+)
 */
import assert from 'node:assert/strict'
import { HIDRATACOES_MIN, montarSequencia, NUTRICOES_MIN, SEQUENCIA_BASE, type Etapa } from '../src/data/sequencia.ts'

let n = 0
const caso = (nome: string, fn: () => void) => { fn(); n++; console.log('ok ', nome) }
const conta = (s: Etapa[], e: Etapa) => s.filter((x) => x === e).length
const ESTADOS = ['saudavel', 'ressecado', 'danificado'] as const
const TIPOS = ['liso', 'ondulado', 'cacheado', 'crespo'] as const

caso('sem tipo de cabelo, a sequência é a de antes', () => {
  for (const e of ESTADOS) assert.deepEqual(montarSequencia({ estado: e }).seq, SEQUENCIA_BASE[e])
})
caso('todo plano tem 12 sessões, começa com hidratação, guarda 4 hidratações e não emenda etapas pesadas', () => {
  for (const estado of ESTADOS) for (const tipo of TIPOS) for (const quimicas of [[], ['descoloracao'], ['alisamento']] as const)
    for (const calor of ['nunca', 'sempre'] as const) for (const incomodos of [[], ['oleosidade']] as const) {
      const { seq } = montarSequencia({ estado, tipo, quimicas: [...quimicas], calor, incomodos: [...incomodos] })
      assert.equal(seq.length, 12)
      assert.equal(seq[0], 'H')
      for (let i = 1; i < seq.length; i++) assert.ok(!(seq[i] === 'R' && seq[i - 1] === 'R'), `${estado}/${tipo}: R seguido`)
      assert.ok(conta(seq, 'H') >= HIDRATACOES_MIN, `${estado}/${tipo}: hidratação demais trocada ${seq.join('')}`)
      assert.doesNotMatch(seq.join(''), /[NR]{3}/, `${estado}/${tipo}: 3 etapas pesadas seguidas ${seq.join('')}`)
    }
})
caso('cacheado e crespo têm o mínimo de nutrições do tipo (fio ressecado já alterna H e N: fica em 5)', () => {
  for (const estado of ESTADOS) for (const tipo of ['cacheado', 'crespo'] as const)
    assert.ok(conta(montarSequencia({ estado, tipo }).seq, 'N') >= Math.min(NUTRICOES_MIN[tipo], 5), `${estado}/${tipo}`)
})
caso('crespo tem mais nutrição que liso no mesmo estado (menos o ressecado, que já está no máximo)', () => {
  for (const estado of ['saudavel', 'danificado'] as const)
    assert.ok(conta(montarSequencia({ estado, tipo: 'crespo' }).seq, 'N') > conta(montarSequencia({ estado, tipo: 'liso' }).seq, 'N'))
})
caso('clareamento garante duas reconstruções e explica o motivo', () => {
  for (const estado of ESTADOS) {
    const r = montarSequencia({ estado, tipo: 'liso', quimicas: ['luzes'] })
    assert.ok(conta(r.seq, 'R') >= 2, estado)
  }
  assert.ok(montarSequencia({ estado: 'saudavel', quimicas: ['descoloracao'] }).ajustes.some((a) => a.id === 'clareamento'))
})
caso('calor quase diário soma uma nutrição', () => {
  const sem = conta(montarSequencia({ estado: 'saudavel', tipo: 'ondulado' }).seq, 'N')
  assert.equal(conta(montarSequencia({ estado: 'saudavel', tipo: 'ondulado', calor: 'sempre' }).seq, 'N'), sem + 1)
})
caso('liso com raiz oleosa fica com no máximo 3 nutrições', () => {
  const r = montarSequencia({ estado: 'saudavel', tipo: 'liso', incomodos: ['oleosidade'], calor: 'sempre' })
  assert.ok(conta(r.seq, 'N') <= 3)
  assert.ok(r.ajustes.some((a) => a.id === 'oleosidade'))
})
caso('cada ajuste aparece uma vez e tem texto', () => {
  const r = montarSequencia({ estado: 'saudavel', tipo: 'crespo', quimicas: ['descoloracao'], calor: 'sempre' })
  assert.equal(new Set(r.ajustes.map((a) => a.id)).size, r.ajustes.length)
  for (const a of r.ajustes) assert.ok(a.titulo && a.texto)
  assert.doesNotMatch(r.ajustes.map((a) => a.texto).join(' '), /garant|cura|milagr/i)
})
console.log(`\n${n} verificações passaram`)
