/**
 * O primeiro acesso dividido em partes: cada parte nova abre com uma tela de passagem
 * (o símbolo num anel dourado, título e texto) e o topo das perguntas mostra
 * em que parte ela está. Cada passagem dura ~6 s; tocar pula.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { SimboloMeuLiso } from '../../ds/componentes'
import { tocarPassagem } from '../../lib/sons'
import type { Fase, IdFase } from '../../data/fases'
import './fases.css'

const CALMO = [0.22, 0.7, 0.2, 1] as const
const DURACAO = 6000

/** O símbolo do Meu Liso dentro de um anel dourado que se desenha; um ponto de luz dá a volta nele. */
function Marco() {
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
      <motion.span className="fase__simbolo" initial={{ opacity: 0, scale: 0.6, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={{ delay: 0.9, duration: 1.1, ease: CALMO }}><SimboloMeuLiso altura={46} /></motion.span>
    </span>
  )
}

export function AberturaFase({ titulo, texto, visual, aoTerminar }: {
  titulo: string; texto: string; visual?: ReactNode; aoTerminar: () => void
}) {
  const reduzido = useReducedMotion()
  // o tempo conta uma vez só, mesmo que a tela de trás se redesenhe
  const fim = useRef(aoTerminar)
  useEffect(() => { fim.current = aoTerminar })
  useEffect(() => { tocarPassagem(); const t = setTimeout(() => fim.current(), DURACAO); return () => clearTimeout(t) }, [])
  const palavras = titulo.split(' ')
  return (
    <motion.button type="button" className="fase" onClick={aoTerminar} aria-label={`${titulo}. Continuar`}
      initial={reduzido ? false : { clipPath: 'circle(0% at 50% 40%)' }} animate={{ clipPath: 'circle(150% at 50% 40%)' }} exit={{ opacity: 0, filter: 'blur(8px)' }}
      transition={{ duration: 1.5, ease: CALMO }}>
      <span className="fase__halo" aria-hidden />
      <motion.span className="fase__brilho" aria-hidden initial={{ x: '-130%' }} animate={{ x: '280%' }} transition={{ delay: 0.6, duration: 2.8, ease: 'easeInOut' }} />
      <div className="fase__corpo">
        {visual ? <span className="fase__visual">{visual}</span> : <Marco />}
        <h1 className="fase__titulo">
          {palavras.map((p, k) => (
            <motion.span key={k} initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: 1.35 + k * 0.09, duration: 0.8, ease: CALMO }}>{p}{k < palavras.length - 1 ? ' ' : ''}</motion.span>
          ))}
        </h1>
        <motion.p className="fase__texto" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 + palavras.length * 0.09, duration: 0.9, ease: CALMO }}>{texto}</motion.p>
      </div>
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
