/**
 * Telas de passagem do primeiro acesso, todas sobre o fio: privacidade antes de tudo, o fio que
 * se desenha com o nome dela, a ficha do fio montada com as respostas, deslizar para alinhar os fios,
 * a fase em que o cabelo começa e o mês grátis.
 * Tudo calmo: entradas lentas, nada piscando, nenhum número inventado.
 */
import { useEffect, useRef, useState } from 'react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { Check, Lock, Pencil, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { tocar } from '../../lib/sons'
import { Botao, SimboloMeuLiso } from '../../ds/componentes'
import { Foto } from '../../ds/extras'
import { FASES, FOTO_FASE, ORDEM_FASES, faseDoEstado } from '../../data/metodo'
import { CALOR, COMPRIMENTOS, ESTADOS, INCOMODOS, LAVAGENS, OBJETIVOS, QUIMICAS_ATUAIS, TIPOS, progressivaRecente } from '../../data/perfilCabelo'
import { UNIDADES } from '../../data/imperio'
import type { EstadoFio, RespostasOnboarding } from '../../types'
import './momentos.css'

const CALMO = [0.22, 0.7, 0.2, 1] as const
const sorteio = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const entra = (atraso = 0) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: atraso, ease: CALMO } })

const LinkLegal = ({ rota, children }: { rota: string; children: string }) => (
  <a href={`#${rota}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{children}</a>
)

/* ---------- 1. Privacidade em primeiro lugar ---------- */

const PROMESSAS = [
  { icone: Sparkles, texto: 'Suas respostas servem só para montar o seu plano.' },
  { icone: ShieldCheck, texto: 'Nunca vendemos seus dados nem postamos nas suas redes.' },
  { icone: Trash2, texto: 'Você apaga tudo quando quiser.' },
]

export function Privacidade({ aoAceitar }: { aoAceitar: () => void }) {
  return (
    <div className="mom mom--privacidade">
      <motion.div className="mom-escudo" {...entra()}>
        <span className="mom-escudo__halo" aria-hidden />
        <svg className="mom-escudo__anel" viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="54" className="mom-escudo__anel-base" />
          <motion.circle cx="60" cy="60" r="54" className="mom-escudo__anel-ouro" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 1.4, ease: CALMO }} />
        </svg>
        <SimboloMeuLiso altura={56} />
        <span className="mom-escudo__cadeado"><Lock size={15} strokeWidth={2.4} /></span>
      </motion.div>
      <motion.h1 className="mom-titulo" {...entra(0.1)}>Sua privacidade vem primeiro</motion.h1>
      <motion.ul className="mom-promessas" {...entra(0.2)}>
        {PROMESSAS.map(({ icone: I, texto }) => (
          <li key={texto}><span aria-hidden><I size={18} strokeWidth={1.8} /></span>{texto}</li>
        ))}
      </motion.ul>
      <div className="mom-rodape">
        <p className="mom-legal">Ao continuar, você aceita os <LinkLegal rota="/termos">Termos de Uso</LinkLegal> e a <LinkLegal rota="/privacidade">Política de Privacidade</LinkLegal>.</p>
        <Botao onClick={aoAceitar}>Aceitar e continuar</Botao>
      </div>
    </div>
  )
}

/* ---------- 2. Cada fio conta uma história ---------- */
/** Um fio dourado se desenha devagar, ondulado no começo e alinhado no fim; depois um reflexo de luz corre por ele. */
const CAMINHO_FIO = 'M6 52 C 30 12, 52 12, 70 40 S 108 70, 128 42 S 168 26, 196 38 S 226 40, 234 40'
function FioDesenhado({ atraso = 0 }: { atraso?: number }) {
  return (
    <svg className="mom-fio" viewBox="0 0 240 80" aria-hidden>
      <defs>
        <linearGradient id="mom-fio-ouro" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#B8955A" /><stop offset=".55" stopColor="#C6A56A" /><stop offset="1" stopColor="#D9BE8A" />
        </linearGradient>
      </defs>
      <motion.path d={CAMINHO_FIO} fill="none" stroke="url(#mom-fio-ouro)" strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: atraso, duration: 2.2, ease: CALMO }} />
      <motion.path d={CAMINHO_FIO} fill="none" stroke="#FFF6E2" strokeWidth="2" strokeLinecap="round" pathLength={1} strokeDasharray="0.1 1.2"
        initial={{ strokeDashoffset: 0.1, opacity: 0 }} animate={{ strokeDashoffset: -1.1, opacity: [0, 1, 1, 0] }}
        transition={{ delay: atraso + 2, duration: 1.2, ease: 'easeInOut' }} />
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

type CampoFicha = 'cabelo' | 'quimicas' | 'comprimento' | 'estado' | 'incomodos' | 'lavagens' | 'calor' | 'objetivos'

/** Código de barras do recibo: só enfeite, desenhado a partir do nome (sempre o mesmo para a mesma pessoa). */
function CodigoBarras({ semente }: { semente: string }) {
  let h = 7
  for (const c of semente) h = (h * 31 + c.charCodeAt(0)) % 9973
  const barras: { x: number; w: number }[] = []
  for (let x = 0, i = 0; x < 196; i++) {
    const w = 1 + Math.floor(sorteio(h + i) * 3)
    if (i % 2 === 0) barras.push({ x, w })
    x += w + (i % 2 ? 1 : 0)
  }
  return (
    <svg className="recibo__barras" viewBox="0 0 196 34" aria-hidden preserveAspectRatio="none">
      {barras.map((b) => <rect key={b.x} x={b.x} y="0" width={b.w} height="34" />)}
    </svg>
  )
}

/**
 * Ficha do fio em forma de recibo: sai de uma fenda, como um recibo sendo impresso, com as bordas picotadas.
 * Cada linha é um botão: toque para corrigir a resposta.
 */
export function FichaDoFio({ r, confirmar, editar }: { r: RespostasOnboarding; confirmar: () => void; editar?: (campo: CampoFicha) => void }) {
  const reduzido = useReducedMotion()
  const posSalao = progressivaRecente(r)
  const quimicas = (r.quimicas ?? []).map((q) => rot(QUIMICAS_ATUAIS, q)).filter(Boolean).join(', ')
  const itens = ([
    ['cabelo', posSalao ? 'Cabelo natural' : 'Tipo de cabelo', rot(TIPOS, r.tipoCabelo)],
    ['quimicas', 'Química', quimicas === 'Nenhuma' ? 'Cabelo natural' : quimicas.replace('Progressiva ou alisamento', 'Progressiva')],
    ['comprimento', 'Comprimento', rot(COMPRIMENTOS, r.comprimento)],
    ['estado', posSalao ? 'Antes da progressiva' : 'Como está', rot(ESTADOS, r.estado)],
    ['incomodos', posSalao ? 'Não quer que volte' : 'Incomoda mais', (r.incomodos ?? []).slice(0, 2).map((i) => rot(INCOMODOS, i)).filter(Boolean).join(', ')],
    ['lavagens', 'Lavagens', r.lavagens ? `${rot(LAVAGENS, r.lavagens)} por semana` : undefined],
    ['calor', 'Calor', rot(CALOR, r.calor)],
    ['objetivos', 'Quer', (r.objetivos ?? []).map((o) => rot(OBJETIVOS, o)).filter(Boolean).slice(0, 2).join(', ')],
  ] as [CampoFicha, string, string | undefined][]).filter(([, , v]) => v) as [CampoFicha, string, string][]
  const unidade = UNIDADES.find((u) => u.id === r.imperio?.unidade)?.nome
  const [agora] = useState(() => new Date())
  const quando = `${agora.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(/ de /g, ' ')} · ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
  const nome = r.apelido?.trim() || 'Você'
  useEffect(() => { if (!reduzido) { const t = setTimeout(() => tocar('pagina'), 350); return () => clearTimeout(t) } }, [reduzido])

  return (
    <div className="mom mom--ficha">
      <motion.h1 className="mom-titulo" {...entra()}>Essa é a ficha do seu fio</motion.h1>
      <motion.p className="mom-texto" {...entra(0.06)}>Confira. Algo errado? Toque na linha para corrigir.</motion.p>
      <div className="recibo-impressora">
        <div className="recibo-impressora__fenda" aria-hidden />
        <div className="recibo-impressora__saida">
          <motion.div className="recibo-sombra"
            initial={reduzido ? false : { y: '-101%' }} animate={{ y: '0%' }}
            transition={{ duration: 2.1, delay: 0.35, ease: [0.25, 0.1, 0.25, 1], times: [0, 1] }}>
            <div className="recibo" role="group" aria-label={`Ficha do fio de ${nome}`}>
              <header className="recibo__topo">
                <SimboloMeuLiso altura={30} />
                <strong>Meu Liso</strong>
                <span>Ficha do fio</span>
              </header>
              <dl className="recibo__dados">
                <div><dt>Cliente</dt><dd>{nome}</dd></div>
                {unidade && <div><dt>Unidade</dt><dd>Império {unidade}</dd></div>}
                <div><dt>Data</dt><dd>{quando}</dd></div>
              </dl>
              <div className="recibo__corte" aria-hidden />
              <ul className="recibo__linhas">
                {itens.map(([campo, k, v]) => (
                  <li key={campo}>
                    <button type="button" onClick={() => editar?.(campo)} aria-label={`${k}: ${v}. Corrigir`}>
                      <span className="recibo__rotulo">{k}</span>
                      <span className="recibo__pontos" aria-hidden />
                      <strong>{v}</strong>
                      <Pencil className="recibo__lapis" size={12} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="recibo__corte" aria-hidden />
              <p className="recibo__total"><span>Próximo passo</span><strong>Seu plano de cuidado</strong></p>
              <CodigoBarras semente={nome} />
              <p className="recibo__rodape">Obrigada por cuidar do seu fio</p>
            </div>
          </motion.div>
        </div>
      </div>
      <motion.div className="mom-rodape" initial={reduzido ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduzido ? 0 : 2.3, duration: 0.4 }}>
        <Botao onClick={confirmar}>Está certo</Botao>
      </motion.div>
    </div>
  )
}

/* ---------- 4. Deslize para alinhar os fios ---------- */
/** Mecha de cabelo desenhada fio a fio: arrepiada e ondulada no começo, lisa e com brilho no fim. */
const ALTURA_MECHA = 280
const FIOS = Array.from({ length: 90 }, (_, i) => ({
  pos: (i / 89 - 0.5) * 2 + (sorteio(i) - 0.5) * 0.05,
  fase: sorteio(i + 7) * Math.PI * 2,
  amp: 0.7 + sorteio(i + 13) * 0.6,
  frizz: sorteio(i + 29),
  largura: 0.45 + sorteio(i + 41) * 0.75,
  cor: ['#4A3526', '#5B4330', '#6B4F38', '#7A5A3E', '#8A6747'][Math.floor(sorteio(i + 53) * 5)]!,
  luz: sorteio(i + 61) > 0.72,
}))
function caminhoFio(f: (typeof FIOS)[number], p: number) {
  const solto = 1 - p
  const pts: string[] = []
  for (let y = 0; y <= ALTURA_MECHA; y += 7) {
    const t = y / ALTURA_MECHA
    const abre = 12 + 30 * Math.pow(t, 0.9) // estreita no alto, abre pouco nas pontas
    const onda = Math.sin(y / 34 + f.fase * 0.35) * 11 * f.amp * solto * (0.3 + t) // ondas quase em fase: parece uma mecha, não fios soltos
    const arrepio = (sorteio(f.fase * 100 + y) - 0.5) * 7 * f.frizz * f.frizz * solto * t
    pts.push(`${(100 + f.pos * abre + onda + arrepio).toFixed(1)} ${(y + 6).toFixed(1)}`)
  }
  return `M${pts.join(' L')}`
}
function Mecha({ p, pronto }: { p: number; pronto: boolean }) {
  return (
    <motion.svg className={`mom-mecha${pronto ? ' mom-mecha--pronta' : ''}`} viewBox="0 0 200 300" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
      <defs>
        <linearGradient id="mom-brilho" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1DDB5" stopOpacity="0" />
          <stop offset=".35" stopColor="#F1DDB5" stopOpacity=".9" />
          <stop offset=".55" stopColor="#F1DDB5" stopOpacity="0" />
        </linearGradient>
      </defs>
      {FIOS.map((f, i) => (
        <path key={i} d={caminhoFio(f, p)} fill="none" stroke={f.cor} strokeWidth={f.largura} strokeLinecap="round" opacity={0.85} />
      ))}
      {FIOS.filter((f) => f.luz).map((f, i) => (
        <path key={`l${i}`} d={caminhoFio(f, p)} fill="none" stroke="url(#mom-brilho)" strokeWidth={f.largura + 0.6} strokeLinecap="round" opacity={0.15 + p * 0.85} />
      ))}
      <rect x="86" y="0" width="28" height="12" rx="6" fill="var(--ml-dourado)" />
    </motion.svg>
  )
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
  return (
    <div className="mom mom--alinhar">
      <motion.h1 className="mom-titulo" {...entra()}>{pronto ? 'Assim é o cuidado' : 'Deslize para alinhar os fios'}</motion.h1>
      <motion.p className="mom-texto" {...entra(0.12)}>{pronto ? 'Um pouco a cada lavagem, até tudo ficar no lugar.' : 'Com constância, o fio vai se acertando. Experimente.'}</motion.p>
      <Mecha p={p} pronto={pronto} />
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
      <motion.h1 className="mom-titulo" {...entra(0.08)}>{imperio ? `Você ganhou ${dias} dias de teste grátis pela Império` : `${dias} dias de Meu Liso completo, por nossa conta`}</motion.h1>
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


/* ---------- 7. Criando a conta ---------- */
export function CriandoConta({ nome, dias }: { nome?: string; dias?: number }) {
  const passos = ['Guardando as suas respostas', 'Preparando o seu cronograma', dias ? `Liberando os seus ${dias} dias` : 'Liberando o seu período grátis']
  const [feitos, setFeitos] = useState(0)
  useEffect(() => {
    const ts = [1, 2, 3].map((n) => setTimeout(() => { setFeitos(n); tocar(n === 3 ? 'sucesso' : 'toque') }, 50 + n * 650))
    return () => ts.forEach(clearTimeout)
  }, [])
  return (
    <div className="mom mom--centro mom--criando" role="status" aria-live="polite">
      <div className="mom-criando__anel" aria-hidden>
        <motion.span className="mom-criando__giro" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }} />
        <SimboloMeuLiso altura={44} />
      </div>
      <motion.h1 className="mom-titulo" {...entra(0.1)}>{nome ? `${nome}, estamos criando a sua conta` : 'Estamos criando a sua conta'}</motion.h1>
      <ul className="mom-criando__passos">
        {passos.map((t, i) => (
          <motion.li key={t} className={i < feitos ? 'feito' : ''} {...entra(0.2 + i * 0.12)}>
            <span aria-hidden>{i < feitos && <Check size={13} strokeWidth={3} />}</span>{t}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
