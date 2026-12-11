import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Botao, MarcaMeuLiso } from '../../ds/componentes'
import { Foto } from '../../ds/extras'
import { IlCronograma, IlDiagnostico, IlEstrela } from '../../ds/ilustras'
import './intro.css'

interface Slide { titulo: ReactNode; texto: string; visual: ReactNode }

const SLIDES: Slide[] = [
  {
    titulo: <>Seu cabelo, <em>do seu jeito</em></>,
    texto: 'Cuidado de verdade para cabelo liso, ondulado, cacheado ou crespo, no seu ritmo.',
    visual: <div className="intro__foto"><Foto chave="splash" prioridade /></div>,
  },
  {
    titulo: <>Um cronograma <em>feito para o seu fio</em></>,
    texto: 'Hidratação, nutrição e reconstrução no dia certo. Você só marca o que já fez.',
    visual: <div className="intro__icone"><IlCronograma size={150} /></div>,
  },
  {
    titulo: <>Veja o cabelo <em>mudar</em></>,
    texto: 'Registre frizz, brilho e maciez em um minuto e acompanhe a evolução em fotos.',
    visual: <div className="intro__icone intro__icone--duplo"><IlEstrela size={118} /><IlDiagnostico size={118} /></div>,
  },
]

/** Primeiras telas do app: três cartões que se deslizam, antes do questionário. */
export function Intro({ onComecar, onTenhoConta, rodape }: { onComecar: () => void; onTenhoConta: () => void; rodape?: ReactNode }) {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const toque = useRef<number | null>(null)
  const ultimo = i === SLIDES.length - 1
  const ir = (n: number) => { if (n < 0 || n >= SLIDES.length) return; setDir(n > i ? 1 : -1); setI(n) }
  const s = SLIDES[i]!

  return (
    <div
      className="intro"
      onTouchStart={(e) => { toque.current = e.touches[0]!.clientX }}
      onTouchEnd={(e) => {
        if (toque.current === null) return
        const dx = e.changedTouches[0]!.clientX - toque.current
        toque.current = null
        if (Math.abs(dx) > 48) ir(i + (dx < 0 ? 1 : -1))
      }}
    >
      <header className="intro__topo">
        <MarcaMeuLiso tamanho="sm" assinatura={false} horizontal />
        {!ultimo && <button className="intro__pular" onClick={() => ir(SLIDES.length - 1)}>Pular</button>}
      </header>

      <div className="intro__palco">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={i}
            className="intro__slide"
            custom={dir}
            variants={{ entra: (d: number) => ({ opacity: 0, x: 36 * d }), fica: { opacity: 1, x: 0 }, sai: (d: number) => ({ opacity: 0, x: -36 * d }) }}
            initial="entra" animate="fica" exit="sai"
            transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {s.visual}
            <h1 className="intro__titulo">{s.titulo}</h1>
            <p className="intro__texto">{s.texto}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="intro__base">
        <div className="intro__pontos" role="tablist" aria-label="Passos da apresentação">
          {SLIDES.map((_, n) => (
            <button key={n} role="tab" aria-selected={n === i} aria-label={`Passo ${n + 1} de ${SLIDES.length}`} className={n === i ? 'on' : ''} onClick={() => ir(n)} />
          ))}
        </div>
        <Botao onClick={() => (ultimo ? onComecar() : ir(i + 1))}>{ultimo ? 'Começar' : 'Continuar'}</Botao>
        <Botao variante="texto" onClick={onTenhoConta}>Já tenho conta</Botao>
        {ultimo && rodape}
      </div>
    </div>
  )
}
