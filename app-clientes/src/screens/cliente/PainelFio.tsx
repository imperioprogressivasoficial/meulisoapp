/**
 * Painel "Como está o seu fio": junta os registros do diário (frizz, brilho, maciez),
 * o perfil do cabelo e a Jornada do fio. No celular vira uma coluna; no tablet e no
 * computador, um painel de análise com gráfico, retrato do fio e leituras.
 */
import { useEffect, useMemo, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus, Plus } from 'lucide-react'
import type { Cliente } from '../../types'
import { METRICAS, insightDiario, useDiario, type Metrica, type RegistroDiario } from '../../data/diario'
import { linhasPerfil, quimicaRecente } from '../../data/perfilCabelo'
import { CAPITULOS } from '../../conhecimento/jornada'
import { diasEntre, hojeISO } from '../../lib/regras'
import { navegar } from '../../lib/rotas'
import { Grafico } from './Diario'
import './diario.css'
import './painel-fio.css'

const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : undefined)

function medias(registros: RegistroDiario[], de: number, ate: number, hoje: string) {
  const r = registros.filter((x) => { const d = diasEntre(x.data, hoje); return d >= de && d < ate })
  return { n: r.length, frizz: media(r.map((x) => x.frizz)), brilho: media(r.map((x) => x.brilho)), maciez: media(r.map((x) => x.maciez)) }
}

/**
 * Retrato do fio em 3D (renderizado no Blender, em public/video/fio-3d.*): o vídeo começa com as escamas
 * abertas e o fio opaco e termina com elas fechadas e o fio brilhando. Ele toca até o ponto que
 * corresponde aos registros da cliente (maciez e brilho pesam mais; frizz pesa ao contrário) e para ali.
 * Não é um exame.
 */
function pontoDoRetrato(frizz = 3, brilho = 3, maciez = 3) {
  const p = ((maciez - 1) / 4) * 0.45 + ((brilho - 1) / 4) * 0.4 + ((5 - frizz) / 4) * 0.15
  return Math.min(1, Math.max(0.04, p))
}

function RetratoFio({ frizz = 3, brilho = 3, maciez = 3 }: { frizz?: number; brilho?: number; maciez?: number }) {
  const reduzido = useReducedMotion()
  const video = useRef<HTMLVideoElement>(null)
  const ponto = pontoDoRetrato(frizz, brilho, maciez)
  useEffect(() => {
    const v = video.current
    if (!v) return
    let quadro = 0
    const alvo = () => Math.max(0.05, ponto * (v.duration || 3) - 0.02)
    const vigiar = () => { if (v.currentTime >= alvo()) { v.pause(); v.currentTime = alvo() } else quadro = requestAnimationFrame(vigiar) }
    const comecar = () => {
      if (reduzido) { v.currentTime = alvo(); return }
      v.currentTime = 0
      v.play().then(() => { quadro = requestAnimationFrame(vigiar) }).catch(() => { v.currentTime = alvo() })
    }
    if (v.readyState >= 1) comecar(); else v.addEventListener('loadedmetadata', comecar, { once: true })
    return () => { cancelAnimationFrame(quadro); v.removeEventListener('loadedmetadata', comecar) }
  }, [ponto, reduzido])
  return (
    <div className="pf-retrato" role="img" aria-label={`Retrato do fio pelos seus registros: frizz ${frizz.toFixed(1)}, brilho ${brilho.toFixed(1)}, maciez ${maciez.toFixed(1)} de 5.`}>
      <video ref={video} muted playsInline preload="auto" poster="/video/fio-3d.webp" aria-hidden>
        <source src="/video/fio-3d.mp4" type="video/mp4" />
        <source src="/video/fio-3d.webm" type="video/webm" />
      </video>
      <div className="pf-retrato__escala" aria-hidden>
        <span>Escamas abertas</span>
        <i><motion.b initial={{ width: 0 }} animate={{ width: `${ponto * 100}%` }} transition={{ duration: reduzido ? 0 : 5 * ponto, ease: [0.4, 0.1, 0.3, 1] }} /></i>
        <span>Fechadas e com brilho</span>
      </div>
    </div>
  )
}

function Tendencia({ m, agora, antes }: { m: (typeof METRICAS)[number]; agora?: number; antes?: number }) {
  if (agora === undefined || antes === undefined) return <span className="pf-tend pf-tend--neutra"><Minus size={14} /> sem comparação</span>
  const dif = agora - antes
  if (Math.abs(dif) < 0.3) return <span className="pf-tend pf-tend--neutra"><Minus size={14} /> estável</span>
  const melhorou = m.melhorAlto ? dif > 0 : dif < 0
  const Seta = dif > 0 ? ArrowUpRight : ArrowDownRight
  return <span className={`pf-tend ${melhorou ? 'pf-tend--boa' : 'pf-tend--atencao'}`}><Seta size={14} /> {melhorou ? 'melhorou' : 'piorou'} {Math.abs(dif).toFixed(1)}</span>
}

export function PainelFio({ cliente }: { cliente: Cliente }) {
  const registros = useDiario(cliente.id)
  const hoje = hojeISO()
  const sem = useMemo(() => medias(registros, 0, 7, hoje), [registros, hoje])
  const ant = useMemo(() => medias(registros, 7, 14, hoje), [registros, hoje])
  const dica = insightDiario(registros, hoje)
  const vazio = sem.n === 0
  // Sem nenhum registro ainda: em vez de gráfico e números vazios, um convite curto para o primeiro registro.
  if (registros.length === 0) return (
    <section className="pf pf--convite" aria-labelledby="pf-titulo">
      <span className="pf__sobre">Análise do fio</span>
      <h2 id="pf-titulo">Seu cabelo vai ganhar um painel</h2>
      <p className="suave">Dê uma nota para frizz, brilho e maciez uma vez por dia. Leva um minuto. Com alguns registros, aqui aparecem o gráfico, o retrato do seu fio e o que está melhorando.</p>
      <ul className="pf-convite__metricas" aria-hidden>
        {METRICAS.map((m) => <li key={m.id}><i style={{ background: m.cor }} />{m.nome}</li>)}
      </ul>
      <button className="pf__registrar" onClick={() => navegar('/diario')}><Plus size={18} /> Fazer o primeiro registro</button>
    </section>
  )
  return (
    <section className="pf" aria-labelledby="pf-titulo">
      <header className="pf__topo">
        <div>
          <span className="pf__sobre">Análise do fio</span>
          <h2 id="pf-titulo">Como está o seu fio</h2>
          <p className="suave">{vazio ? 'Registre o diário por alguns dias e o painel mostra como o seu cabelo está evoluindo.' : `Média dos últimos 7 dias (${sem.n} ${sem.n === 1 ? 'registro' : 'registros'}), comparada à semana anterior.`}</p>
        </div>
        <button className="pf__registrar" onClick={() => navegar('/diario')}><Plus size={18} /> Registrar hoje</button>
      </header>

      <div className="pf__metricas">
        {METRICAS.map((m) => {
          const v = sem[m.id as Metrica]
          return (
            <div key={m.id} className="pf-metrica">
              <span className="pf-metrica__nome"><i style={{ background: m.cor }} />{m.nome}</span>
              <strong>{v === undefined ? '–' : v.toFixed(1)}<small>/5</small></strong>
              <div className="pf-metrica__barra"><motion.span style={{ background: m.cor }} initial={{ width: 0 }} animate={{ width: `${((v ?? 0) / 5) * 100}%` }} transition={{ duration: 0.8 }} /></div>
              <Tendencia m={m} agora={v} antes={ant[m.id as Metrica]} />
            </div>
          )
        })}
      </div>

      <div className="pf__corpo">
        <div className="pf__grafico">
          <h3>Últimos 14 dias</h3>
          <Grafico registros={registros} hoje={hoje} />
        </div>
        <div className="pf__lado">
          <div className="pf__retrato">
            <h3>Retrato do seu fio</h3>
            <RetratoFio frizz={sem.frizz} brilho={sem.brilho} maciez={sem.maciez} />
            <p className="suave">Em 3D, a partir dos seus registros: quanto mais maciez e brilho, mais fechadas ficam as escamas do fio. Não é um exame.</p>
          </div>
          <div className="pf__leitura">
            <h3>O que isso quer dizer</h3>
            <p>{dica.texto}</p>
            {dica.rota && <button className="pf__link" onClick={() => navegar(dica.rota!)}>{dica.acao} <ArrowRight size={16} /></button>}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Resumo do perfil do cabelo (o que a cliente respondeu no começo). */
export function ResumoPerfil({ cliente }: { cliente: Cliente }) {
  const linhas = linhasPerfil(cliente.onboarding).filter((l) => ['cabelo', 'estado', 'quimicas', 'incomodos', 'calor'].includes(l.id) && l.valor)
  const q = quimicaRecente(cliente)
  return (
    <section className="pf-perfil" aria-labelledby="pf-perfil-t">
      <h2 id="pf-perfil-t">Seu cabelo</h2>
      <dl>
        {linhas.map((l) => <div key={l.id}><dt>{l.titulo}</dt><dd>{l.valor}</dd></div>)}
      </dl>
      {q && <p className="pf-perfil__aviso">Química recente: priorize hidratação e pegue leve no calor nas próximas semanas.</p>}
      <button className="pf__link" onClick={() => navegar('/perfil-cabelo')}>Ver e editar o perfil <ArrowRight size={16} /></button>
    </section>
  )
}

const CAPAS: Record<string, string> = { raiz: 'raiz', ciclo: 'ciclo', anatomia: 'anatomia', formato: 'formato', porosidade: 'dano' }

/** Chamada para a Jornada do fio com os capítulos que têm ilustração. */
export function JornadaDestaque() {
  const caps = CAPITULOS.filter((c) => CAPAS[c.id]).slice(0, 4)
  return (
    <section className="pf-jornada" aria-labelledby="pf-jornada-t">
      <header>
        <div>
          <span className="pf__sobre">Jornada do fio</span>
          <h2 id="pf-jornada-t">Entenda o seu cabelo, da raiz às pontas</h2>
        </div>
        <button className="pf__link" onClick={() => navegar('/jornada')}>Ver os {CAPITULOS.length} capítulos <ArrowRight size={16} /></button>
      </header>
      <div className="pf-jornada__lista">
        {caps.map((c) => (
          <button key={c.id} className="pf-jcap" onClick={() => navegar(`/jornada/${c.id}`)}>
            <img src={`${import.meta.env.BASE_URL}img/jornada/${CAPAS[c.id]}-640.webp`} alt="" loading="lazy" />
            <span><small>Capítulo {CAPITULOS.indexOf(c) + 1}</small><strong>{c.titulo.split(':')[0]}</strong></span>
          </button>
        ))}
      </div>
    </section>
  )
}
