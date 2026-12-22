import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, BookOpenCheck, Check, Droplets, ExternalLink, Flame, FlaskConical, Stethoscope, type LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Cliente } from '../../types'
import { Cabecalho } from '../../ds/componentes'
import { CAPITULOS, capituloPorId, type CapituloJornada, type FatoJornada } from '../../conhecimento/jornada'
import { fontePorId } from '../../conhecimento/fontes'
import { navegar, voltar } from '../../lib/rotas'
import {
  DiagramaAnatomia, DiagramaCalor, DiagramaCiclo, DiagramaDesgaste, DiagramaFormato, DiagramaQuebraQueda, DiagramaQuimica, DiagramaRaiz, DiagramaTratamentos,
} from './jornada/diagramas'
import './jornada.css'

/** Ilustrações (Higgsfield, paleta Meu Liso) de cada capítulo; os que não têm usam só o diagrama animado. */
const ILUSTRACAO: Partial<Record<CapituloJornada['id'], { arquivo: string; alt: string }>> = {
  raiz: { arquivo: 'raiz', alt: 'Ilustração 3D de um corte da pele com o folículo, o bulbo, a glândula sebácea e o fio saindo' },
  ciclo: { arquivo: 'ciclo', alt: 'Três folículos lado a lado: crescendo, em transição e em repouso' },
  anatomia: { arquivo: 'anatomia', alt: 'Fio em corte mostrando as escamas da cutícula, as fibras do córtex e a medula no centro' },
  formato: { arquivo: 'formato', alt: 'Quatro tipos de fio, do liso ao crespo, cada um saindo de um folículo mais curvo, com o corte do fio embaixo' },
  porosidade: { arquivo: 'dano', alt: 'Fio danificado visto de perto, com escamas levantadas e a ponta aberta' },
}

const DIAGRAMAS: Record<CapituloJornada['id'], () => ReactNode> = {
  raiz: DiagramaRaiz, ciclo: DiagramaCiclo, anatomia: DiagramaAnatomia, formato: DiagramaFormato, porosidade: DiagramaDesgaste,
  tratamentos: DiagramaTratamentos, quimica: DiagramaQuimica, calor: DiagramaCalor, limites: DiagramaQuebraQueda,
}

/** Capa dos capítulos sem ilustração: ícone grande sobre o dourado. */
const ICONE_CAPA: Partial<Record<CapituloJornada['id'], LucideIcon>> = { tratamentos: Droplets, quimica: FlaskConical, calor: Flame, limites: Stethoscope }

const CONFIANCA: Record<FatoJornada['confianca'], { nome: string; ajuda: string }> = {
  consolidada: { nome: 'Comprovado', ajuda: 'Bem estabelecido em livros e estudos revisados por pares' },
  consenso: { nome: 'Consenso', ajuda: 'Aceito pelas revisões científicas, com menos medições diretas' },
  'a-validar': { nome: 'Em estudo', ajuda: 'Faz sentido, mas a evidência ainda é pouca ou está em discussão' },
}

/** O que a cliente pode fazer no app depois de cada capítulo. */
const ACAO: Record<CapituloJornada['id'], { texto: string; rota: string }> = {
  raiz: { texto: 'Registrar como o cabelo está hoje', rota: '/diario' },
  ciclo: { texto: 'Acompanhar a evolução com fotos', rota: '/evolucao' },
  anatomia: { texto: 'Fazer o teste da mecha', rota: '/teste-da-mecha' },
  formato: { texto: 'Ver o meu perfil de cabelo', rota: '/perfil-cabelo' },
  porosidade: { texto: 'Fazer o teste da mecha', rota: '/teste-da-mecha' },
  tratamentos: { texto: 'Ver o meu cronograma', rota: '/cuidados' },
  quimica: { texto: 'Ver o meu perfil de cabelo', rota: '/perfil-cabelo' },
  calor: { texto: 'Ver o meu cronograma', rota: '/cuidados' },
  limites: { texto: 'Falar com a equipe', rota: '/ajuda' },
}

const CHAVE_LIDOS = 'ml-jornada-lidos'
const lerLidos = (): string[] => { try { return JSON.parse(localStorage.getItem(CHAVE_LIDOS) ?? '[]') } catch { return [] } }
const marcarLido = (id: string) => { try { localStorage.setItem(CHAVE_LIDOS, JSON.stringify([...new Set([...lerLidos(), id])])) } catch { /* sem armazenamento */ } }

const img = (arquivo: string, menor = false) => `${import.meta.env.BASE_URL}img/jornada/${arquivo}${menor ? '-640' : ''}.webp`

/** Por onde começar, pelo perfil: química pede o capítulo de química; cacheado e crespo, o de formato. */
function sugerido(c: Cliente): CapituloJornada['id'] {
  const o = c.onboarding
  if (o?.quimicas?.some((q) => q && q !== 'nenhuma')) return 'quimica'
  if (o?.tipoCabelo === 'cacheado' || o?.tipoCabelo === 'crespo') return 'formato'
  return 'raiz'
}

export function Jornada({ cliente, capitulo }: { cliente: Cliente; capitulo?: string }) {
  const cap = capituloPorId(capitulo)
  return cap ? <Capitulo cap={cap} /> : <Indice cliente={cliente} />
}

/* ------------------------------------------------------------------ índice */
function Indice({ cliente }: { cliente: Cliente }) {
  const lidos = lerLidos()
  const comeco = capituloPorId(sugerido(cliente))!
  const reduzido = useReducedMotion()
  return (
    <div className="painel-largo jornada">
      <Cabecalho oculto titulo="Jornada do fio" onVoltar={() => voltar()} />
      <header className="jor-hero">
        <div className="jor-hero__texto">
          <span className="jor-sobre"><BookOpenCheck size={16} aria-hidden /> Jornada do fio</span>
          <h1>Entenda o seu cabelo, da raiz às pontas</h1>
          <p>O que a ciência sabe sobre o fio e o que cada cuidado faz de verdade. Com ilustrações, animações e as fontes de cada informação.</p>
          <div className="jor-hero__acoes">
            <button className="jor-botao" onClick={() => navegar(`/jornada/${comeco.id}`)}>Começar por: {comeco.titulo.split(':')[0]} <ArrowRight size={18} /></button>
            <span className="suave">{lidos.length} de {CAPITULOS.length} capítulos lidos</span>
          </div>
        </div>
        <div className="jor-hero__arte"><img src={img('raiz')} alt="" /></div>
      </header>

      <ol className="jor-trilha">
        {CAPITULOS.map((c, i) => {
          const il = ILUSTRACAO[c.id]
          const lido = lidos.includes(c.id)
          return (
            <motion.li key={c.id} initial={reduzido ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.35 }}>
              <button className="jor-cap" onClick={() => navegar(`/jornada/${c.id}`)}>
                <span className="jor-cap__capa">
                  {il ? <img src={img(il.arquivo, true)} alt="" loading="lazy" /> : <CapaIcone id={c.id} n={i + 1} />}
                </span>
                <span className="jor-cap__texto">
                  <small>Capítulo {i + 1}{lido && <> · <Check size={13} aria-hidden /> lido</>}</small>
                  <strong>{c.titulo}</strong>
                  <span>{c.resumo}</span>
                </span>
              </button>
            </motion.li>
          )
        })}
      </ol>

      <section className="jor-selos" aria-label="Como lemos a ciência">
        <h2>Como lemos a ciência</h2>
        <ul>
          {(Object.keys(CONFIANCA) as FatoJornada['confianca'][]).map((k) => (
            <li key={k}><span className={`jor-selo jor-selo--${k}`}>{CONFIANCA[k].nome}</span> {CONFIANCA[k].ajuda}.</li>
          ))}
        </ul>
        <p className="suave">Conteúdo educativo, com base em livros e artigos de tricologia e ciência cosmética. Não substitui consulta com dermatologista.</p>
      </section>
    </div>
  )
}

function CapaIcone({ id, n }: { id: CapituloJornada['id']; n: number }) {
  const Icone = ICONE_CAPA[id] ?? BookOpenCheck
  return (
    <span className="jor-cap__icone">
      <Icone size={56} strokeWidth={1.3} aria-hidden />
      <span>{String(n).padStart(2, '0')}</span>
    </span>
  )
}

/* ------------------------------------------------------------------ capítulo */
function Capitulo({ cap }: { cap: CapituloJornada }) {
  const i = CAPITULOS.findIndex((c) => c.id === cap.id)
  const anterior = CAPITULOS[i - 1], proximo = CAPITULOS[i + 1]
  const Diagrama = DIAGRAMAS[cap.id]
  const il = ILUSTRACAO[cap.id]
  const [aberto, setAberto] = useState<number>()
  const fontes = [...new Set(cap.fatos.flatMap((f) => f.fontes))].map((id) => fontePorId(id)).filter((f) => !!f)
  const acao = ACAO[cap.id]
  useEffect(() => { marcarLido(cap.id); window.scrollTo({ top: 0 }) }, [cap.id])

  return (
    <div className="painel-largo jornada">
      <Cabecalho titulo={`Capítulo ${i + 1} de ${CAPITULOS.length}`} onVoltar={() => navegar('/jornada')} />
      <nav className="jor-progresso" aria-label="Capítulos">
        {CAPITULOS.map((c, k) => (
          <button key={c.id} className={k === i ? 'atual' : k < i ? 'antes' : ''} onClick={() => navegar(`/jornada/${c.id}`)} aria-label={`Capítulo ${k + 1}: ${c.titulo}`} aria-current={k === i ? 'page' : undefined} />
        ))}
      </nav>

      <header className="jor-cab">
        <span className="jor-sobre">Capítulo {i + 1}</span>
        <h1>{cap.titulo}</h1>
        <p>{cap.resumo}</p>
      </header>

      <div className="jor-grade">
        <div className="jor-visual">
          {Diagrama && <Diagrama />}
          {il && (
            <figure className="jor-ilustra">
              <img src={img(il.arquivo)} srcSet={`${img(il.arquivo, true)} 720w, ${img(il.arquivo)} 1400w`} sizes="(min-width: 1024px) 560px, 100vw" alt={il.alt} loading="lazy" />
              <figcaption>Ilustração didática</figcaption>
            </figure>
          )}
        </div>

        <div className="jor-texto">
          <h2>O que a ciência diz</h2>
          <ol className="jor-fatos">
            {cap.fatos.map((f, k) => (
              <li key={k} className="jor-fato">
                <span className="jor-fato__num" aria-hidden>{k + 1}</span>
                <div>
                  <p>{f.texto}</p>
                  <div className="jor-fato__pe">
                    <span className={`jor-selo jor-selo--${f.confianca}`} title={CONFIANCA[f.confianca].ajuda}>{CONFIANCA[f.confianca].nome}</span>
                    <button className="jor-fato__fontes" aria-expanded={aberto === k} onClick={() => setAberto(aberto === k ? undefined : k)}>
                      <FlaskConical size={14} aria-hidden /> {f.fontes.length} {f.fontes.length === 1 ? 'fonte' : 'fontes'}
                    </button>
                  </div>
                  {aberto === k && (
                    <ul className="jor-fato__lista">
                      {f.fontes.map((id) => <li key={id}>{fontePorId(id)?.citacao ?? id}</li>)}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {cap.id === 'quimica' && (
            <aside className="jor-alerta">
              <strong>Formol é proibido como alisante no Brasil.</strong> Desconfie de progressiva que solta fumaça e arde os olhos na chapinha.
              Peça ao salão o nome e o registro do produto na Anvisa.
            </aside>
          )}

          <button className="jor-botao jor-botao--claro" onClick={() => navegar(acao.rota)}>{acao.texto} <ArrowRight size={18} /></button>

          <details className="jor-referencias">
            <summary>Referências deste capítulo ({fontes.length})</summary>
            <ol>
              {fontes.map((f) => (
                <li key={f.id}>{f.citacao}{f.url && <> <a href={f.url} target="_blank" rel="noreferrer">abrir <ExternalLink size={12} aria-hidden /></a></>}</li>
              ))}
            </ol>
          </details>
        </div>
      </div>

      <nav className="jor-nav" aria-label="Navegar entre capítulos">
        {anterior ? <button onClick={() => navegar(`/jornada/${anterior.id}`)}><ArrowLeft size={18} /> <span><small>Anterior</small>{anterior.titulo.split(':')[0]}</span></button> : <span />}
        {proximo ? <button className="prox" onClick={() => navegar(`/jornada/${proximo.id}`)}><span><small>Próximo</small>{proximo.titulo.split(':')[0]}</span> <ArrowRight size={18} /></button>
          : <button className="prox" onClick={() => navegar('/jornada')}><span><small>Fim da jornada</small>Voltar ao início</span> <Check size={18} /></button>}
      </nav>
    </div>
  )
}
