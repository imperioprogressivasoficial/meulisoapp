/**
 * "Entenda o seu fio": nove cartões (com a passagem de capítulo antes do tratamento) no começo do primeiro acesso, antes das perguntas.
 * Explica em linguagem simples como o cabelo nasce, o ciclo de vida do fio, as camadas,
 * o que desgasta, por que tratar antes e depois da química e por que existe o cronograma capilar.
 * Abre com "Antes de tudo, deixa eu te explicar uma coisa." e cada bloco do cartão entra em sequência.
 * O progresso é um fio dourado dividido em seis trechos, que vai se preenchendo. As fontes ficam em `fontes` (Jornada do fio).
 */
import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { Botao, SimboloMeuLiso } from '../../ds/componentes'
import { IlEtapaH, IlEtapaN, IlEtapaR } from '../../ds/iconesEtapa'
import { tocarPassagem, trocarMusica } from '../../lib/sons'
import './entenda.css'

const CALMO = [0.22, 0.7, 0.2, 1] as const

/** `fontes`: referências do texto (não aparecem nesta tela; ficam registradas aqui e na Jornada do fio). */
interface Ficha { repoe: string; onde: string; deixa: string }
interface Cartao { img?: string; sobre: string; titulo: string; texto: ReactNode; destaque?: ReactNode; ficha?: Ficha; pede?: string[]; fontes: string[] }

const ETAPAS = [
  { Il: IlEtapaH, nome: 'Hidratação', devolve: 'devolve água', efeito: 'maciez e movimento' },
  { Il: IlEtapaN, nome: 'Nutrição', devolve: 'devolve óleos e fecha a cutícula', efeito: 'brilho e menos frizz' },
  { Il: IlEtapaR, nome: 'Reconstrução', devolve: 'devolve proteína', efeito: 'força e menos quebra' },
]

const CARTOES: Cartao[] = [
  {
    img: 'raiz', sobre: '1 · Onde tudo começa', titulo: 'Seu cabelo só é vivo lá na raiz, sabia?',
    texto: 'Funciona assim: debaixo da pele, o folículo fabrica o fio todo dia. Mas da pele pra fora, o fio já não tem célula viva. Então o que ele perde, não recupera sozinho.',
    destaque: 'É por isso que o cuidado de fora faz tanta diferença, entendeu?',
    fontes: ['paus1999', 'buffoli2014'],
  },
  {
    img: 'ciclo', sobre: '2 · O ciclo do fio', titulo: 'Cada fio tem a vidinha dele',
    texto: 'Olha que interessante: ele cresce por anos, passa umas semanas numa fase de transição e descansa uns 3 meses antes de cair. Aí nasce um fio novo no lugar.',
    destaque: <>Pode ficar tranquila: perder de <strong>50 a 100 fios por dia</strong> é normal. E o cabelo cresce mais ou menos <strong>1 cm por mês</strong>.</>,
    fontes: ['statpearls-cabelo', 'paus1999'],
  },
  {
    img: 'anatomia', sobre: '3 · Por dentro do fio', titulo: 'Agora deixa eu te mostrar o fio por dentro',
    texto: <>É assim que ele funciona, tá? São três camadas. Por fora, a <strong>cutícula</strong>: umas escamas que protegem. No meio, o <strong>córtex</strong>, que dá força e elasticidade. E bem no centro, a <strong>medula</strong>.</>,
    destaque: 'Escama fechadinha reflete a luz: isso é o brilho. Escama aberta deixa a água escapar: aí vem o frizz.',
    fontes: ['robbins2012', 'wolfram2003'],
  },
  {
    img: 'dano', sobre: '4 · O que desgasta', titulo: 'Com o tempo, o fio vai perdendo água, óleo e proteína',
    texto: 'Química, calor, sol e atrito vão abrindo a cutícula aos pouquinhos. E repara: a ponta de um cabelo longo tem anos de história, por isso ela sente mais.',
    destaque: 'Mas calma, tem jeito: cada uma dessas perdas tem um cuidado certo pra repor. Já já te mostro.',
    fontes: ['robbins2012', 'gavazzoni2015'],
  },
  {
    img: 'quimica', sobre: '5 · Química e tratamento', titulo: 'Por que tratar antes e depois da química?',
    texto: <>Te explico: a progressiva age <strong>dentro do fio</strong>, no córtex. Se o fio tá ressecado ou fraco, ele recebe a química pior e sofre mais. Tratado, ele chega forte, e o liso fica mais bonito e dura mais.</>,
    destaque: 'E esse tratamento tem 3 etapas, cada uma repõe uma coisa. Vem ver uma por uma.',
    fontes: ['robbins2012', 'gavazzoni2015'],
  },
  {
    img: 'hidratacao', sobre: '6 · Hidratação', titulo: 'Hidratação devolve a água do fio',
    texto: <>Lembra que o fio vai perdendo água? A hidratação coloca essa água de volta <strong>lá dentro, no córtex</strong>. É ela que deixa o cabelo macio, com movimento e fácil de pentear.</>,
    ficha: { repoe: 'Água', onde: 'Por dentro, no córtex', deixa: 'Maciez e movimento' },
    pede: ['Áspero ao toque', 'Sem movimento', 'Opaco', 'Embaraça fácil'],
    fontes: ['gavazzoni2015', 'robbins2012'],
  },
  {
    img: 'nutricao', sobre: '7 · Nutrição', titulo: 'Nutrição devolve os óleos e sela o fio',
    texto: <>O fio tem uma camadinha natural de óleo que protege a cutícula, e a lavagem, a química e o calor vão tirando ela. A nutrição repõe esses óleos e <strong>fecha as escamas por fora</strong>, segurando a água lá dentro.</>,
    ficha: { repoe: 'Óleos', onde: 'Por fora, na cutícula', deixa: 'Brilho e menos frizz' },
    pede: ['Frizz', 'Pontas secas', 'Sem brilho', 'Aspecto de palha'],
    fontes: ['gavazzoni2015', 'keis2005'],
  },
  {
    img: 'reconstrucao', sobre: '8 · Reconstrução', titulo: 'Reconstrução devolve a força',
    texto: <>O fio é feito de uma proteína chamada <strong>queratina</strong>. A química e o calor quebram pedacinhos dela e deixam falhas no córtex. A reconstrução repõe proteína nessas falhas, e o fio volta a ficar forte.</>,
    ficha: { repoe: 'Proteína', onde: 'Por dentro, nas falhas', deixa: 'Força e menos quebra' },
    pede: ['Quebrando', 'Elástico quando molhado', 'Fino e frágil', 'Pontas se partindo'],
    fontes: ['robbins2012', 'malinauskyte2021'],
  },
  {
    sobre: '9 · O cronograma capilar', titulo: 'O cronograma junta as três, na medida certa',
    texto: 'Água demais deixa o fio mole, óleo demais pesa e proteína demais endurece. O segredo é revezar. E relaxa: o Meu Liso decide qual etapa vem em cada lavagem, de acordo com o seu fio. Você só marca o que fez.',
    fontes: ['gavazzoni2015', 'keis2005', 'malinauskyte2021'],
  },
]

/** Cada bloco do cartão entra de baixo, um depois do outro. */
const vem = (ordem: number) => ({
  initial: { opacity: 0, y: 16, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { delay: 0.12 + ordem * 0.13, duration: 0.65, ease: CALMO },
})

/** "Antes de tudo, deixa eu te explicar uma coisa.": a tela se abre num círculo a partir do centro. */
function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  useEffect(() => { const t = setTimeout(aoTerminar, 5200); return () => clearTimeout(t) }, [aoTerminar])
  return (
    <motion.button type="button" className="ent-abre" onClick={aoTerminar} aria-label="Continuar"
      initial={{ clipPath: 'circle(0% at 50% 45%)' }} animate={{ clipPath: 'circle(150% at 50% 45%)' }} exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 1.6, ease: CALMO }}>
      <motion.span className="ent-abre__simbolo" initial={{ opacity: 0, scale: 0.7, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.6, duration: 1.1, ease: CALMO }}>
        <SimboloMeuLiso altura={44} />
      </motion.span>
      <motion.span className="ent-abre__antes" {...vem(9)}>Antes de tudo,</motion.span>
      <motion.strong className="ent-abre__titulo" {...vem(12)}>deixa eu te explicar uma coisa.</motion.strong>
      <motion.span className="ent-abre__linha" aria-hidden initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 2, duration: 2.6, ease: CALMO }} />
    </motion.button>
  )
}

/** Primeiro cartão do capítulo do tratamento (Hidratação, Nutrição, Reconstrução e o cronograma). */
const INICIO_TRATAMENTO = 5

/**
 * Passagem de capítulo: "Agora, o tratamento". A tela muda de luz, as três etapas entram
 * uma a uma num fio dourado e a música troca para a faixa do tratamento. Dura ~6 s; tocar pula.
 */
function Capitulo({ aoTerminar }: { aoTerminar: () => void }) {
  useEffect(() => { tocarPassagem(); const t = setTimeout(aoTerminar, 6200); return () => clearTimeout(t) }, [aoTerminar])
  return (
    <motion.button type="button" className="ent-cap" onClick={aoTerminar} aria-label="Continuar"
      initial={{ clipPath: 'inset(50% 0% 50% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0, filter: 'blur(8px)' }}
      transition={{ duration: 1.3, ease: CALMO }}>
      <motion.span className="ent-cap__brilho" aria-hidden initial={{ x: '-120%' }} animate={{ x: '260%' }} transition={{ delay: 0.5, duration: 2.6, ease: 'easeInOut' }} />
      <motion.span className="ent-abre__antes" {...vem(5)}>Capítulo 2 · O tratamento</motion.span>
      <motion.strong className="ent-abre__titulo" {...vem(8)}>Agora eu vou te explicar como funciona.</motion.strong>
      <div className="ent-cap__etapas">
        <motion.span className="ent-cap__fio" aria-hidden initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.6, duration: 3, ease: CALMO }} />
        {ETAPAS.map(({ Il, nome }, k) => (
          <motion.span key={nome} className="ent-cap__etapa" initial={{ opacity: 0, y: 18, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 2 + k * 0.9, duration: 0.9, ease: CALMO }}>
            <span className="ent-cap__il"><Il size={40} /></span>
            <small>{nome}</small>
          </motion.span>
        ))}
      </div>
      <motion.span className="ent-cap__sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.8, duration: 1 }}>Uma por uma, e por que cada uma existe.</motion.span>
    </motion.button>
  )
}

export function EntendaFio({ aoTerminar, aoVoltar }: { aoTerminar: () => void; aoVoltar: () => void }) {
  const [abrindo, setAbrindo] = useState(true)
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const c = CARTOES[i]!
  const ultimo = i === CARTOES.length - 1
  const ir = (n: number) => { setDir(n > i ? 1 : -1); setI(n); window.scrollTo({ top: 0 }) }
  const [capitulo, setCapitulo] = useState(false)
  const proximo = () => (ultimo ? aoTerminar() : i + 1 === INICIO_TRATAMENTO ? setCapitulo(true) : ir(i + 1))
  // a música acompanha o capítulo: tratamento do cartão 6 em diante; ao sair desta parte, volta a principal
  useEffect(() => { trocarMusica(capitulo || i >= INICIO_TRATAMENTO ? 'tratamento' : 'principal') }, [capitulo, i])
  useEffect(() => () => trocarMusica('principal'), [])

  if (abrindo) return <AnimatePresence><Abertura aoTerminar={() => setAbrindo(false)} /></AnimatePresence>
  if (capitulo) return <AnimatePresence><Capitulo aoTerminar={() => { setCapitulo(false); ir(INICIO_TRATAMENTO) }} /></AnimatePresence>

  return (
    <div className="ent">
      <motion.div className="ent-topo" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: CALMO }}>
        <button type="button" className="ent-voltar" aria-label="Voltar" onClick={() => (i ? ir(i - 1) : aoVoltar())}><ChevronLeft size={22} /></button>
        <div className="ent-fio" role="progressbar" aria-label="Entenda o seu fio" aria-valuemin={1} aria-valuemax={CARTOES.length} aria-valuenow={i + 1}>
          {CARTOES.map((_, k) => (
            <span key={k} className="ent-fio__trecho">
              <motion.i initial={false} animate={{ scaleX: k <= i ? 1 : 0 }} transition={{ duration: k === i ? 0.9 : 0.3, ease: CALMO }} />
            </span>
          ))}
        </div>
        <button type="button" className="ent-pular" onClick={aoTerminar}>Pular</button>
      </motion.div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.section
          key={i}
          className="ent-cartao"
          initial={{ opacity: 0, x: 24 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 * dir }}
          transition={{ duration: 0.45, ease: CALMO }}
        >
          {c.img ? (
            <motion.div className="ent-imagem" {...vem(0)}>
              <motion.img src={`${import.meta.env.BASE_URL}img/jornada/${c.img}-640.webp`} alt="" initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 6, ease: 'easeOut' }} />
            </motion.div>
          ) : (
            <ul className="ent-etapas">
              {ETAPAS.map(({ Il, nome, devolve, efeito }, k) => (
                <motion.li key={nome} {...vem(k)}>
                  <span className="ent-etapas__il"><Il size={44} /></span>
                  <span><strong>{nome}</strong> {devolve}<small>{efeito}</small></span>
                </motion.li>
              ))}
            </ul>
          )}
          <motion.p className="ent-sobre" {...vem(c.img ? 1 : 3)}>{c.sobre}</motion.p>
          <motion.h1 {...vem(c.img ? 2 : 4)}>{c.titulo}</motion.h1>
          <motion.p className="ent-texto" {...vem(c.img ? 3 : 5)}>{c.texto}</motion.p>
          {c.ficha && (
            <motion.dl className="ent-ficha" {...vem(4)}>
              <div><dt>Repõe</dt><dd>{c.ficha.repoe}</dd></div>
              <div><dt>Onde age</dt><dd>{c.ficha.onde}</dd></div>
              <div><dt>Deixa o fio</dt><dd>{c.ficha.deixa}</dd></div>
            </motion.dl>
          )}
          {c.pede && (
            <motion.div className="ent-pede" {...vem(5)}>
              <span>Seu cabelo pede quando está:</span>
              <ul>{c.pede.map((t) => <li key={t}>{t}</li>)}</ul>
            </motion.div>
          )}
          {c.destaque && <motion.p className="ent-destaque" {...vem(c.ficha ? 6 : 4)}>{c.destaque}</motion.p>}
        </motion.section>
      </AnimatePresence>

      <motion.div className="ent-rodape" {...vem(5)}><Botao onClick={proximo}>{ultimo ? 'Agora, o seu cabelo' : 'Continuar'}</Botao></motion.div>
    </div>
  )
}
