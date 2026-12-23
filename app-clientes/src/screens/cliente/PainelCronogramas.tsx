import { useEffect, useState } from 'react'
import { Cartao } from '../../ds/componentes'
import { Alerta } from '../../ds/extras'
import { cronogramasDaEquipe, mensagemErro, type PainelCronogramas as Dados } from '../../data/nuvem'
import { FASES, ORDEM_FASES } from '../../data/metodo'
import { formatarData } from '../../lib/regras'
import { GraficoPartes } from './Grafico'

/** Fases do cabelo no painel: fases das clientes, quem segue em dia e quem parou o cronograma. */
export function PainelCronogramas() {
  const [d, setD] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  useEffect(() => { cronogramasDaEquipe().then(setD, (e) => setErro(mensagemErro(e))) }, [])
  if (erro) return <Alerta tom="aviso">{erro}</Alerta>
  if (!d) return null
  return (
    <>
      <h2 className="num-secao">Cronogramas e fases do fio</h2>
      <div className="num-grade">
        <Cartao className="num-bloco"><span className="num-valor">{d.total}</span><span className="num-rotulo">com cronograma</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{d.emDia}</span><span className="num-rotulo">em dia</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{d.totalParados}</span><span className="num-rotulo">pararam o cronograma</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{d.avancaram}</span><span className="num-rotulo">subiram de fase</span></Cartao>
      </div>
      <div className="num-graficos">
        <GraficoPartes titulo="Em que fase estão" itens={ORDEM_FASES.map((f) => ({ rotulo: `${FASES[f].numero}. ${FASES[f].nome}`, valor: d.fases[f] }))} nota={`${d.ciclosFechados} ciclos de 4 semanas já fechados.`} />
        <Cartao className="graf">
          <strong>Quem parou o cronograma</strong>
          {d.parados.length === 0 ? <p className="suave">Ninguém parado agora.</p> : (
            <ul className="num-parados">
              {d.parados.map((p) => (
                <li key={p.email}>
                  <span><strong>{p.nome || p.email}</strong><small>{p.email}</small></span>
                  <span className="num-parados__info"><small>{FASES[p.fase].nome} · ciclo {p.ciclo}</small><small>{p.perdidas} etapas sem fazer desde {formatarData(p.desde, { day: '2-digit', month: 'short' })}</small></span>
                </li>
              ))}
            </ul>
          )}
          <small className="fraco">Parou = as 2 últimas etapas que já passaram ficaram sem marcar. O app avisa a cliente (no máximo a cada 5 dias) e reorganiza o ciclo quando ela abre.</small>
        </Cartao>
      </div>
    </>
  )
}
