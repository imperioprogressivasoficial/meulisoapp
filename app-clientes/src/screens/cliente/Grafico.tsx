import { useId, useState } from 'react'

/** Uma série por dia (barras ou linha), com dica ao passar o dedo/mouse e tabela para leitores de tela. */
export function GraficoDias({ titulo, dados, tipo = 'barras', formato = (n: number) => n.toLocaleString('pt-BR') }: {
  titulo: string; dados: { dia: string; valor: number }[]; tipo?: 'barras' | 'linha'; formato?: (n: number) => string
}) {
  const [foco, setFoco] = useState<number | null>(null)
  const [tabela, setTabela] = useState(false)
  const id = useId()
  const L = 640, A = 180, ME = 34, MB = 22, MT = 10
  const max = Math.max(1, ...dados.map((d) => d.valor))
  const passo = max <= 4 ? 1 : Math.ceil(max / 4)
  const topo = Math.ceil(max / passo) * passo
  const linhasGrade = Array.from({ length: topo / passo + 1 }, (_, i) => i * passo)
  const larg = (L - ME) / dados.length
  const x = (i: number) => ME + i * larg + larg / 2
  const y = (v: number) => MT + (A - MT - MB) * (1 - v / topo)
  const total = dados.reduce((a, d) => a + d.valor, 0)
  const curto = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
  const cada = Math.ceil(dados.length / 7)
  const f = foco !== null ? dados[foco] : null
  return (
    <figure className="graf">
      <figcaption className="graf__topo">
        <span className="graf__titulo">{titulo}</span>
        <span className="graf__total">{formato(total)} no período</span>
        <button className="graf__alternar" onClick={() => setTabela(!tabela)} aria-expanded={tabela} aria-controls={id}>{tabela ? 'Ver gráfico' : 'Ver tabela'}</button>
      </figcaption>
      {tabela ? (
        <div className="graf__tabela" id={id}>
          <table><thead><tr><th>Dia</th><th>{titulo}</th></tr></thead>
            <tbody>{[...dados].reverse().map((d) => <tr key={d.dia}><td>{curto(d.dia)}</td><td>{formato(d.valor)}</td></tr>)}</tbody></table>
        </div>
      ) : (
        <div className="graf__area" id={id}>
          <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${titulo}: ${formato(total)} em ${dados.length} dias`} onMouseLeave={() => setFoco(null)}>
            {linhasGrade.map((v) => (
              <g key={v}>
                <line x1={ME} x2={L} y1={y(v)} y2={y(v)} className={v === 0 ? 'graf__base' : 'graf__grade'} />
                <text x={ME - 8} y={y(v) + 4} textAnchor="end" className="graf__eixo">{v}</text>
              </g>
            ))}
            {dados.map((d, i) => i % cada === (dados.length - 1) % cada && <text key={d.dia} x={x(i)} y={A - 4} textAnchor="middle" className="graf__eixo">{curto(d.dia)}</text>)}
            {tipo === 'barras' && dados.map((d, i) => {
              const w = Math.max(2, Math.min(18, larg - 2)), h = y(0) - y(d.valor)
              return d.valor > 0 && <path key={d.dia} className={`graf__barra${foco === i ? ' ativa' : ''}`} d={`M${x(i) - w / 2},${y(0)} v${-(h - Math.min(4, h))} q0,${-Math.min(4, h)} ${Math.min(4, w / 2)},${-Math.min(4, h)} h${w - 2 * Math.min(4, w / 2)} q${Math.min(4, w / 2)},0 ${Math.min(4, w / 2)},${Math.min(4, h)} v${h - Math.min(4, h)} z`} />
            })}
            {tipo === 'linha' && (
              <>
                <path className="graf__preenchimento" d={`M${x(0)},${y(0)} ${dados.map((d, i) => `L${x(i)},${y(d.valor)}`).join(' ')} L${x(dados.length - 1)},${y(0)} Z`} />
                <path className="graf__linha" d={dados.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.valor)}`).join(' ')} />
                {foco !== null && <line className="graf__mira" x1={x(foco)} x2={x(foco)} y1={MT} y2={y(0)} />}
                {foco !== null && <circle className="graf__ponto" cx={x(foco)} cy={y(dados[foco].valor)} r={5} />}
              </>
            )}
            {dados.map((d, i) => <rect key={d.dia} x={ME + i * larg} y={0} width={larg} height={A - MB} fill="transparent" onMouseEnter={() => setFoco(i)} onTouchStart={() => setFoco(i)} />)}
          </svg>
          {f && foco !== null && (
            <div className="graf__dica" style={{ left: `${(x(foco) / L) * 100}%` }} role="status">
              <span>{curto(f.dia)}</span><strong>{formato(f.valor)}</strong>
            </div>
          )}
        </div>
      )}
    </figure>
  )
}

/** Barras deitadas para partes de um todo (ex.: tipos de cabelo). Rótulo e número sempre escritos. */
export function GraficoPartes({ titulo, itens, nota }: { titulo: string; itens: { rotulo: string; valor: number }[]; nota?: string }) {
  const lista = itens.filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor)
  const max = Math.max(1, ...lista.map((i) => i.valor))
  const total = lista.reduce((a, i) => a + i.valor, 0)
  return (
    <figure className="graf">
      <figcaption className="graf__topo"><span className="graf__titulo">{titulo}</span></figcaption>
      {!lista.length && <p className="suave">Ainda sem respostas.</p>}
      <ul className="graf__partes">
        {lista.map((i) => (
          <li key={i.rotulo}>
            <span className="graf__rotulo">{i.rotulo}</span>
            <span className="graf__trilho"><span style={{ width: `${(i.valor / max) * 100}%` }} /></span>
            <span className="graf__num">{i.valor} <small>{Math.round((i.valor / total) * 100)}%</small></span>
          </li>
        ))}
      </ul>
      {nota && <p className="fraco">{nota}</p>}
    </figure>
  )
}
