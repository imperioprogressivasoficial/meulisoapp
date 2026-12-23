import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Cliente } from '../../types'
import { Botao, Cabecalho, Cartao } from '../../ds/componentes'
import { Segmento } from '../../ds/extras'
import { type Icone } from '../../ds/ilustras'
import { IlEtapaH, IlEtapaN, IlEtapaR } from '../../ds/iconesEtapa'
import type { Etapa } from '../../data/sequencia'
import { festejar } from '../../ds/confete'
import { ETAPA, alternarFeito, cicloDoAno, sessoesDoAno, useCronograma, type SessaoNoCalendario } from '../../data/cronograma'
import { useDiario } from '../../data/diario'
import { FASES, ORDEM_FASES, type Fase } from '../../data/metodo'
import { formatarData, hojeISO, parseData, somarDias } from '../../lib/regras'
import { navegar, voltar } from '../../lib/rotas'
import './calendario.css'

const SEMANA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const ICONE: Record<Etapa, Icone> = { H: IlEtapaH, N: IlEtapaN, R: IlEtapaR }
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
        <Segmento opcoes={[{ id: 'mes', rotulo: 'Mês' }, { id: 'ano', rotulo: 'Ano do cabelo' }]} valor={aba} onTrocar={setAba} />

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

        {aba === 'ano' && <Ano ciclos={ciclos} />}
      </div>
    </>
  )
}

function DiaEscolhido({ cliente, dia, hoje, s, reg }: { cliente: Cliente; dia: string; hoje: string; s?: SessaoNoCalendario; reg?: { frizz: number; brilho: number; maciez: number } }) {
  const I = s ? ICONE[s.etapa] : undefined
  return (
    <section className={`cal-dia-card ${s ? `cal-dia-card--${ETAPA[s.etapa].tom}` : ''}`}>
      <div className="cal-dia-card__topo">
        <div>
          <span className="cal-sobre">{dia === hoje ? 'Hoje' : formatarData(dia, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <strong className="cal-dia-card__titulo">{s ? ETAPA[s.etapa].nome : 'Dia de descanso'}</strong>
          <span className="suave">
            {s ? (s.prevista ? `Previsto · fase ${FASES[s.fase].nome}` : s.feita ? 'Feita' : dia < hoje ? 'Passou sem marcar' : `${ETAPA[s.etapa].tempo} de pausa`) : 'O cabelo descansa entre as lavagens.'}
          </span>
        </div>
        {I && <I size={64} />}
      </div>
      {s && !s.prevista && (
        <div className="cal-dia-card__botoes">
          {dia <= hoje && <Botao variante={s.feita ? 'contorno' : 'ouro'} bloco={false} tamanho="sm" icone={s.feita ? undefined : Check} onClick={() => { alternarFeito(cliente.id, dia); if (!s.feita) festejar({ forte: false }) }}>{s.feita ? 'Desmarcar' : 'Marcar como feita'}</Botao>}
          <Botao variante="texto" bloco={false} tamanho="sm" onClick={() => navegar(`/cuidados/${s.etapa}`)}>Como fazer</Botao>
        </div>
      )}
      {reg ? <span className="cal-dia-card__diario">Diário · frizz {reg.frizz} · brilho {reg.brilho} · maciez {reg.maciez}</span>
        : dia === hoje && <button className="cal-link" onClick={() => navegar('/diario')}>Registrar o diário de hoje</button>}
    </section>
  )
}

type CicloDoAno = ReturnType<typeof cicloDoAno>[number]
const COR_FASE: Record<Fase, string> = { resgate: 'var(--etapa-r)', fortalecimento: 'var(--etapa-n)', equilibrio: 'var(--etapa-h)' }

/** O ano do cabelo: 13 ciclos de 4 semanas num anel, como um ano de ciclos. */
function Ano({ ciclos }: { ciclos: CicloDoAno[] }) {
  const atual = ciclos.find((c) => c.tipo === 'atual')!
  const R = 92, C = 2 * Math.PI * R, n = ciclos.length, vao = 6
  const arco = C / n - vao
  return (
    <>
      <section className="cal-ano">
        <div className="cal-anel">
          <svg viewBox="0 0 220 220" aria-hidden>
            {ciclos.map((c, i) => (
              <motion.circle key={c.numero} cx="110" cy="110" r={R} fill="none" strokeWidth={c.tipo === 'atual' ? 18 : 12} strokeLinecap="butt"
                stroke={COR_FASE[c.fase]} opacity={c.tipo === 'previsto' ? 0.28 : 1}
                strokeDasharray={`${arco} ${C}`} transform={`rotate(${-90 + (360 / n) * i + (vao / C) * 180} 110 110)`}
                initial={{ strokeDashoffset: arco }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.5, delay: 0.04 * i, ease: 'easeOut' }} />
            ))}
          </svg>
          <div className="cal-anel__centro">
            <span className="cal-sobre">Ciclo {atual.numero} de {n}</span>
            <strong>{FASES[atual.fase].nome}</strong>
            <span className="suave">até {formatarData(atual.fim, { day: 'numeric', month: 'short' })}</span>
          </div>
        </div>
        <div className="cal-ano__legenda">
          {ORDEM_FASES.map((f) => <span key={f}><i style={{ background: COR_FASE[f] }} />{FASES[f].nome}</span>)}
        </div>
        <p className="suave cal-ano__texto">Cada ciclo tem 4 semanas. No fim de cada um, o app olha o que você fez e como o cabelo respondeu, e ajusta a fase do próximo.</p>
      </section>

      <section className="cal-lista">
        {ciclos.map((c) => (
          <div key={c.numero} className={`cal-linha cal-linha--${c.tipo}`}>
            <span className="cal-linha__n">{c.numero}</span>
            <span className="cal-linha__texto">
              <strong>{FASES[c.fase].nome}</strong>
              <small>{formatarData(c.inicio, { day: 'numeric', month: 'short' })} a {formatarData(c.fim, { day: 'numeric', month: 'short' })}{c.motivo === 'reorganizado' ? ' · recomeçado' : ''}</small>
            </span>
            {c.tipo === 'previsto' ? <small className="cal-linha__fim">Previsto</small>
              : <span className="cal-linha__fim"><Mini v={(c.feitas ?? 0) / Math.max(1, c.total ?? 1)} />{c.feitas}/{c.total}</span>}
          </div>
        ))}
      </section>
      <Botao variante="contorno" onClick={() => navegar('/fase')}>Ver a fase do meu cabelo</Botao>
    </>
  )
}

function Mini({ v }: { v: number }) {
  const r = 9, c = 2 * Math.PI * r
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r={r} fill="none" stroke="var(--ml-nude-medio, #E8DFD0)" strokeWidth="3" /><circle cx="12" cy="12" r={r} fill="none" stroke="var(--ml-dourado)" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} transform="rotate(-90 12 12)" /></svg>
}
