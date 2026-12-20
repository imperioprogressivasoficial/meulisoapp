/** Leitura do teste da mecha (tela em screens/cliente/Diagnostico.tsx). */
import type { Cliente, EstadoFio } from '../types'

export type RespMecha = { toque?: string; agua?: string; elastico?: string; pontas?: string }
const POROSIDADE: Record<string, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta' }
export const DANOS: Record<EstadoFio, string> = { saudavel: 'Baixo', ressecado: 'Médio', danificado: 'Alto' }

/** Lê as respostas do teste. Regras simples e explicáveis; a leitura do teste de elasticidade é prática de salão (ver conhecimento/regras.ts). */
export function lerMecha(r: RespMecha): { estado: EstadoFio; foco: 'H' | 'N' | 'R'; porosidade: string; observacoes: string[] } {
  const toque = r.toque === 'aspero' ? 2 : r.toque === 'medio' ? 1 : 0
  const pontas = r.pontas === 'muitas' ? 2 : r.pontas === 'algumas' ? 1 : 0
  const porosa = r.agua === 'alta'
  const estado: EstadoFio =
    r.elastico === 'chiclete' || (pontas === 2 && (toque === 2 || porosa)) ? 'danificado'
      : r.elastico === 'quebra' || toque > 0 || porosa || pontas > 0 ? 'ressecado'
        : 'saudavel'
  const foco = r.elastico === 'chiclete' ? 'R' : r.elastico === 'quebra' ? 'H' : toque === 2 || pontas === 2 ? 'N' : 'H'

  const obs: string[] = []
  if (r.elastico === 'chiclete') obs.push('Fio que estica como chiclete e não volta está pedindo massa: a reconstrução vem primeiro no seu cronograma.')
  if (r.elastico === 'quebra') obs.push('Fio que quebra quase sem esticar está com pouca água e pouca flexibilidade: a hidratação é a base agora.')
  if (r.elastico === 'volta') obs.push('O fio esticou e voltou: sinal de equilíbrio entre água e massa. Ótima notícia.')
  if (porosa) obs.push('A água entrou na hora: o fio está poroso e perde água rápido também. Finalize com leave-in e use o calor em temperatura baixa.')
  if (r.agua === 'baixa') obs.push('A água ficou por cima: fio mais fechado. Use pouco produto e prefira fórmulas leves para não pesar.')
  if (toque === 2) obs.push('Mecha áspera ao toque pede nutrição: os óleos ajudam a deixar o fio mais escorregadio e com menos frizz.')
  if (pontas === 2) obs.push('Ponta aberta não se fecha com produto. Um corte só nas pontas ajuda o cronograma a render mais.')
  else if (pontas === 1) obs.push('Algumas pontas abertas: vale aparar na próxima ida ao salão.')
  return { estado, foco, porosidade: POROSIDADE[r.agua ?? ''] ?? '—', observacoes: obs }
}

/** Último teste da mecha (os diagnósticos antigos, de questionário, ficam de fora). */
export const ultimoTesteMecha = (c?: Cliente) => c?.diagnosticos.find((d) => d.origem === 'mecha')

