import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Cliente } from '../../types'
import { Botao, Cabecalho, Cartao } from '../../ds/componentes'
import { festejar } from '../../ds/confete'
import { ETAPA, alternarFeito, cicloDoAno, sessoesDoAno, useCronograma, type SessaoNoCalendario } from '../../data/cronograma'
import { useDiario } from '../../data/diario'
import { FASES } from '../../data/metodo'
import { formatarData, hojeISO, parseData, somarDias } from '../../lib/regras'
import { navegar, voltar } from '../../lib/rotas'
import './calendario.css'

const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const mesDe = (iso: string) => iso.slice(0, 7)
const somarMes = (mes: string, n: number) => { const [a, m] = mes.split('-').map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
const nomeMes = (mes: string) => { const t = parseData(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1) }

/** Calendário do cabelo, no estilo dos apps de ciclo: o mês com cada etapa marcada e o ano do fio em ciclos. */
export function Calendario({ cliente }: { cliente: Cliente }) {
  const salvo = useCronograma(cliente.id)
  const registros = useDiario(cliente.id)
  const hoje = hojeISO()
  const [aba, setAba] = useState<'mes' | 'ano'>('mes')
  const [mes, setMes] = useState(mesDe(hoje))
  const [dia, setDia] = useState(hoje)
  const p = salvo.perfil
  const sessoes = useMemo(() => (p ? sessoesDoAno(cliente, p, salvo.feitos) : []), [p, salvo.feitos, cliente])
  const porDia = useMemo(() => new Map(sessoes.map((s) => [s.data, s])), [sessoes])
  const diario = useMemo(() => new Map(registros.map((r) => [r.data, r])), [registros])

  if (!p)
    return (
      <>
        <Cabecalho titulo="Calendário do cabelo" onVoltar={() => voltar('/inicio')} />
        <div className="tela"><Cartao><p>Monte o seu cronograma para ver o calendário do ano.</p><Botao onClick={() => navegar('/cuidados')}>Montar meu cronograma</Botao></Cartao></div>
      </>
    )

  // grade do mês começando na segunda
  const primeiro = `${mes}-01`
  const desloc = (parseData(primeiro).getDay() + 6) % 7
  const inicioGrade = somarDias(primeiro, -desloc)
  const celulas = Array.from({ length: 42 }, (_, i) => somarDias(inicioGrade, i)).filter((d, i) => i < 35 || mesDe(d) === mes)
  const sel = porDia.get(dia), regSel = diario.get(dia)
  const ciclos = cicloDoAno(cliente, p, salvo.feitos)

  return (
    <>
      <Cabecalho titulo="Calendário do cabelo" onVoltar={() => voltar('/inicio')} />
      <div className="tela cal">
        <div className="cal-abas" role="tablist">
          <button role="tab" aria-selected={aba === 'mes'} onClick={() => setAba('mes')}>Mês</button>
          <button role="tab" aria-selected={aba === 'ano'} onClick={() => setAba('ano')}>Ano do fio</button>
        </div>

        {aba === 'mes' && (
          <>
            <Cartao className="cal-mes">
              <div className="cal-mes__topo">
                <button className="ds-icone-botao" onClick={() => setMes(somarMes(mes, -1))} aria-label="Mês anterior"><ChevronLeft size={20} /></button>
                <strong>{nomeMes(mes)}</strong>
                <button className="ds-icone-botao" onClick={() => setMes(somarMes(mes, 1))} aria-label="Próximo mês"><ChevronRight size={20} /></button>
              </div>
              <div className="cal-grade" role="grid" aria-label={nomeMes(mes)}>
                {SEMANA.map((s, i) => <span key={i} className="cal-grade__sem" aria-hidden>{s}</span>)}
                <AnimatePresence mode="popLayout" initial={false}>
                  {celulas.map((d) => {
                    const s = porDia.get(d)
                    const fora = mesDe(d) !== mes
                    const perdida = s && !s.feita && d < hoje && !s.prevista
                    return (
                      <motion.button key={d} layout className={['cal-dia', fora && 'cal-dia--fora', d === hoje && 'cal-dia--hoje', d === dia && 'cal-dia--sel', s && `tem--${s.etapa}`, s?.feita && 'cal-dia--feita', perdida && 'cal-dia--perdida', s?.prevista && 'cal-dia--prevista'].filter(Boolean).join(' ')}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
                        onClick={() => setDia(d)} aria-label={`${formatarData(d, { day: '2-digit', month: 'long' })}${s ? `: ${ETAPA[s.etapa].nome}${s.feita ? ', feita' : perdida ? ', não feita' : ''}` : ''}`}>
                        <span className="cal-dia__n">{s?.feita ? <Check size={14} strokeWidth={3} /> : parseData(d).getDate()}</span>
                        {diario.has(d) && <i className="cal-dia__diario" aria-hidden />}
                      </motion.button>
                    )
                  })}
                </AnimatePresence>
              </div>
              <div className="cal-legenda">
                {(['H', 'N', 'R'] as const).map((e) => <span key={e}><i className={`cal-ponto tem--${e}`} />{ETAPA[e].nome}</span>)}
                <span><i className="cal-ponto cal-ponto--feita" />Feita</span>
                <span><i className="cal-ponto cal-ponto--diario" />Diário</span>
              </div>
            </Cartao>

            <motion.div key={dia} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              <DiaEscolhido cliente={cliente} dia={dia} hoje={hoje} s={sel} reg={regSel} />
            </motion.div>
          </>
        )}

        {aba === 'ano' && (
          <>
            <p className="suave">O ano do fio tem 13 ciclos de 4 semanas. A cada ciclo, o app olha o que você fez e como o fio respondeu, e decide a fase do próximo.</p>
            <div className="cal-ano">
              {ciclos.map((c) => (
                <div key={c.numero} className={`cal-ciclo cal-ciclo--${c.tipo} fase--${c.fase}`}>
                  <span className="cal-ciclo__n">Ciclo {c.numero}</span>
                  <strong>{FASES[c.fase].nome}</strong>
                  <span className="cal-ciclo__datas">{formatarData(c.inicio, { day: '2-digit', month: 'short' })} a {formatarData(c.fim, { day: '2-digit', month: 'short' })}</span>
                  {c.tipo !== 'previsto' && c.total ? (
                    <>
                      <span className="cal-ciclo__barra"><span style={{ width: `${Math.round(((c.feitas ?? 0) / c.total) * 100)}%` }} /></span>
                      <span className="cal-ciclo__info">{c.tipo === 'atual' ? 'Agora · ' : ''}{c.feitas} de {c.total} feitas{c.motivo === 'reorganizado' ? ' · reorganizado' : ''}</span>
                    </>
                  ) : <span className="cal-ciclo__info">Previsto</span>}
                </div>
              ))}
            </div>
            <Botao variante="contorno" onClick={() => navegar('/fase')}>Entender as fases do fio</Botao>
          </>
        )}
      </div>
    </>
  )
}

function DiaEscolhido({ cliente, dia, hoje, s, reg }: { cliente: Cliente; dia: string; hoje: string; s?: SessaoNoCalendario; reg?: { frizz: number; brilho: number; maciez: number } }) {
  return (
    <Cartao className="cal-detalhe">
      <span className="suave">{dia === hoje ? 'Hoje' : formatarData(dia, { weekday: 'long', day: '2-digit', month: 'long' })}</span>
      {s ? (
        <>
          <strong className="cal-detalhe__titulo"><i className={`cal-ponto tem--${s.etapa}`} />{ETAPA[s.etapa].nome}</strong>
          <span className="suave">Ciclo {s.ciclo} · fase {FASES[s.fase].nome} · {ETAPA[s.etapa].tempo} de pausa</span>
          {s.prevista ? <span className="fraco">Dia previsto: o ciclo é confirmado quando o anterior termina.</span>
            : s.feita ? <span className="cal-detalhe__ok"><Check size={16} /> Feita</span>
            : dia < hoje ? <span className="fraco">Não foi marcada como feita.</span> : null}
          <div className="cal-detalhe__botoes">
            {!s.prevista && dia <= hoje && <Botao variante={s.feita ? 'contorno' : 'ouro'} bloco={false} tamanho="sm" onClick={() => { alternarFeito(cliente.id, dia); if (!s.feita) festejar({ forte: false }) }}>{s.feita ? 'Desmarcar' : 'Marcar como feita'}</Botao>}
            <Botao variante="texto" bloco={false} tamanho="sm" onClick={() => navegar(`/cuidados/${s.etapa}`)}>Passo a passo</Botao>
          </div>
        </>
      ) : <strong className="cal-detalhe__titulo">Dia de descanso do cabelo</strong>}
      {reg ? <span className="suave">Diário: frizz {reg.frizz} · brilho {reg.brilho} · maciez {reg.maciez}</span>
        : dia <= hoje && <button className="ds-link" onClick={() => navegar('/diario')}>{dia === hoje ? 'Registrar o diário de hoje' : 'Sem registro no diário'}</button>}
    </Cartao>
  )
}
