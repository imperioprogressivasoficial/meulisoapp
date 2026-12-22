/**
 * Assistente do Meu Liso no app: só no modo conectado e quando o servidor tem a chave da IA.
 * A conversa fica só nesta aba (sessionStorage) e o servidor guarda as perguntas para a equipe revisar.
 */
import { useEffect, useState } from 'react'
import { estadoAssistente, modoNuvem, type Encaminhar, type EstadoAssistente } from './nuvem'

export interface Troca { id: string; pergunta: string; resposta: string; encaminhar: Encaminhar; util?: boolean; denunciada?: boolean }

export const TEXTO_ENCAMINHAR: Record<Exclude<Encaminhar, 'nenhum'>, { titulo: string; texto: string }> = {
  loja: {
    titulo: 'Vale uma avaliação presencial',
    texto: 'Química e procedimentos pedem teste de mecha e olhar de perto. Procure uma unidade da Império Progressivas: Salvador Norte Shopping ou Shopping Sumaré.',
  },
  dermatologista: {
    titulo: 'Procure um(a) dermatologista',
    texto: 'Couro cabeludo e queda são assunto de saúde. Quem pode avaliar e tratar é um(a) dermatologista.',
  },
}

export const SUGESTOES: Record<string, string[]> = {
  liso: ['Minha raiz fica oleosa rápido. Como faço a nutrição?', 'Como proteger o cabelo da chapinha?', 'Enxaguar com água fria faz diferença?'],
  ondulado: ['Como hidratar sem desmanchar as ondas?', 'Por que meu cabelo tem tanto frizz?', 'Posso passar óleo na raiz?'],
  cacheado: ['Com que frequência lavar o cabelo cacheado?', 'Como faço pré-lavagem com óleo?', 'Meus cachos estão sem definição. O que fazer?'],
  crespo: ['Como aplicar a máscara no cabelo crespo?', 'Cabelo crespo pode lavar todo dia?', 'Reconstrução deixa o fio duro?'],
  '': ['Qual a diferença entre hidratação, nutrição e reconstrução?', 'Por que meu cabelo tem tanto frizz?', 'Posso passar óleo na raiz?'],
}

let cache: EstadoAssistente | null = null
/** Se a assistente está disponível para esta conta (uma consulta por abertura do app). */
export function useAssistente() {
  const [estado, setEstado] = useState<EstadoAssistente | null>(modoNuvem() ? cache : { disponivel: false })
  useEffect(() => {
    if (!modoNuvem() || cache) return
    let vivo = true
    estadoAssistente().then((e) => { cache = e; if (vivo) setEstado(e) }, () => { if (vivo) setEstado({ disponivel: false }) })
    return () => { vivo = false }
  }, [])
  return estado
}
export const atualizarRestantes = (restantes: number) => { if (cache?.disponivel) cache = { ...cache, restantes } }
export const atualizarConsentimento = (consentido: boolean) => { if (cache?.disponivel) cache = { ...cache, consentido } }
export const limparCacheAssistente = () => { cache = null }

const chave = (id: string) => `imperio:assistente:${id}`
export function lerConversa(id: string): Troca[] {
  try { const v = JSON.parse(sessionStorage.getItem(chave(id)) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
}
export function gravarConversa(id: string, trocas: Troca[]) {
  try { sessionStorage.setItem(chave(id), JSON.stringify(trocas.slice(-20))) } catch { /* sem armazenamento: a conversa vive só na tela */ }
}
