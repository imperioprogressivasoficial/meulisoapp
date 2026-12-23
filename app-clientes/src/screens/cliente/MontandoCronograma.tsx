/**
 * "Montando o seu cronograma": cerca de 4 s depois do toque em "Montar meu cronograma", em três momentos:
 *  1. o símbolo com um anel dourado que se fecha (lendo as respostas);
 *  2. as 4 semanas se preenchem e cada cuidado cai no seu dia;
 *  3. um ✓ com ondas douradas: pronto.
 * Cada momento tem um som leve. Respeita "reduzir movimento".
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { SimboloMeuLiso } from '../../ds/componentes'
import { IlHidratacao, IlNutricao, IlReconstrucao } from '../../ds/ilustras'
import { tocar } from '../../lib/sons'
import './montando-cronograma.css'

const SEMANAS = [
  [IlHidratacao, IlHidratacao, IlNutricao],
  [IlHidratacao, IlNutricao, IlHidratacao],
  [IlHidratacao, IlReconstrucao, IlNutricao],
  [IlHidratacao, IlNutricao, IlHidratacao],
]
const FRASES = ['Lendo as suas respostas', 'Colocando cada cuidado no dia certo', 'Seu cronograma está pronto']
const ESPACO = [0.22, 0.7, 0.2, 1] as const

export function MontandoCronograma({ aoTerminar }: { aoTerminar: () => void }) {
  const reduzido = useReducedMotion()
  const [momento, setMomento] = useState(0)
  const [semana, setSemana] = useState(0)
  useEffect(() => {
    if (reduzido) { const t = setTimeout(aoTerminar, 900); return () => clearTimeout(t) }
    tocar('alinhar')
    const ts = [
      setTimeout(() => setMomento(1), 1000),
      ...SEMANAS.map((_, i) => setTimeout(() => { setSemana(i + 1); tocar('toque') }, 1250 + i * 320)),
      setTimeout(() => { setMomento(2); tocar('conquista') }, 2650),
      setTimeout(aoTerminar, 3900),
    ]
    return () => ts.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // fora do círculo do Início (que usa transform): assim cobre a tela inteira
  return createPortal(
    <motion.div className="mcr" role="status" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="mcr__palco" aria-hidden>
        <AnimatePresence mode="wait">
          {momento === 0 && (
            <motion.div key="ler" className="mcr__ler" exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.25 }}>
              <svg viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="54" className="mcr__trilho" />
                <motion.circle cx="60" cy="60" r="54" className="mcr__anel" pathLength={1} strokeDasharray="1 1" transform="rotate(-90 60 60)"
                  initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.95, ease: ESPACO }} />
              </svg>
              <motion.span className="mcr__simbolo" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: [0.7, 1.06, 1], opacity: 1 }} transition={{ duration: 0.7 }}>
                <SimboloMeuLiso altura={46} />
              </motion.span>
            </motion.div>
          )}
          {momento === 1 && (
            <motion.div key="semanas" className="mcr__grade" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.3, ease: ESPACO }}>
              {SEMANAS.map((dias, i) => (
                <motion.div key={i} className={`mcr__semana${i < semana ? ' mcr__semana--ok' : ''}`}
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06, duration: 0.3 }}>
                  <small>Semana {i + 1}</small>
                  <div>
                    {dias.map((Il, k) => (
                      <motion.span key={k} initial={{ opacity: 0, y: -18, scale: 0.6 }}
                        animate={i < semana ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0.15, y: 0, scale: 0.85 }}
                        transition={{ delay: k * 0.07, type: 'spring', stiffness: 360, damping: 20 }}>
                        <Il size={32} />
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
          {momento === 2 && (
            <motion.div key="pronto" className="mcr__pronto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {[0, 1, 2].map((k) => (
                <motion.i key={k} className="mcr__onda" initial={{ scale: 0.6, opacity: 0.6 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ delay: k * 0.18, duration: 1, ease: 'easeOut' }} />
              ))}
              <motion.span className="mcr__check" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
                <Check size={44} strokeWidth={2.8} />
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>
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
