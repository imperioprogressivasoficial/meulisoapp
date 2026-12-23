/**
 * "Montando o seu cronograma": cerca de 4 s depois do toque em "Montar meu cronograma". Tudo em roda:
 *  1. um anel verde gira em volta do símbolo (lendo as respostas);
 *  2. a roda das 4 semanas gira e os 12 cuidados (hidratação, nutrição, reconstrução) acendem um a um;
 *  3. o centro vira um ✓ verde com ondas: pronto.
 * Verde de tratamento, sons leves. Respeita "reduzir movimento".
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { SimboloMeuLiso } from '../../ds/componentes'
import { IlHidratacao, IlNutricao, IlReconstrucao } from '../../ds/ilustras'
import { tocar } from '../../lib/sons'
import './montando-cronograma.css'

// 4 semanas x 3 cuidados, na ordem da roda
const CUIDADOS = [
  IlHidratacao, IlHidratacao, IlNutricao,
  IlHidratacao, IlNutricao, IlHidratacao,
  IlHidratacao, IlReconstrucao, IlNutricao,
  IlHidratacao, IlNutricao, IlHidratacao,
]
const FRASES = ['Lendo as suas respostas', 'Colocando cada cuidado no dia certo', 'Seu cronograma está pronto']
const RAIO = 112

export function MontandoCronograma({ aoTerminar }: { aoTerminar: () => void }) {
  const reduzido = useReducedMotion()
  const [momento, setMomento] = useState(0)
  const [acesos, setAcesos] = useState(0)
  useEffect(() => {
    if (reduzido) { const t = setTimeout(aoTerminar, 900); return () => clearTimeout(t) }
    tocar('alinhar')
    const ts = [
      setTimeout(() => setMomento(1), 900),
      ...CUIDADOS.map((_, i) => setTimeout(() => { setAcesos(i + 1); if (i % 3 === 2) tocar('toque') }, 1000 + i * 125)),
      setTimeout(() => { setMomento(2); tocar('conquista') }, 2700),
      setTimeout(aoTerminar, 3900),
    ]
    return () => ts.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const semana = Math.min(4, Math.ceil(acesos / 3) || 1)

  // fora do círculo do Início (que usa transform): assim cobre a tela inteira
  return createPortal(
    <motion.div className="mcr" role="status" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="mcr__roda" aria-hidden>
        {/* trilho e arco verde girando */}
        <svg className="mcr__aro" viewBox="0 0 300 300"><circle cx="150" cy="150" r={RAIO} className="mcr__trilho" /></svg>
        <motion.div className="mcr__aro" initial={{ rotate: 0 }} animate={{ rotate: 360 * 3 }} transition={{ duration: 3, ease: [0.4, 0.1, 0.3, 1] }}>
          <svg viewBox="0 0 300 300" width="100%" height="100%">
            <motion.circle cx="150" cy="150" r={RAIO} className="mcr__arco" pathLength={1} transform="rotate(-90 150 150)"
              initial={{ strokeDasharray: '0.2 0.8' }} animate={{ strokeDasharray: momento < 2 ? '0.2 0.8' : '1 0' }} transition={{ duration: 0.45 }} />
          </svg>
        </motion.div>

        {/* os 12 cuidados em volta, girando devagar */}
        <motion.div className="mcr__orbita" initial={{ rotate: -40, opacity: 0 }} animate={{ rotate: 0, opacity: momento === 0 ? 0 : 1 }} transition={{ duration: 1.6, ease: [0.22, 0.7, 0.2, 1] }}>
          {CUIDADOS.map((Il, i) => {
            const a = (-90 + i * 30) * (Math.PI / 180)
            return (
              <motion.span key={i} className={`mcr__ponto${i < acesos ? ' mcr__ponto--ok' : ''}`}
                style={{ left: `calc(50% + ${Math.cos(a) * RAIO}px)`, top: `calc(50% + ${Math.sin(a) * RAIO}px)` }}
                initial={{ scale: 0.4, opacity: 0 }} animate={i < acesos ? { scale: 1, opacity: 1 } : { scale: 0.55, opacity: 0.35 }}
                transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
                <Il size={30} />
              </motion.span>
            )
          })}
        </motion.div>

        {/* centro: símbolo → semana → ✓ */}
        <div className="mcr__centro">
          <AnimatePresence mode="wait">
            {momento === 0 && (
              <motion.span key="s" className="mcr__simbolo" initial={{ scale: 0.6, opacity: 0, rotate: -90 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.6, opacity: 0, rotate: 90 }} transition={{ duration: 0.5 }}>
                <SimboloMeuLiso altura={50} />
              </motion.span>
            )}
            {momento === 1 && (
              <motion.span key="w" className="mcr__semana" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.3 }}>
                <small>Semana</small>
                <AnimatePresence mode="popLayout">
                  <motion.strong key={semana} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.2 }}>{semana}</motion.strong>
                </AnimatePresence>
                <small>de 4</small>
              </motion.span>
            )}
            {momento === 2 && (
              <motion.span key="ok" className="mcr__pronto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {[0, 1, 2].map((k) => (
                  <motion.i key={k} className="mcr__onda" initial={{ scale: 0.7, opacity: 0.55 }} animate={{ scale: 2.1, opacity: 0 }} transition={{ delay: k * 0.18, duration: 1, ease: 'easeOut' }} />
                ))}
                <motion.span className="mcr__check" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }}>
                  <Check size={44} strokeWidth={2.8} />
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={momento} className="mcr__frase" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          {FRASES[momento]}
        </motion.p>
      </AnimatePresence>
    </motion.div>,
    document.body,
  )
}
