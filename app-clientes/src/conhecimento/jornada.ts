/**
 * Jornada do fio: o que a ciência do cabelo (tricologia e ciência cosmética) diz, da raiz às pontas.
 * Cada fato cita fontes de fontes.ts. 'a-validar' = evidência fraca ou ainda em discussão: o app mostra assim.
 * Pesquisa compilada em dez/2026; revisar com a equipe técnica antes de cada atualização.
 */
import type { Confianca } from './regras'

export interface FatoJornada { texto: string; fontes: string[]; confianca: Confianca }
export interface CapituloJornada { id: IdCapitulo; titulo: string; resumo: string; fatos: FatoJornada[] }
export type IdCapitulo = 'raiz' | 'ciclo' | 'anatomia' | 'formato' | 'porosidade' | 'tratamentos' | 'quimica' | 'calor' | 'limites'

export const CAPITULOS: CapituloJornada[] = [
  {
    id: 'raiz',
    titulo: "Raiz e folículo: onde o fio nasce",
    resumo: "O fio nasce vivo dentro do folículo, mas a parte que você vê é queratina sem vida, por isso cuidar não é o mesmo que curar.",
    fatos: [
      { confianca: 'consolidada', fontes: ["paus1999", "buffoli2014"], texto: "Cada fio nasce em um folículo, uma pequena bolsa na pele. Na base fica o bulbo, alimentado pela papila dérmica, que comanda o crescimento; ao lado, a glândula sebácea produz a oleosidade natural (sebo)." },
      { confianca: 'consolidada', fontes: ["harrison2009", "natarelli2023"], texto: "Uma pessoa tem, em média, cerca de 100 mil fios no couro cabeludo." },
      { confianca: 'consolidada', fontes: ["statpearls-cabelo", "loussouarn2001", "loussouarn2005"], texto: "O fio cresce em torno de 0,35 mm por dia, ou seja, perto de 1 cm por mês. O ritmo muda de pessoa para pessoa: estudos mostram crescimento médio mais lento no cabelo crespo africano do que no cabelo liso." },
      { confianca: 'consolidada', fontes: ["statpearls-cabelo", "robbins2012"], texto: "Só o bulbo, lá dentro da pele, é vivo. A haste que sai da pele é feita de células já mortas e cheias de queratina, por isso não sente dor e não se regenera sozinha." },
      { confianca: 'consolidada', fontes: ["robbins2012", "gavazzoni2015"], texto: "Por isso, tratamento em casa ou no salão melhora como o fio se comporta (brilho, maciez, menos quebra), mas não 'cura' o fio danificado. Fio novo e saudável só vem da raiz." },
    ],
  },
  {
    id: 'ciclo',
    titulo: "Ciclo do fio: crescer, parar, descansar, cair",
    resumo: "Cada fio vive em ciclos independentes, e perder um pouco de cabelo todo dia é normal.",
    fatos: [
      { confianca: 'consolidada', fontes: ["natarelli2023", "statpearls-cabelo", "paus1999"], texto: "Anágena é a fase de crescimento: no couro cabeludo dura de 2 a 6 anos (algumas fontes chegam a 8). A maioria dos fios está nela a qualquer momento." },
      { confianca: 'consolidada', fontes: ["natarelli2023"], texto: "Catágena é uma transição curta, de cerca de 2 semanas, em que o folículo encolhe e o fio para de crescer." },
      { confianca: 'consolidada', fontes: ["harrison2009", "natarelli2023"], texto: "Telógena é o repouso, de 2 a 3 meses. Normalmente cerca de 10% a 15% dos fios estão nessa fase (uma revisão recente estima cerca de 9%)." },
      { confianca: 'consolidada', fontes: ["higgins2009", "natarelli2023"], texto: "Exógena é a queda ativa do fio velho, uma etapa com regulação própria; muitas vezes um fio novo já está crescendo no mesmo folículo." },
      { confianca: 'consolidada', fontes: ["harrison2009", "natarelli2023"], texto: "Perder cerca de 100 a 150 fios por dia é considerado normal. Nos dias de lavagem parece mais, porque saem fios que já estavam soltos." },
      { confianca: 'consenso', fontes: ["harrison2009", "mounsey2009"], texto: "A queda que aumenta de repente costuma aparecer 2 a 3 meses após um gatilho (febre alta, parto, dieta radical, falta de ferro, problema de tireoide, remédios). Se a queda passar do normal por semanas, procure dermatologista para investigar a causa." },
    ],
  },
  {
    id: 'anatomia',
    titulo: "Anatomia do fio: cutícula, córtex e medula",
    resumo: "O fio é como um lápis: uma capa protetora de escamas (cutícula), um miolo forte de queratina (córtex) e, às vezes, um canal central (medula).",
    fatos: [
      { confianca: 'consolidada', fontes: ["robbins2012", "wolfram2003"], texto: "A cutícula é a capa externa, feita de 5 a 10 camadas de células achatadas que se sobrepõem como telhas, com as bordas apontando para a ponta do fio." },
      { confianca: 'consolidada', fontes: ["jones1997", "tokunaga2019"], texto: "Por cima da cutícula há uma camada de gordura presa quimicamente, o 18-MEA. É ela que deixa o fio saudável naturalmente repelente à água e escorregadio; quando é removida, o fio fica mais 'áspero' e embaraça mais." },
      { confianca: 'consolidada', fontes: ["robbins2012", "wolfram2003"], texto: "O córtex é a maior parte do fio: feixes de queratina que dão força e elasticidade, e onde fica a melanina, o pigmento que dá a cor." },
      { confianca: 'consolidada', fontes: ["robbins2012", "wolfram2003", "bolduc2001"], texto: "A queratina é segurada por três tipos de ligação: pontes de hidrogênio e ligações salinas (fracas, a água e mudanças de pH desfazem e refazem, por isso o cabelo molhado aceita forma de escova ou babyliss temporária) e pontes dissulfeto (fortes, só química como alisantes, permanentes e descolorantes, ou calor muito alto, consegue romper)." },
      { confianca: 'consolidada', fontes: ["robbins2012"], texto: "A medula é um canal central de células soltas; aparece mais em fios grossos e pode faltar em fios finos." },
      { confianca: 'consenso', fontes: ["robbins2012", "lee2011"], texto: "O complexo de membrana celular é a 'cola' entre as células da cutícula e do córtex. É uma das áreas mais frágeis do fio e uma das primeiras a ser atacadas por química e desgaste." },
    ],
  },
  {
    id: 'formato',
    titulo: "Formato e curvatura: liso, ondulado, cacheado, crespo",
    resumo: "A curvatura é definida pelo formato do folículo, e cada curva é também um ponto que pede mais cuidado.",
    fatos: [
      { confianca: 'consolidada', fontes: ["thibaut2005", "westgate2017"], texto: "O formato do fio é 'programado' na raiz: folículos de cabelo cacheado e crespo são curvados e assimétricos, e o fio já sai deles com a curva." },
      { confianca: 'consolidada', fontes: ["loussouarn2007", "westgate2017"], texto: "A curvatura varia de forma contínua no mundo todo; pesquisadores descrevem 8 graus, do bem liso ao bem crespo. Nenhum tipo é 'melhor', cada um tem necessidades diferentes." },
      { confianca: 'consolidada', fontes: ["khumalo2000", "franbourg2003"], texto: "Cachos e crespos têm muitos pontos de torção e curva, que concentram tensão ao pentear. Microscopia mostrou nós espontâneos em 10% a 16% dos fios crespos africanos, contra 0,15% em outros grupos." },
      { confianca: 'consolidada', fontes: ["camacho2015", "khumalo2000"], texto: "Nas curvas, a cutícula desliza e surgem microfissuras que se somam até o fio partir. Por isso pentear com o fio lubrificado, com calma e das pontas para a raiz, faz diferença." },
      { confianca: 'a-validar', fontes: ["gourion2026"], texto: "Diz-se que a oleosidade natural desce menos pelo fio cacheado e crespo, deixando o comprimento mais seco. Faz sentido pela forma, mas há pouca medição publicada; um estudo de 2026 mostrou que a oleosidade do couro cabeludo depende mais da frequência de lavagem do que da curvatura." },
      { confianca: 'consenso', fontes: ["cruz2013"], texto: "A composição interna também muda: o cabelo crespo africano tem mais lipídios internos, o que parece influenciar a organização da queratina." },
    ],
  },
  {
    id: 'porosidade',
    titulo: "Porosidade e danos: o desgaste da raiz às pontas",
    resumo: "O fio vai se desgastando com o tempo: quanto mais longe da raiz, mais velho e mais aberto ele é.",
    fatos: [
      { confianca: 'consolidada', fontes: ["robbins2012", "camacho2015"], texto: "A ponta de um cabelo longo pode ter vários anos de lavagens, sol, escova e química. Esse desgaste acumulado vai levantando e arrancando camadas da cutícula, por isso as pontas são mais porosas e frágeis que a raiz." },
      { confianca: 'consolidada', fontes: ["robbins2012", "rele2003", "gavazzoni2015"], texto: "Fio poroso absorve água mais rápido, incha mais, embaraça e perde mais proteína. Quanto mais cutícula perdida, mais o córtex fica exposto." },
      { confianca: 'a-validar', fontes: ["rele2003", "gavazzoni2015"], texto: "O fio incha ao molhar e desincha ao secar. A hipótese de 'fadiga higral' diz que repetir isso muitas vezes estressa a cutícula; é muito citada, mas ainda tem pouca prova direta em cabelo humano." },
      { confianca: 'consolidada', fontes: ["gavazzoni2015", "gavazzoni2014"], texto: "Atrito é um grande vilão: pentear seco, toalha esfregando, fronha áspera e elástico apertado desgastam a cutícula. Por isso o condicionador, que diminui atrito, protege tanto." },
      { confianca: 'consolidada', fontes: ["rigoletto2007", "robbins2012"], texto: "Pontas duplas não têm conserto definitivo. O único jeito de eliminar é cortar; alguns produtos com polímeros 'colam' a ponta por um tempo, mas saem nas lavagens seguintes." },
    ],
  },
  {
    id: 'tratamentos',
    titulo: "O que cada tratamento faz de verdade",
    resumo: "Hidratação, nutrição e reconstrução agem principalmente na superfície do fio e o efeito é temporário: por isso funcionam melhor como rotina.",
    fatos: [
      { confianca: 'consolidada', fontes: ["gavazzoni2015", "draelos2013"], texto: "Hidratação: usa água e umectantes (como glicerina) junto com condicionadores catiônicos e silicones. Eles grudam na superfície danificada (que tem carga negativa), reduzem atrito e frizz e facilitam pentear. O efeito sai com as lavagens." },
      { confianca: 'consolidada', fontes: ["rele2003", "keis2005"], texto: "Nutrição com óleos: o óleo de coco tem boa evidência de laboratório. Por ter molécula pequena e afinidade com a proteína do fio, ele penetra e reduziu a perda de proteína, tanto antes quanto depois da lavagem." },
      { confianca: 'consolidada', fontes: ["rele2003", "keis2005"], texto: "Óleo mineral e óleo de girassol não mostraram essa mesma proteção nos testes; o mineral fica mais na superfície. Ainda assim, óleos em geral ajudam a lubrificar e diminuir atrito." },
      { confianca: 'consenso', fontes: ["malinauskyte2021", "gavazzoni2015"], texto: "Reconstrução (proteínas e aminoácidos hidrolisados): em laboratório, peptídeos pequenos e médios de queratina penetraram no córtex e os maiores ficaram na superfície; os dois tipos reduziram a quebra em cabelo crespo recém-alisado. A evidência ainda é principalmente de laboratório, não de estudos clínicos." },
      { confianca: 'a-validar', fontes: ["malinauskyte2021"], texto: "Os mesmos peptídeos deixaram o fio mais rígido. Daí vem a ideia de que excesso de reconstrução deixa o cabelo duro e quebradiço, mas isso ainda não foi testado em estudo controlado." },
      { confianca: 'consolidada', fontes: ["gavazzoni2014", "gavazzoni2015"], texto: "pH importa: produtos alcalinos aumentam a carga negativa do fio e o atrito entre os fios. Produtos com pH baixo (até cerca de 5,5) e condicionadores ácidos ajudam a cutícula a ficar mais lisa e fechada." },
    ],
  },
  {
    id: 'quimica',
    titulo: "Química: alisamento, coloração e descoloração",
    resumo: "Toda química muda o fio por dentro, rompendo ligações fortes; segurança e intervalo entre procedimentos são essenciais.",
    fatos: [
      { confianca: 'consolidada', fontes: ["bolduc2001", "robbins2012", "gavazzoni2015"], texto: "Alisantes de verdade (hidróxidos, tioglicolato) rompem as pontes dissulfeto para o fio 'esquecer' a curva; é uma mudança permanente naquele comprimento, e a raiz nova nasce com a curvatura original." },
      { confianca: 'consolidada', fontes: ["anvisa-formol", "anvisa-rdc645-2022", "anvisa-in124-2022"], texto: "No Brasil, alisante é produto de risco maior (grau 2) e só pode usar ativos da lista da Anvisa (IN 124/2022). Formol é proibido como alisante: só é permitido como conservante, até 0,2%, e em endurecedor de unhas, até 5% (RDC 645/2022; Informe Anvisa GGMON 03/2025)." },
      { confianca: 'consenso', fontes: ["maneli2014", "anvisa-formol", "gavazzoni2015"], texto: "Formol aquecido na chapinha libera vapores irritantes para olhos, pele e vias respiratórias, e é considerado cancerígeno. Um estudo encontrou formol em 6 de 7 marcas de 'escova de queratina', incluindo 5 que diziam ser 'sem formol'." },
      { confianca: 'a-validar', fontes: ["robert2024", "bnaya2023", "anvisa-formol"], texto: "Progressivas 'ácidas' foram ligadas a casos de lesão renal aguda com cristais de oxalato no rim: uma série de 26 casos em Israel (derivados de ácido glicólico) e um caso publicado por equipe francesa com creme de ácido glioxílico a 10%. A Anvisa, em 2025, alertou que o ácido glioxílico não é autorizado para alisar; a situação regulatória detalhada ainda deve ser conferida no texto oficial." },
      { confianca: 'consolidada', fontes: ["robbins2012", "tanamachi2009", "tokunaga2019"], texto: "Coloração permanente e descoloração usam meio alcalino e água oxigenada: abrem a cutícula, destroem melanina, oxidam pontes dissulfeto e arrancam a camada protetora 18-MEA, deixando o fio mais poroso e mais fácil de embaraçar." },
      { confianca: 'consenso', fontes: ["robbins2012", "gavazzoni2015", "bolduc2001"], texto: "Química sobre química soma danos no mesmo comprimento. Por isso o profissional deve respeitar intervalo entre processos e fazer teste de mecha antes. O intervalo ideal exato não tem número consolidado na literatura." },
    ],
  },
  {
    id: 'calor',
    titulo: "Calor: secador, chapinha e babyliss",
    resumo: "Calor muda a forma do fio de modo temporário, mas em excesso desnatura a queratina e pode até ferver a água dentro do fio.",
    fatos: [
      { confianca: 'consolidada', fontes: ["zhou2011"], texto: "Chapinhas costumam trabalhar acima de 200 °C. Em laboratório, passadas repetidas a cerca de 230 °C danificaram a queratina e aumentaram a quebra." },
      { confianca: 'consolidada', fontes: ["gummer1994", "detwiler1994"], texto: "Fio molhado + calor forte e localizado é a pior combinação: a água dentro do fio vira vapor e forma bolhas ('bubble hair'), deixando o fio frágil naquele ponto. Já foi causado por babyliss e por secador superaquecido." },
      { confianca: 'consolidada', fontes: ["lee2011"], texto: "Secador também é calor: quanto mais quente e mais perto, mais dano na superfície. Num estudo, secar a cerca de 15 cm, mexendo sempre, danificou menos que secar muito quente e perto." },
      { confianca: 'consenso', fontes: ["lee2011"], texto: "No mesmo estudo, deixar secar naturalmente por muito tempo também afetou a 'cola' interna do fio. Ou seja, o ideal é equilíbrio: tirar o excesso de água com cuidado e usar calor moderado." },
      { confianca: 'consolidada', fontes: ["zhou2011"], texto: "Protetor térmico ajuda, mas não blinda: certos polímeros formadores de filme deram cerca de 50% de proteção à proteína do fio e reduziram a quebra; outros não protegeram nada. Ainda vale reduzir temperatura e número de passadas." },
    ],
  },
  {
    id: 'limites',
    titulo: "Limites honestos e quando procurar dermatologista",
    resumo: "Cuidado em casa melhora muito o fio, mas queda, falhas e dor no couro cabeludo são assunto médico.",
    fatos: [
      { confianca: 'consolidada', fontes: ["gavazzoni2015", "rigoletto2007", "robbins2012"], texto: "Em casa dá para reduzir atrito, quebra e frizz, melhorar brilho e maciez e proteger contra calor e química. Não dá para reparar de vez pontas duplas, reverter química nem fazer nascer mais fios." },
      { confianca: 'consenso', fontes: ["harrison2009", "camacho2015"], texto: "Quebra (fio partido no meio do comprimento) é diferente de queda (fio sai inteiro, com a raiz branquinha). Quebra costuma melhorar com cuidado; queda pode ter causa de saúde." },
      { confianca: 'consolidada', fontes: ["mounsey2009", "harrison2009"], texto: "Procure dermatologista se a queda aumentar de repente ou durar semanas, se aparecerem falhas redondas ou áreas ralas, ou se houver dor, ardor, coceira forte, feridas ou descamação no couro cabeludo." },
      { confianca: 'consolidada', fontes: ["mounsey2009"], texto: "Algumas perdas de cabelo deixam cicatriz e podem ser permanentes se não forem tratadas cedo; por isso sinais de inflamação no couro cabeludo merecem consulta logo." },
      { confianca: 'consolidada', fontes: ["harrison2009"], texto: "Para queda difusa, o médico investiga gatilhos como estresse, dietas, falta de ferro ou zinco e problemas de tireoide. Anotar mudanças de saúde, remédios e procedimentos ajuda na consulta." },
    ],
  },
]

export const capituloPorId = (id?: string) => CAPITULOS.find((c) => c.id === id)
