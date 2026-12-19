/**
 * Conteúdo de cada etapa do cronograma (Hidratação, Nutrição, Reconstrução).
 * Arquivo sem dependências de React, para o script que monta a base da assistente poder importá-lo.
 */
import type { Etapa } from './sequencia'

/* ---------- conteúdo de cada etapa ---------- */
/** Produtos sugeridos são TIPOS de produto (nenhuma marca, nenhuma loja). */
export const ETAPA: Record<Etapa, {
  nome: string; curto: string; tom: 'azul' | 'areia' | 'lavanda'; para: string; tempo: string
  passos: string[]; produtos: { nome: string; detalhe: string }[]; evite?: string
}> = {
  H: {
    nome: 'Hidratação', curto: 'Hidratar', tom: 'azul', tempo: '15 a 20 min',
    para: 'Devolve água ao fio: maciez, movimento e brilho. É a base do cronograma de todo tipo de cabelo.',
    passos: [
      'Lave com um shampoo suave, massageando só a raiz.',
      'Retire o excesso de água com uma toalha de microfibra ou uma camiseta, sem esfregar.',
      'Aplique a máscara mecha a mecha, do comprimento às pontas, a dois dedos da raiz.',
      'Espalhe com os dedos ou um pente de dentes largos.',
      'Deixe agir de 15 a 20 minutos. Com touca térmica ou toalha morna o efeito é maior.',
      'Enxágue com água fria ou morna até sair todo o produto.',
      'Finalize como você costuma: leave-in, creme de pentear ou protetor térmico.',
    ],
    produtos: [
      { nome: 'Máscara de hidratação', detalhe: 'Com glicerina, pantenol, aloe vera ou ácido hialurônico' },
      { nome: 'Shampoo suave', detalhe: 'Limpa sem ressecar' },
      { nome: 'Leave-in', detalhe: 'Protege e ajuda a finalizar' },
    ],
  },
  N: {
    nome: 'Nutrição', curto: 'Nutrir', tom: 'areia', tempo: '20 min',
    para: 'Repõe óleos e lipídios: sela a cutícula, controla o frizz da umidade e protege as pontas.',
    passos: [
      'Lave com um shampoo suave.',
      'Aplique a máscara de nutrição no comprimento e nas pontas.',
      'Se quiser, misture 3 a 5 gotas de óleo vegetal na máscara para potencializar.',
      'Deixe agir por 20 minutos.',
      'Enxágue bem, com água fria no final para fechar as cutículas.',
      'Finalize com um finalizador antifrizz ou umas gotas de óleo nas pontas.',
    ],
    produtos: [
      { nome: 'Máscara de nutrição', detalhe: 'Com manteigas e óleos vegetais' },
      { nome: 'Óleo vegetal', detalhe: 'Coco, argan, rícino ou o que seu fio gostar' },
      { nome: 'Finalizador antifrizz', detalhe: 'Sérum, creme ou óleo leve' },
    ],
    evite: 'Não aplique óleo na raiz: pesa e deixa o cabelo oleoso mais rápido.',
  },
  R: {
    nome: 'Reconstrução', curto: 'Reconstruir', tom: 'lavanda', tempo: '10 a 15 min',
    para: 'Repõe a massa (proteínas) perdida com calor, química e o dia a dia. Devolve força e reduz a quebra.',
    passos: [
      'Lave com um shampoo suave.',
      'Aplique a máscara de reconstrução mecha a mecha, sem encostar na raiz.',
      'Deixe agir só o tempo da embalagem (10 a 15 minutos). Passar do tempo enrijece o fio.',
      'Enxágue bem e aplique uma máscara de hidratação por 3 minutos para devolver a maciez.',
      'Finalize com leave-in ou protetor térmico.',
    ],
    produtos: [
      { nome: 'Máscara de reconstrução', detalhe: 'Com queratina, aminoácidos ou proteínas vegetais' },
      { nome: 'Leave-in ou protetor térmico', detalhe: 'Para fechar a etapa' },
    ],
    evite: 'Reconstrução em excesso deixa o fio duro e quebradiço. Siga o cronograma.',
  },
}
