/**
 * Ponte com o app do iPhone (ios/MeuLiso/Ponte.swift). Fora dele, tudo aqui devolve "não disponível" e o site
 * segue com os recursos do navegador. Só a página principal do nosso endereço é atendida pelo app.
 *
 * O que o app do iPhone faz por nós:
 * - lembretes do cronograma e do diário como avisos do próprio iPhone (agendados no aparelho, chegam sem internet);
 * - compartilhar e salvar arquivos (a cópia dos dados) pela folha de compartilhar do sistema;
 * - guardar a última conta aberta para o app abrir sem internet e esquecer tudo ao sair ou excluir a conta.
 */
type Webkit = { messageHandlers?: { meuLiso?: { postMessage: (m: unknown) => Promise<unknown> } } }

const ponte = () => (typeof window !== 'undefined' ? (window as unknown as { webkit?: Webkit }).webkit?.messageHandlers?.meuLiso : undefined)

/** Dentro do app do iPhone (com a ponte ligada). */
export const temApp = () => !!ponte()

async function pedir<T>(acao: string, dados: Record<string, unknown> = {}): Promise<T | undefined> {
  const p = ponte()
  if (!p) return undefined
  try {
    return (await p.postMessage({ acao, ...dados })) as T
  } catch (e) {
    console.warn('App do iPhone não atendeu', acao, e)
    return undefined
  }
}

export type EstadoAvisos = 'perguntar' | 'negado' | 'ligado'
/** Se o iPhone deixa o Meu Liso avisar. */
export const estadoAvisosApp = () => pedir<EstadoAvisos>('estadoAvisos')
/** Mostra a pergunta do iPhone (só aparece uma vez; depois, só nos Ajustes). Devolve true se aceitou. */
export const ativarAvisosApp = async () => (await pedir<boolean>('ativarAvisos')) === true
/** Abre os Ajustes do iPhone na página do Meu Liso (quando a cliente negou os avisos). */
export const abrirAjustesApp = () => pedir<boolean>('abrirAjustes')

export interface AvisoAgendado {
  /** Identificador estável (mesmo aviso não duplica). */
  id: string
  /** Data e hora local: AAAA-MM-DDTHH:MM. */
  quando: string
  titulo: string
  texto: string
  /** Tela que abre ao tocar no aviso (ex.: /cuidados/H). */
  rota: string
}
/** Troca todos os avisos agendados neste iPhone por estes (até 60, os mais próximos primeiro). */
export const agendarAvisosApp = (avisos: AvisoAgendado[]) => pedir<number>('agendarAvisos', { avisos: avisos.slice(0, 60) })

/** Aviso de teste em 5 segundos, para a cliente ver como chega. */
export const avisoDeTesteApp = async () => (await pedir<boolean>('avisoTeste')) === true

/** Compartilhar ou salvar um arquivo pela folha do iPhone (`base64` para imagens). */
export const compartilharArquivoApp = async (nome: string, conteudo: string, tipo: string, base64 = false) =>
  (await pedir<boolean>('compartilharArquivo', { nome, conteudo, tipo, base64 })) === true

/** Compartilhar um texto (com link opcional) pela folha do iPhone. */
export const compartilharTextoApp = async (texto: string, url?: string) =>
  (await pedir<boolean>('compartilharTexto', { texto, url: url ?? '' })) === true

/** Dias do diário registrados na tela sem internet do app (ios/MeuLiso/SemInternet.swift), ainda não enviados. */
export interface DiaGuardadoNoApp { data: string; frizz: number; brilho: number; maciez: number }
export const diarioGuardadoNoApp = async () => (await pedir<DiaGuardadoNoApp[]>('diarioOffline')) ?? []
export const diarioRecebidoDoApp = () => pedir<boolean>('diarioEntregue')

/** Ao sair ou excluir a conta: apaga os avisos agendados e o que o app guardou para abrir sem internet. */
export const esquecerNoApp = () => pedir<boolean>('esquecer')
