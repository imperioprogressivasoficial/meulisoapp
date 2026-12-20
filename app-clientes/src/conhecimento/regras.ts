/**
 * Base de conhecimento capilar do Meu Liso: o que o app afirma, em que se apoia e com que segurança.
 *
 * confianca:
 *  - 'consolidada': aparece em livro-texto/revisão da área e não é controversa;
 *  - 'consenso':    prática recomendada por revisões, mas com evidência direta limitada;
 *  - 'a-validar':   ainda sem fonte forte; precisa de revisão da Tássia / do material dos cursos antes de ser tratada como regra.
 * Regra 'consolidada' ou 'consenso' precisa de ao menos uma fonte (scripts/testar-conhecimento.ts confere).
 * Texto sem promessas: orientação geral de cuidado em casa, não tratamento.
 */
import type { TipoCabelo } from '../types'
import type { Etapa } from '../data/cronograma'

export type Tema = 'lavagem' | 'hidratacao' | 'nutricao' | 'reconstrucao' | 'calor' | 'quimica' | 'crescimento' | 'queda'
export type Confianca = 'consolidada' | 'consenso' | 'a-validar'

export interface Regra {
  id: string
  tema: Tema
  titulo: string
  texto: string
  confianca: Confianca
  fontes: string[]
  /** Etapas do cronograma em que a regra aparece como "por que isso funciona". */
  etapas?: Etapa[]
  /** Tipos de cabelo a que a regra se aplica (vazio = todos). */
  tipos?: TipoCabelo[]
}

export const REGRAS: Regra[] = [
  {
    id: 'lavagem-liso-oleoso', tema: 'lavagem', tipos: ['liso', 'ondulado'], confianca: 'consenso', fontes: ['draelos2013', 'gavazzoni2015'],
    titulo: 'Fio liso suja mais rápido',
    texto: 'Em fios lisos e ondulados o sebo do couro cabeludo desce com facilidade até as pontas, por isso lavar com mais frequência costuma ser compatível com a saúde do fio.',
  },
  {
    id: 'lavagem-cacheado-seco', tema: 'lavagem', tipos: ['cacheado', 'crespo'], confianca: 'consenso', fontes: ['cruz2013', 'loussouarn2007', 'draelos2013'],
    titulo: 'Cachos pedem lavagem mais espaçada',
    texto: 'Em fios cacheados e crespos o sebo percorre mal a curvatura do fio e as pontas ressecam com mais facilidade. Lavar menos vezes por semana e hidratar bem costuma funcionar melhor.',
  },
  {
    id: 'molhado-fragil', tema: 'lavagem', confianca: 'consolidada', fontes: ['robbins2012'], etapas: ['H', 'N', 'R'],
    titulo: 'Fio molhado é mais frágil',
    texto: 'Com o fio encharcado a cutícula fica mais vulnerável. Por isso o passo a passo manda tirar o excesso de água sem esfregar e desembaraçar com pente de dentes largos.',
  },
  {
    id: 'condicionador-atrito', tema: 'hidratacao', confianca: 'consolidada', fontes: ['gavazzoni2015', 'draelos2013'], etapas: ['H'],
    titulo: 'Hidratar reduz o atrito',
    texto: 'Máscaras e condicionadores depositam ativos condicionantes na superfície do fio, o que diminui o atrito entre os fios e facilita pentear, com menos quebra mecânica.',
  },
  {
    id: 'ph-acido', tema: 'hidratacao', confianca: 'consenso', fontes: ['gavazzoni2015', 'robbins2012'], etapas: ['H'],
    titulo: 'Finalizar com enxágue frio ou morno',
    texto: 'Produtos levemente ácidos e o enxágue sem água muito quente ajudam a manter a cutícula assentada, que é o que dá aspecto liso e brilhante ao fio.',
  },
  {
    id: 'oleo-pre-lavagem', tema: 'nutricao', confianca: 'consenso', fontes: ['rele2003'], etapas: ['N'],
    titulo: 'Óleo vegetal protege o fio',
    texto: 'Em laboratório, o óleo de coco aplicado antes da lavagem reduziu a perda de proteína do fio. Para os demais óleos o efeito é menos documentado, e nenhum óleo substitui hidratação.',
  },
  {
    id: 'oleo-raiz', tema: 'nutricao', confianca: 'a-validar', fontes: [], etapas: ['N'],
    titulo: 'Óleo longe da raiz',
    texto: 'Prática comum de salão: aplicar nutrição e óleo do comprimento às pontas, longe da raiz, para não pesar nem acentuar a oleosidade. Falta fonte científica direta; validar com o material dos cursos.',
  },
  {
    id: 'proteina-moderacao', tema: 'reconstrucao', confianca: 'a-validar', fontes: [], etapas: ['R'],
    titulo: 'Reconstrução no ritmo certo',
    texto: 'Prática de salão: reconstrução (proteína) em excesso pode deixar o fio rígido; por isso o cronograma alterna com hidratação. Validar a frequência ideal com o material dos cursos.',
  },
  {
    id: 'curvatura-nutricao', tema: 'nutricao', tipos: ['cacheado', 'crespo'], confianca: 'consenso', fontes: ['cruz2013', 'loussouarn2007'], etapas: ['N'],
    titulo: 'Fio cacheado pede mais nutrição',
    texto: 'Quanto mais curvo o fio, mais pontos frágeis ele tem nas curvas e menos o óleo natural da raiz chega às pontas. Por isso o cronograma de cachos e crespos tem mais sessões de nutrição.',
  },
  {
    id: 'clareamento-proteina', tema: 'reconstrucao', confianca: 'consolidada', fontes: ['robbins2012', 'bolduc2001'], etapas: ['R'],
    titulo: 'Clareamento tira massa do fio',
    texto: 'A descoloração oxida a queratina e deixa o fio mais poroso e fraco. Por isso, em cabelo com descoloração, luzes ou mechas, a reconstrução aparece com mais frequência no cronograma.',
  },
  {
    id: 'calor-repetido', tema: 'calor', confianca: 'consolidada', fontes: ['robbins2012', 'gavazzoni2015'],
    titulo: 'Calor repetido desgasta o fio',
    texto: 'Secador, chapinha e babyliss usados com frequência e em temperatura alta danificam a cutícula e o interior do fio. Protetor térmico e temperatura moderada reduzem o dano.',
  },
  {
    id: 'quimica-sobreposta', tema: 'quimica', confianca: 'consolidada', fontes: ['robbins2012', 'bolduc2001'],
    titulo: 'Química sobre química pede cuidado',
    texto: 'Descoloração, alisamento e relaxamento alteram a estrutura do fio. Combinar vários processos no mesmo cabelo aumenta o risco de quebra, e o teste de mecha e a avaliação de um profissional vêm antes.',
  },
  {
    id: 'formol-restrito', tema: 'quimica', confianca: 'consenso', fontes: ['anvisa-formol'], tipos: ['liso', 'ondulado', 'cacheado', 'crespo'],
    titulo: 'Formol: irritante e regulamentado',
    texto: 'O formaldeído (formol) irrita pele, olhos e vias aéreas, e o uso em produtos de alisamento é regulamentado pela Anvisa. Prefira produtos regularizados e aplicação por profissional.',
  },
  {
    id: 'crescimento-ritmo', tema: 'crescimento', confianca: 'consenso', fontes: ['loussouarn2001'],
    titulo: 'O cabelo cresce devagar',
    texto: 'Em média o cabelo cresce em torno de 1 cm por mês, com variação entre pessoas e tipos de cabelo. Cuidar do comprimento evita perder pela quebra o que cresce na raiz.',
  },
  {
    id: 'queda-diaria', tema: 'queda', confianca: 'consolidada', fontes: ['harrison2009'],
    titulo: 'Alguma queda diária é normal',
    texto: 'Perder algumas dezenas de fios por dia (em geral até cerca de 100) faz parte do ciclo do cabelo. Queda forte, repentina ou em falhas merece avaliação de um dermatologista.',
  },
  {
    id: 'fio-molhado-fragil', tema: 'reconstrucao', confianca: 'consolidada', fontes: ['robbins2012'],
    titulo: 'Molhado, o fio estica mais e fica mais frágil',
    texto: 'A água entra no fio e deixa a queratina mais flexível: molhado, ele estica bem mais e quebra com menos força. Por isso o teste de elasticidade é feito com o fio molhado, devagar, e o cabelo molhado pede pente de dentes largos.',
  },
  {
    id: 'mecha-leitura', tema: 'reconstrucao', confianca: 'a-validar', fontes: [],
    titulo: 'Como ler o teste da mecha',
    texto: 'No teste de elasticidade, o fio molhado que estica um pouco e volta está equilibrado; o que estica como chiclete e não volta está pedindo reconstrução; o que quebra quase sem esticar está pedindo hidratação. É a leitura usada em salão, para orientar o cuidado em casa.',
  },
  {
    id: 'pontas-duplas', tema: 'nutricao', confianca: 'consenso', fontes: ['robbins2012', 'gavazzoni2015'],
    titulo: 'Ponta aberta não se fecha',
    texto: 'Condicionador e óleo alinham e protegem a ponta por alguns dias, mas a ponta dupla não volta a ser inteira. Aparar as pontas evita que a abertura suba pelo fio.',
  },
]

export const regrasDaEtapa = (etapa: Etapa, tipo?: TipoCabelo | '') =>
  REGRAS.filter((r) => r.etapas?.includes(etapa) && (!r.tipos?.length || !tipo || r.tipos.includes(tipo)))

export const regrasDoTema = (tema: Tema, tipo?: TipoCabelo | '') =>
  REGRAS.filter((r) => r.tema === tema && (!r.tipos?.length || !tipo || r.tipos.includes(tipo)))

/** Dica de frequência de lavagem para o tipo de cabelo, mostrada na pergunta de lavagens do cadastro. */
export function dicaLavagem(tipo?: TipoCabelo | ''): Regra | undefined {
  if (!tipo) return undefined
  return REGRAS.find((r) => r.id === (tipo === 'cacheado' || tipo === 'crespo' ? 'lavagem-cacheado-seco' : 'lavagem-liso-oleoso'))
}
