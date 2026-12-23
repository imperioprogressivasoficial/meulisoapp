/**
 * Fases do cabelo: o ano de cuidados em ciclos.
 *
 * O ano tem 13 ciclos de 4 semanas. Cada ciclo é um cronograma (hidratação, nutrição e reconstrução nos
 * dias de lavagem). O fio passa por 3 fases, e a fase define o estado usado para montar o cronograma:
 *
 *   1. Resgate        → fio danificado ou química recente: devolver água e reconstruir com cuidado.
 *   2. Fortalecimento → fio ressecado: repor óleos e fechar a cutícula, com reconstrução na medida.
 *   3. Equilíbrio     → fio saudável: manter, com hidratação de base e pouca reconstrução.
 *
 * Ao fim de cada ciclo o app avalia o ciclo e decide a fase do próximo (avaliarCiclo):
 *   - química nos últimos 30 dias ou teste da mecha "danificado" no ciclo → volta (ou fica) no Resgate;
 *   - teste da mecha "ressecado" estando no Equilíbrio → volta ao Fortalecimento;
 *   - fez 70% das etapas E o fio deu sinal de melhora (diário ou teste da mecha) → avança uma fase;
 *   - fez 70% das etapas por 2 ciclos seguidos na mesma fase → avança mesmo sem sinal registrado;
 *   - fez menos de 70% → fica na mesma fase (nunca volta só por ter faltado).
 *
 * Arquivo sem React: só regras, para poder ser testado e reutilizado.
 */
import type { EstadoFio } from '../types'
import type { ChaveFoto } from './fotos'

export type Fase = 'resgate' | 'fortalecimento' | 'equilibrio'
export const ORDEM_FASES: Fase[] = ['resgate', 'fortalecimento', 'equilibrio']
export const CICLOS_NO_ANO = 13
export const DIAS_DO_CICLO = 28
export const ADESAO_MINIMA = 0.7

export const FASES: Record<Fase, {
  numero: number; nome: string; estado: EstadoFio; resumo: string; objetivo: string
  foco: string[]; sinais: string[]
}> = {
  resgate: {
    numero: 1, nome: 'Resgate', estado: 'danificado',
    resumo: 'Fio fragilizado ou com química recente.',
    objetivo: 'Devolver água ao fio e reconstruir aos poucos, sem pesar.',
    foco: ['Hidratação é a base: ela vem em quase toda lavagem.', 'Reconstrução na medida, nunca duas seguidas.', 'Calor só com protetor térmico, e o mínimo possível.', 'Depois de química, só hidratação nas 2 primeiras semanas.'],
    sinais: ['O fio para de quebrar ao pentear.', 'Molhado, ele estica e volta (sem virar "chiclete").', 'O diário mostra maciez subindo.'],
  },
  fortalecimento: {
    numero: 2, nome: 'Fortalecimento', estado: 'ressecado',
    resumo: 'Fio inteiro, mas áspero, com frizz e pontas secas.',
    objetivo: 'Repor óleos, fechar a cutícula e firmar a fibra.',
    foco: ['Nutrição ganha espaço para controlar frizz e pontas.', 'Reconstrução a cada 1 ou 2 semanas.', 'Finalize sempre com leave-in.'],
    sinais: ['Menos frizz no dia a dia.', 'Pontas macias ao toque.', 'Brilho aparecendo no diário.'],
  },
  equilibrio: {
    numero: 3, nome: 'Equilíbrio', estado: 'saudavel',
    resumo: 'Fio macio, com brilho e movimento.',
    objetivo: 'Manter o que você conquistou com o mínimo de esforço.',
    foco: ['Hidratação de base, nutrição para o brilho.', 'Reconstrução só quando o fio pedir.', 'Refaça o teste da mecha a cada ciclo para não perder o ponto.'],
    sinais: ['Você está no topo do método: aqui o objetivo é ficar.'],
  },
}

/** Fotografia de cada fase (modelos fictícias geradas para o app). */
export const FOTO_FASE: Record<Fase, ChaveFoto> = { resgate: 'faseResgate', fortalecimento: 'faseFortalecimento', equilibrio: 'faseEquilibrio' }

export const faseDoEstado = (e: EstadoFio): Fase => (e === 'danificado' ? 'resgate' : e === 'ressecado' ? 'fortalecimento' : 'equilibrio')

/** Um ciclo que já terminou (ou foi reorganizado antes do fim). */
export interface CicloFeito {
  inicio: string
  fim: string
  fase: Fase
  lavagens: 2 | 3 | 4
  feitas: number
  total: number
  /** reorganizado: a cliente parou e recomeçou antes do fim do ciclo. */
  motivo: 'completo' | 'reorganizado'
}

export interface SinaisDoCiclo {
  /** Registros do diário dentro do ciclo (notas de 1 a 5). */
  diario: { frizz: number; brilho: number; maciez: number }[]
  /** Registros do diário do ciclo anterior, para comparar. */
  diarioAnterior: { frizz: number; brilho: number; maciez: number }[]
  /** Estado lido no teste da mecha mais recente feito dentro do ciclo. */
  teste?: EstadoFio
  /** Química nos últimos 30 dias. */
  quimicaRecente: boolean
}

const media = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0)
/** Nota do fio no diário: brilho e maciez sobem, frizz desce. De 1 (ruim) a 5 (ótimo). */
const notaDiario = (l: SinaisDoCiclo['diario']) => (l.length ? (media(l.map((x) => x.brilho)) + media(l.map((x) => x.maciez)) + (6 - media(l.map((x) => x.frizz)))) / 3 : 0)

export interface Criterio { id: 'adesao' | 'sinal' | 'tempo'; texto: string; ok: boolean; detalhe: string }

/** O que já foi cumprido para passar de fase (mostrado ao longo do ciclo). */
export function criteriosDaFase(fase: Fase, feitas: number, total: number, s: SinaisDoCiclo, ciclosNaFase: number): Criterio[] {
  const adesao = total ? feitas / total : 0
  const nota = notaDiario(s.diario), antes = notaDiario(s.diarioAnterior)
  const sinalDiario = s.diario.length >= 4 && (nota >= 3.7 || (s.diarioAnterior.length >= 4 && nota - antes >= 0.3))
  const sinalTeste = !!s.teste && ORDEM_FASES.indexOf(faseDoEstado(s.teste)) > ORDEM_FASES.indexOf(fase)
  return [
    { id: 'adesao', texto: 'Fazer 70% das etapas do ciclo', ok: adesao >= ADESAO_MINIMA, detalhe: `${feitas} de ${total} feitas (${Math.round(adesao * 100)}%)` },
    {
      id: 'sinal', texto: 'O fio mostrar melhora', ok: sinalDiario || sinalTeste,
      detalhe: sinalTeste ? 'O teste da mecha mostrou um fio melhor.' : s.diario.length < 4 ? `Registre o diário pelo menos 4 vezes no ciclo (${s.diario.length} até agora) ou faça o teste da mecha.` : sinalDiario ? 'O diário mostra brilho e maciez em alta.' : 'O diário ainda não mostra melhora clara.',
    },
    { id: 'tempo', texto: 'Ou completar 2 ciclos nesta fase com 70% feito', ok: ciclosNaFase >= 1 && adesao >= ADESAO_MINIMA, detalhe: ciclosNaFase >= 1 ? 'Este é o seu 2º ciclo ou mais nesta fase.' : 'Este é o seu 1º ciclo nesta fase.' },
  ]
}

/** Decide a fase do próximo ciclo. */
export function avaliarCiclo(fase: Fase, feitas: number, total: number, s: SinaisDoCiclo, ciclosNaFase: number): { proxima: Fase; motivo: string } {
  if (s.quimicaRecente) return { proxima: 'resgate', motivo: 'Química recente: o fio volta ao Resgate até se recuperar.' }
  if (s.teste === 'danificado') return { proxima: 'resgate', motivo: 'O teste da mecha mostrou um fio fragilizado.' }
  if (s.teste === 'ressecado' && fase === 'equilibrio') return { proxima: 'fortalecimento', motivo: 'O teste da mecha mostrou o fio ressecado de novo.' }
  if (fase === 'equilibrio') return { proxima: 'equilibrio', motivo: 'Você está no Equilíbrio: o objetivo agora é manter.' }
  const c = criteriosDaFase(fase, feitas, total, s, ciclosNaFase)
  const adesao = c[0].ok, sinal = c[1].ok, tempo = c[2].ok
  if (adesao && (sinal || tempo)) {
    const proxima = ORDEM_FASES[ORDEM_FASES.indexOf(fase) + 1]
    return { proxima, motivo: `Você cumpriu o ciclo e o fio respondeu: agora é ${FASES[proxima].nome}.` }
  }
  if (!adesao) return { proxima: fase, motivo: 'Para avançar, faça pelo menos 70% das etapas do ciclo.' }
  return { proxima: fase, motivo: 'Mais um ciclo nesta fase para o fio firmar.' }
}

/** Quantos ciclos seguidos (já fechados) a cliente está na fase atual. */
export function ciclosSeguidosNaFase(ciclos: CicloFeito[], fase: Fase) {
  let n = 0
  for (let i = ciclos.length - 1; i >= 0 && ciclos[i].fase === fase; i--) n++
  return n
}
