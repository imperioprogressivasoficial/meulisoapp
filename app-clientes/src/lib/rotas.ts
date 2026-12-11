import { useSyncExternalStore } from 'react'

/** Navegação simples por hash: #/caminho?param=valor */

/* Quem abre um endereço "limpo" (ex.: meuliso.../baixar ou /ajuda) cai na tela certa em vez de ficar sem rota. */
;(function normalizarEndereco() {
  const base = import.meta.env.BASE_URL
  const caminho = location.pathname.startsWith(base) ? location.pathname.slice(base.length - 1) : location.pathname
  if (location.hash || !caminho || caminho === '/' || /\.[a-z0-9]+$/i.test(caminho)) return
  history.replaceState(null, '', base + location.search + '#' + caminho.replace(/\/+$/, ''))
})()

function ler() {
  const h = location.hash.replace(/^#/, '') || '/'
  const [caminho, query = ''] = h.split('?')
  return { caminho: caminho || '/', query }
}
let atual = ler()
let chave = location.hash
const ouvintes = new Set<() => void>()
window.addEventListener('hashchange', () => {
  atual = ler()
  chave = location.hash
  ouvintes.forEach((o) => o())
})

export function useRota() {
  useSyncExternalStore(
    (o) => (ouvintes.add(o), () => ouvintes.delete(o)),
    () => chave,
  )
  const partes = atual.caminho.split('/').filter(Boolean)
  return { caminho: atual.caminho, partes, params: new URLSearchParams(atual.query) }
}

export function navegar(caminho: string) {
  location.hash = caminho
  window.scrollTo({ top: 0 })
}

/** Troca a rota atual sem deixar a antiga no histórico (o botão voltar não volta para uma tela que não existe). */
export function substituir(caminho: string) {
  location.replace('#' + caminho)
}

export function voltar(padrao = '/inicio') {
  if (history.length > 1) history.back()
  else navegar(padrao)
}
