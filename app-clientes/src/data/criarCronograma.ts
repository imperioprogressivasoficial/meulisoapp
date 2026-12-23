/** Monta o cronograma na hora com as respostas do cadastro (sem perguntar de novo). */
import type { Cliente } from '../types'
import { hojeISO } from '../lib/regras'
import { cronogramaDasRespostas } from './perfilCabelo'
import { salvarPerfil, segundaDe } from './cronograma'

export function criarCronogramaDasRespostas(c: Cliente): boolean {
  const r = cronogramaDasRespostas(c)
  if (!r) return false
  salvarPerfil(c.id, { estado: r.estado, lavagens: r.lavagens, inicio: segundaDe(hojeISO()), lembretes: r.lembretes })
  return true
}
