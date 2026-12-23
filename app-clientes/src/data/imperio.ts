/**
 * Clientes da Império Progressivas: link/QR Code de cada unidade, 60 dias grátis, perguntas do pós-atendimento,
 * produtos Império Professional (fotos e modo de uso do catálogo oficial) e o plano do pós-progressiva.
 *
 * O link é https://<app>/#/imperio/<unidade>. Ele só guarda o convite neste aparelho; os 60 dias valem quando a conta
 * é criada (o servidor confere a unidade em server/conta.mjs).
 */
import type { RespostasOnboarding, RespostasPos } from '../types'

export type IdUnidade = 'norte' | 'sumare' | 'feira'
export const UNIDADES: { id: IdUnidade; nome: string; detalhe: string }[] = [
  { id: 'norte', nome: 'Salvador Norte Shopping', detalhe: 'São Cristóvão, Piso L2' },
  { id: 'sumare', nome: 'Shopping Sumaré', detalhe: 'Av. Tancredo Neves, 2º piso' },
  { id: 'feira', nome: 'Feira de Santana', detalhe: 'Nova unidade' },
]
export const nomeUnidade = (id?: string) => UNIDADES.find((u) => u.id === id)?.nome
export const DIAS_IMPERIO = 60
/** Retorno ideal da progressiva (régua de pós-venda da Império: 90 dias). */
export const DIAS_RETORNO = 90

/* ---------- convite guardado no aparelho (vem do link/QR Code) ---------- */
const CHAVE = 'meuliso-convite'
export interface Convite { origem: 'imperio'; unidade?: IdUnidade; em: string }
export function guardarConvite(unidade?: string) {
  const u = UNIDADES.some((x) => x.id === unidade) ? (unidade as IdUnidade) : undefined
  try { localStorage.setItem(CHAVE, JSON.stringify({ origem: 'imperio', unidade: u, em: new Date().toISOString() } satisfies Convite)) } catch { /* sem armazenamento */ }
}
export function lerConvite(): Convite | null {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Convite | null
    // vale por 30 dias depois de abrir o link
    return c?.origem === 'imperio' && Date.now() - Date.parse(c.em) < 30 * 86_400_000 ? c : null
  } catch { return null }
}
export function esquecerConvite() { try { localStorage.removeItem(CHAVE) } catch { /* sem armazenamento */ } }

/* ---------- procedimentos (tabela Liso Infinito) ---------- */
export const PROCEDIMENTOS = [
  { id: 'essencial', rotulo: 'Progressiva Espelhada Essencial', detalhe: 'Para quem fez alisamento nos últimos 3 meses' },
  { id: 'ultra-liss', rotulo: 'Progressiva Espelhada Ultra Liss', detalhe: 'Para cabelos mais resistentes e crespos' },
  { id: 'transformacao', rotulo: 'Transformação Completa com Ultra Liss', detalhe: 'Primeiro alisamento, cacheados e crespos' },
  { id: 'nao-sei', rotulo: 'Não sei o nome', detalhe: 'Tudo bem, o plano funciona do mesmo jeito' },
] as const

export const QUANDO = [
  { id: 'hoje', rotulo: 'Hoje', dias: 0 },
  { id: 'ontem', rotulo: 'Ontem', dias: 1 },
  { id: 'semana', rotulo: 'Nesta semana', dias: 4 },
  { id: '2-semanas', rotulo: 'Há 1 ou 2 semanas', dias: 10 },
  { id: 'mes', rotulo: 'Há 3 ou 4 semanas', dias: 25 },
  { id: 'mais', rotulo: 'Faz mais de um mês', dias: 45 },
] as const

export const TRATAMENTO = [
  { id: 'sim', rotulo: 'Sim, fiz um tratamento junto' },
  { id: 'nao', rotulo: 'Não, só a progressiva' },
  { id: 'nao-sei', rotulo: 'Não lembro' },
] as const

export const RESULTADO = [
  { id: 'amei', rotulo: 'Amei', detalhe: 'Ficou do jeito que eu queria' },
  { id: 'gostei', rotulo: 'Gostei', detalhe: 'Ficou bom' },
  { id: 'esperava-mais', rotulo: 'Esperava mais', detalhe: 'Alguma coisa não ficou como eu queria' },
] as const

/* ---------- produtos que ela tem em casa (tipos, sem marca) ---------- */
export const CASA = [
  { id: 'shampoo', rotulo: 'Shampoo' },
  { id: 'condicionador', rotulo: 'Condicionador' },
  { id: 'mascara-hidratacao', rotulo: 'Máscara de hidratação' },
  { id: 'mascara-nutricao', rotulo: 'Máscara de nutrição' },
  { id: 'mascara-reconstrucao', rotulo: 'Máscara de reconstrução' },
  { id: 'leave-in', rotulo: 'Leave-in' },
  { id: 'protetor', rotulo: 'Protetor térmico' },
  { id: 'oleo', rotulo: 'Óleo ou sérum' },
  { id: 'nada', rotulo: 'Quase nada' },
] as const
export type TipoCasa = (typeof CASA)[number]['id']

/* ---------- Império Professional (catálogo oficial) ---------- */
export interface ProdutoImperio {
  id: string; nome: string; linha: string; foto: string
  /** Tipo do produto, para casar com as etapas do cronograma. */
  tipo: Exclude<TipoCasa, 'nada' | 'condicionador'>
  resumo: string; uso: string
}
const foto = (id: string) => `${import.meta.env.BASE_URL}img/imperio/${id}.webp`
export const PRODUTOS: ProdutoImperio[] = [
  { id: 'equilibrio-shampoo', linha: 'Equilíbrio Imperial', nome: 'Shampoo Pós-Química', tipo: 'shampoo', foto: foto('equilibrio-shampoo'),
    resumo: 'Limpa sem agredir e prolonga o resultado da progressiva.', uso: 'Nos cabelos úmidos, massageie o couro cabeludo e o comprimento e enxágue. Repita se precisar.' },
  { id: 'equilibrio-mascara', linha: 'Equilíbrio Imperial', nome: 'Máscara Pós-Química', tipo: 'mascara-hidratacao', foto: foto('equilibrio-mascara'),
    resumo: 'Restaura e nutre o fio entre um procedimento e outro.', uso: 'Depois do shampoo, tire o excesso de água e aplique mecha a mecha. Deixe agir de 5 a 15 minutos e enxágue bem.' },
  { id: 'equilibrio-fluido', linha: 'Equilíbrio Imperial', nome: 'Fluido Leave-in Pós-Química', tipo: 'leave-in', foto: foto('equilibrio-fluido'),
    resumo: 'Protege do calor, controla o frizz e segura o alinhamento.', uso: 'Borrife nos cabelos úmidos ou secos, do comprimento às pontas. Não enxágue.' },
  { id: 'protecao-suprema', linha: 'Sérum', nome: 'Proteção Suprema', tipo: 'oleo', foto: foto('protecao-suprema'),
    resumo: 'Sela as pontas, protege do calor e dá brilho espelhado.', uso: 'Algumas gotas nas mãos, do comprimento às pontas, com o cabelo úmido ou seco.' },
  { id: 'ritual-shampoo', linha: 'Ritual da Rainha', nome: 'Shampoo D-Pantenol', tipo: 'shampoo', foto: foto('ritual-shampoo'),
    resumo: 'Limpeza suave que prepara o fio para as máscaras do cronograma.', uso: 'Nos cabelos úmidos, massageie e enxágue. Siga com a máscara da etapa do dia.' },
  { id: 'ritual-hidratacao', linha: 'Ritual da Rainha', nome: 'Máscara de Hidratação', tipo: 'mascara-hidratacao', foto: foto('ritual-hidratacao'),
    resumo: 'Repõe a água do fio: maciez, brilho e menos frizz.', uso: 'Mecha a mecha, do comprimento às pontas. Deixe de 5 a 15 minutos e enxágue bem.' },
  { id: 'ritual-nutricao', linha: 'Ritual da Rainha', nome: 'Máscara de Nutrição', tipo: 'mascara-nutricao', foto: foto('ritual-nutricao'),
    resumo: 'Repõe os óleos do fio e deixa o toque aveludado.', uso: 'Mecha a mecha, do comprimento às pontas. Deixe de 5 a 15 minutos e enxágue bem.' },
  { id: 'ritual-reconstrucao', linha: 'Ritual da Rainha', nome: 'Máscara de Reconstrução', tipo: 'mascara-reconstrucao', foto: foto('ritual-reconstrucao'),
    resumo: 'Devolve força e resistência ao fio enfraquecido.', uso: 'Mecha a mecha, do comprimento às pontas. Deixe de 5 a 15 minutos e enxágue bem.' },
  { id: 'dna-shampoo', linha: 'DNA dos Fios', nome: 'Shampoo Reconstrutor', tipo: 'shampoo', foto: foto('dna-shampoo'),
    resumo: 'Limpa e já começa a repor proteína no fio.', uso: 'Massageie o couro cabeludo e o comprimento até formar espuma e enxágue. Siga com a máscara.' },
  { id: 'dna-mascara', linha: 'DNA dos Fios', nome: 'Máscara Reconstrutora', tipo: 'mascara-reconstrucao', foto: foto('dna-mascara'),
    resumo: 'Reconstrução profunda sem endurecer o fio.', uso: 'Mecha a mecha, do comprimento às pontas. Deixe de 10 a 15 minutos e enxágue bem.' },
  { id: 'dna-leave-in', linha: 'DNA dos Fios', nome: 'Leave-in Reestruturante', tipo: 'leave-in', foto: foto('dna-leave-in'),
    resumo: 'Protege do calor e mantém a reconstrução entre as lavagens.', uso: 'Pouca quantidade nos cabelos úmidos, do comprimento às pontas. Não enxágue.' },
  { id: 'efeito-imperio', linha: 'Finalizador', nome: 'Efeito Império', tipo: 'protetor', foto: foto('efeito-imperio'),
    resumo: 'Creme gloss: brilho espelhado e alinhamento. Não alisa, é acabamento.', uso: 'Depois de lavar, mecha a mecha nos fios úmidos. Pausa de 10 a 20 minutos, enxágue, seque e finalize com a prancha.' },
]
export const produtoPorId = (id: string) => PRODUTOS.find((p) => p.id === id)
/** Kit de manutenção depois da progressiva (a linha Equilíbrio Imperial é a pós-química). */
export const KIT_POS = ['equilibrio-shampoo', 'equilibrio-mascara', 'equilibrio-fluido', 'protecao-suprema']

/** Onde comprar (canais oficiais da Império Professional). */
export const LOJA = { site: 'https://imperioprofessional.com.br', whatsapp: '5571992200365' }
export const linkComprar = (ids: string[], nome?: string) => {
  const itens = ids.map((i) => produtoPorId(i)).filter(Boolean).map((p) => `• ${p!.linha} ${p!.nome}`).join('\n')
  const texto = `Oi! Vim pelo app Meu Liso${nome ? `, sou a ${nome}` : ''}. Quero os produtos de manutenção da minha progressiva:\n${itens}`
  return `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(texto)}`
}

/* ---------- respostas → dados do plano ---------- */
const somaDias = (dia: string, n: number) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86_400_000)
export const dataDaProgressiva = (quando: string, hoje: string) => somaDias(hoje, -(QUANDO.find((q) => q.id === quando)?.dias ?? 0))

/** Preenche o perfil de cabelo com o que a progressiva já diz (alisamento e quando foi). */
export function aplicarProgressiva(r: RespostasOnboarding, data: string, hoje: string): Partial<RespostasOnboarding> {
  const d = diasEntre(data, hoje)
  const quimicas = [...new Set([...(r.quimicas ?? []).filter((q) => q !== 'nenhuma'), 'alisamento' as const])]
  return { quimicas, ultimaProgressiva: d <= 7 ? 'semana' : d <= 30 ? 'menos-1-mes' : d <= 90 ? '1-3-meses' : 'mais-3-meses' }
}

/** Produtos que ela usa em cada tipo: o Império que levou ou o que tem em casa. */
export function seusProdutos(p?: RespostasPos) {
  const imperio = (p?.produtos ?? []).map(produtoPorId).filter((x): x is ProdutoImperio => !!x)
  const casa = (p?.casa ?? []).filter((c) => c !== 'nada')
  return { imperio, casa }
}
/** O que ela já cobre em casa (Império ou não), por tipo. */
export function tiposCobertos(p?: RespostasPos) {
  const { imperio, casa } = seusProdutos(p)
  return new Set<string>([...casa, ...imperio.map((x) => x.tipo)])
}
/** Produtos do kit pós que ainda faltam para ela (para a indicação). */
export function faltandoNoKit(p?: RespostasPos) {
  const tem = new Set(p?.produtos ?? [])
  const cobertos = tiposCobertos(p)
  return KIT_POS.filter((id) => !tem.has(id) && !cobertos.has(produtoPorId(id)!.tipo))
}

/* ---------- fases do pós-progressiva (dia 0 = dia da progressiva) ---------- */
export interface FasePos { id: string; de: number; ate: number; titulo: string; resumo: string; dicas: string[] }
export const FASES_POS: FasePos[] = [
  { id: 'primeiros', de: 0, ate: 3, titulo: 'Primeiros dias', resumo: 'O resultado está assentando.',
    dicas: [
      'Siga a orientação da sua profissional sobre quando lavar e se pode prender o cabelo.',
      'Durma com o cabelo solto e seco. Fronha de cetim ajuda a não marcar.',
      'Nada de piscina, mar ou tinta nesses dias.',
    ] },
  { id: 'semana', de: 4, ate: 14, titulo: 'Primeiras semanas', resumo: 'Hora de criar a rotina de manutenção.',
    dicas: [
      'Shampoo suave ou pós-química. Antirresíduo só com orientação: ele encurta o liso.',
      'Máscara toda semana, do comprimento às pontas. A raiz não precisa.',
      'Protetor térmico sempre antes do secador ou da prancha.',
    ] },
  { id: 'mes', de: 15, ate: 45, titulo: 'Primeiro mês', resumo: 'O cronograma mantém o brilho.',
    dicas: [
      'Siga o cronograma: hidratação é a base, nutrição para o frizz das pontas.',
      'Piscina ou mar? Molhe o cabelo com água doce antes e passe leave-in.',
      'Prancha em temperatura moderada: o liso já está no fio, é só alinhar.',
    ] },
  { id: 'dois-meses', de: 46, ate: 75, titulo: 'Segundo mês', resumo: 'É natural o efeito começar a suavizar.',
    dicas: [
      'A raiz que cresce tem outra textura. Use o Diário para acompanhar.',
      'Reconstrução só quando o fio pedir (elástico, quebrando). Em excesso, endurece.',
      'Já dá para pensar na data do retoque.',
    ] },
  { id: 'retoque', de: 76, ate: 9999, titulo: 'Hora do retoque', resumo: 'O retorno ideal é por volta dos 90 dias.',
    dicas: [
      'Agende o retoque na sua unidade para manter o liso sempre impecável.',
      'Uma semana antes, capriche na hidratação e evite reconstrução.',
      'No retoque, conte para a profissional o que o seu Diário mostrou.',
    ] },
]

export function situacaoPos(p?: RespostasPos, hoje = new Date().toISOString().slice(0, 10)) {
  if (!p?.dataProgressiva) return null
  const dia = Math.max(0, diasEntre(p.dataProgressiva, hoje))
  const fase = FASES_POS.find((f) => dia >= f.de && dia <= f.ate) ?? FASES_POS[FASES_POS.length - 1]!
  return { dia, fase, retoque: somaDias(p.dataProgressiva, DIAS_RETORNO), faltam: DIAS_RETORNO - dia }
}

/* ---------- perguntas do link da Império (telas em screens/cliente/PerguntasImperio.tsx) ---------- */
export type IdImperio = 'imp-unidade' | 'imp-quando' | 'imp-procedimento' | 'imp-tratamento' | 'imp-atendimento' | 'imp-resultado' | 'imp-comprou' | 'imp-produtos' | 'imp-indicacao' | 'imp-casa'
export const ORDEM_IMPERIO: IdImperio[] = ['imp-unidade', 'imp-quando', 'imp-procedimento', 'imp-tratamento', 'imp-atendimento', 'imp-resultado', 'imp-comprou', 'imp-produtos', 'imp-indicacao', 'imp-casa']
export const ehImperio = (e: string): e is IdImperio => (ORDEM_IMPERIO as string[]).includes(e)

/** Pula a unidade que veio no link, e mostra só produtos (comprou) ou só a indicação (não comprou). */
export function pularImperio(id: IdImperio, r: RespostasOnboarding, unidadeDoLink?: string) {
  if (id === 'imp-unidade') return !!unidadeDoLink
  if (id === 'imp-produtos') return r.imperio?.comprou !== true
  if (id === 'imp-indicacao') return r.imperio?.comprou !== false
  return false
}

