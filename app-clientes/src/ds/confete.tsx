/* Confete champagne: festeja o plano pronto, o cuidado feito e o dia registrado. */
import { useSyncExternalStore } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { tocar } from '../lib/sons'

interface Rajada { id: number; x: number; y: number; forte: boolean }
let rajadas: Rajada[] = []
let contador = 0
const ouvintes = new Set<() => void>()
const emitir = () => ouvintes.forEach((o) => o())

/** Solta confete. Sem argumentos sai de baixo, no meio da tela; com x/y (0 a 1) sai daquele ponto. */
export function festejar(opcoes: { x?: number; y?: number; forte?: boolean } = {}) {
  const r: Rajada = { id: ++contador, x: opcoes.x ?? 0.5, y: opcoes.y ?? 0.72, forte: opcoes.forte ?? true }
  rajadas = [...rajadas, r]
  tocar(r.forte ? 'conquista' : 'sucesso')
  emitir()
  setTimeout(() => { rajadas = rajadas.filter((a) => a.id !== r.id); emitir() }, 2600)
}

const CORES = ['#C6A56A', '#E8D9B9', '#D9BE88', '#A1824C', '#F3EEE5', '#8C6D3F']
const aleatorio = (a: number, b: number) => a + Math.random() * (b - a)

function Particulas({ r }: { r: Rajada }) {
  const n = r.forte ? 34 : 16
  return (
    <div className="confete" style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%` }}>
      {Array.from({ length: n }, (_, i) => {
        const ang = aleatorio(-Math.PI * 0.95, -Math.PI * 0.05) // leque para cima
        const forca = aleatorio(r.forte ? 160 : 90, r.forte ? 330 : 200)
        const dx = Math.cos(ang) * forca
        const dy = Math.sin(ang) * forca
        const tam = aleatorio(6, 11)
        const redonda = i % 3 === 0
        return (
          <motion.span
            key={i}
            className="confete__p"
            style={{ width: tam, height: redonda ? tam : tam * 0.5, borderRadius: redonda ? '50%' : 2, background: CORES[i % CORES.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
            animate={{ x: dx, y: [0, dy, dy + aleatorio(140, 260)], opacity: [1, 1, 0], rotate: aleatorio(-420, 420), scale: 1 }}
            transition={{ duration: aleatorio(1.5, 2.3), ease: 'easeOut', times: [0, 0.42, 1] }}
          />
        )
      })}
    </div>
  )
}

/** Uma vez no app (App.tsx): desenha as rajadas por cima de tudo. */
export function CamadaConfete() {
  const lista = useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), () => rajadas)
  const reduzir = useReducedMotion()
  if (reduzir || !lista.length) return null
  return <div className="confete-camada" aria-hidden>{lista.map((r) => <Particulas key={r.id} r={r} />)}</div>
}
