/**
 * Telas de passagem do primeiro acesso, todas sobre o fio: privacidade antes de tudo, o fio que
 * se desenha com o nome dela, a ficha do fio montada com as respostas, deslizar para alinhar os fios,
 * a fase em que o cabelo começa e o mês grátis.
 * Tudo calmo: entradas lentas, nada piscando, nenhum número inventado.
 */
import { useEffect, useRef, useState } from 'react'
import { animate, motion } from 'motion/react'
import { Check, Lock } from 'lucide-react'
import { tocar } from '../../lib/sons'
import { Botao, SimboloMeuLiso } from '../../ds/componentes'
import { Foto } from '../../ds/extras'
import { FASES, FOTO_FASE, ORDEM_FASES, faseDoEstado } from '../../data/metodo'
import { CALOR, COMPRIMENTOS, ESTADOS, INCOMODOS, LAVAGENS, OBJETIVOS, QUIMICAS_ATUAIS, TIPOS } from '../../data/perfilCabelo'
import type { EstadoFio, RespostasOnboarding } from '../../types'
import './momentos.css'

const CALMO = [0.22, 0.7, 0.2, 1] as const
const entra = (atraso = 0) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: atraso, ease: CALMO } })

const LinkLegal = ({ rota, children }: { rota: string; children: string }) => (
  <a href={`#${rota}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{children}</a>
)

/* ---------- 1. Privacidade em primeiro lugar ---------- */
const Marca = ({ ok }: { ok: boolean }) => <span className={`mom-check${ok ? ' mom-check--ok' : ''}`} aria-hidden>{ok && <Check size={14} strokeWidth={3} />}</span>

export function Privacidade({ aoAceitar }: { aoAceitar: () => void }) {
  const [dados, setDados] = useState(false)
  const [termos, setTermos] = useState(false)
  return (
    <div className="mom mom--privacidade">
      <motion.div className="mom-escudo" {...entra()}>
        <span className="mom-escudo__halo" aria-hidden />
        <SimboloMeuLiso altura={64} />
        <span className="mom-escudo__cadeado"><Lock size={16} strokeWidth={2.4} /></span>
      </motion.div>
      <motion.h1 className="mom-titulo" {...entra(0.1)}>Privacidade em primeiro lugar</motion.h1>
      <motion.div className="mom-aceites" {...entra(0.2)}>
        <button type="button" role="checkbox" aria-checked={dados} className="mom-aceite" onClick={() => setDados((v) => !v)}>
          <Marca ok={dados} />
          <span>Concordo que o Meu Liso use as respostas sobre o meu cabelo só para montar o meu plano. Veja a <LinkLegal rota="/privacidade">Política de Privacidade</LinkLegal>.</span>
        </button>
        <button type="button" role="checkbox" aria-checked={termos} className="mom-aceite" onClick={() => setTermos((v) => !v)}>
          <Marca ok={termos} />
          <span>Concordo com os <LinkLegal rota="/termos">Termos de Uso</LinkLegal> e a <LinkLegal rota="/privacidade">Política de Privacidade</LinkLegal>.</span>
        </button>
        <p className="mom-nota"><Lock size={12} aria-hidden /> Nunca vendemos dados e não postamos nada nas suas redes.</p>
      </motion.div>
      <div className="mom-rodape">
        {!(dados && termos) && <button type="button" className="mom-link" onClick={() => { setDados(true); setTermos(true) }}>Aceitar tudo</button>}
        <Botao disabled={!(dados && termos)} onClick={aoAceitar}>Continuar</Botao>
      </div>
    </div>
  )
}

/* ---------- 2. Cada fio conta uma história ---------- */
/** Um fio dourado se desenha devagar, ondulado no começo e alinhado no fim. */
function FioDesenhado({ atraso = 0 }: { atraso?: number }) {
  return (
    <svg className="mom-fio" viewBox="0 0 240 80" aria-hidden>
      <motion.path d="M6 52 C 30 12, 52 12, 70 40 S 108 70, 128 42 S 168 26, 196 38 S 226 40, 234 40"
        fill="none" stroke="var(--ml-dourado)" strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: atraso, duration: 2.2, ease: CALMO }} />
    </svg>
  )
}

export function FioNome({ nome, aoTerminar }: { nome: string; aoTerminar: () => void }) {
  useEffect(() => { const t = setTimeout(aoTerminar, 3400); return () => clearTimeout(t) }, [aoTerminar])
  return (
    <button type="button" className="mom mom--centro mom--toque" onClick={aoTerminar} aria-label="Continuar">
      <FioDesenhado />
      <motion.h1 className="mom-titulo mom-titulo--grande" {...entra(0.9)}>{nome}, cada fio conta uma história</motion.h1>
      <motion.p className="mom-texto" {...entra(1.3)}>Agora queremos conhecer a do seu.</motion.p>
    </button>
  )
}

/* ---------- 3. Ficha do fio: as respostas viram um cartão, como no salão ---------- */
const rot = <T extends { id: unknown; rotulo: string }>(lista: T[], id: unknown) => lista.find((x) => x.id === id)?.rotulo

export function FichaDoFio({ r, confirmar }: { r: RespostasOnboarding; confirmar: () => void }) {
  const quimicas = (r.quimicas ?? []).map((q) => rot(QUIMICAS_ATUAIS, q)).filter(Boolean).join(', ')
  const linhas = [
    ['Tipo', rot(TIPOS, r.tipoCabelo)],
    ['Química', quimicas === 'Nenhuma' ? 'Cabelo natural' : quimicas],
    ['Comprimento', rot(COMPRIMENTOS, r.comprimento)],
    ['Como está', rot(ESTADOS, r.estado)],
    ['Incomoda mais', rot(INCOMODOS, r.incomodos?.[0])],
    ['Lavagens', r.lavagens ? `${rot(LAVAGENS, r.lavagens)} por semana` : undefined],
    ['Calor', rot(CALOR, r.calor)],
    ['Quer', (r.objetivos ?? []).map((o) => rot(OBJETIVOS, o)).filter(Boolean).slice(0, 2).join(' · ')],
  ].filter(([, v]) => v) as [string, string][]
  return (
    <div className="mom">
      <motion.p className="mom-sobre" {...entra()}>Antes de montar o plano</motion.p>
      <motion.h1 className="mom-titulo" {...entra(0.08)}>Essa é a ficha do seu fio</motion.h1>
      <motion.div className="mom-ficha" initial={{ opacity: 0, y: 16, rotate: -1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.9, delay: 0.2, ease: CALMO }}>
        <div className="mom-ficha__topo">
          <SimboloMeuLiso altura={30} />
          <span><strong>Ficha do fio</strong><small>{r.apelido?.trim() || 'Meu Liso'}</small></span>
        </div>
        <dl>
          {linhas.map(([k, v], i) => (
            <motion.div key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 + i * 0.16, duration: 0.6 }}>
              <dt>{k}</dt><dd>{v}</dd>
            </motion.div>
          ))}
        </dl>
      </motion.div>
      <motion.p className="mom-nota" {...entra(0.6 + linhas.length * 0.16)}>Algo mudou? Você ajusta quando quiser em Meu perfil de cabelo.</motion.p>
      <div className="mom-rodape"><Botao onClick={confirmar}>Está certo</Botao></div>
    </div>
  )
}

/* ---------- 4. Deslize para alinhar os fios ---------- */
const FIOS = [0, 1, 2, 3, 4]
/** Caminho de um fio: quanto maior `onda`, mais ondulado. */
const caminho = (x: number, onda: number, fase: number) => {
  const pts: string[] = []
  for (let y = 0; y <= 200; y += 10) pts.push(`${(x + Math.sin(y / 22 + fase) * onda).toFixed(1)} ${y}`)
  return `M${pts.join(' L')}`
}

export function Alinhar({ aoTerminar }: { aoTerminar: () => void }) {
  const [p, setP] = useState(0)
  const [pronto, setPronto] = useState(false)
  const trilho = useRef<HTMLDivElement>(null)
  const arrastando = useRef(false)
  const terminar = () => {
    if (pronto) return
    setPronto(true); setP(1); tocar('alinhar')
    try { navigator.vibrate?.(14) } catch { /* sem vibração */ }
    setTimeout(aoTerminar, 1500)
  }
  const mover = (clientX: number) => {
    const el = trilho.current; if (!el || pronto) return
    const b = el.getBoundingClientRect()
    const v = Math.min(1, Math.max(0, (clientX - b.left - 28) / (b.width - 56)))
    setP(v)
    if (v >= 0.98) { arrastando.current = false; terminar() }
  }
  const soltar = () => {
    if (pronto || !arrastando.current) return
    arrastando.current = false
    animate(p, 0, { duration: 0.7, ease: CALMO, onUpdate: setP })
  }
  const onda = 16 * (1 - p)
  return (
    <div className="mom mom--alinhar">
      <motion.h1 className="mom-titulo" {...entra()}>{pronto ? 'Assim é o cuidado' : 'Deslize para alinhar os fios'}</motion.h1>
      <motion.p className="mom-texto" {...entra(0.12)}>{pronto ? 'Um pouco a cada lavagem, até tudo ficar no lugar.' : 'Com constância, o fio vai se acertando. Experimente.'}</motion.p>
      <motion.svg className={`mom-mecha${pronto ? ' mom-mecha--pronta' : ''}`} viewBox="0 0 200 200" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
        {FIOS.map((i) => <path key={i} d={caminho(56 + i * 22, onda * (1 + (i % 2) * 0.35), i * 0.9)} />)}
      </motion.svg>
      <div className="mom-rodape">
        <div
          ref={trilho}
          className={`mom-deslizar${pronto ? ' mom-deslizar--pronto' : ''}`}
          role="slider" tabIndex={0} aria-label="Deslize para alinhar os fios" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}
          onPointerDown={(e) => { arrastando.current = true; e.currentTarget.setPointerCapture(e.pointerId); mover(e.clientX) }}
          onPointerMove={(e) => { if (arrastando.current) mover(e.clientX) }}
          onPointerUp={soltar} onPointerCancel={soltar}
          onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); terminar() } }}
        >
          <span className="mom-deslizar__brilho" style={{ width: `calc(${p} * (100% - 56px) + 60px)` }} />
          <span className="mom-deslizar__texto" style={{ opacity: pronto ? 1 : Math.max(0, 1 - p * 2.2) }}>{pronto ? 'Fios alinhados' : 'Deslize'}</span>
          <span className="mom-deslizar__botao" style={{ left: `calc(4px + ${p} * (100% - 56px))` }}>
            {pronto ? <Check size={20} strokeWidth={2.6} /> : <SimboloMeuLiso altura={24} />}
          </span>
        </div>
      </div>
    </div>
  )
}

/* ---------- 5. A fase em que o cabelo começa ---------- */
const COR_FASE = { resgate: 'var(--etapa-r)', fortalecimento: 'var(--etapa-n)', equilibrio: 'var(--etapa-h)' } as const

export function SuaFase({ estado, avancar }: { estado: EstadoFio; avancar: () => void }) {
  const fase = faseDoEstado(estado)
  const f = FASES[fase]
  const i = ORDEM_FASES.indexOf(fase)
  const proxima = ORDEM_FASES[i + 1]
  return (
    <div className="mom">
      <motion.div className="mom-foto mom-foto--fase" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: CALMO }}>
        <Foto chave={FOTO_FASE[fase]} prioridade />
        <div className="mom-trilha" aria-label={`Fase ${f.numero} de 3`}>
          {ORDEM_FASES.map((x, k) => (
            <div key={x} className={`mom-trilha__parte${k === i ? ' atual' : ''}`}>
              {k === i && <motion.span className="mom-trilha__seta" initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.8, duration: 0.6 }} aria-hidden />}
              <motion.span className="mom-trilha__barra" style={{ background: COR_FASE[x] }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3 + k * 0.15, duration: 0.7, ease: CALMO }} />
              <small>{FASES[x].nome}</small>
            </div>
          ))}
        </div>
      </motion.div>
      <motion.p className="mom-sobre" {...entra(0.2)}>Fase {f.numero} de 3</motion.p>
      <motion.h1 className="mom-titulo" {...entra(0.28)}>Seu cabelo começa na fase de <em>{f.nome}</em></motion.h1>
      <motion.p className="mom-texto" {...entra(0.38)}>{f.objetivo}</motion.p>
      <motion.ul className="mom-foco" {...entra(0.48)}>
        {f.foco.slice(0, 2).map((t) => <li key={t}>{t}</li>)}
      </motion.ul>
      {proxima && <motion.p className="mom-nota" {...entra(0.58)}>Quando o fio responder, você sobe para a fase de {FASES[proxima].nome}.</motion.p>}
      <div className="mom-rodape"><Botao onClick={avancar}>Ver o meu plano</Botao></div>
    </div>
  )
}


/* ---------- 6. Presente: o primeiro mês ---------- */
export function Presente({ nome, avancar, dias = 30, imperio = false }: { nome?: string; avancar: () => void; dias?: number; imperio?: boolean }) {
  useEffect(() => { const t = setTimeout(() => tocar('presente'), 300); return () => clearTimeout(t) }, [])
  return (
    <div className="mom">
      <motion.p className="mom-sobre" {...entra()}>{nome ? `${nome}, isso é para você` : 'Isso é para você'}</motion.p>
      <motion.h1 className="mom-titulo" {...entra(0.08)}>{imperio ? `${dias} dias de Meu Liso completo, presente da Império` : `${dias} dias de Meu Liso completo, por nossa conta`}</motion.h1>
      <div className="mom-presente">
        <span className="mom-presente__halo" aria-hidden />
        <motion.div className="mom-cartao" role="img" aria-label={`Cartão presente de ${dias} dias do Meu Liso`}
          initial={{ opacity: 0, y: 28, rotateX: 22, rotateZ: -3 }} animate={{ opacity: 1, y: 0, rotateX: 0, rotateZ: -1.5 }} transition={{ duration: 1.2, delay: 0.25, ease: CALMO }}>
          <div className="mom-cartao__fundo" aria-hidden>
            <svg className="mom-cartao__fios" viewBox="0 0 330 208" preserveAspectRatio="none" aria-hidden>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <motion.path key={k} d={`M-10 ${150 + k * 9} C 70 ${95 + k * 12}, 150 ${215 - k * 6}, 340 ${70 + k * 14}`}
                  initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.16 + k * 0.05 }} transition={{ duration: 2.4, delay: 0.6 + k * 0.12, ease: CALMO }} />
              ))}
            </svg>
            <span className="mom-cartao__fita" />
            <span className="mom-cartao__reflexo" />
          </div>
          <motion.svg className="mom-cartao__laco" viewBox="0 0 80 56" aria-hidden initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.1, type: 'spring', stiffness: 220, damping: 14 }}>
            <defs><linearGradient id="mom-laco" x1="0" x2="1"><stop offset="0" stopColor="#D9C7A2" /><stop offset=".5" stopColor="#F1E6CE" /><stop offset="1" stopColor="#CDB88F" /></linearGradient></defs>
            <path d="M40 22 C 22 2, 2 8, 8 22 C 12 32, 30 30, 40 22 Z" fill="url(#mom-laco)" />
            <path d="M40 22 C 58 2, 78 8, 72 22 C 68 32, 50 30, 40 22 Z" fill="url(#mom-laco)" />
            <path d="M37 24 L 28 54 L 34 50 L 38 55 L 40 26 Z M43 24 L 52 54 L 46 50 L 42 55 L 40 26 Z" fill="#D2BE96" />
            <ellipse cx="40" cy="23" rx="6.5" ry="6" fill="#E8D9B9" stroke="#C9B286" strokeWidth=".8" />
          </motion.svg>
          <div className="mom-cartao__topo"><SimboloMeuLiso altura={26} /><span className="mom-cartao__rotulo">Cartão presente</span></div>
          <div className="mom-cartao__valor"><strong>{dias} dias{imperio && <span aria-hidden> 🎁</span>}</strong><span>de Meu Liso completo</span></div>
          <div className="mom-cartao__rodape"><span>{nome ? <>Para <b>{nome}</b></> : 'Para você'}</span><span>{imperio ? 'Presente da Império Progressivas' : 'by Império Progressivas'}</span></div>
        </motion.div>
      </div>
      <motion.ul className="mom-foco" {...entra(0.7)}>
        <li>Cronograma, lembretes, diário e fotos: tudo liberado.</li>
        <li>Sem cartão de crédito agora.</li>
        <li>Um dia antes de acabar, a gente avisa. Depois, você decide se continua.</li>
      </motion.ul>
      <div className="mom-rodape"><Botao onClick={avancar}>{dias > 31 ? 'Quero o meu presente' : 'Quero o meu mês'}</Botao></div>
    </div>
  )
}
