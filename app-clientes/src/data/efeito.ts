/**
 * Momento 2 do resultado: liga um cuidado feito ao que ela registrou no diário.
 * Compara o último registro antes da etapa (até 4 dias antes) com o primeiro registro
 * depois dela (no mesmo dia ou até 3 dias depois). Só fala de melhora de verdade:
 * pelo menos 1 ponto, com os números dela. É "depois da", não "por causa da".
 */
import type { RegistroDiario, Metrica } from './diario'
import type { Sessao } from './cronograma'
import { ETAPA } from './etapas'
import { diasEntre, formatarData, hojeISO } from '../lib/regras'

export interface Efeito { metrica: Metrica; nome: string; de: number; para: number; etapa: string; data: string; depoisEm: string; texto: string }

const NOME: Record<Metrica, string> = { frizz: 'frizz', brilho: 'brilho', maciez: 'maciez' }

export function efeitoDoCuidado(registros: RegistroDiario[], plano: Sessao[], hoje = hojeISO()): Efeito | undefined {
  const feitas = plano.filter((s) => s.feita && s.data <= hoje && diasEntre(s.data, hoje) <= 10).sort((a, b) => b.data.localeCompare(a.data))
  for (const s of feitas) {
    const antes = [...registros].reverse().find((r) => r.data < s.data && diasEntre(r.data, s.data) <= 4)
    const depois = registros.find((r) => r.data >= s.data && diasEntre(s.data, r.data) <= 3)
    if (!antes || !depois) continue
    // a melhora maior: brilho e maciez subindo, frizz descendo
    const ganhos = (['brilho', 'maciez', 'frizz'] as Metrica[]).map((m) => ({ m, g: m === 'frizz' ? antes[m] - depois[m] : depois[m] - antes[m] }))
    const melhor = ganhos.sort((a, b) => b.g - a.g)[0]!
    if (melhor.g < 1) continue
    const m = melhor.m
    const etapa = ETAPA[s.etapa].nome.toLowerCase()
    const dia = formatarData(s.data, { weekday: 'long' }).replace('-feira', '')
    const verbo = m === 'frizz' ? 'caiu' : 'subiu'
    const artigo = m === 'maciez' ? 'Sua' : 'Seu'
    return {
      metrica: m, nome: NOME[m], de: antes[m], para: depois[m], etapa, data: s.data, depoisEm: depois.data,
      texto: `${artigo} ${NOME[m]} ${verbo} de ${antes[m]} para ${depois[m]} depois da ${etapa} de ${dia}.`,
    }
  }
  return undefined
}
