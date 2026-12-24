/**
 * Fotografias geradas com Higgsfield (Soul 2.0), com modelos fictícias (brancas, negras e morenas) de vários tipos de cabelo, na identidade Meu Liso (fundos claros).
 * Cada foto tem uma função definida. `foco` é o ponto que fica sempre à vista quando a foto é recortada:
 * nas fotos de pessoas, o topo da cabeça, para nunca cortar a cabeça nem o cabelo de cima. O app usa a cópia otimizada em /img
 * (gerada por scripts/baixar-fotos.py) e, se ela ainda não existir, a versão hospedada.
 */
const CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_3HpOV5jOkbWRquIienhqikDNOTv/'

export const FOTOS = {
  splash: { arquivo: 'splash', remoto: 'hf_20261101_161234_eb223e8f-123b-4490-8e68-ac9d4a49e4da', foco: '50% 0%', alt: 'Mulher sorrindo com cabelo longo, liso e brilhante em fundo claro' },
  espelho: { arquivo: 'espelho', remoto: 'hf_20261101_161235_41d1d954-9096-4e14-8c6e-7c84386416c8', foco: '50% 18%', alt: 'Mulher de cabelo ondulado sorrindo no espelho de casa' },
  crespo: { arquivo: 'crespo', remoto: 'hf_20261101_161420_d47c2cb5-6225-4cae-aee7-cfb0f0e80001', foco: '50% 0%', alt: 'Mulher negra com cabelo crespo volumoso e definido' },
  fios: { arquivo: 'fios', remoto: 'hf_20261101_160317_75a16eac-477d-47f8-8ac7-f184abdf6dcc', foco: '50% 50%', alt: 'Detalhe de fios brilhantes com luz dourada' },
  salao: { arquivo: 'salao', remoto: 'hf_20261101_160317_4991db6e-68c8-4755-83d2-0fcad9f658a6', foco: '50% 50%', alt: 'Bancada com pente, toalha e produtos de cuidado capilar' },
  retrato: { arquivo: 'retrato', remoto: 'hf_20261101_161419_5b965c6d-90a3-4456-b048-80cea5a54f1b', foco: '50% 0%', alt: 'Retrato de mulher morena com cabelo liso em fundo bege' },
  produtos: { arquivo: 'produtos', remoto: 'hf_20261101_160315_8e847218-1a18-4161-92ab-e59e5a3ee39e', foco: '50% 50%', alt: 'Frascos de cuidado capilar sem rótulo em tons claros' },
  costas: { arquivo: 'costas', remoto: 'hf_20261101_161235_7d3b31f2-2383-4712-90d3-871d0119a2fb', foco: '50% 0%', alt: 'Cabelo longo e liso visto de costas' },
  amigas: { arquivo: 'amigas', remoto: 'hf_20261101_161419_96b2f616-9e85-4773-89b8-0ed5cf1ce548', foco: '50% 15%', alt: 'Duas amigas, uma loira de cabelo liso e outra negra de cabelo cacheado, rindo em casa' },
  escova: { arquivo: 'escova', remoto: 'hf_20261101_161653_114a6bb4-8668-4191-83c6-fd9a4b57e12c', foco: '50% 0%', alt: 'Mulher penteando o condicionador nos fios com pente de dentes largos' },
  madura: { arquivo: 'madura', remoto: 'hf_20261101_161234_7e2913dc-9395-455b-a885-0dd1d510b36e', foco: '50% 0%', alt: 'Mulher de 50 anos com cabelo liso e fios brancos sorrindo' },
  cachos: { arquivo: 'cachos', remoto: 'hf_20261101_161420_7ac022f1-adde-4c6c-b3b0-e7cb8d502fe5', foco: '50% 8%', alt: 'Mulher morena com cabelo cacheado sorrindo' },
  /* Google Flow (dez/2026): modelos fictícias, mesma luz e mesmo bege em todas; só a cópia em /img (sem versão hospedada) */
  boasVindas: { arquivo: 'boas-vindas-liso', remoto: '', foco: '50% 14%', alt: 'Mulher sorrindo com cabelo liso, alinhado e brilhante, recém-saída do salão' },
  emoFeliz: { arquivo: 'emo-feliz', remoto: '', foco: '50% 16%', alt: 'Mulher feliz passando a mão no cabelo liso e brilhante' },
  emoIrritada: { arquivo: 'emo-irritada', remoto: '', foco: '50% 16%', alt: 'Mulher irritada com o cabelo armado no espelho do banheiro' },
  tipoLiso: { arquivo: 'tipo-liso', remoto: '', foco: '50% 14%', alt: 'Mulher de cabelo liso natural, longo e solto' },
  tipoOndulado: { arquivo: 'tipo-ondulado', remoto: '', foco: '50% 14%', alt: 'Mulher de cabelo ondulado em ondas S' },
  tipoCacheado: { arquivo: 'tipo-cacheado', remoto: '', foco: '50% 14%', alt: 'Mulher de cabelo cacheado definido' },
  tipoCrespo: { arquivo: 'tipo-crespo', remoto: '', foco: '50% 10%', alt: 'Mulher negra de cabelo crespo natural e volumoso' },
  faseResgate: { arquivo: 'fase-resgate', remoto: '', foco: '50% 16%', alt: 'Mulher aplicando máscara no cabelo ressecado' },
  faseFortalecimento: { arquivo: 'fase-fortalecimento', remoto: '', foco: '50% 16%', alt: 'Mulher penteando o cabelo com pente de dentes largos' },
  faseEquilibrio: { arquivo: 'fase-equilibrio', remoto: '', foco: '50% 18%', alt: 'Mulher de cabelo saudável e com movimento na luz da tarde' },
  fioSaudavel: { arquivo: 'fio-saudavel', remoto: '', foco: '50% 50%', alt: 'Fios lisos, alinhados e brilhantes, com reflexo dourado' },
  fioDanificado: { arquivo: 'fio-danificado', remoto: '', foco: '50% 50%', alt: 'Fios ressecados, arrepiados e com pontas abertas' },
  fioRessecado: { arquivo: 'fio-ressecado', remoto: '', foco: '50% 50%', alt: 'Fios castanhos opacos e ásperos, com um pouco de frizz' },
  comprimentoCurto: { arquivo: 'comprimento-curto', remoto: '', foco: '50% 30%', alt: 'Mulher de costas com cabelo liso na altura do queixo' },
  comprimentoMedio: { arquivo: 'comprimento-medio', remoto: '', foco: '50% 30%', alt: 'Mulher de costas com cabelo liso na altura dos ombros' },
  comprimentoLongo: { arquivo: 'comprimento-longo', remoto: '', foco: '50% 30%', alt: 'Mulher de costas com cabelo liso até o meio das costas' },
  comprimentoMuitoLongo: { arquivo: 'comprimento-muito-longo', remoto: '', foco: '50% 30%', alt: 'Mulher de costas com cabelo liso quase na cintura' },
  calorNunca: { arquivo: 'calor-nunca', remoto: '', foco: '50% 22%', alt: 'Mulher secando o cabelo naturalmente com a toalha perto da janela' },
  calorAsVezes: { arquivo: 'calor-as-vezes', remoto: '', foco: '50% 22%', alt: 'Mulher finalizando o cabelo com secador e difusor' },
  calorSempre: { arquivo: 'calor-sempre', remoto: '', foco: '45% 22%', alt: 'Mulher passando a chapinha em frente ao espelho' },
  mechaAntes: { arquivo: 'mecha-antes', remoto: '', foco: '50% 15%', alt: 'Mecha de cabelo ondulada e com frizz presa por uma presilha dourada' },
  mechaDepois: { arquivo: 'mecha-depois', remoto: '', foco: '50% 50%', alt: 'A mesma mecha lisa, alinhada e com brilho' },
  raizCrescendo: { arquivo: 'raiz-crescendo', remoto: '', foco: '50% 40%', alt: 'Raiz natural ondulada crescendo no alto da cabeça' },
  retornoSalao: { arquivo: 'retorno-salao', remoto: '', foco: '55% 35%', alt: 'Cliente sorrindo na cadeira do salão enquanto a profissional cuida dos fios' },
  mechaTeste: { arquivo: 'mecha-teste', remoto: '', foco: '50% 50%', alt: 'Mecha de cabelo dentro de um copo de água: teste de porosidade' },
  mechaAlinhada: { arquivo: 'mecha-alinhada', remoto: '', foco: '50% 30%', alt: 'Mecha de cabelo metade ondulada e metade lisa e brilhante' },
  etapaHidratacao: { arquivo: 'rotina-banho', remoto: '', foco: '50% 14%', alt: 'Mulher de costas cuidando do cabelo molhado no banho' }, // a foto antiga tinha uma mão na posição errada
  etapaNutricao: { arquivo: 'etapa-nutricao', remoto: '', foco: '50% 18%', alt: 'Mãos espalhando óleo nas pontas do cabelo' },
  etapaReconstrucao: { arquivo: 'etapa-reconstrucao', remoto: '', foco: '50% 16%', alt: 'Mulher relaxando com o cabelo na toalha durante a reconstrução' },
  rotinaBanho: { arquivo: 'rotina-banho', remoto: '', foco: '50% 14%', alt: 'Mulher lavando o cabelo no chuveiro com espuma suave' },
  rotinaToalha: { arquivo: 'rotina-toalha', remoto: '', foco: '50% 16%', alt: 'Mulher secando o cabelo com toalha de microfibra, sem esfregar' },
  rotinaSecador: { arquivo: 'rotina-secador', remoto: '', foco: '50% 16%', alt: 'Mulher usando secador com escova, bico para baixo' },
  rotinaNoite: { arquivo: 'rotina-noite', remoto: '', foco: '50% 42%', alt: 'Mulher dormindo sobre fronha de cetim com o cabelo em coque frouxo' },
  rotinaFoto: { arquivo: 'rotina-foto', remoto: '', foco: '50% 14%', alt: 'Mulher tirando selfie do cabelo no espelho para acompanhar a evolução' },
  incFrizz: { arquivo: 'inc-frizz', remoto: '', foco: '50% 16%', alt: 'Mulher olhando o frizz do cabelo num espelho de mão' },
  incVolume: { arquivo: 'inc-volume', remoto: '', foco: '50% 12%', alt: 'Mulher segurando o volume do cabelo com as duas mãos' },
  incPontas: { arquivo: 'inc-pontas', remoto: '', foco: '50% 24%', alt: 'Mulher olhando as pontas secas do cabelo' },
  incQuebra: { arquivo: 'inc-quebra', remoto: '', foco: '50% 18%', alt: 'Mulher olhando fios quebrados no comprimento' },
  incOleosidade: { arquivo: 'inc-oleosidade', remoto: '', foco: '50% 14%', alt: 'Mulher tocando a raiz oleosa do cabelo' },
  incBrilho: { arquivo: 'inc-brilho', remoto: '', foco: '50% 18%', alt: 'Mulher com o cabelo opaco e sem brilho' },
  incQueda: { arquivo: 'inc-queda', remoto: '', foco: '50% 18%', alt: 'Mulher preocupada olhando fios presos na escova' },
  incDefinicao: { arquivo: 'inc-definicao', remoto: '', foco: '50% 14%', alt: 'Mulher passando a mão nos cachos desfeitos' },
} as const

export type ChaveFoto = keyof typeof FOTOS

/** Estilo para <img> com object-fit: cover: mantém a cabeça da pessoa inteira no recorte. */
export const focoFoto = (k: ChaveFoto) => ({ objectPosition: FOTOS[k].foco })
export const urlLocal = (k: ChaveFoto) => `${import.meta.env.BASE_URL}img/${FOTOS[k].arquivo}.webp`
/** Versão hospedada (só das fotos antigas); sem ela, a própria cópia local. */
export const urlRemota = (k: ChaveFoto) => (FOTOS[k].remoto ? `${CDN}${FOTOS[k].remoto}_min.webp` : urlLocal(k))
/** Cópia menor (480 px de largura), para miniaturas e grades. */
export const urlMenor = (k: ChaveFoto) => `${import.meta.env.BASE_URL}img/${FOTOS[k].arquivo}-640.webp`
export const urlOriginal = (k: ChaveFoto) => (FOTOS[k].remoto ? `${CDN}${FOTOS[k].remoto}.png` : urlLocal(k))

/** Folha de ícones 3D (Higgsfield, paleta champagne) recortada em public/img/icones/ por scripts/recortar-icones.py */
export const FOLHAS_ICONES = {
  c: { folha: 'c', remoto: 'hf_20261101_162613_981221cf-0f12-4831-9afd-2c49b07f6c57' },
}
