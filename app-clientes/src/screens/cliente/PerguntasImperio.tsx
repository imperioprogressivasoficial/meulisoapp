/**
 * Clientes da Império Progressivas (link ou QR Code da unidade): boas-vindas com os 60 dias e as perguntas
 * do pós-atendimento, uma por tela, no mesmo jeito das perguntas do perfil de cabelo.
 */
import { useState } from 'react'
import { motion } from 'motion/react'
import { Check, ExternalLink, Star } from 'lucide-react'
import { Botao, BotaoLink, SimboloMeuLiso } from '../../ds/componentes'
import { Foto } from '../../ds/extras'
import {
  CASA, DIAS_IMPERIO, KIT_POS, LOJA, PROCEDIMENTOS, PRODUTOS, QUANDO, RESULTADO, TRATAMENTO, UNIDADES,
  aplicarProgressiva, dataDaProgressiva, linkComprar, produtoPorId, type IdImperio, type ProdutoImperio,
} from '../../data/imperio'
import { hojeISO } from '../../lib/regras'
import type { RespostasOnboarding } from '../../types'
import { Escolha, Pergunta } from './PerguntasCabelo'
import './imperio.css'

/* ---------- boas-vindas de quem chega pelo link ---------- */
export function BoasVindasImperio({ unidade, onComecar, onTenhoConta }: { unidade?: string; onComecar: () => void; onTenhoConta: () => void }) {
  const nome = UNIDADES.find((u) => u.id === unidade)?.nome
  return (
    <div className="imp-boas">
      <motion.div className="imp-boas__foto" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}>
        <Foto chave="espelho" prioridade />
        <motion.div className="imp-boas__selo" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}>
          <span>Presente da Império</span>
          <strong>{DIAS_IMPERIO} dias grátis</strong>
        </motion.div>
      </motion.div>
      <motion.div className="imp-boas__texto" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }}>
        <SimboloMeuLiso altura={34} />
        <p className="imp-boas__sobre">Cliente Império Progressivas{nome ? ` · ${nome}` : ''}</p>
        <h1>Seu liso merece continuar lindo em casa</h1>
        <p>O Meu Liso acompanha o seu pós-progressiva: dicas de cada fase, rotina com os seus produtos e lembretes no celular. {DIAS_IMPERIO} dias completos, sem cartão.</p>
      </motion.div>
      <div className="ob-rodape">
        <Botao onClick={onComecar}>Começar</Botao>
        <Botao variante="texto" onClick={onTenhoConta}>Já tenho conta</Botao>
      </div>
    </div>
  )
}

/* ---------- foto de produto (seleção e vitrine) ---------- */
export function ProdutoTile({ p, selecionado, onClick }: { p: ProdutoImperio; selecionado?: boolean; onClick?: () => void }) {
  const corpo = (
    <>
      <span className="imp-prod__foto"><img src={p.foto} alt="" loading="lazy" width={280} height={280} /></span>
      <span className="imp-prod__nome"><small>{p.linha}</small>{p.nome}</span>
      {onClick && <span className="imp-prod__marca" aria-hidden>{selecionado && <Check size={14} strokeWidth={3} />}</span>}
    </>
  )
  return onClick
    ? <button type="button" className={`imp-prod${selecionado ? ' imp-prod--sel' : ''}`} aria-pressed={selecionado} onClick={onClick}>{corpo}</button>
    : <div className="imp-prod">{corpo}</div>
}

/** Indicação dos produtos de manutenção, com fotos e o canal oficial de compra. */
export function IndicacaoProdutos({ ids, nome, aoQuerer }: { ids: string[]; nome?: string; aoQuerer?: () => void }) {
  const lista = ids.map(produtoPorId).filter((p): p is ProdutoImperio => !!p)
  return (
    <div className="imp-indica">
      <div className="imp-indica__grade">
        {lista.map((p) => (
          <div key={p.id} className="imp-indica__item">
            <ProdutoTile p={p} />
            <p>{p.resumo}</p>
          </div>
        ))}
      </div>
      <BotaoLink className="imp-indica__comprar" href={linkComprar(ids, nome)} target="_blank" rel="noreferrer" onClick={aoQuerer}>
        Quero esses produtos
      </BotaoLink>
      <a className="imp-indica__site" href={LOJA.site} target="_blank" rel="noreferrer">Ver na loja Império Professional <ExternalLink size={14} aria-hidden /></a>
    </div>
  )
}

const alternar = (lista: string[] | undefined, v: string) => ((lista ?? []).includes(v) ? (lista ?? []).filter((x) => x !== v) : [...(lista ?? []), v])

export function CorpoImperio({ id, r, mudar, avancar }: { id: IdImperio; r: RespostasOnboarding; mudar: (p: Partial<RespostasOnboarding>) => void; avancar: () => void }) {
  const i = r.imperio ?? {}
  const pos = r.pos ?? {}
  const mudarI = (p: Partial<NonNullable<RespostasOnboarding['imperio']>>) => mudar({ imperio: { ...i, ...p } })
  const escolherI = (p: Partial<NonNullable<RespostasOnboarding['imperio']>>) => { mudarI(p); setTimeout(avancar, 260) }
  const [comentando, setComentando] = useState(!!i.comentario)

  switch (id) {
    case 'imp-unidade':
      return (
        <>
          <Pergunta titulo="Em qual unidade você foi atendida?" texto="Assim a equipe da sua unidade recebe o seu retorno." />
          <div className="ob-lista" role="radiogroup" aria-label="Unidade">
            {UNIDADES.map((u) => <Escolha key={u.id} rotulo={u.nome} detalhe={u.detalhe} selecionada={i.unidade === u.id} onClick={() => escolherI({ unidade: u.id })} />)}
          </div>
        </>
      )
    case 'imp-quando':
      return (
        <>
          <Pergunta titulo="Quando você fez a sua progressiva?" texto="É a partir desse dia que o app conta as fases do seu pós-progressiva." />
          <div className="ob-lista" role="radiogroup" aria-label="Quando foi a progressiva">
            {QUANDO.map((q) => {
              const data = dataDaProgressiva(q.id, hojeISO())
              return (
                <Escolha key={q.id} rotulo={q.rotulo} selecionada={pos.dataProgressiva === data}
                  onClick={() => { mudar({ pos: { ...pos, dataProgressiva: data }, ...aplicarProgressiva(r, data, hojeISO()) }); setTimeout(avancar, 260) }} />
              )
            })}
          </div>
        </>
      )
    case 'imp-procedimento':
      return (
        <>
          <Pergunta titulo="Qual procedimento você fez?" />
          <div className="ob-lista" role="radiogroup" aria-label="Procedimento">
            {PROCEDIMENTOS.map((p) => <Escolha key={p.id} rotulo={p.rotulo} detalhe={p.detalhe} selecionada={i.procedimento === p.id} onClick={() => escolherI({ procedimento: p.id })} />)}
          </div>
        </>
      )
    case 'imp-tratamento':
      return (
        <>
          <Pergunta titulo="Você fez algum tratamento junto?" texto="Hidratação, reconstrução ou outro cuidado no mesmo dia." />
          <div className="ob-lista" role="radiogroup" aria-label="Tratamento junto">
            {TRATAMENTO.map((t) => <Escolha key={t.id} rotulo={t.rotulo} selecionada={i.tratamento === t.id} onClick={() => escolherI({ tratamento: t.id })} />)}
          </div>
        </>
      )
    case 'imp-atendimento':
      return (
        <>
          <Pergunta titulo="Como foi o seu atendimento?" texto="Toque nas estrelas. Sua resposta vai direto para a equipe." />
          <div className="imp-estrelas" role="radiogroup" aria-label="Nota do atendimento">
            {[1, 2, 3, 4, 5].map((n) => (
              <motion.button key={n} type="button" role="radio" aria-checked={i.atendimento === n} aria-label={`${n} de 5`} whileTap={{ scale: 0.86 }}
                className={`imp-estrela${(i.atendimento ?? 0) >= n ? ' imp-estrela--on' : ''}`} onClick={() => mudarI({ atendimento: n })}>
                <Star size={38} strokeWidth={1.6} />
              </motion.button>
            ))}
          </div>
          {i.atendimento !== undefined && (
            <p className="imp-estrelas__rotulo">{['', 'Poxa, sentimos muito', 'Dá para melhorar', 'Foi bom', 'Muito bom', 'Perfeito!'][i.atendimento]}</p>
          )}
          {comentando ? (
            <textarea className="imp-comentario" rows={3} maxLength={400} placeholder="Quer contar mais? (opcional)" value={i.comentario ?? ''} onChange={(e) => mudarI({ comentario: e.target.value })} aria-label="Comentário sobre o atendimento" />
          ) : i.atendimento !== undefined && (
            <button type="button" className="imp-link" onClick={() => setComentando(true)}>Quero deixar um comentário</button>
          )}
          <div className="ob-rodape"><Botao onClick={avancar} disabled={i.atendimento === undefined}>Continuar</Botao></div>
        </>
      )
    case 'imp-resultado':
      return (
        <>
          <Pergunta titulo="E o resultado da sua progressiva?" />
          <div className="ob-lista" role="radiogroup" aria-label="Resultado">
            {RESULTADO.map((o) => (
              <Escolha key={o.id} rotulo={o.rotulo} detalhe={o.detalhe} selecionada={i.resultado === o.id}
                onClick={() => (o.id === 'esperava-mais' ? mudarI({ resultado: o.id }) : escolherI({ resultado: o.id }))} />
            ))}
          </div>
          {i.resultado === 'esperava-mais' && (
            <>
              <p className="imp-nota">Obrigada por contar. A sua unidade vai receber o seu retorno. Se quiser, fale com a equipe da unidade: eles podem avaliar o seu cabelo e te orientar.</p>
              <div className="ob-rodape"><Botao onClick={avancar}>Continuar</Botao></div>
            </>
          )}
        </>
      )
    case 'imp-comprou':
      return (
        <>
          <Pergunta titulo="Você levou os produtos de manutenção?" texto="Os produtos certos em casa fazem o liso durar mais." />
          <div className="ob-lista" role="radiogroup" aria-label="Comprou os produtos">
            <Escolha rotulo="Sim, levei" selecionada={i.comprou === true} onClick={() => escolherI({ comprou: true })} />
            <Escolha rotulo="Não levei" selecionada={i.comprou === false} onClick={() => escolherI({ comprou: false })} />
          </div>
        </>
      )
    case 'imp-produtos':
      return (
        <>
          <Pergunta titulo="Quais você levou?" texto="Toque nos que você tem. O app monta a rotina com eles." />
          <div className="imp-grade">
            {PRODUTOS.map((p) => <ProdutoTile key={p.id} p={p} selecionado={(pos.produtos ?? []).includes(p.id)} onClick={() => mudar({ pos: { ...pos, produtos: alternar(pos.produtos, p.id) } })} />)}
          </div>
          <div className="ob-rodape"><Botao onClick={avancar}>{pos.produtos?.length ? 'Continuar' : 'Não lembro, continuar'}</Botao></div>
        </>
      )
    case 'imp-indicacao':
      return (
        <>
          <Pergunta titulo="Para o seu liso durar mais" texto="A linha Equilíbrio Imperial foi feita para depois da química. É o que a Império indica para manter o resultado em casa." />
          <IndicacaoProdutos ids={KIT_POS} nome={r.apelido?.trim() || undefined} aoQuerer={() => mudarI({ querComprar: true })} />
          <div className="ob-rodape"><Botao variante="texto" onClick={avancar}>Agora não, continuar</Botao></div>
        </>
      )
    case 'imp-casa':
      return (
        <>
          <Pergunta titulo="O que você tem em casa?" texto="Marque tudo o que você usa hoje, de qualquer marca. A rotina do pós-progressiva aproveita o que você já tem." />
          <div className="ob-chips" aria-label="Produtos que você tem">
            {CASA.map((c) => {
              const sel = (pos.casa ?? []).includes(c.id)
              return (
                <button key={c.id} type="button" aria-pressed={sel} className={`ob-chip${sel ? ' ob-chip--sel' : ''}`}
                  onClick={() => mudar({ pos: { ...pos, casa: c.id === 'nada' ? (sel ? [] : ['nada']) : alternar((pos.casa ?? []).filter((x) => x !== 'nada'), c.id) } })}>
                  {c.rotulo}
                </button>
              )
            })}
          </div>
          <div className="ob-rodape"><Botao onClick={avancar} disabled={!pos.casa?.length}>Continuar</Botao></div>
        </>
      )
  }
}
