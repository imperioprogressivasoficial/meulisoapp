/**
 * "Entenda o seu fio": seis cartões no começo do primeiro acesso, antes das perguntas.
 * Explica em linguagem simples como o cabelo nasce, o ciclo de vida do fio, as camadas,
 * o que desgasta, por que tratar antes e depois da química e por que existe o cronograma capilar.
 * Abre com "Antes de tudo, precisamos te explicar algo." e cada bloco do cartão entra em sequência.
 * O progresso é um fio dourado dividido em seis trechos, que vai se preenchendo. As fontes ficam em `fontes` (Jornada do fio).
 */
import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { Botao, SimboloMeuLiso } from '../../ds/componentes'
import { IlEtapaH, IlEtapaN, IlEtapaR } from '../../ds/iconesEtapa'
import { tocar } from '../../lib/sons'
import './entenda.css'

const CALMO = [0.22, 0.7, 0.2, 1] as const

/** `fontes`: referências do texto (não aparecem nesta tela; ficam registradas aqui e na Jornada do fio). */
interface Cartao { img?: string; sobre: string; titulo: string; texto: ReactNode; destaque?: ReactNode; fontes: string[] }

const ETAPAS = [
  { Il: IlEtapaH, nome: 'Hidratação', devolve: 'devolve água', efeito: 'maciez e movimento' },
  { Il: IlEtapaN, nome: 'Nutrição', devolve: 'devolve óleos e fecha a cutícula', efeito: 'brilho e menos frizz' },
  { Il: IlEtapaR, nome: 'Reconstrução', devolve: 'devolve proteína', efeito: 'força e menos quebra' },
]

const CARTOES: Cartao[] = [
  {
    img: 'raiz', sobre: '1 · Onde tudo começa', titulo: 'O seu cabelo nasce vivo, na raiz',
    texto: 'Debaixo da pele, o folículo fabrica o fio todos os dias. Da pele para fora, o fio já não tem células vivas: o que ele perde, não recupera sozinho.',
    destaque: 'Por isso o cuidado de fora faz tanta diferença.',
    fontes: ['paus1999', 'buffoli2014'],
  },
  {
    img: 'ciclo', sobre: '2 · O ciclo do fio', titulo: 'Cada fio vive em ciclos',
    texto: 'Ele cresce por anos, passa algumas semanas numa fase de transição e descansa uns 3 meses antes de cair e dar lugar a um fio novo.',
    destaque: <>Perder de <strong>50 a 100 fios por dia</strong> é normal. E o cabelo cresce cerca de <strong>1 cm por mês</strong>.</>,
    fontes: ['statpearls-cabelo', 'paus1999'],
  },
  {
    img: 'anatomia', sobre: '3 · Por dentro do fio', titulo: 'Três camadas, cada uma com uma função',
    texto: <>A <strong>cutícula</strong> são escamas que protegem por fora. O <strong>córtex</strong>, no meio, dá força e elasticidade. A <strong>medula</strong> fica no centro.</>,
    destaque: 'Escamas fechadas refletem luz: é o brilho. Escamas abertas soltam água: é o frizz.',
    fontes: ['robbins2012', 'wolfram2003'],
  },
  {
    img: 'dano', sobre: '4 · O que desgasta', titulo: 'Aos poucos, o fio perde água, óleo e proteína',
    texto: 'Química, calor, sol e atrito vão abrindo a cutícula. Um cabelo longo tem pontas com anos de história, por isso elas sentem mais.',
    destaque: 'A boa notícia: dá para repor o que saiu, com o cuidado certo na hora certa.',
    fontes: ['robbins2012', 'gavazzoni2015'],
  },
  {
    img: 'anatomia', sobre: '5 · Química e tratamento', titulo: 'Por que tratar antes e depois da química',
    texto: <>A progressiva age <strong>dentro do fio</strong>, no córtex. Um fio ressecado ou fraco recebe a química pior e sofre mais. Tratado, ele chega forte, e o liso fica mais bonito e dura mais.</>,
    destaque: 'Tratamento não é um extra: é o que mantém o cabelo saudável entre uma progressiva e outra.',
    fontes: ['robbins2012', 'gavazzoni2015'],
  },
  {
    sobre: '6 · O cronograma capilar', titulo: 'Cada etapa repõe uma coisa',
    texto: 'O Meu Liso decide qual etapa vem em cada lavagem, de acordo com o seu fio. Você só marca o que fez.',
    fontes: ['gavazzoni2015', 'keis2005', 'malinauskyte2021'],
  },
]

/** Cada bloco do cartão entra de baixo, um depois do outro. */
const vem = (ordem: number) => ({
  initial: { opacity: 0, y: 16, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { delay: 0.12 + ordem * 0.13, duration: 0.65, ease: CALMO },
})

/** "Antes de tudo, precisamos te explicar algo.": a tela se abre num círculo a partir do centro. */
function Abertura({ aoTerminar }: { aoTerminar: () => void }) {
  useEffect(() => { tocar('pagina'); const t = setTimeout(aoTerminar, 2900); return () => clearTimeout(t) }, [aoTerminar])
  return (
    <motion.button type="button" className="ent-abre" onClick={aoTerminar} aria-label="Continuar"
      initial={{ clipPath: 'circle(0% at 50% 45%)' }} animate={{ clipPath: 'circle(150% at 50% 45%)' }} exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 1.1, ease: CALMO }}>
      <motion.span className="ent-abre__simbolo" initial={{ opacity: 0, scale: 0.7, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.35, duration: 0.8, ease: CALMO }}>
        <SimboloMeuLiso altura={44} />
      </motion.span>
      <motion.span className="ent-abre__antes" {...vem(3)}>Antes de tudo,</motion.span>
      <motion.strong className="ent-abre__titulo" {...vem(4)}>precisamos te explicar algo.</motion.strong>
      <motion.span className="ent-abre__linha" aria-hidden initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.1, duration: 1.6, ease: CALMO }} />
    </motion.button>
  )
}

export function EntendaFio({ aoTerminar, aoVoltar }: { aoTerminar: () => void; aoVoltar: () => void }) {
  const [abrindo, setAbrindo] = useState(true)
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const c = CARTOES[i]!
  const ultimo = i === CARTOES.length - 1
  const ir = (n: number) => { tocar('pagina'); setDir(n > i ? 1 : -1); setI(n); window.scrollTo({ top: 0 }) }
  const proximo = () => (ultimo ? aoTerminar() : ir(i + 1))

  if (abrindo) return <AnimatePresence><Abertura aoTerminar={() => setAbrindo(false)} /></AnimatePresence>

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
          {c.destaque && <motion.p className="ent-destaque" {...vem(4)}>{c.destaque}</motion.p>}
        </motion.section>
      </AnimatePresence>

      <motion.div className="ent-rodape" {...vem(5)}><Botao onClick={proximo}>{ultimo ? 'Agora, o seu cabelo' : 'Continuar'}</Botao></motion.div>
    </div>
  )
}
