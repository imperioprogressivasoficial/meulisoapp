/**
 * O que a cliente já descobriu no app (fica no aparelho): telas visitadas, histórias vistas,
 * dicas de primeira visita já mostradas e o dia em que a primeira semana começou.
 */
import { hojeISO } from '../lib/regras'

const ler = <T,>(chave: string, padrao: T): T => { try { const v = localStorage.getItem(chave); return v ? (JSON.parse(v) as T) : padrao } catch { return padrao } }
const gravar = (chave: string, v: unknown) => { try { localStorage.setItem(chave, JSON.stringify(v)) } catch { /* sem armazenamento */ } }
const acrescentar = (chave: string, id: string) => { const l = ler<string[]>(chave, []); if (!l.includes(id)) gravar(chave, [...l, id]) }

export const visitou = (tela: string) => ler<string[]>('ml-visitas', []).includes(tela)
export const registrarVisita = (tela: string) => tela && acrescentar('ml-visitas', tela)

export const historiasVistas = () => ler<string[]>('ml-historias-vistas', [])
export const marcarHistoriaVista = (id: string) => acrescentar('ml-historias-vistas', id)

export const dicaJaVista = (tela: string) => ler<string[]>('ml-dicas-tela', []).includes(tela)
export const marcarDicaVista = (tela: string) => acrescentar('ml-dicas-tela', tela)

export const passosFestejados = () => ler<string[]>('ml-passos-festejados', [])
export const marcarPassoFestejado = (id: string) => acrescentar('ml-passos-festejados', id)

/** Dia 1 da primeira semana: o primeiro dia em que a cliente viu o Início neste aparelho. */
export function inicioDaSemana(clienteId: string): string {
  const chave = `ml-semana1-${clienteId}`
  const salvo = ler<string>(chave, '')
  if (salvo) return salvo
  const hoje = hojeISO()
  gravar(chave, hoje)
  return hoje
}
export const semanaOculta = (clienteId: string) => ler<boolean>(`ml-semana1-oculta-${clienteId}`, false)
export const ocultarSemana = (clienteId: string) => gravar(`ml-semana1-oculta-${clienteId}`, true)
