/**
 * A revelação do fim do ciclo (tela cheia, em capítulos como os Stories):
 * abertura → antes e depois → notas do diário → cuidados feitos → frase e compartilhar.
 * Cada capítulo anima por cerca de 6 segundos; tocar avança (menos onde há o que arrastar).
 */
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react'
import { Share2, X } from 'lucide-react'
import type { Cliente } from '../../../types'
import type { CicloFeito } from '../../../data/metodo'
import { SimboloMeuLiso } from '../../../ds/componentes'
import { EntradaFoto, FotoSalva, toast } from '../../../ds/extras'
import { festejar } from '../../../ds/confete'
import { adicionarFoto } from '../../../data/acoes'
import { useDiario } from '../../../data/diario'
import { montarRevelacao, type Revelacao as Rev } from '../../../data/revelacao'
import { compartilharCartao, gerarCartao } from '../../../lib/cartaoResultado'
import { formatarData, hojeISO } from '../../../lib/regras'
import { tocar } from '../../../lib/sons'
import './revelacao.css'

type Cena = 'abertura' | 'fotos' | 'numeros' | 'cuidado' | 'final'
const DURACAO: Partial<Record<Cena, number>> = { abertura: 6000, numeros: 7000, cuidado: 6500 }
const SUAVE = [0.2, 0.8, 0.2, 1] as const
const data = (d: string) => formatarData(d, { day: '2-digit', month: 'short' }).replace('.', '')
const virgula = (n: number) => String(n).replace('.', ',')

export function Revelacao({ cliente, ciclo, onFechar }: { cliente: Cliente; ciclo: CicloFeito; onFechar: () => void }) {
  const registros = useDiario(cliente.id)
  const rev = useMemo(() => montarRevelacao(cliente, ciclo, registros), [cliente, ciclo, registros])
  const cenas = useMemo<Cena[]>(() => ['abertura', ...(rev.antes ? ['fotos' as const] : []), ...(rev.metricas.length ? ['numeros' as const] : []), ...(rev.feitas > 0 ? ['cuidado' as const] : []), 'final'], [rev.antes, rev.metricas.length, rev.feitas])
  const [i, setI] = useState(0)
  const cena = cenas[Math.min(i, cenas.length - 1)]!
  const proxima = () => setI((n) => Math.min(n + 1, cenas.length - 1))

  useEffect(() => { tocar('aviso') }, [])
  useEffect(() => {
    const d = DURACAO[cena]
    if (!d) return
    const t = setTimeout(proxima, d)
    return () => clearTimeout(t)
  }, [cena]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cena === 'final') festejar({ forte: true }) }, [cena])

  const tocavel = cena === 'abertura' || cena === 'numeros' || cena === 'cuidado'
  return (
    <motion.div className="rev" role="dialog" aria-modal aria-label="O resultado do seu ciclo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <div className="rev__barras" aria-hidden>
        {cenas.map((c, k) => (
          <span key={c}><motion.i initial={false} animate={{ width: k < i ? '100%' : k > i ? '0%' : '100%' }}
            transition={k === i ? { duration: (DURACAO[c] ?? 900) / 1000, ease: 'linear' } : { duration: 0.2 }} /></span>
        ))}
      </div>
      <button className="rev__fechar" aria-label="Fechar" onClick={onFechar}><X size={22} /></button>
      <div className="rev__palco" onClick={tocavel ? proxima : undefined}>
        <AnimatePresence mode="wait">
          <motion.section key={cena} className={`rev-cena rev-cena--${cena}`}
            initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -18, filter: 'blur(8px)' }} transition={{ duration: 0.9, ease: SUAVE }}>
            {cena === 'abertura' && <Abertura rev={rev} />}
            {cena === 'fotos' && <Fotos rev={rev} cliente={cliente} onSeguir={proxima} />}
            {cena === 'numeros' && <Numeros rev={rev} />}
            {cena === 'cuidado' && <Cuidado rev={rev} />}
            {cena === 'final' && <Final rev={rev} nome={cliente.nome.split(' ')[0] ?? ''} onFechar={onFechar} />}
          </motion.section>
        </AnimatePresence>
      </div>
      {tocavel && <small className="rev__dica">Toque para continuar</small>}
    </motion.div>
  )
}

function Abertura({ rev }: { rev: Rev }) {
  return (
    <>
      <motion.div className="rev-abertura__simbolo" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.6, ease: SUAVE }}>
        <motion.span className="rev-abertura__halo" animate={{ scale: [1, 1.35, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 3, repeat: Infinity }} />
        <SimboloMeuLiso altura={112} />
      </motion.div>
      <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 1 }}>{data(rev.inicio)} a {data(rev.fim)}</motion.small>
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 1.2, ease: SUAVE }}>4 semanas de cuidado</motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8, duration: 1.2 }}>Um mês atrás você começou o seu cronograma. Vem ver o que mudou.</motion.p>
    </>
  )
}

function Fotos({ rev, cliente, onSeguir }: { rev: Rev; cliente: Cliente; onSeguir: () => void }) {
  const reduzido = useReducedMotion()
  const pos = useMotionValue(reduzido ? 50 : 0)
  const [v, setV] = useState(reduzido ? 50 : 0)
  useMotionValueEvent(pos, 'change', (n) => setV(n))
  useEffect(() => {
    if (!rev.depois || reduzido) return
    const a = animate(pos, [0, 100, 50], { duration: 5.2, delay: 0.8, ease: 'easeInOut', times: [0, 0.6, 1] })
    return () => a.stop()
  }, [rev.depois, reduzido, pos])

  if (!rev.depois) return (
    <>
      <h2>Sua foto do antes</h2>
      <div className="rev-fotos__uma"><FotoSalva id={rev.antes!.id} alt={`Foto de ${data(rev.antes!.data)}`} /><span>{data(rev.antes!.data)}</span></div>
      <p>Tire uma foto de hoje, no mesmo lugar e com a mesma luz, para ver as duas lado a lado.</p>
      <EntradaFoto rotulo="Tirar a foto de hoje" onFoto={(id) => { adicionarFoto(cliente.id, { id, data: hojeISO(), tipo: 'evolucao' }); toast('Foto de hoje salva!') }} />
      <button className="rev-link" onClick={onSeguir}>Ver sem a foto</button>
    </>
  )
  return (
    <>
      <h2>Antes e depois</h2>
      <div className="rev-comparador">
        <FotoSalva id={rev.depois.id} alt={`Foto de ${data(rev.depois.data)}`} />
        <div style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}><FotoSalva id={rev.antes!.id} alt={`Foto de ${data(rev.antes!.data)}`} /></div>
        <span className="rev-comparador__linha" style={{ left: `${v}%` }}><i /></span>
        <span className="rev-comparador__rot esq">Antes · {data(rev.antes!.data)}</span>
        <span className="rev-comparador__rot dir">Depois · {data(rev.depois.data)}</span>
      </div>
      <input type="range" min={0} max={100} value={v} onChange={(e) => { pos.stop(); pos.set(Number(e.target.value)) }} className="regua" aria-label="Comparar a foto do antes com a de depois" />
      <button className="rev-botao" onClick={onSeguir}>Continuar</button>
    </>
  )
}

function Contador({ de, para, atraso }: { de: number; para: number; atraso: number }) {
  const n = useMotionValue(de)
  const [v, setV] = useState(de)
  useMotionValueEvent(n, 'change', (x) => setV(Math.round(x * 10) / 10))
  useEffect(() => { const a = animate(n, para, { duration: 1.8, delay: atraso, ease: SUAVE }); return () => a.stop() }, [n, para, atraso])
  return <>{virgula(v)}</>
}

function Numeros({ rev }: { rev: Rev }) {
  return (
    <>
      <h2>Suas notas do diário</h2>
      <p className="rev-sub">Média do começo do mês comparada com a do fim.</p>
      <ul className="rev-numeros">
        {rev.metricas.map((m, k) => (
          <motion.li key={m.id} className={m.melhorou ? 'melhorou' : m.igual ? 'igual' : 'caiu'}
            initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + k * 0.9, duration: 0.9, ease: SUAVE }}>
            <span>{m.nome}<small>{m.id === 'frizz' ? 'quanto menor, melhor' : 'de 1 a 5'}</small></span>
            <b><s>{virgula(m.de)}</s> → <Contador de={m.de} para={m.para} atraso={1.2 + k * 0.9} /></b>
          </motion.li>
        ))}
      </ul>
    </>
  )
}

function Cuidado({ rev }: { rev: Rev }) {
  const p = rev.total ? rev.feitas / rev.total : 0
  return (
    <>
      <div className="rev-cuidado__anel">
        <video src="/video/fio-3d.mp4" poster="/video/fio-3d.webp" muted playsInline autoPlay aria-hidden />
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="54" className="trilho" />
          <motion.circle cx="60" cy="60" r="54" className="feito" initial={{ pathLength: 0 }} animate={{ pathLength: p }} transition={{ delay: 0.6, duration: 3.2, ease: SUAVE }} />
        </svg>
      </div>
      <h2><Contador de={0} para={rev.feitas} atraso={0.6} /> de {rev.total} cuidados</h2>
      <p>{p >= 0.75 ? 'Você foi constante. É essa constância que mantém o fio fechado e o liso bonito.' : 'Cada cuidado feito conta. No próximo ciclo, os lembretes te ajudam a não perder nenhum.'}</p>
    </>
  )
}

function Final({ rev, nome, onFechar }: { rev: Rev; nome: string; onFechar: () => void }) {
  const [gerando, setGerando] = useState(false)
  const compartilhar = async () => {
    setGerando(true)
    try {
      const r = await compartilharCartao(await gerarCartao(rev, nome))
      if (r === 'baixado') toast('Imagem salva. Agora é só postar nos Stories!')
    } catch { toast('Não foi possível criar a imagem agora.') }
    setGerando(false)
  }
  return (
    <>
      <motion.div className="rev-abertura__simbolo" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: SUAVE }}><SimboloMeuLiso altura={64} /></motion.div>
      <h1>{rev.titulo}</h1>
      <p>{rev.frase}</p>
      <button className="rev-botao" onClick={compartilhar} disabled={gerando}><Share2 size={18} /> {gerando ? 'Criando a imagem…' : 'Compartilhar nos Stories'}</button>
      <button className="rev-link" onClick={onFechar}>Começar o próximo ciclo</button>
    </>
  )
}
