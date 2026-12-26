/**
 * O primeiro acesso dividido em partes: cada parte nova abre com uma tela de passagem
 * (número da parte, título e o trilho com todas as partes) e o topo das perguntas mostra
 * em que parte ela está. Cada passagem dura ~6 s; tocar pula.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { tocarPassagem } from '../../lib/sons'
import type { Fase, IdFase } from '../../data/fases'
import './fases.css'

const CALMO = [0.22, 0.7, 0.2, 1] as const
const DURACAO = 6000

/** O número da parte dentro de um anel dourado que se desenha; um ponto de luz dá a volta nele. */
function Marco({ numero }: { numero: number }) {
  return (
    <span className="fase__marco">
      <svg viewBox="0 0 120 120" aria-hidden>
        <defs>
          <linearGradient id="fase-ouro" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#D9BE8A" /><stop offset=".5" stopColor="#C6A56A" /><stop offset="1" stopColor="#A8874F" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="52" className="fase__anel-base" />
        <motion.circle cx="60" cy="60" r="52" className="fase__anel" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.5, duration: 1.8, ease: CALMO }} />
      </svg>
      <motion.span className="fase__orbita" aria-hidden initial={{ opacity: 0, rotate: -90 }} animate={{ opacity: [0, 1, 1], rotate: 270 }}
        transition={{ delay: 2.2, duration: 3.2, ease: 'easeInOut' }}><i /></motion.span>
      <motion.strong className="fase__numero" initial={{ opacity: 0, scale: 0.6, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={{ delay: 0.9, duration: 1.1, ease: CALMO }}>{numero}</motion.strong>
    </span>
  )
}

/** As partes num fio: as feitas ficam douradas, a linha corre até a parte de agora, que pulsa. */
function Trilho({ fases, n, atraso }: { fases: Fase[]; n: number; atraso: number }) {
  const L = fases.length
  const pos = (k: number) => (L === 1 ? 50 : (k / (L - 1)) * 100)
  return (
    <motion.div className="fase__trilho" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: atraso, duration: 0.8, ease: CALMO }}>
      <span className="fase__linha" aria-hidden>
        <motion.i initial={{ width: `${pos(Math.max(n - 1, 0))}%` }} animate={{ width: `${pos(n)}%` }} transition={{ delay: atraso + 0.5, duration: 1.4, ease: CALMO }} />
      </span>
      {fases.map((f, k) => (
        <span key={f.id} className={`fase__no${k < n ? ' fase__no--feita' : k === n ? ' fase__no--agora' : ''}`} style={{ left: `${pos(k)}%` }}>
          <span className="fase__bola">
            {k < n && <Check size={11} strokeWidth={3.2} />}
            {k === n && (
              <>
                <motion.span className="fase__bola-luz" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: atraso + 1.6, duration: 0.5, ease: CALMO }} />
                <motion.span className="fase__onda" aria-hidden initial={{ scale: 1, opacity: 0 }} animate={{ scale: [1, 2.6], opacity: [0.55, 0] }}
                  transition={{ delay: atraso + 1.9, duration: 1.6, repeat: Infinity, repeatDelay: 0.3, ease: 'easeOut' }} />
              </>
            )}
          </span>
          <small>{f.nome}</small>
        </span>
      ))}
    </motion.div>
  )
}

export function AberturaFase({ fases, atual, titulo, texto, visual, aoTerminar }: {
  fases: Fase[]; atual: IdFase; titulo: string; texto: string; visual?: ReactNode; aoTerminar: () => void
}) {
  const reduzido = useReducedMotion()
  // o tempo conta uma vez só, mesmo que a tela de trás se redesenhe
  const fim = useRef(aoTerminar)
  useEffect(() => { fim.current = aoTerminar })
  useEffect(() => { tocarPassagem(); const t = setTimeout(() => fim.current(), DURACAO); return () => clearTimeout(t) }, [])
  const n = Math.max(0, fases.findIndex((f) => f.id === atual))
  const palavras = titulo.split(' ')
  return (
    <motion.button type="button" className="fase" onClick={aoTerminar} aria-label={`Parte ${n + 1}: ${titulo}. Continuar`}
      initial={reduzido ? false : { clipPath: 'circle(0% at 50% 40%)' }} animate={{ clipPath: 'circle(150% at 50% 40%)' }} exit={{ opacity: 0, filter: 'blur(8px)' }}
      transition={{ duration: 1.5, ease: CALMO }}>
      <span className="fase__halo" aria-hidden />
      <motion.span className="fase__brilho" aria-hidden initial={{ x: '-130%' }} animate={{ x: '280%' }} transition={{ delay: 0.6, duration: 2.8, ease: 'easeInOut' }} />
      <div className="fase__corpo">
        {visual ? <span className="fase__visual">{visual}</span> : <Marco numero={n + 1} />}
        <motion.span className="fase__sobre" initial={{ opacity: 0, letterSpacing: '.32em' }} animate={{ opacity: 1, letterSpacing: '.14em' }} transition={{ delay: 1.1, duration: 1.4, ease: CALMO }}>
          Parte {n + 1} de {fases.length} · {fases[n]?.nome}
        </motion.span>
        <h1 className="fase__titulo">
          {palavras.map((p, k) => (
            <motion.span key={k} initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: 1.35 + k * 0.09, duration: 0.8, ease: CALMO }}>{p}{k < palavras.length - 1 ? ' ' : ''}</motion.span>
          ))}
        </h1>
        <motion.p className="fase__texto" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 + palavras.length * 0.09, duration: 0.9, ease: CALMO }}>{texto}</motion.p>
      </div>
      <Trilho fases={fases} n={n} atraso={2.4} />
      <span className="fase__tempo" aria-hidden>
        <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: DURACAO / 1000, ease: 'linear' }} />
      </span>
      <motion.span className="fase__toque" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.4, duration: 1 }}>Toque para continuar</motion.span>
    </motion.button>
  )
}

/** Topo das perguntas: um trecho por parte, o de agora enchendo conforme ela avança, e o nome da parte embaixo. */
export function BarraFases({ fases, atual, fracao }: { fases: Fase[]; atual: IdFase | null; fracao: number }) {
  const n = atual ? fases.findIndex((f) => f.id === atual) : -1
  return (
    <div className="fase-barra" role="progressbar" aria-label={n >= 0 ? `Parte ${n + 1} de ${fases.length}: ${fases[n]!.nome}` : 'Antes de começar'}
      aria-valuemin={0} aria-valuemax={fases.length} aria-valuenow={n + Math.min(1, fracao)}>
      <div className="fase-barra__trechos">
        {fases.map((f, k) => (
          <span key={f.id} className={k === n ? 'agora' : ''}>
            <motion.i initial={false} animate={{ scaleX: k < n ? 1 : k === n ? Math.max(0.06, Math.min(1, fracao)) : 0 }} transition={{ duration: 0.5, ease: CALMO }} />
          </span>
        ))}
      </div>
      <small className="fase-barra__nome">{n >= 0 ? fases[n]!.nome : 'Antes de começar'}</small>
    </div>
  )
}
