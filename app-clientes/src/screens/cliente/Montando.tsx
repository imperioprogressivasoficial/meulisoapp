import { useEffect, useState } from 'react'
import { animate, motion } from 'motion/react'
import { Check } from 'lucide-react'
import { IlCabelo } from '../../ds/ilustras'
import './montando.css'

const PASSOS = ['Entendendo o seu tipo de cabelo', 'Ajustando a rotina às suas lavagens', 'Montando o seu cronograma de 4 semanas']
const DURACAO = 3.6 // segundos

/** "Montando o seu plano": anel que enche, passos que vão sendo marcados e, no fim, o plano. */
export function Montando({ nome, aoTerminar }: { nome?: string; aoTerminar: () => void }) {
  const [pct, setPct] = useState(0)
  const feitos = pct >= 100 ? 3 : Math.floor(pct / 34)

  useEffect(() => {
    const c = animate(0, 100, { duration: DURACAO, ease: [0.4, 0.1, 0.3, 1], onUpdate: (v) => setPct(Math.round(v)), onComplete: () => setTimeout(aoTerminar, 420) })
    return () => c.stop()
    // roda uma vez ao abrir a tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const R = 74
  const C = 2 * Math.PI * R
  return (
    <div className="mont" role="status" aria-live="polite">
      <div className="mont__anel">
        <svg viewBox="0 0 180 180" aria-hidden>
          <circle cx="90" cy="90" r={R} className="mont__trilho" />
          <circle cx="90" cy="90" r={R} className="mont__barra" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 90 90)" />
        </svg>
        <motion.div className="mont__miolo" animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}>
          <IlCabelo size={70} />
        </motion.div>
      </div>
      <p className="mont__pct num">{pct}%</p>
      <h1 className="mont__titulo">{nome ? `${nome}, estamos` : 'Estamos'} montando o seu plano</h1>
      <ul className="mont__lista">
        {PASSOS.map((p, i) => (
          <motion.li key={p} className={i < feitos ? 'ok' : ''} animate={{ opacity: i <= feitos ? 1 : 0.4 }} transition={{ duration: 0.3 }}>
            <span className="mont__marca">
              {i < feitos && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 18 }}><Check size={13} strokeWidth={3} /></motion.span>}
            </span>
            {p}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
