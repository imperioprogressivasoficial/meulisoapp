/**
 * Dicas de cuidado (tela /dicas). Textos curtos, sem promessas e sem produtos de marca.
 * Curadoria de Tássia Carvalho.
 */
import type { ChaveFoto } from './fotos'
import type { TipoCabelo } from '../types'

export const AUTORA_DICAS = 'Tássia Carvalho'

export interface Dica {
  id: string
  titulo: string
  duracao: string
  foto: ChaveFoto
  /** Tipos de cabelo para quem a dica é mais útil (vazio = todos). */
  para: TipoCabelo[]
  texto: string[]
}

export const DICAS: Dica[] = [
  {
    id: 'lavar', titulo: 'Como lavar sem ressecar', duracao: '2 min', foto: 'rotinaBanho', para: [],
    texto: [
      'Use água morna ou fria: água muito quente abre a cutícula e resseca.',
      'Shampoo só na raiz, com a ponta dos dedos. A espuma que escorre já limpa o comprimento.',
      'Condicionador ou máscara do meio às pontas, nunca na raiz.',
      'Tire o excesso de água apertando os fios com uma toalha de microfibra ou camiseta, sem esfregar.',
    ],
  },
  {
    id: 'cachos', titulo: 'Finalização para cachos e crespos', duracao: '3 min', foto: 'tipoCacheado', para: ['cacheado', 'crespo'],
    texto: [
      'Finalize com o cabelo encharcado: a água ajuda o produto a se espalhar e define melhor.',
      'Leave-in primeiro, depois creme de pentear ou gelatina, mecha a mecha.',
      'Amasse de baixo para cima e deixe secar sem mexer, ou use o difusor em temperatura média.',
      'Quando secar, quebre o "casquinho" da gelatina com as mãos levemente oleadas.',
    ],
  },
  {
    id: 'ondas', titulo: 'Ondas sem pesar', duracao: '2 min', foto: 'tipoOndulado', para: ['ondulado'],
    texto: [
      'Ondulado costuma pesar com produto demais: prefira fórmulas leves.',
      'Aplique o finalizador com as mãos em concha e amasse as ondas de baixo para cima.',
      'Evite pentear depois de seco: desfaz as ondas e aumenta o frizz.',
    ],
  },
  {
    id: 'liso', titulo: 'Liso com movimento', duracao: '2 min', foto: 'tipoLiso', para: ['liso'],
    texto: [
      'Raiz oleosa e pontas secas são comuns no liso: mantenha máscara e óleo longe da raiz.',
      'Se usar secador ou chapinha, o protetor térmico vem sempre antes.',
      'Finalize com um jato de ar frio para selar os fios e dar brilho.',
    ],
  },
  {
    id: 'umidade', titulo: 'Dias úmidos sem frizz', duracao: '2 min', foto: 'incFrizz', para: [],
    texto: [
      'Em dias de muita umidade, aplique o finalizador com o cabelo ainda úmido.',
      'A nutrição em dia sela o fio e segura o frizz por mais tempo.',
      'Leve umas gotas de óleo na bolsa para as pontas.',
    ],
  },
  {
    id: 'noite', titulo: 'Cuidados para dormir', duracao: '1 min', foto: 'rotinaNoite', para: [],
    texto: [
      'Fronha de cetim ou seda diminui o atrito e o frizz.',
      'Cabelo longo ou cacheado: prenda num coque frouxo no alto da cabeça ("abacaxi").',
      'Evite dormir com o cabelo molhado: ele fica mais frágil e pode ter cheiro de umidade.',
    ],
  },
  {
    id: 'calor', titulo: 'Secador e chapinha com segurança', duracao: '2 min', foto: 'rotinaSecador', para: ['liso', 'ondulado'],
    texto: [
      'Protetor térmico em todo o comprimento, com o cabelo úmido ou seco, antes de qualquer calor.',
      'Seque o cabelo até ficar só levemente úmido antes de passar a chapinha: chapinha em fio molhado danifica.',
      'Use a menor temperatura que funcione e passe uma vez só em cada mecha.',
      'Reduza a frequência: dê pausas de calor entre uma escova e outra.',
    ],
  },
  {
    id: 'pontas', titulo: 'Pontas duplas: o que fazer', duracao: '2 min', foto: 'incPontas', para: [],
    texto: [
      'Ponta dupla não se "cola": só o corte remove. Hidratar e nutrir ajuda a evitar que apareçam outras.',
      'Um corte de manutenção a cada 2 ou 3 meses mantém o comprimento saudável.',
      'Passe um pouco de óleo ou leave-in nas pontas depois de lavar.',
    ],
  },
  {
    id: 'quebra', titulo: 'Cabelo que quebra: por onde começar', duracao: '3 min', foto: 'incQuebra', para: [],
    texto: [
      'Penteie sempre das pontas para a raiz, com o cabelo úmido e produto, usando um pente de dentes largos.',
      'Evite elásticos apertados e prenda em pontos diferentes a cada vez.',
      'Alterne hidratação e reconstrução: o excesso de um dos dois deixa o fio borrachudo ou quebradiço.',
      'Se a quebra for intensa e repentina, vale conversar com um profissional.',
    ],
  },
  {
    id: 'oleosidade', titulo: 'Raiz oleosa e pontas secas', duracao: '2 min', foto: 'incOleosidade', para: ['liso', 'ondulado'],
    texto: [
      'Lave a raiz com massagem suave, sem esfregar forte: atrito demais estimula mais oleosidade.',
      'Máscara e condicionador ficam do meio às pontas.',
      'Enxágue bem: resíduo de produto deixa o couro cabeludo pesado mais rápido.',
    ],
  },
  {
    id: 'sol', titulo: 'Sol, mar e piscina', duracao: '2 min', foto: 'amigas', para: [],
    texto: [
      'Molhe o cabelo com água doce antes de entrar no mar ou na piscina: o fio úmido absorve menos sal e cloro.',
      'Use protetor ou leave-in com filtro solar para cabelos e passe o chapéu ou boné nos horários de sol forte.',
      'Depois de sair, lave e aplique condicionador ou máscara para repor a hidratação.',
    ],
  },
  {
    id: 'fita', titulo: 'Cronograma capilar: como funciona', duracao: '2 min', foto: 'etapaHidratacao', para: [],
    texto: [
      'Hidratação repõe água, nutrição repõe óleos e reconstrução repõe proteína. O cabelo precisa dos três.',
      'Uma semana de cada, em ciclo, costuma ser um bom ponto de partida. Ajuste conforme o seu cabelo responde.',
      'Registre no Diário como o cabelo está: o app mostra se o ciclo está funcionando.',
    ],
  },
]
