/**
 * Tipos do Meu Liso: app de cuidados para todos os tipos de cabelo
 * (liso, ondulado, cacheado e crespo).
 */

export interface Foto {
  id: string // chave da imagem no armazenamento
  data: string
  /** evolucao: fotos da aba Evolução; diagnostico: foto anexada ao diagnóstico */
  tipo: 'evolucao' | 'diagnostico'
  legenda?: string
}

/** Resultado do diagnóstico capilar (só cuidados: nada de serviço nem preço). */
export interface Diagnostico {
  id: string
  data: string
  respostas: Record<string, string>
  fio: string
  porosidade: string
  danos: string
  /** Etapa que mais pesa no cronograma recomendado. */
  foco: 'H' | 'N' | 'R'
  rotina: string[]
  observacoes: string[]
  fotoId?: string
  /** 'mecha' = teste da mecha feito em casa; ausente = diagnóstico antigo (questionário). */
  origem?: 'mecha'
  /** Estado do fio lido no teste da mecha (vai para o cronograma). */
  estado?: EstadoFio
}

export interface Notificacao {
  id: string
  data: string // ISO completo
  titulo: string
  texto: string
  lida: boolean
  rota?: string
  chave?: string // evita duplicar o mesmo aviso
}

export interface Cliente {
  id: string
  nome: string
  /** E-mail da conta (só no modo conectado). */
  email?: string
  /** Pode ver os números do app (definido no servidor). */
  admin?: boolean
  telefone: string
  aniversario?: string // mm-dd
  cidade?: string
  criadoEm: string
  fotos: Foto[]
  diagnosticos: Diagnostico[]
  notificacoes: Notificacao[]
  consentimentoMarketing?: boolean
  consentimentoLgpdEm?: string
  /** Respostas do primeiro acesso (onboarding). */
  onboarding?: RespostasOnboarding
  /** Questionários do teste fechado já respondidos (semana 1 e 3; só no modo conectado). */
  pesquisas?: number[]
  /** Acesso pago pela Kiwify (definido no servidor pelos avisos de venda). */
  assinatura?: Assinatura
  /** Se as telas do app estão liberadas (período grátis, assinatura, equipe ou cobrança desligada). */
  acesso?: Acesso
  /** Conta criada pelo link/QR Code da Império Progressivas. */
  origem?: 'imperio'
  unidade?: string
}

/** Situação da compra na Kiwify, ligada ao e-mail da conta. */
export interface Assinatura {
  ativo: boolean
  situacao: 'sem-assinatura' | 'ativa' | 'atrasada' | 'cancelada' | 'encerrada'
  plano?: string
  /** AAAA-MM-DD; sem data = compra sem prazo de fim. */
  validaAte?: string
}

/** Acesso às telas do app. */
export interface Acesso {
  liberado: boolean
  motivo: 'aberto' | 'equipe' | 'demo' | 'assinatura' | 'loja' | 'gratis' | 'bloqueado'
  cobranca: boolean
  assinatura: Assinatura
  /** Último dia grátis (AAAA-MM-DD). */
  gratisAte?: string
  /** Tamanho do período grátis desta conta (30, ou 60 para clientes da Império). */
  diasGratis?: number
  /** Dias grátis que faltam, contando hoje. */
  diasRestantes?: number
}

/* ---------- perfil de cabelo (respostas do primeiro acesso) ---------- */
export type TipoCabelo = 'liso' | 'ondulado' | 'cacheado' | 'crespo'
export type EstadoFio = 'saudavel' | 'ressecado' | 'danificado'
export type Lavagens = 2 | 3 | 4
export type Comprimento = 'curto' | 'medio' | 'longo' | 'muito-longo'
/** Químicas no cabelo hoje. `nenhuma` exclui as demais. */
export type QuimicaAtual = 'nenhuma' | 'alisamento' | 'coloracao' | 'luzes' | 'descoloracao' | 'relaxamento'
/** Quando foi a última química. */
export type UltimaQuimica = 'semana' | 'menos-1-mes' | '1-3-meses' | 'mais-3-meses'
export type Incomodo = 'frizz' | 'volume' | 'definicao' | 'pontas' | 'quebra' | 'oleosidade' | 'brilho' | 'queda'
export type UsoCalor = 'nunca' | 'as-vezes' | 'sempre'

/**
 * Respostas do primeiro acesso. Os três primeiros campos existem desde a primeira versão
 * (o servidor guarda tudo num jsonb); os demais são opcionais, então respostas antigas continuam carregando.
 * `ultimaProgressiva` hoje guarda quando foi a última química (qualquer uma), ou '' se não tem.
 */
export interface RespostasOnboarding {
  objetivos: string[]
  ultimaProgressiva: UltimaQuimica | ''
  tipoCabelo: TipoCabelo | ''
  apelido?: string
  comprimento?: Comprimento
  quimicas?: QuimicaAtual[]
  estado?: EstadoFio
  incomodos?: Incomodo[] // na ordem em que a cliente marcou (o primeiro é o principal)
  lavagens?: Lavagens
  calor?: UsoCalor
  lembretes?: boolean
  /** Pós-progressiva: data e produtos que ela usa (qualquer cliente que fez progressiva). */
  pos?: RespostasPos
  /** Clientes da Império: como foi o atendimento (vai para os números da equipe). */
  imperio?: RespostasImperio
  atualizadoEm?: string
}

export interface RespostasPos {
  /** AAAA-MM-DD. */
  dataProgressiva?: string
  /** Kits e produtos Império que a profissional recomendou e ela levou (ids de KITS em src/data/imperio.ts). */
  produtos?: string[]
  /** Tipos de produto que ela tem em casa. */
  casa?: string[]
}

export interface RespostasImperio {
  unidade?: string
  procedimento?: string
  tratamento?: 'sim' | 'nao' | 'nao-sei'
  /** 1 a 5. */
  atendimento?: number
  comentario?: string
  resultado?: 'amei' | 'gostei' | 'esperava-mais'
  /** "Esperava mais": o que não agradou (ids de ESPERAVA em src/data/imperio.ts) e o que ela escreveu. */
  esperava?: string[]
  esperavaTexto?: string
  /** Comprou algum produto (de qualquer marca)? */
  comprou?: boolean
  /** De quem era o produto que ela comprou. */
  marca?: 'imperio' | 'outra'
  /** Quando foi de outra marca: qual (do jeito que ela escreveu) e o que comprou. */
  marcaOutra?: string
  produtoOutra?: string
  /** Tocou em "Quero comprar" na oferta, e quais kits marcou. */
  querComprar?: boolean
  interesse?: string[]
}

export interface Banco {
  versao: number
  clientes: Cliente[]
  sessao: { clienteId?: string }
  /** Diagnóstico feito antes de criar a conta: entra no cadastro. */
  diagnosticoVisitante?: Diagnostico
}
