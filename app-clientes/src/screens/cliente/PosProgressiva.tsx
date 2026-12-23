/**
 * Pós-progressiva: em que fase ela está (dia 0 = dia da progressiva, retoque por volta dos 90 dias),
 * dicas da fase, rotina de manutenção com os produtos que ela tem, como usar cada produto Império
 * e, se faltar algo do kit pós-química, a indicação com o canal oficial de compra.
 * Serve para qualquer cliente que fez progressiva, não só para quem veio pelo link da Império.
 */
import { useState } from 'react'
import { motion } from 'motion/react'
import { Droplet, ShieldCheck, Sparkles, Wand2, type LucideIcon } from 'lucide-react'
import { Botao, Cabecalho, TituloSecao } from '../../ds/componentes'
import { toast } from '../../ds/extras'
import { atualizarOnboarding } from '../../data/acoes'
import {
  CASA, DIAS_RETORNO, FASES_POS, PRODUTOS, QUANDO, aplicarProgressiva, dataDaProgressiva, faltandoNoKit, seusProdutos, situacaoPos,
  type ProdutoImperio,
} from '../../data/imperio'
import { formatarData, hojeISO } from '../../lib/regras'
import { voltar } from '../../lib/rotas'
import type { Cliente, RespostasOnboarding, RespostasPos } from '../../types'
import { Escolha, Pergunta } from './PerguntasCabelo'
import { IndicacaoProdutos, ProdutoTile } from './PerguntasImperio'
import './imperio.css'

const rotuloCasa = (id: string) => CASA.find((c) => c.id === id)?.rotulo ?? id
const alternar = (lista: string[] | undefined, v: string) => ((lista ?? []).includes(v) ? (lista ?? []).filter((x) => x !== v) : [...(lista ?? []), v])

interface Passo { titulo: string; quando: string; produto?: ProdutoImperio; texto: string; icone: LucideIcon }
/** A rotina usa o produto Império que ela tem; se não tiver, o que tem em casa; se não, o tipo que falta. */
function montarRotina(pos: RespostasPos): Passo[] {
  const { imperio, casa } = seusProdutos(pos)
  const imp = (tipos: string[]) => imperio.find((p) => tipos.includes(p.tipo))
  const tem = (tipos: string[]) => casa.some((c) => tipos.includes(c))
  const nome = (p?: ProdutoImperio) => (p ? `${p.linha} ${p.nome}` : '')
  const shampoo = imp(['shampoo'])
  const mascara = imp(['mascara-hidratacao']) ?? imp(['mascara-nutricao'])
  const leave = imp(['leave-in']) ?? imp(['protetor'])
  const oleo = imp(['oleo'])
  return [
    { titulo: 'Lavar', icone: Droplet, quando: 'Em toda lavagem', produto: shampoo,
      texto: shampoo ? nome(shampoo) : tem(['shampoo']) ? 'O seu shampoo. Se puder, prefira um suave ou pós-química.' : 'Um shampoo suave ou pós-química. Evite antirresíduo.' },
    { titulo: 'Tratar', icone: Wand2, quando: '1 vez por semana', produto: mascara,
      texto: mascara ? nome(mascara) : tem(['mascara-hidratacao', 'mascara-nutricao']) ? 'A sua máscara, do comprimento às pontas.' : tem(['condicionador']) ? 'O seu condicionador por enquanto. Uma máscara de hidratação faz diferença.' : 'Uma máscara de hidratação, do comprimento às pontas.' },
    { titulo: 'Proteger', icone: ShieldCheck, quando: 'Antes de secar ou passar a prancha', produto: leave,
      texto: leave ? nome(leave) : tem(['leave-in', 'protetor']) ? 'O seu leave-in ou protetor térmico.' : 'Um leave-in com proteção térmica.' },
    { titulo: 'Finalizar', icone: Sparkles, quando: 'Nas pontas, quando quiser', produto: oleo,
      texto: oleo ? nome(oleo) : tem(['oleo']) ? 'O seu óleo ou sérum, pouca quantidade.' : 'Algumas gotas de óleo ou sérum nas pontas.' },
  ]
}

export function PosProgressiva({ cliente }: { cliente: Cliente }) {
  const r: RespostasOnboarding = cliente.onboarding ?? { objetivos: [], ultimaProgressiva: '', tipoCabelo: '' }
  const pos = r.pos ?? {}
  const sit = situacaoPos(pos, hojeISO())
  const [mudandoData, setMudandoData] = useState(false)
  const [editando, setEditando] = useState(false)
  const [rascunho, setRascunho] = useState<RespostasPos>(pos)
  const [salvando, setSalvando] = useState(false)

  const salvar = async (novo: RespostasPos, extra: Partial<RespostasOnboarding> = {}) => {
    setSalvando(true)
    const ok = await atualizarOnboarding(cliente.id, { pos: novo, ...extra })
    setSalvando(false)
    return ok
  }

  const escolherData = async (quando: string) => {
    const data = dataDaProgressiva(quando, hojeISO())
    if (await salvar({ ...pos, dataProgressiva: data }, aplicarProgressiva(r, data, hojeISO()))) { setMudandoData(false); toast('Pronto: o app acompanha o seu pós-progressiva a partir dessa data.') }
  }

  // ainda sem data: pergunta quando foi
  if (!sit || mudandoData)
    return (
      <>
        <Cabecalho titulo="Pós-progressiva" onVoltar={() => (mudandoData ? setMudandoData(false) : voltar('/inicio'))} />
        <div className="tela pos">
          <Pergunta titulo="Quando foi a sua progressiva?" texto="O app conta as fases a partir desse dia e manda as dicas certas até o retoque." />
          <div className="ob-lista" role="radiogroup" aria-label="Quando foi a progressiva">
            {QUANDO.map((q) => <Escolha key={q.id} rotulo={q.rotulo} selecionada={false} desabilitada={salvando} onClick={() => void escolherData(q.id)} />)}
          </div>
          {!mudandoData && <p className="pos-aviso">Ainda não fez progressiva? As dicas do dia a dia ficam no Início e no seu cronograma.</p>}
        </div>
      </>
    )

  const rotina = montarRotina(pos)
  const { imperio, casa } = seusProdutos(pos)
  const falta = faltandoNoKit(pos)
  const progresso = Math.min(1, sit.dia / DIAS_RETORNO)

  return (
    <>
      <Cabecalho titulo="Pós-progressiva" onVoltar={() => voltar('/inicio')} />
      <div className="tela pos">
        <motion.section className="pos-hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="pos-hero__dia">{sit.dia === 0 ? 'Hoje é o dia da sua progressiva' : `Dia ${sit.dia} da sua progressiva`}</p>
          <h2>{sit.fase.titulo}</h2>
          <p>{sit.fase.resumo}</p>
          <div className="pos-barra" role="progressbar" aria-label="Até o retoque" aria-valuemin={0} aria-valuemax={DIAS_RETORNO} aria-valuenow={Math.min(sit.dia, DIAS_RETORNO)}>
            <motion.span initial={{ width: 0 }} animate={{ width: `${progresso * 100}%` }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
          </div>
          <div className="pos-barra__marcos"><span>Progressiva</span><span>{sit.faltam > 0 ? `Retoque ideal: ${formatarData(sit.retoque, { day: '2-digit', month: 'short' })}` : 'Hora do retoque'}</span></div>
        </motion.section>

        <section>
          <TituloSecao>Dicas desta fase</TituloSecao>
          <ul className="pos-dicas">
            {sit.fase.dicas.map((d) => <li key={d}><Sparkles size={18} aria-hidden />{d}</li>)}
          </ul>
        </section>

        <section>
          <TituloSecao>Sua rotina de manutenção</TituloSecao>
          <div className="pos-passos">
            {rotina.map((p) => (
              <div key={p.titulo} className="pos-passo">
                <span className="pos-passo__foto">{p.produto ? <img src={p.produto.foto} alt="" loading="lazy" /> : <p.icone size={26} strokeWidth={1.6} aria-hidden />}</span>
                <div><strong>{p.titulo} <small className="pos-passo__quando">· {p.quando}</small></strong><p>{p.texto}</p></div>
              </div>
            ))}
          </div>
        </section>

        {editando ? (
          <section className="pilha">
            <TituloSecao>Seus produtos</TituloSecao>
            <p className="pos-aviso">Toque nos produtos Império que você tem.</p>
            <div className="imp-grade">
              {PRODUTOS.map((p) => <ProdutoTile key={p.id} p={p} selecionado={(rascunho.produtos ?? []).includes(p.id)} onClick={() => setRascunho((x) => ({ ...x, produtos: alternar(x.produtos, p.id) }))} />)}
            </div>
            <p className="pos-aviso">E o que mais você tem em casa, de qualquer marca:</p>
            <div className="ob-chips">
              {CASA.filter((c) => c.id !== 'nada').map((c) => {
                const sel = (rascunho.casa ?? []).includes(c.id)
                return <button key={c.id} type="button" aria-pressed={sel} className={`ob-chip${sel ? ' ob-chip--sel' : ''}`} onClick={() => setRascunho((x) => ({ ...x, casa: alternar((x.casa ?? []).filter((y) => y !== 'nada'), c.id) }))}>{c.rotulo}</button>
              })}
            </div>
            <Botao disabled={salvando} onClick={async () => { if (await salvar(rascunho)) { setEditando(false); toast('Produtos atualizados. A rotina já usa eles.') } }}>{salvando ? 'Salvando…' : 'Salvar meus produtos'}</Botao>
            <Botao variante="texto" onClick={() => { setRascunho(pos); setEditando(false) }}>Cancelar</Botao>
          </section>
        ) : (
          <section>
            <TituloSecao acao="Atualizar" onAcao={() => { setRascunho(pos); setEditando(true) }}>Seus produtos</TituloSecao>
            {imperio.length > 0 && (
              <div className="pos-uso">
                {imperio.map((p) => (
                  <details key={p.id}>
                    <summary><img src={p.foto} alt="" loading="lazy" />{p.linha} {p.nome}</summary>
                    <p>{p.resumo}</p>
                    <p><strong>Como usar:</strong> {p.uso}</p>
                  </details>
                ))}
              </div>
            )}
            {casa.length > 0 && <div className="pos-casa" style={{ marginTop: imperio.length ? 12 : 0 }}>{casa.map((c) => <span key={c}>{rotuloCasa(c)}</span>)}</div>}
            {!imperio.length && !casa.length && <p className="pos-aviso">Conte o que você usa e a rotina passa a usar os seus produtos.</p>}
          </section>
        )}

        {falta.length > 0 && !editando && (
          <section>
            <TituloSecao>Para o seu liso durar mais</TituloSecao>
            <p className="pos-aviso" style={{ marginBottom: 12 }}>A linha Equilíbrio Imperial foi feita para depois da química.</p>
            <IndicacaoProdutos ids={falta} nome={r.apelido} />
          </section>
        )}

        <section className="pilha">
          <TituloSecao>As fases até o retoque</TituloSecao>
          <ul className="pos-dicas">
            {FASES_POS.map((f) => (
              <li key={f.id} style={f.id === sit.fase.id ? { outline: '2px solid var(--ml-dourado)' } : undefined}>
                <span><strong>{f.titulo}</strong> <small>({f.ate > 900 ? `a partir do dia ${f.de}` : `dias ${f.de} a ${f.ate}`})</small><br />{f.resumo}</span>
              </li>
            ))}
          </ul>
          <Botao variante="texto" onClick={() => setMudandoData(true)}>Fiz um retoque ou a data está errada</Botao>
          <p className="pos-aviso">Dicas gerais de cuidado. Siga sempre a orientação da profissional que fez a sua progressiva.</p>
        </section>
      </div>
    </>
  )
}
