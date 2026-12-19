/**
 * Sequência do cronograma capilar: qual etapa (Hidratação, Nutrição, Reconstrução) entra em cada
 * uma das 12 sessões, conforme o estado do fio, o tipo de cabelo, a química e o calor.
 *
 * Lógica pura (só importa tipos), para rodar também no teste: node scripts/testar-cronograma.ts
 *
 * Como funciona:
 *  1. o estado do fio dá a sequência base (a mesma de antes);
 *  2. o tipo de cabelo pede um mínimo de nutrições (fio cacheado e crespo perde óleo e água mais rápido);
 *  3. clareamento pede duas reconstruções no ciclo; calor quase diário, uma nutrição a mais;
 *  4. raiz oleosa em fio liso limita as nutrições.
 * As trocas só mexem em sessões de hidratação: a primeira continua sendo hidratação, sobram pelo menos
 * 4 hidratações, nunca há 3 etapas pesadas seguidas nem duas reconstruções seguidas.
 * A reconstrução do clareamento vem antes da nutrição extra (força primeiro).
 *
 * Os números (mínimos por tipo) são prática de salão a validar com a Tássia e o material da Ásia.
 */
import type { EstadoFio, Incomodo, QuimicaAtual, TipoCabelo, UsoCalor } from '../types'

export type Etapa = 'H' | 'N' | 'R'

/* sequências de 12 sessões por estado do fio (lidas em ordem, semana a semana) */
export const SEQUENCIA_BASE: Record<EstadoFio, Etapa[]> = {
  saudavel:   ['H', 'H', 'N', 'H', 'N', 'H', 'H', 'H', 'N', 'H', 'N', 'R'],
  ressecado:  ['H', 'N', 'H', 'N', 'H', 'N', 'H', 'N', 'H', 'N', 'H', 'R'],
  danificado: ['H', 'R', 'N', 'H', 'N', 'H', 'R', 'H', 'N', 'H', 'N', 'H'],
}

/** Mínimo de nutrições em 12 sessões, por tipo de cabelo. */
export const NUTRICOES_MIN: Record<TipoCabelo, number> = { liso: 3, ondulado: 4, cacheado: 5, crespo: 6 }

export interface EntradaSequencia {
  estado: EstadoFio
  tipo?: TipoCabelo | ''
  quimicas?: QuimicaAtual[]
  calor?: UsoCalor
  incomodos?: Incomodo[]
}

export interface Ajuste { id: 'tipo' | 'clareamento' | 'calor' | 'oleosidade'; titulo: string; texto: string }

const NOME_TIPO: Record<TipoCabelo, string> = { liso: 'liso', ondulado: 'ondulado', cacheado: 'cacheado', crespo: 'crespo' }

const conta = (seq: Etapa[], e: Etapa) => seq.filter((x) => x === e).length

/** Hidratação é a base: o plano nunca fica com menos que isso. */
export const HIDRATACOES_MIN = 4

/** Trocar a sessão `i` deixaria 3 etapas sem hidratação em sequência? */
function emendaDemais(seq: Etapa[], i: number) {
  let antes = 0, depois = 0
  for (let k = i - 1; k >= 0 && seq[k] !== 'H'; k--) antes++
  for (let k = i + 1; k < seq.length && seq[k] !== 'H'; k++) depois++
  return antes + depois + 1 > 2
}

/**
 * Troca hidratações por `etapa`, nas posições preferidas, até chegar a `minimo`, sem passar
 * do mínimo de hidratações, sem emendar 3 etapas pesadas e sem duas reconstruções seguidas.
 */
function garantir(seq: Etapa[], etapa: Etapa, minimo: number, ordem: number[]) {
  for (const i of ordem) {
    if (conta(seq, etapa) >= minimo || conta(seq, 'H') <= HIDRATACOES_MIN) return
    if (i === 0 || seq[i] !== 'H' || emendaDemais(seq, i)) continue
    if (etapa === 'R' && (seq[i - 1] === 'R' || seq[i + 1] === 'R')) continue
    seq[i] = etapa
  }
}

/** Troca nutrições por hidratação, do fim para o começo, até ficar em `maximo`. */
function limitar(seq: Etapa[], etapa: Etapa, maximo: number) {
  for (let i = seq.length - 1; i > 0 && conta(seq, etapa) > maximo; i--) if (seq[i] === etapa) seq[i] = 'H'
}

/* ordem em que as hidratações viram nutrição: espalhadas pelas 4 semanas */
const ORDEM_N = [7, 3, 9, 5, 1, 11, 6, 10, 2, 8, 4]
/* reconstruções: uma no meio e outra no fim do ciclo */
const ORDEM_R = [5, 11, 6, 10, 4]

export function montarSequencia(e: EntradaSequencia): { seq: Etapa[]; ajustes: Ajuste[] } {
  const seq = [...SEQUENCIA_BASE[e.estado]]
  const ajustes: Ajuste[] = []
  const clareado = !!e.quimicas?.some((q) => q === 'descoloracao' || q === 'luzes')

  // clareamento: duas reconstruções no ciclo
  if (clareado && conta(seq, 'R') < 2) {
    garantir(seq, 'R', 2, ORDEM_R)
    // fio ressecado alterna H e N e não tem hidratação sobrando: a nutrição do meio do ciclo vira reconstrução
    for (const i of ORDEM_R) if (conta(seq, 'R') < 2 && seq[i] === 'N' && seq[i - 1] !== 'R' && seq[i + 1] !== 'R') seq[i] = 'R'
    if (conta(seq, 'R') >= 2) ajustes.push({ id: 'clareamento', titulo: 'Reconstrução a cada duas semanas', texto: 'Descoloração, luzes e mechas tiram massa do fio. A reconstrução extra devolve força e reduz a quebra.' })
  }

  // tipo de cabelo: mínimo de nutrições
  if (e.tipo) {
    const antes = conta(seq, 'N')
    garantir(seq, 'N', NUTRICOES_MIN[e.tipo], ORDEM_N)
    if (conta(seq, 'N') > antes)
      ajustes.push({
        id: 'tipo', titulo: `Mais nutrição para o fio ${NOME_TIPO[e.tipo]}`,
        texto: 'Nas curvas do fio o óleo natural da raiz chega pouco às pontas, então o seu plano tem mais sessões de nutrição.',
      })
  }

  // calor quase diário: uma nutrição a mais
  if (e.calor === 'sempre') {
    const antes = conta(seq, 'N')
    garantir(seq, 'N', antes + 1, ORDEM_N)
    if (conta(seq, 'N') > antes)
      ajustes.push({ id: 'calor', titulo: 'Uma nutrição a mais', texto: 'Secador, difusor ou chapinha quase todo dia ressecam as pontas. A nutrição extra protege o comprimento.' })
  }

  // fio liso com raiz oleosa: nutrição sem exagero
  if (e.tipo === 'liso' && e.incomodos?.includes('oleosidade') && e.estado !== 'ressecado' && conta(seq, 'N') > 3) {
    limitar(seq, 'N', 3)
    ajustes.push({ id: 'oleosidade', titulo: 'Nutrição na medida', texto: 'Como a sua raiz fica oleosa rápido, o plano usa menos nutrição e mais hidratação, que é mais leve.' })
  }

  return { seq, ajustes }
}

/** Cuidado extra de cada etapa para cada tipo de cabelo (aparece no passo a passo). */
export const DICA_DO_TIPO: Record<TipoCabelo, Record<Etapa, string>> = {
  liso: {
    H: 'Máscara só do meio às pontas e enxágue caprichado: o resto de produto pesa o liso e deixa a raiz oleosa mais cedo.',
    N: 'Pouca quantidade e longe da raiz. Se o fio for fino, prefira óleo leve e só nas pontas.',
    R: 'Fio liso com química costuma pedir reconstrução; sem química, uma vez no ciclo basta.',
  },
  ondulado: {
    H: 'Depois do enxágue, finalize com o cabelo ainda bem molhado e amasse as ondas de baixo para cima.',
    N: 'Use pouca máscara de nutrição: produto pesado demais desmancha as ondas.',
    R: 'Ondas que perderam a forma podem ser falta de força: a reconstrução ajuda a devolver o desenho.',
  },
  cacheado: {
    H: 'Desembarace com o condicionador ou a máscara no cabelo, nunca a seco. Finalize mecha a mecha com o cabelo encharcado.',
    N: 'Antes de lavar, você pode passar óleo vegetal nas pontas por 20 a 30 minutos (pré-lavagem). Ajuda a proteger o fio na lavagem.',
    R: 'Se os cachos estão elásticos e sem forma ao molhar, a reconstrução vem antes da definição.',
  },
  crespo: {
    H: 'Divida o cabelo em 4 a 6 partes para aplicar a máscara em todos os fios. Feche com leave-in e creme em camadas.',
    N: 'Pré-lavagem com óleo vegetal e, depois da nutrição, um pouco de óleo para selar a umidade no fio.',
    R: 'Reconstrução só no tempo da embalagem e sempre seguida de hidratação: o fio crespo endurece fácil.',
  },
}
