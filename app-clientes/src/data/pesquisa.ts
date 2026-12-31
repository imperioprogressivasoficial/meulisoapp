/**
 * Questionário curto do teste fechado: aparece no Início na 1ª semana (a partir do 7º dia de conta)
 * e na 3ª semana (a partir do 21º dia). Só no modo conectado; cada um é respondido uma vez.
 */
import type { Cliente } from '../types'
import { diasEntre, hojeISO } from '../lib/regras'
import { modoNuvem } from './nuvem'
import { ehAppDaLoja } from '../lib/assinatura'

export type SemanaPesquisa = 1 | 3
export type Pagaria = 'nada' | 'ate-10' | '10-20' | '20-30' | 'mais-30'

export const FAIXAS: { id: Pagaria; rotulo: string }[] = [
  { id: 'nada', rotulo: 'Só usaria se fosse grátis' },
  { id: 'ate-10', rotulo: 'Até R$ 10 por mês' },
  { id: '10-20', rotulo: 'De R$ 10 a R$ 20 por mês' },
  { id: '20-30', rotulo: 'De R$ 20 a R$ 30 por mês' },
  { id: 'mais-30', rotulo: 'Mais de R$ 30 por mês' },
]

/** Qual questionário a cliente ainda tem para responder hoje (ou nenhum). */
export function pesquisaPendente(c: Cliente, hoje = hojeISO()): SemanaPesquisa | undefined {
  // o questionário do teste fechado pergunta preço: fica fora do app das lojas
  if (!modoNuvem() || !c.criadoEm || ehAppDaLoja()) return undefined
  const dias = diasEntre(c.criadoEm, hoje)
  const feitas = c.pesquisas ?? []
  if (dias >= 21 && !feitas.includes(3)) return 3
  if (dias >= 7 && dias < 21 && !feitas.includes(1)) return 1
  return undefined
}
