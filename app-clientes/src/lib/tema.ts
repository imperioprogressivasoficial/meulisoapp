/** Aparência do app: automática (segue o celular), clara ou escura. Guardada neste aparelho. */
import { useSyncExternalStore } from 'react'

export type PreferenciaTema = 'auto' | 'claro' | 'escuro'
const CHAVE = 'ml-tema'
const consulta = () => window.matchMedia('(prefers-color-scheme: dark)')

export function lerPreferencia(): PreferenciaTema {
  try {
    const v = localStorage.getItem(CHAVE)
    return v === 'claro' || v === 'escuro' ? v : 'auto'
  } catch { return 'auto' }
}

const ouvintes = new Set<() => void>()
let atual = lerPreferencia()

export function temaEfetivo(p: PreferenciaTema = atual): 'claro' | 'escuro' {
  return p === 'auto' ? (consulta().matches ? 'escuro' : 'claro') : p
}

/** Aplica no <html> e na cor da barra do navegador. */
export function aplicarTema() {
  const t = temaEfetivo()
  const raiz = document.documentElement
  // Safari do iPhone fora do app instalado: a barra de baixo fica por cima da página
  const ios = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const instalado = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  raiz.classList.toggle('ios-navegador', ios && !instalado)
  raiz.dataset.tema = t
  raiz.style.colorScheme = t
  const cor = t === 'escuro' ? '#0E0D0C' : '#FFFFFF'
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', cor))
}

export function definirTema(p: PreferenciaTema) {
  atual = p
  try { if (p === 'auto') localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, p) } catch { /* sem armazenamento */ }
  aplicarTema()
  ouvintes.forEach((o) => o())
}

/** Chamar uma vez ao abrir o app. */
export function iniciarTema() {
  aplicarTema()
  consulta().addEventListener('change', () => { if (atual === 'auto') aplicarTema() })
}

export function usePreferenciaTema() {
  return useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), () => atual)
}
