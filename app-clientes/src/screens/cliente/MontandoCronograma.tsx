/**
 * "Montando o seu cronograma": cerca de 4 s depois do toque em "Montar meu cronograma". Tudo em roda, num verde-menta fresco:
 *  1. o anel gira em volta do símbolo (lendo as respostas);
 *  2. os três cuidados (água, óleo, proteína) giram na roda e cada um passa pelo centro com o seu nome,
 *     enquanto as 4 semanas acendem;
 *  3. o centro vira um ✓: pronto.
 * Sons leves. Respeita "reduzir movimento".
 *
 * Com `fase` (primeiro acesso), a análise é mais longa (cerca de 8 s) e tem mais um momento antes do ✓:
 * "Calculando a sua fase", em que os nomes das 3 fases passam no centro, desaceleram e param na fase dela.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { SimboloMeuLiso } from '../../ds/componentes'
import { IconeEtapa } from '../../ds/iconesEtapa'
import { COR_ETAPA, type EtapaIcone } from '../../data/corEtapa'
import { tocar } from '../../lib/sons'
import { FASES, ORDEM_FASES, type Fase } from '../../data/metodo'
import './montando-cronograma.css'

const ETAPAS: EtapaIcone[] = ['H', 'N', 'R']
const FRASES = ['Lendo as suas respostas', 'Colocando cada cuidado no dia certo', 'Seu cronograma está pronto', '']
const FRASES_ANALISE = ['Lendo as suas respostas', 'Entendendo o seu fio', 'Pronto: o seu plano está montado', 'Calculando a sua fase']
const COR_FASE: Record<Fase, string> = { resgate: 'var(--etapa-r)', fortalecimento: 'var(--etapa-n)', equilibrio: 'var(--etapa-h)' }
/** Os nomes das fases passam cada vez mais devagar e param na fase certa. */
function giroDasFases(alvo: Fase) {
  const fim = ORDEM_FASES.indexOf(alvo)
  const seq = Array.from({ length: 7 + fim }, (_, k) => k % 3)
  let t = 0
  return seq.map((i, k) => { t += 110 + k * k * 9; return { i, t } })
}
const RAIO = 118

export function MontandoCronograma({ aoTerminar, fase }: { aoTerminar: () => void; fase?: Fase }) {
  const reduzido = useReducedMotion()
  const analise = !!fase
  const [momento, setMomento] = useState(0) // 0 lendo, 1 cuidados, 3 calculando a fase (só na análise), 2 pronto
  const [faseVez, setFaseVez] = useState(0)
  const [vez, setVez] = useState(0) // qual cuidado está no centro
  const [semanas, setSemanas] = useState(0)
  useEffect(() => {
    if (reduzido) { const t = setTimeout(aoTerminar, 900); return () => clearTimeout(t) }
    tocar('alinhar')
    if (fase) {
      // análise do primeiro acesso: mais lenta, com o cálculo da fase
      const giro = giroDasFases(fase)
      const inicioFase = 4300
      const ts = [
        setTimeout(() => setMomento(1), 1300),
        ...[0, 1, 2].map((k) => setTimeout(() => { setVez(k); tocar('toque') }, 1450 + k * 850)),
        ...[1, 2, 3, 4].map((n) => setTimeout(() => setSemanas(n), 1500 + n * 600)),
        setTimeout(() => { setMomento(3); setFaseVez(0) }, inicioFase),
        ...giro.map(({ i, t }) => setTimeout(() => { setFaseVez(i); tocar('toque') }, inicioFase + 250 + t)),
        setTimeout(() => { setMomento(2); tocar('conquista') }, inicioFase + 250 + giro[giro.length - 1]!.t + 1100),
        setTimeout(aoTerminar, inicioFase + 250 + giro[giro.length - 1]!.t + 2400),
      ]
      return () => ts.forEach(clearTimeout)
    }
    const ts = [
      setTimeout(() => setMomento(1), 900),
      ...[0, 1, 2].map((k) => setTimeout(() => { setVez(k); tocar('toque') }, 1000 + k * 520)),
      ...[1, 2, 3, 4].map((n) => setTimeout(() => setSemanas(n), 1050 + n * 360)),
      setTimeout(() => { setMomento(2); tocar('conquista') }, 2750),
      setTimeout(aoTerminar, 3950),
    ]
    return () => ts.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <motion.div className="mcr" role="status" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div className="mcr__roda" aria-hidden>
        {/* trilho com as 4 semanas */}
        <svg className="mcr__aro" viewBox="0 0 300 300">
          <circle cx="150" cy="150" r={RAIO} className="mcr__trilho" />
          {[0, 1, 2, 3].map((k) => {
            const a = (-90 + k * 90) * (Math.PI / 180)
            return (
              <g key={k} className={`mcr__semana-marca${k < semanas ? ' ok' : ''}`}>
                <circle cx={150 + Math.cos(a) * RAIO} cy={150 + Math.sin(a) * RAIO} r="13" />
                <text x={150 + Math.cos(a) * RAIO} y={150 + Math.sin(a) * RAIO + 4.5} textAnchor="middle">{k + 1}</text>
              </g>
            )
          })}
        </svg>
        {/* arco que gira */}
        <motion.div className="mcr__aro" initial={{ rotate: 0 }} animate={{ rotate: analise ? 1440 : 720 }} transition={{ duration: analise ? 7 : 3, ease: [0.4, 0.1, 0.3, 1] }}>
          <svg viewBox="0 0 300 300" width="100%" height="100%">
            <motion.circle cx="150" cy="150" r={RAIO - 22} className="mcr__arco" pathLength={1} transform="rotate(-90 150 150)"
              initial={{ strokeDasharray: '0.22 0.78' }} animate={{ strokeDasharray: momento < 2 ? '0.22 0.78' : '1 0' }} transition={{ duration: 0.45 }} />
          </svg>
        </motion.div>
        {/* os três cuidados girando na roda (cada ícone fica em pé) */}
        <motion.div className="mcr__orbita" initial={{ rotate: -120, opacity: 0 }} animate={{ rotate: momento === 0 ? -120 : 240, opacity: momento === 0 ? 0 : momento === 3 ? 0.35 : 1 }}
          transition={{ duration: analise ? 3 : 2.4, ease: [0.3, 0.1, 0.25, 1] }}>
          {ETAPAS.map((e, i) => {
            const a = (-90 + i * 120) * (Math.PI / 180)
            return (
              <motion.span key={e} className="mcr__cuidado" style={{ left: `calc(50% + ${Math.cos(a) * (RAIO - 22)}px)`, top: `calc(50% + ${Math.sin(a) * (RAIO - 22)}px)` }}
                initial={{ rotate: 120 }} animate={{ rotate: momento === 0 ? 120 : -240, scale: momento === 1 && vez === i ? 1.18 : 1 }} transition={{ duration: analise ? 3 : 2.4, ease: [0.3, 0.1, 0.25, 1] }}>
                <IconeEtapa etapa={e} size={44} />
              </motion.span>
            )
          })}
        </motion.div>

        <div className="mcr__centro">
          <AnimatePresence mode="wait">
            {momento === 0 && (
              <motion.span key="s" className="mcr__simbolo" initial={{ scale: 0.6, opacity: 0, rotate: -90 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.5 }}>
                <SimboloMeuLiso altura={46} />
              </motion.span>
            )}
            {momento === 1 && (
              <motion.span key={`c${vez}`} className="mcr__agora" initial={{ scale: 0.7, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.7, opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                <IconeEtapa etapa={ETAPAS[vez]!} size={52} />
                <strong>{COR_ETAPA[ETAPAS[vez]!].nome}</strong>
                <small>{COR_ETAPA[ETAPAS[vez]!].sobre}</small>
              </motion.span>
            )}
            {momento === 3 && (
              <motion.span key={`f${faseVez}`} className="mcr__fase" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.09 }}>
                <i style={{ background: COR_FASE[ORDEM_FASES[faseVez]!] }} />
                <strong>{FASES[ORDEM_FASES[faseVez]!].nome}</strong>
                <small>Fase {faseVez + 1} de 3</small>
              </motion.span>
            )}
            {momento === 2 && (
              <motion.span key="ok" className="mcr__pronto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {[0, 1, 2].map((k) => (
                  <motion.i key={k} className="mcr__onda" initial={{ scale: 0.7, opacity: 0.6 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ delay: k * 0.18, duration: 1, ease: 'easeOut' }} />
                ))}
                <motion.span className="mcr__check" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
                  <Check size={40} strokeWidth={2.8} />
                </motion.span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={momento} className="mcr__frase" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          {(analise ? FRASES_ANALISE : FRASES)[momento]}
        </motion.p>
      </AnimatePresence>
    </motion.div>,
    document.body,
  )
}
