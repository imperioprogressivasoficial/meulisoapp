/**
 * Clientes da Império Progressivas: link/QR Code de cada unidade, 60 dias grátis, perguntas do pós-atendimento,
 * produtos Império Professional (fotos e modo de uso do catálogo oficial) e o plano do pós-progressiva.
 *
 * O link é https://<app>/#/imperio/<unidade>. Ele só guarda o convite neste aparelho; os 60 dias valem quando a conta
 * é criada (o servidor confere a unidade em server/conta.mjs).
 */
import type { RespostasOnboarding } from '../types'

export type IdUnidade = 'norte' | 'sumare' | 'feira'
export const UNIDADES: { id: IdUnidade; nome: string; detalhe: string }[] = [
  { id: 'norte', nome: 'Salvador Norte Shopping', detalhe: 'São Cristóvão, Piso L2' },
  { id: 'sumare', nome: 'Shopping Sumaré', detalhe: 'Av. Tancredo Neves, 2º piso' },
  { id: 'feira', nome: 'Feira de Santana', detalhe: 'Nova unidade' },
]
export const nomeUnidade = (id?: string) => UNIDADES.find((u) => u.id === id)?.nome
export const DIAS_IMPERIO = 60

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
  { id: 'ultra-liss', rotulo: 'Progressiva Espelhada Ultra Liss', detalhe: 'Para cabelos resistentes' },
  { id: 'transformacao', rotulo: 'Transformação Completa com Ultra Liss', detalhe: 'Para cabelos cacheados, crespos, volumosos e Rapunzel' },
  { id: 'nao-sei', rotulo: 'Não sei o nome', detalhe: 'Tudo bem, o plano funciona do mesmo jeito' },
] as const

export const TRATAMENTO = [
  { id: 'sim', rotulo: 'Sim, fiz um tratamento junto' },
  { id: 'nao', rotulo: 'Não, só a progressiva' },
  { id: 'nao-sei', rotulo: 'Não lembro' },
] as const

export const RESULTADO = [
  { id: 'amei', rotulo: 'Amei', detalhe: 'Ficou do jeito que eu queria', emoji: '😍' },
  { id: 'gostei', rotulo: 'Gostei', detalhe: 'Ficou bom', emoji: '🙂' },
  { id: 'esperava-mais', rotulo: 'Esperava mais', detalhe: 'Alguma coisa não ficou como eu queria', emoji: '😕' },
] as const

/** Quem marcou "Esperava mais": o que não agradou (vai para o relatório da unidade, junto do comentário). */
export const ESPERAVA = [
  { id: 'mais-liso', rotulo: 'Esperava mais liso' },
  { id: 'frizz', rotulo: 'Ficou com frizz ou volume' },
  { id: 'brilho', rotulo: 'Faltou brilho' },
  { id: 'desigual', rotulo: 'Raiz e pontas ficaram diferentes' },
  { id: 'sem-movimento', rotulo: 'Ficou sem movimento' },
  { id: 'outro', rotulo: 'Outra coisa' },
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
  { id: 'nada', rotulo: 'Não tenho nenhum' },
] as const
export type TipoCasa = (typeof CASA)[number]['id']

/* ---------- Império Professional: kits e produtos avulsos (fotos oficiais em public/img/kits/<id>.webp) ---------- */
export interface KitImperio { id: string; nome: string; resumo: string; itens?: string[]; indicadoPos?: boolean }
export const KITS: KitImperio[] = [
  { id: 'kit-equilibrio', nome: 'Kit Equilíbrio Imperial', indicadoPos: true, resumo: 'Manutenção pós-química: prolonga o resultado da progressiva.',
    itens: ['Shampoo Pós-Química', 'Máscara Pós-Química', 'Fluido Leave-in Pós-Química'] },
  { id: 'kit-ritual', nome: 'Kit Ritual da Rainha', resumo: 'Cronograma capilar: hidratação, nutrição e reconstrução.',
    itens: ['Shampoo D-Pantenol', 'Máscara de Hidratação', 'Máscara de Nutrição', 'Máscara de Reconstrução'] },
  { id: 'kit-dna', nome: 'Kit DNA dos Fios', resumo: 'Reconstrução para o fio enfraquecido.',
    itens: ['Shampoo Reconstrutor', 'Máscara de Reconstrução', 'Leave-in Reestruturante'] },
  { id: 'protecao-suprema', nome: 'Sérum Proteção Suprema', resumo: 'Sela as pontas, protege do calor e dá brilho.' },
  { id: 'efeito-imperio', nome: 'Efeito Império', resumo: 'Creme gloss: brilho espelhado e alinhamento.' },
]
export const kitPorId = (id: string) => KITS.find((k) => k.id === id)

/** Onde comprar (canais oficiais da Império Professional). */
export const LOJA = { site: 'https://imperioprofessional.com.br', whatsapp: '5571992200365' }
export const linkComprar = (ids: string[], nome?: string) => {
  const itens = ids.map(kitPorId).filter(Boolean).map((k) => `• ${k!.nome}`).join('\n')
  const texto = `Oi! Vim pelo app Meu Liso${nome ? `, sou a ${nome}` : ''}. Quero saber dos produtos de manutenção da minha progressiva${itens ? `:\n${itens}` : '.'}`
  return `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(texto)}`
}

/* ---------- respostas → dados do plano ---------- */
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86_400_000)

/** Preenche o perfil de cabelo com o que a progressiva já diz (alisamento e quando foi). */
export function aplicarProgressiva(r: RespostasOnboarding, data: string, hoje: string): Partial<RespostasOnboarding> {
  const d = diasEntre(data, hoje)
  const quimicas = [...new Set([...(r.quimicas ?? []).filter((q) => q !== 'nenhuma'), 'alisamento' as const])]
  return { quimicas, ultimaProgressiva: d <= 7 ? 'semana' : d <= 30 ? 'menos-1-mes' : d <= 90 ? '1-3-meses' : 'mais-3-meses' }
}

/* ---------- perguntas do link da Império (telas em screens/cliente/PerguntasImperio.tsx) ---------- */
/**
 * O link/QR Code só chega a quem fez a progressiva hoje na unidade: o app já conta a data como hoje (não pergunta).
 * Depois de "Esperava mais", uma tela pergunta o que não agradou.
 */
export type IdImperio = 'imp-unidade' | 'imp-procedimento' | 'imp-tratamento' | 'imp-atendimento' | 'imp-resultado' | 'imp-esperava' | 'imp-comprou' | 'imp-outra' | 'imp-kit' | 'imp-indicacao' | 'imp-casa'
export const ORDEM_IMPERIO: IdImperio[] = ['imp-unidade', 'imp-procedimento', 'imp-tratamento', 'imp-atendimento', 'imp-resultado', 'imp-esperava', 'imp-comprou', 'imp-outra', 'imp-kit', 'imp-casa', 'imp-indicacao']
export const ehImperio = (e: string): e is IdImperio => (ORDEM_IMPERIO as string[]).includes(e)

/**
 * Comprou algum produto? Da Império → qual kit a profissional recomendou; de outra marca → qual marca e o que comprou.
 * Quem não comprou, ou comprou de outra marca, diz o que tem em casa e vê a oferta dos kits.
 */
export function pularImperio(id: IdImperio, r: RespostasOnboarding, unidadeDoLink?: string) {
  const i = r.imperio
  if (id === 'imp-unidade') return !!unidadeDoLink
  if (id === 'imp-esperava') return i?.resultado !== 'esperava-mais'
  if (id === 'imp-outra') return !(i?.comprou === true && i.marca === 'outra')
  if (id === 'imp-kit') return !(i?.comprou === true && i.marca === 'imperio')
  if (id === 'imp-casa' || id === 'imp-indicacao') return i?.comprou === true && i.marca === 'imperio'
  return false
}
