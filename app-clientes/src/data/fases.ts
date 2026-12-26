/** As partes do primeiro acesso (telas de passagem em screens/cliente/Fases.tsx). */
export type IdFase = 'experiencia' | 'entenda' | 'cabelo' | 'plano' | 'conta'
export interface Fase { id: IdFase; nome: string }

const TODAS: Fase[] = [
  { id: 'experiencia', nome: 'Experiência' },
  { id: 'entenda', nome: 'Entenda' },
  { id: 'cabelo', nome: 'Seu cabelo' },
  { id: 'plano', nome: 'Seu plano' },
  { id: 'conta', nome: 'Sua conta' },
]
/** Quem chega pelo QR Code da Império começa contando como foi o atendimento. */
export const FASES_IMPERIO = TODAS
export const FASES_GERAL = TODAS.filter((f) => f.id !== 'experiencia')

