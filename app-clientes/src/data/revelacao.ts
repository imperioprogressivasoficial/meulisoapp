/**
 * Momento 3 do resultado: a revelação do fim do ciclo de 4 semanas.
 * Junta só o que é dela: a foto do antes e a mais recente, as médias do diário no começo
 * e no fim do ciclo e quantos cuidados ela fez. Nada de média de outras clientes.
 */
import { useSyncExternalStore } from 'react'
import type { Cliente } from '../types'
import type { CicloFeito } from './metodo'
import { METRICAS, type Metrica, type RegistroDiario } from './diario'
import { diasEntre, somarDias } from '../lib/regras'

export interface MetricaRevelada { id: Metrica; nome: string; de: number; para: number; melhorou: boolean; igual: boolean }
export interface Revelacao {
  inicio: string; fim: string; feitas: number; total: number
  antes?: { id: string; data: string }; depois?: { id: string; data: string }
  metricas: MetricaRevelada[]
  titulo: string; frase: string
}

const media = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length
const umaCasa = (n: number) => Math.round(n * 10) / 10

export function montarRevelacao(c: Cliente, ciclo: CicloFeito, registros: RegistroDiario[]): Revelacao {
  const fotos = c.fotos.filter((f) => f.tipo === 'evolucao').sort((a, b) => a.data.localeCompare(b.data))
  const antes = fotos[0]
  // a mais recente, de pelo menos 1 semana depois do antes
  const depois = [...fotos].reverse().find((f) => antes && f.id !== antes.id && diasEntre(antes.data, f.data) >= 7)

  // começo do ciclo: os 10 primeiros dias; fim: os 10 últimos (e até 3 dias depois)
  const comeco = registros.filter((r) => r.data >= ciclo.inicio && r.data <= somarDias(ciclo.inicio, 9))
  const final = registros.filter((r) => r.data >= somarDias(ciclo.fim, -9) && r.data <= somarDias(ciclo.fim, 3) && !comeco.includes(r))
  const metricas: MetricaRevelada[] = comeco.length >= 2 && final.length >= 2
    ? METRICAS.map((m) => {
      const de = umaCasa(media(comeco.map((r) => r[m.id])))
      const para = umaCasa(media(final.map((r) => r[m.id])))
      const delta = m.melhorAlto ? para - de : de - para
      return { id: m.id, nome: m.nome, de, para, melhorou: delta >= 0.5, igual: Math.abs(delta) < 0.5 }
    })
    : []

  const melhoraram = metricas.filter((m) => m.melhorou).length
  const pioraram = metricas.filter((m) => !m.melhorou && !m.igual).length
  const quase = ciclo.total > 0 && ciclo.feitas / ciclo.total >= 0.75
  let titulo: string, frase: string
  if (metricas.length && melhoraram > 0 && pioraram === 0) {
    titulo = 'Seu liso está ainda mais bonito'
    frase = `${melhoraram === 1 ? 'Uma das suas notas melhorou' : 'Suas notas melhoraram'} em 4 semanas de cuidado. Foi você que fez isso.`
  } else if (metricas.length && pioraram === 0) {
    titulo = 'Seu liso se manteve firme'
    frase = 'As suas notas do começo e do fim do mês ficaram no mesmo nível. Manter o liso bonito é exatamente o objetivo.'
  } else if (metricas.length) {
    titulo = 'Seu cabelo pediu mais atenção'
    frase = 'Algumas notas caíram neste mês. O seu próximo ciclo já foi ajustado para cuidar disso.'
  } else if (quase) {
    titulo = 'Você cuidou do seu liso'
    frase = `Foram ${ciclo.feitas} de ${ciclo.total} cuidados em 4 semanas. Registre o diário no próximo ciclo para ver os seus números aqui.`
  } else {
    titulo = 'Seu primeiro ciclo terminou'
    frase = 'O próximo ciclo começa agora. Registre o diário e faça os cuidados para ver a sua evolução aqui no fim.'
  }
  return { inicio: ciclo.inicio, fim: ciclo.fim, feitas: ciclo.feitas, total: ciclo.total, antes, depois, metricas, titulo, frase }
}

/* ---------- revelação pendente (aparece uma vez, quando o ciclo fecha) ---------- */
const CHAVE = (id: string) => `ml-revelacao-${id}`
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((o) => o())
export function marcarRevelacao(id: string, inicio: string) {
  try { localStorage.setItem(CHAVE(id), inicio) } catch { /* sem armazenamento */ }
  avisar()
}
export function limparRevelacao(id: string) {
  try { localStorage.removeItem(CHAVE(id)) } catch { /* sem armazenamento */ }
  avisar()
}
const ler = (id: string) => { try { return localStorage.getItem(CHAVE(id)) } catch { return null } }
export const useRevelacaoPendente = (id: string) =>
  useSyncExternalStore((o) => (ouvintes.add(o), () => { ouvintes.delete(o) }), () => (id ? ler(id) : null))
