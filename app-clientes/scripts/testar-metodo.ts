/**
 * Confere as regras do Método Meu Liso (src/data/metodo.ts): quando o fio sobe, fica ou volta de fase.
 * Rodar: node scripts/testar-metodo.ts   (Node 22.18+)
 */
import assert from 'node:assert/strict'
import { avaliarCiclo, ciclosSeguidosNaFase, criteriosDaFase, faseDoEstado, FASES, ORDEM_FASES, type CicloFeito, type SinaisDoCiclo } from '../src/data/metodo.ts'

let n = 0
const caso = (nome: string, fn: () => void) => { fn(); n++; console.log('ok ', nome) }
const reg = (frizz: number, brilho: number, maciez: number, vezes = 5) => Array.from({ length: vezes }, () => ({ frizz, brilho, maciez }))
const sinais = (s: Partial<SinaisDoCiclo> = {}): SinaisDoCiclo => ({ diario: [], diarioAnterior: [], quimicaRecente: false, ...s })

caso('cada estado do fio tem a sua fase, e cada fase volta ao mesmo estado', () => {
  for (const f of ORDEM_FASES) assert.equal(faseDoEstado(FASES[f].estado), f)
})
caso('fez 70% e o diário mostra melhora: sobe uma fase', () => {
  assert.equal(avaliarCiclo('resgate', 9, 12, sinais({ diario: reg(2, 4, 4) }), 0).proxima, 'fortalecimento')
  assert.equal(avaliarCiclo('fortalecimento', 12, 12, sinais({ diario: reg(2, 4, 4) }), 0).proxima, 'equilibrio')
})
caso('melhora comparada ao ciclo anterior também conta', () => {
  assert.equal(avaliarCiclo('resgate', 9, 12, sinais({ diario: reg(3, 3, 3), diarioAnterior: reg(4, 2, 2) }), 0).proxima, 'fortalecimento')
})
caso('fez menos de 70%: fica na mesma fase, mesmo com o fio melhor (nunca desce por ter faltado)', () => {
  const r = avaliarCiclo('fortalecimento', 8, 12, sinais({ diario: reg(1, 5, 5) }), 3)
  assert.equal(r.proxima, 'fortalecimento'); assert.match(r.motivo, /70%/)
})
caso('sem sinal registrado, sobe no 2º ciclo seguido com 70%', () => {
  assert.equal(avaliarCiclo('resgate', 10, 12, sinais(), 0).proxima, 'resgate')
  assert.equal(avaliarCiclo('resgate', 10, 12, sinais(), 1).proxima, 'fortalecimento')
})
caso('química recente ou teste da mecha "danificado" leva ao Resgate, de qualquer fase', () => {
  for (const f of ORDEM_FASES) {
    assert.equal(avaliarCiclo(f, 12, 12, sinais({ quimicaRecente: true, diario: reg(1, 5, 5) }), 5).proxima, 'resgate')
    assert.equal(avaliarCiclo(f, 12, 12, sinais({ teste: 'danificado' }), 5).proxima, 'resgate')
  }
})
caso('no Equilíbrio fica; o teste "ressecado" faz voltar ao Fortalecimento', () => {
  assert.equal(avaliarCiclo('equilibrio', 2, 12, sinais(), 0).proxima, 'equilibrio')
  assert.equal(avaliarCiclo('equilibrio', 12, 12, sinais({ teste: 'ressecado' }), 0).proxima, 'fortalecimento')
})
caso('teste da mecha melhor que a fase conta como sinal de melhora', () => {
  assert.equal(avaliarCiclo('resgate', 9, 12, sinais({ teste: 'saudavel' }), 0).proxima, 'fortalecimento')
})
caso('critérios mostram o que falta, com poucos registros pedindo o diário', () => {
  const c = criteriosDaFase('resgate', 3, 12, sinais({ diario: reg(3, 3, 3, 2) }), 0)
  assert.equal(c[0].ok, false); assert.match(c[0].detalhe, /3 de 12/)
  assert.equal(c[1].ok, false); assert.match(c[1].detalhe, /4 vezes/)
  assert.equal(c[2].ok, false)
})
caso('conta os ciclos seguidos na mesma fase, de trás para frente', () => {
  const ci = (fase: CicloFeito['fase']): CicloFeito => ({ inicio: '2026-01-05', fim: '2026-02-01', fase, lavagens: 3, feitas: 10, total: 12, motivo: 'completo' })
  assert.equal(ciclosSeguidosNaFase([ci('resgate'), ci('fortalecimento'), ci('fortalecimento')], 'fortalecimento'), 2)
  assert.equal(ciclosSeguidosNaFase([ci('fortalecimento'), ci('resgate')], 'fortalecimento'), 0)
})
console.log(`\nMétodo: ${n} casos passaram.`)
