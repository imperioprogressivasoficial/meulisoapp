/**
 * Modo conectado: servidor próprio do Meu Liso (pasta server/), na mesma origem do app.
 *
 * Quando o app é compilado com VITE_API_URL (ex.: /api), ele:
 *  - cria a conta e entra com e-mail e senha (sessão em cookie HttpOnly, nada fica no localStorage);
 *  - lê e grava só os dados da própria cliente: perfil, respostas do perfil de cabelo, fotos da Evolução,
 *    diagnósticos, cronograma e diário. Cronograma e diário também ficam no aparelho para a tela
 *    responder na hora: veja cronograma.ts, diario.ts e mesclar.ts.
 *
 * O resultado é entregue no mesmo formato do modo demonstração (tipo Banco),
 * então as telas funcionam igual nos dois modos.
 */
import type { Banco, Cliente, Diagnostico, Foto, RespostasOnboarding } from '../types'
import { ehAppDaLoja } from '../lib/assinatura'

const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

export const modoNuvem = () => !!API

/** Erro do servidor em linguagem da cliente. */
export function mensagemErro(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e)
  if (/network|fetch|failed to load/i.test(m)) return 'Sem conexão. Verifique a internet e tente de novo.'
  return m
}

class ErroApi extends Error {
  status: number
  constructor(status: number, mensagem: string) { super(mensagem); this.status = status }
}

async function chamar<T = unknown>(metodo: string, rota: string, corpo?: unknown): Promise<T> {
  if (!API) throw new Error('Servidor não configurado')
  let r: Response
  try {
    r = await fetch(API + rota, {
      method: metodo, credentials: 'same-origin',
      headers: corpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
  } catch {
    throw new Error('Sem conexão. Verifique a internet e tente de novo.')
  }
  const dados = await r.json().catch(() => null)
  if (!r.ok) throw new ErroApi(r.status, (dados as { erro?: string } | null)?.erro ?? 'Algo deu errado. Tente de novo em instantes.')
  return dados as T
}

const comoDataUrl = (b: Blob) => new Promise<string>((ok, falha) => {
  const l = new FileReader()
  l.onload = () => ok(l.result as string)
  l.onerror = () => falha(new Error('Não foi possível ler a foto.'))
  l.readAsDataURL(b)
})

/* ---------- conta: cadastro, entrada e saída (e-mail e senha) ---------- */
export interface DadosCadastro {
  email: string; senha: string; nome: string; aniversario?: string; telefone?: string; marketing: boolean; onboarding?: RespostasOnboarding
  /** Conta criada pelo link da Império (60 dias grátis). */
  origem?: 'imperio'; unidade?: string
}
export const cadastrarNuvem = (d: DadosCadastro) => chamar<{ id: string }>('POST', '/cadastro', { ...d, aceite: true })
export const entrarNuvem = (email: string, senha: string) => chamar<{ id: string }>('POST', '/entrar', { email, senha })
/** Quais formas de entrar estão ligadas no servidor (IDs públicos do Google e da Apple, ou null). */
/** Razão social e CNPJ da empresa (null enquanto não preenchidos na VPS). Rota pública. */
export const empresaNuvem = () => chamar<{ razaoSocial: string | null; cnpj: string | null }>('GET', '/empresa')
export const provedoresNuvem = () => chamar<{ google: string | null; apple: string | null }>('GET', '/provedores')
export interface DadosProvedor {
  provedor: 'google' | 'apple'; token?: string; acesso?: string; nome?: string; telefone?: string; aniversario?: string; marketing?: boolean; onboarding?: RespostasOnboarding
  origem?: 'imperio'; unidade?: string
}
/** Entra (ou cria a conta) com o token do Google/Apple; o servidor confere no provedor. */
export const entrarProvedorNuvem = (d: DadosProvedor) => chamar<{ id: string; nova: boolean }>('POST', '/entrar/provedor', { ...d, aceite: true })
/** Abre uma conta de demonstração nova, já preenchida (some em 24 h). */
export const entrarDemoNuvem = () => chamar<{ id: string }>('POST', '/demo')
export const sairNuvem = async () => { esquecerContaGuardada(); await chamar('POST', '/sair').catch(() => undefined) }
/** Conta aberta pelo app da Google Play ou da App Store (uma vez por abertura): o servidor não manda avisos de venda para ela. */
let lojaAvisada = ''
export async function avisarAppDaLoja(loja: 'android' | 'ios') {
  if (lojaAvisada === loja) return
  lojaAvisada = loja
  await chamar('POST', '/app-loja', { loja }).catch(() => { lojaAvisada = '' })
}
/** Pede o link de nova senha por e-mail. A resposta é igual exista ou não a conta. */
export const pedirNovaSenha = (email: string) => chamar<{ ok: true }>('POST', '/senha/esqueci', { email })
/** Usa o link do e-mail: grava a nova senha e já abre a sessão neste aparelho. */
export const pedirExclusaoNuvem = (email: string) => chamar<{ ok: true }>('POST', '/conta/exclusao/pedir', { email })
export const confirmarExclusaoNuvem = (token: string) => chamar<{ ok: true }>('POST', '/conta/exclusao/confirmar', { token })
export const redefinirSenhaNuvem = (token: string, senha: string) => chamar<{ id: string }>('POST', '/senha/redefinir', { token, senha })

/* ---------- leitura: servidor → formato do app ---------- */
/**
 * Última conta aberta neste aparelho, para o app abrir sem internet (cronograma e diário já ficam no aparelho).
 * Sai do aparelho ao sair da conta, ao excluir a conta ou quando o servidor diz que a sessão acabou.
 */
const CONTA_GUARDADA = 'meuliso:conta-guardada'
function guardarConta(c: Cliente) {
  try { localStorage.setItem(CONTA_GUARDADA, JSON.stringify(c)) } catch { /* sem espaço: abre só com internet */ }
}
export function esquecerContaGuardada() {
  try { localStorage.removeItem(CONTA_GUARDADA) } catch { /* nada a apagar */ }
}
function contaGuardada(): Cliente | null {
  try { const c = JSON.parse(localStorage.getItem(CONTA_GUARDADA) ?? 'null') as Cliente | null; return c?.id ? c : null } catch { return null }
}
/** Sem internet (ou servidor reiniciando), o app abriu com a conta guardada no aparelho. */
let semInternet = false
export const abertoSemInternet = () => semInternet

export async function carregarBanco(): Promise<Banco> {
  try {
    const c = await chamar<Cliente>('GET', '/eu')
    // app das lojas: sem avisos antigos de período grátis ou de pagamento no sininho
    if (ehAppDaLoja()) c.notificacoes = (c.notificacoes ?? []).filter((n) => !n.rota?.startsWith('/assinatura'))
    semInternet = false
    guardarConta(c)
    return { versao: 0, clientes: [c], sessao: { clienteId: c.id } }
  } catch (e) {
    if (e instanceof ErroApi && e.status === 401) { esquecerContaGuardada(); return { versao: 0, clientes: [], sessao: {} } } // sem sessão
    const guardada = !(e instanceof ErroApi) || e.status >= 502 ? contaGuardada() : null
    if (guardada) { semInternet = true; return { versao: 0, clientes: [guardada], sessao: { clienteId: guardada.id } } }
    throw e
  }
}

/* ---------- cronograma, diário e diagnóstico ---------- */
export interface CronogramaDaNuvem { perfil: Record<string, unknown> | null; feitos: string[]; inicio: string | null; atualizado_em: string }
export interface DiaDaNuvem { dia: string; frizz: number; brilho: number; maciez: number; atualizado_em: string }

/* ---------- números do app (só admin) ---------- */
export interface DiaDeUso { dia: string; ativas: number; contasNovas?: number; avisos?: number; vendas?: number; cadastro?: number; diario?: number; cronograma?: number; foto?: number; diagnostico?: number }
export interface NumerosDeUso {
  contas: number; novas7: number; novas30?: number; ativasHoje: number; ativas7: number; ativas30: number
  retencao3aSemana: { turma: number; voltaram: number }
  /** Os 3 números do teste fechado. */
  teste?: { perfilCompleto: number; turmaSemana2: number; etapaSemana2: number; diario3: number }
  totais: Record<string, number>
  dias: DiaDeUso[]
  ativas14?: number
  perfis?: { tipoCabelo: Record<string, number>; estado: Record<string, number>; quimicas: Record<string, number>; incomodos: Record<string, number>; comprimento: Record<string, number> }
}
export const numerosDeUso = () => chamar<NumerosDeUso>('GET', '/painel/uso')

/* ---------- assinaturas, vendas e avisos (só admin) ---------- */
export interface PainelAssinaturas {
  cobranca: { ligada: boolean; desde: string | null; webhook: boolean; produtos: number }
  contas: { total: number; gratis: number; assinantes: number; bloqueadas: number; gratisVencido: number; assinaramDepoisDoGratis: number }
  porSituacao: Record<string, number>
  porPlano: Record<string, number>
  receitaMensal: number
  eventos: { tipo: string | null; email: string; aplicado: boolean; recebido_em: string }[]
  avisos: { aparelhos: number; ultimos7: Record<string, number> }
  /** Clientes que vieram pelo link/QR Code da Império. */
  imperio?: {
    contas: number; notaMedia: number | null
    porUnidade: Record<string, { contas: number; notaMedia: number | null; amei: number; gostei: number; esperavaMais: number; comprou: number; outraMarca: number; outrasMarcas?: { nome: string; n: number }[]; naoComprou: number; querComprar: number }>
    comentarios: { unidade: string; nota: number | null; resultado: string | null; texto: string; dia: string }[]
  }
}
export const assinaturasDaEquipe = () => chamar<PainelAssinaturas>('GET', '/painel/assinaturas')
export interface PainelCronogramas {
  total: number; emDia: number; totalParados: number; ciclosFechados: number; avancaram: number
  fases: Record<'resgate' | 'fortalecimento' | 'equilibrio', number>
  parados: { nome: string; email: string; fase: 'resgate' | 'fortalecimento' | 'equilibrio'; desde: string; perdidas: number; ultimoFeito: string | null; ciclo: number }[]
}
export const cronogramasDaEquipe = () => chamar<PainelCronogramas>('GET', '/painel/cronogramas')
export interface ClienteDoPainel {
  conta: boolean; nome?: string; criadoEm?: string; ultimoUso?: string | null; aparelhosComAvisos?: number
  acesso?: import('../types').Acesso; assinatura?: import('../types').Assinatura
}
export const buscarClienteDaEquipe = (email: string) => chamar<ClienteDoPainel>('GET', `/painel/cliente?email=${encodeURIComponent(email)}`)
export const liberarCortesia = (email: string, dias: number) => chamar<{ ok: true; validaAte: string }>('POST', '/painel/acesso', { email, dias })
export interface OpinioesDaEquipe {
  media: number | null; total: number
  opinioes: { nota: number; texto: string | null; tela: string | null; criado_em: string }[]
  erros: { mensagem: string; tela: string | null; navegador: string | null; criado_em: string; vezes: number }[]
}
export const opinioesDaEquipe = () => chamar<OpinioesDaEquipe>('GET', '/painel/opinioes')
/** Opinião da cliente sobre o app (nota de 1 a 5 e um comentário opcional). */
export const enviarOpiniao = (nota: number, texto: string, tela?: string) => chamar('POST', '/opiniao', { nota, texto, tela })

/** Questionário curto do teste fechado (1ª e 3ª semana). */
export const enviarPesquisa = (r: { semana: 1 | 3; ajudou: string; confundiu: string; pagaria: string }) => chamar('POST', '/pesquisa', r)
export interface PesquisasDaEquipe {
  resumo: { semana: 1 | 3; total: number; pagaria: Record<string, number> }[]
  respostas: { semana: 1 | 3; ajudou: string | null; confundiu: string | null; pagaria: string; criado_em: string }[]
}
export const pesquisasDaEquipe = () => chamar<PesquisasDaEquipe>('GET', '/painel/pesquisas')

/* ---------- ações ---------- */
export const nuvem = {
  atualizarPerfil: (c: Cliente) => chamar('PUT', '/perfil', { nome: c.nome, aniversario: c.aniversario ?? null, marketing: c.consentimentoMarketing ?? false }),
  /** Respostas do perfil de cabelo, editadas depois do cadastro. */
  atualizarOnboarding: (r: RespostasOnboarding) => chamar('PUT', '/onboarding', { onboarding: r }),
  alterarSenha: (atual: string, nova: string) => chamar('PUT', '/senha', { atual, nova }),
  exportarDados: () => chamar<unknown>('GET', '/exportar'),
  excluirConta: () => chamar('DELETE', '/conta'),
  marcarLidas: (_clienteId: string) => chamar('POST', '/notificacoes/lidas'),
  /** Um aviso só (o servidor só deixa a cliente atualizar os próprios avisos). */
  marcarLida: (id: string) => chamar('POST', `/notificacoes/${encodeURIComponent(id)}/lida`),
  /** Foto da Evolução ou do diagnóstico, na pasta privada da cliente. */
  enviarFoto: async (_clienteId: string, arquivo: Blob, tipo: Foto['tipo']) => {
    const { id } = await chamar<{ id: string }>('POST', '/fotos', { tipo, imagem: await comoDataUrl(arquivo) })
    return `nuvem:${id}`
  },
  /** Apaga a foto (registro e arquivo). O servidor só apaga as da própria cliente. */
  apagarFoto: (id: string) => chamar('DELETE', `/fotos/${encodeURIComponent(id)}`),

  /** Cronograma da cliente (null se ainda não tem). */
  carregarCronograma: (_clienteId: string) => chamar<CronogramaDaNuvem | null>('GET', '/cronograma'),
  /** Grava o cronograma inteiro. Devolve o atualizado_em do servidor. */
  salvarCronograma: async (_clienteId: string, perfil: { inicio: string } | undefined, feitos: string[]): Promise<string> =>
    (await chamar<{ atualizado_em: string }>('PUT', '/cronograma', { perfil: perfil ?? null, feitos })).atualizado_em,
  /** Todos os registros do diário da cliente. */
  carregarDiario: (_clienteId: string) => chamar<DiaDaNuvem[]>('GET', '/diario'),
  /** Grava (ou regrava) os dias enviados. Devolve o atualizado_em do servidor de cada dia. */
  salvarDiario: (_clienteId: string, dias: { data: string; frizz: number; brilho: number; maciez: number }[]) =>
    chamar<Record<string, string>>('PUT', '/diario', { dias }),
  /**
   * Grava um diagnóstico (com a foto, se houver). Usa o mesmo id do aparelho: se o envio
   * for repetido depois de uma falha de rede, o servidor reconhece e não duplica.
   */
  salvarDiagnostico: async (_clienteId: string, d: Diagnostico, foto?: Blob) => {
    const { id, respostas, fotoId: _foto, ...resultado } = d // eslint-disable-line @typescript-eslint/no-unused-vars
    await chamar('POST', '/diagnosticos', { id, respostas, resultado, foto: foto ? await comoDataUrl(foto) : undefined })
  },
  /** Endereço da foto (o cookie de sessão vai junto; só a dona consegue abrir). */
  urlFoto: async (id: string) => `${API}/fotos/${encodeURIComponent(id)}`,
}

/* ---------- assistente (respostas curtas a partir da base do Meu Liso) ---------- */
export type Encaminhar = 'nenhum' | 'loja' | 'dermatologista'
export type EstadoAssistente = { disponivel: false } | { disponivel: true; limite: number; restantes: number; consentido?: boolean }
export interface RespostaAssistente { id: string; resposta: string; encaminhar: Encaminhar; restantes: number }
export const estadoAssistente = () => chamar<EstadoAssistente>('GET', '/assistente')
export const perguntarAssistente = (pergunta: string, historico: { pergunta: string; resposta: string }[]) =>
  chamar<RespostaAssistente>('POST', '/assistente', { pergunta, historico })
export const avaliarResposta = (id: string, util: boolean) => chamar('POST', '/assistente/util', { id, util })
export type MotivoDenuncia = 'incorreta' | 'perigosa' | 'ofensiva' | 'outro'
export const denunciarResposta = (id: string, motivo: MotivoDenuncia) => chamar('POST', '/assistente/denunciar', { id, motivo })
export const consentirIa = (aceito: boolean) => chamar<{ consentido: boolean }>('PUT', '/consentimento/ia', { aceito })
export interface AssistenteDaEquipe {
  configurada: boolean; liberada: boolean; limiteDia: number; hoje: number; semana: number; ajudou: number; naoAjudou: number
  recentes: { pergunta: string; resposta: string; encaminhar: Encaminhar; origem: string; util: number | null; criado_em: string }[]
  teste: { n: number; pergunta: string; resposta?: string; encaminhar?: Encaminhar; origem?: string; aprovada?: number | null; rodado_em?: string }[]
}
export const assistenteDaEquipe = () => chamar<AssistenteDaEquipe>('GET', '/painel/assistente')
export const rodarTesteAssistente = (todas: boolean) => chamar<{ rodadas: number; falhas: number }>('POST', '/painel/assistente/teste', { todas })
export const aprovarTesteAssistente = (n: number, aprovada: boolean | null) => chamar('PUT', `/painel/assistente/teste/${n}`, { aprovada })

/* ---------- lembretes com o app fechado (Web Push) ---------- */
export interface InscricaoPush { endpoint: string; keys: { p256dh: string; auth: string } }
export const chavePush = async () => (await chamar<{ chave: string }>('GET', '/push/chave')).chave
export const inscreverPush = (inscricao: InscricaoPush) => chamar('POST', '/push/inscricao', { inscricao })
export const cancelarPush = (endpoint: string) => chamar('DELETE', '/push/inscricao', { endpoint })
/** Próximas sessões do cronograma: o servidor avisa no dia, se a etapa ainda não foi feita. */
export const salvarLembretes = (ativo: boolean, agenda: { data: string; etapa: 'H' | 'N' | 'R' }[]) =>
  chamar<{ ok: true; aparelhos: number }>('PUT', '/lembretes', { ativo, agenda })

/* ---------- preferências dos avisos (quais lembretes e em que hora) ---------- */
export interface PreferenciasAvisos { cronograma: boolean; horaCronograma: number; diario: boolean; horaDiario: number; evolucao: boolean; jornada: boolean; dicas: boolean }
export const avisosNuvem = () => chamar<{ preferencias: PreferenciasAvisos; aparelhos: number }>('GET', '/avisos')
export const salvarAvisosNuvem = (preferencias: Partial<PreferenciasAvisos>) => chamar<{ preferencias: PreferenciasAvisos }>('PUT', '/avisos', { preferencias })
export const avisoDeTeste = () => chamar<{ enviados: number }>('POST', '/avisos/teste')
