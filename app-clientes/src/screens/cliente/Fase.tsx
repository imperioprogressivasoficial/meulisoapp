import { motion } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'
import type { Cliente } from '../../types'
import { Botao, Cabecalho } from '../../ds/componentes'
import { Anel, Foto } from '../../ds/extras'
import { type Icone } from '../../ds/ilustras'
import { IlEtapaH, IlEtapaN, IlEtapaR } from '../../ds/iconesEtapa'
import { ETAPA, situacaoDoCiclo, useCronograma, type Etapa } from '../../data/cronograma'
import { useDiario } from '../../data/diario'
import { ADESAO_MINIMA, CICLOS_NO_ANO, FASES, FOTO_FASE, ORDEM_FASES } from '../../data/metodo'
import { formatarData } from '../../lib/regras'
import { navegar, voltar } from '../../lib/rotas'
import './fase.css'

const ICONE: Record<Etapa, Icone> = { H: IlEtapaH, N: IlEtapaN, R: IlEtapaR }
const entrar = (i: number) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay: 0.08 * i, ease: [0.2, 0.8, 0.2, 1] as const } })

/** Fase do cabelo: onde ela está, como o cronograma cuida dessa fase e o que falta para a próxima. */
export function Fase({ cliente }: { cliente: Cliente }) {
  const salvo = useCronograma(cliente.id)
  useDiario(cliente.id)
  const p = salvo.perfil
  if (!p)
    return (
      <>
        <Cabecalho titulo="Fase do cabelo" onVoltar={() => voltar('/inicio')} />
        <div className="tela fs">
          <div className="fs-hero"><Foto chave="splash" /><div className="fs-hero__texto"><span className="fs-sobre">Fase do seu cabelo</span><h1>Comece pelo cronograma</h1><p>Com ele montado, o app acompanha em que fase o seu cabelo está.</p></div></div>
          <Botao onClick={() => navegar('/cuidados')}>Montar meu cronograma</Botao>
        </div>
      </>
    )
  const s = situacaoDoCiclo(cliente, p, salvo.feitos)
  const f = FASES[s.fase]
  const topo = s.fase === 'equilibrio'
  const proxima = topo ? undefined : FASES[ORDEM_FASES[f.numero]]
  const conta = (e: Etapa) => s.plano.filter((x) => x.etapa === e).length
  const meta = Math.ceil(s.total * ADESAO_MINIMA)
  const faltam = Math.max(0, meta - s.feitas)
  const passos = s.criterios.filter((c) => c.id !== 'tempo')

  return (
    <>
      <Cabecalho titulo="Fase do cabelo" onVoltar={() => voltar('/cuidados')} oculto />
      <div className="tela fs">
        <motion.section className="fs-hero" {...entrar(0)}>
          <Foto chave={FOTO_FASE[s.fase]} prioridade />
          <div className="fs-hero__texto">
            <span className="fs-sobre">Fase do seu cabelo</span>
            <h1>{f.nome}</h1>
            <p>{f.objetivo}</p>
            <div className="fs-trilha" aria-label={`Fase ${f.numero} de 3`}>
              {ORDEM_FASES.map((x) => (
                <span key={x} className={FASES[x].numero <= f.numero ? 'feita' : ''}>
                  <i><motion.b initial={{ scaleX: 0 }} animate={{ scaleX: FASES[x].numero <= f.numero ? 1 : 0 }} transition={{ duration: 0.7, delay: 0.3 + 0.15 * FASES[x].numero }} /></i>
                  <small>{FASES[x].nome}</small>
                </span>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section className="fs-ciclo" {...entrar(1)}>
          <Anel valor={s.feitas / Math.max(1, s.total)} tamanho={104}>
            <strong>{s.feitas}<small>/{s.total}</small></strong>
          </Anel>
          <div>
            <span className="fs-sobre">Ciclo {Math.min(s.numero, CICLOS_NO_ANO)} de {CICLOS_NO_ANO}</span>
            <strong className="fs-ciclo__titulo">{faltam > 0 ? `Faltam ${faltam} ${faltam === 1 ? 'etapa' : 'etapas'} para fechar bem este ciclo` : 'Ciclo bem cuidado'}</strong>
            <span className="suave">Até {formatarData(s.fim, { day: 'numeric', month: 'long' })}</span>
          </div>
        </motion.section>

        <motion.section {...entrar(2)}>
          <h2 className="fs-titulo">O seu cronograma nesta fase</h2>
          <div className="fs-etapas">
            {(['H', 'N', 'R'] as Etapa[]).map((e) => {
              const I = ICONE[e]
              return (
                <button key={e} className={`fs-etapa fs-etapa--${ETAPA[e].tom}`} onClick={() => navegar(`/cuidados/${e}`)}>
                  <I size={48} />
                  <strong>{conta(e)}×</strong>
                  <span>{ETAPA[e].nome}</span>
                </button>
              )
            })}
          </div>
          <ul className="fs-foco">{f.foco.map((t) => <li key={t}>{t}</li>)}</ul>
        </motion.section>

        {proxima && (
          <motion.section className="fs-proxima" {...entrar(3)}>
            <span className="fs-sobre">Próxima fase</span>
            <h2 className="fs-titulo">Rumo ao {proxima.nome}</h2>
            <ol className="fs-passos">
              {passos.map((c, i) => (
                <li key={c.id} className={c.ok ? 'ok' : ''}>
                  <span className="fs-passos__marca">{c.ok ? <Check size={16} strokeWidth={3} /> : i + 1}</span>
                  <span><strong>{c.id === 'adesao' ? `Fazer ${meta} das ${s.total} etapas` : c.texto}</strong><small>{c.detalhe}</small></span>
                </li>
              ))}
            </ol>
            <div className="fs-acoes">
              <button className="fs-link" onClick={() => navegar('/diario')}>Registrar o diário <ArrowRight size={16} /></button>
              <button className="fs-link" onClick={() => navegar('/teste-da-mecha')}>Fazer o teste da mecha <ArrowRight size={16} /></button>
            </div>
          </motion.section>
        )}
        {topo && (
          <motion.section className="fs-proxima" {...entrar(3)}>
            <span className="fs-sobre">Você chegou lá</span>
            <h2 className="fs-titulo">Agora é manter</h2>
            <p className="suave">Siga o cronograma e refaça o teste da mecha a cada ciclo. Se o fio ressecar de novo, o cronograma se ajusta sozinho.</p>
            <button className="fs-link" onClick={() => navegar('/teste-da-mecha')}>Fazer o teste da mecha <ArrowRight size={16} /></button>
          </motion.section>
        )}

        <motion.section {...entrar(4)}>
          <h2 className="fs-titulo">As fases do cabelo</h2>
          <div className="fs-fases">
            {ORDEM_FASES.map((x) => (
              <article key={x} className={`fs-fase ${x === s.fase ? 'atual' : ''}`}>
                <Foto chave={FOTO_FASE[x]} sizes="60vw" />
                <div>
                  <small>{x === s.fase ? 'Você está aqui' : `Fase ${FASES[x].numero}`}</small>
                  <strong>{FASES[x].nome}</strong>
                  <span>{FASES[x].resumo}</span>
                </div>
              </article>
            ))}
          </div>
          <p className="fs-nota">A cada 4 semanas o app olha o que você fez, o seu diário e o teste da mecha, e ajusta a fase. Química recente leva de volta ao Resgate.</p>
        </motion.section>
      </div>
    </>
  )
}
