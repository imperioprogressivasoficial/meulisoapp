/**
 * Mantém a tela de entrada aberta enquanto a animação de "criando sua conta" termina,
 * mesmo que a conta já tenha sido criada (senão o app pula direto para o Início).
 */
import { useSyncExternalStore } from 'react'

let segurando = false
const ouvintes = new Set<() => void>()
export function segurarEntrada(v: boolean) { segurando = v; ouvintes.forEach((f) => f()) }
export function useEntradaSegura() {
  return useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => segurando)
}
