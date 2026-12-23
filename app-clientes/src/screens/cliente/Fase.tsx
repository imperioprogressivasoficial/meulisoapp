import { motion } from 'motion/react'
import { CalendarDays, Check, Circle, FlaskConical } from 'lucide-react'
import type { Cliente } from '../../types'
import { Botao, Cabecalho, Cartao, TituloSecao } from '../../ds/componentes'
import { situacaoDoCiclo, useCronograma } from '../../data/cronograma'
import { useDiario } from '../../data/diario'
import { CICLOS_NO_ANO, FASES, ORDEM_FASES } from '../../data/metodo'
import { formatarData } from '../../lib/regras'
import { navegar, voltar } from '../../lib/rotas'
import './fase.css'

/** Método Meu Liso: em que fase o fio está, o que fazer nela e o que falta para a próxima. */
export function Fase({ cliente }: { cliente: Cliente }) {
  const salvo = useCronograma(cliente.id)
  useDiario(cliente.id)
  const p = salvo.perfil
  if (!p)
    return (
      <>
        <Cabecalho titulo="Fase do fio" onVoltar={() => voltar('/inicio')} />
        <div className="tela"><Cartao><p>Monte o seu cronograma para o app acompanhar a fase do seu fio.</p><Botao onClick={() => navegar('/cuidados')}>Montar meu cronograma</Botao></Cartao></div>
      </>
    )
  const s = situacaoDoCiclo(cliente, p, salvo.feitos)
  const f = FASES[s.fase]
  const topo = s.fase === 'equilibrio'
  return (
    <>
      <Cabecalho titulo="Fase do fio" onVoltar={() => voltar('/inicio')} />
      <div className="tela fase">
        <motion.div className={`fase-hero fase--${s.fase}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="fase-trilha" aria-label={`Fase ${f.numero} de 3`}>
            {ORDEM_FASES.map((x) => <span key={x} className={`fase-trilha__passo ${FASES[x].numero <= f.numero ? 'feito' : ''} ${x === s.fase ? 'atual' : ''}`}>{FASES[x].numero}</span>)}
          </div>
          <span className="fase-hero__sobre">Fase {f.numero} de 3 · ciclo {Math.min(s.numero, CICLOS_NO_ANO)} de {CICLOS_NO_ANO} do ano</span>
          <h1>{f.nome}</h1>
          <p>{f.objetivo}</p>
          <span className="fase-hero__datas">Este ciclo vai até {formatarData(s.fim, { day: '2-digit', month: 'long' })}</span>
        </motion.div>

        <Cartao>
          <TituloSecao>O que fazer nesta fase</TituloSecao>
          <ul className="fase-lista">{f.foco.map((t) => <li key={t}><Check size={18} aria-hidden />{t}</li>)}</ul>
        </Cartao>

        <Cartao>
          <TituloSecao>{topo ? 'Para manter o Equilíbrio' : `Para passar para ${FASES[ORDEM_FASES[f.numero]].nome}`}</TituloSecao>
          {topo ? <p className="suave">Você chegou à última fase. Continue com o cronograma e refaça o teste da mecha a cada ciclo: se o fio ressecar, o app volta para o Fortalecimento sozinho.</p> : (
            <ul className="fase-criterios">
              {s.criterios.map((c) => (
                <li key={c.id} className={c.ok ? 'ok' : ''}>
                  {c.ok ? <Check size={18} aria-hidden /> : <Circle size={18} aria-hidden />}
                  <span><strong>{c.texto}</strong><small>{c.detalhe}</small></span>
                </li>
              ))}
            </ul>
          )}
          {!topo && <p className="fraco">Precisa do 1º critério e de um dos outros dois. A fase muda no fim do ciclo.</p>}
          <div className="fase-botoes">
            <Botao variante="contorno" icone={FlaskConical} bloco={false} tamanho="sm" onClick={() => navegar('/teste-da-mecha')}>Fazer o teste da mecha</Botao>
            <Botao variante="contorno" icone={CalendarDays} bloco={false} tamanho="sm" onClick={() => navegar('/calendario')}>Ver calendário</Botao>
          </div>
        </Cartao>

        <TituloSecao>O Método Meu Liso</TituloSecao>
        <p className="suave">O ano do fio tem 13 ciclos de 4 semanas. Cada fase muda o cronograma: o que entra em cada lavagem e quantas reconstruções. No fim de cada ciclo, o app olha o que você fez e como o fio respondeu.</p>
        <div className="fase-cards">
          {ORDEM_FASES.map((x) => (
            <Cartao key={x} className={`fase-card fase--${x} ${x === s.fase ? 'atual' : ''}`}>
              <span className="fase-card__n">Fase {FASES[x].numero}{x === s.fase ? ' · você está aqui' : ''}</span>
              <strong>{FASES[x].nome}</strong>
              <span className="suave">{FASES[x].resumo}</span>
              <span className="fraco">Sinais de que funcionou: {FASES[x].sinais.join(' ')}</span>
            </Cartao>
          ))}
        </div>
        <p className="fraco">Química nos últimos 30 dias ou um teste da mecha com fio fragilizado levam de volta ao Resgate. São orientações de cuidado em casa: queda forte, coceira ou feridas pedem um dermatologista.</p>
      </div>
    </>
  )
}
