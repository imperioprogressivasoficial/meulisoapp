/** Cor, nome e o que cada etapa repõe: usado pelos ícones próprios das etapas. */
export type EtapaIcone = 'H' | 'N' | 'R'

export const COR_ETAPA: Record<EtapaIcone, { cor: string; fundo: string; nome: string; sobre: string }> = {
  H: { cor: '#7DB9C8', fundo: '#E5F2F5', nome: 'Hidratação', sobre: 'água' },
  N: { cor: '#D9A441', fundo: '#F8ECD2', nome: 'Nutrição', sobre: 'óleo' },
  R: { cor: '#B9774E', fundo: '#F3E1D3', nome: 'Reconstrução', sobre: 'proteína' },
}
