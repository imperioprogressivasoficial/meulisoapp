/**
 * Clientes da Império Progressivas (link ou QR Code da unidade): boas-vindas com os 60 dias e as perguntas
 * do pós-atendimento, uma por tela, no mesmo jeito das perguntas do perfil de cabelo.
 */
import { useEffect, useState } from 'react'
import { ehAppDaLoja } from '../../lib/assinatura'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { AlignJustify, ArrowUpDown, Check, CircleOff, MessageCircle, Droplet, Droplets, ExternalLink, Layers, Leaf, ShieldCheck, Sparkles, Star, Waves, Wind, type LucideIcon } from 'lucide-react'
import { Botao, BotaoLink, Campo, SimboloMeuLiso } from '../../ds/componentes'
import { Foto } from '../../ds/extras'
import { urlLocal, type ChaveFoto } from '../../data/fotos'
import {
  CASA, DIAS_IMPERIO, ESPERAVA, KITS, LOJA, PROCEDIMENTOS, RESULTADO, TRATAMENTO, UNIDADES,
  linkComprar, type IdImperio, type KitImperio,
} from '../../data/imperio'
import { primeiroNomeDe } from '../../data/perfilCabelo'
import type { RespostasOnboarding } from '../../types'
import { Escolha, Pergunta } from './PerguntasCabelo'
import './imperio.css'

/* ---------- boas-vindas de quem chega pelo link ---------- */
/** Espera a imagem carregar (ou falhar), para a tela seguinte já abrir pronta. */
const carregar = (src: string) => new Promise<void>((ok) => { const im = new Image(); im.onload = im.onerror = () => ok(); im.src = src })
const espera = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))

/**
 * "Começar" com um brilho que passa de tempos em tempos (é o botão para tocar).
 * Ao tocar, um contorno dourado corre em volta do botão enquanto a próxima tela carrega a imagem dela.
 */
function BotaoComecar({ onComecar }: { onComecar: () => void }) {
  const [carregando, setCarregando] = useState(false)
  const comecar = async () => {
    if (carregando) return
    setCarregando(true)
    const base = import.meta.env.BASE_URL
    await Promise.race([Promise.all([carregar(`${base}marca/simbolo.png`), espera(1800)]), espera(3000)])
    onComecar()
  }
  return (
    <button type="button" className={`imp-comecar${carregando ? ' imp-comecar--carregando' : ''}`} onClick={comecar} aria-busy={carregando}>
      <span className="imp-comecar__brilho" aria-hidden />
      <span className="imp-comecar__contorno" aria-hidden />
      <span className="imp-comecar__rotulo">{carregando ? <>Preparando <span className="imp-comecar__pontos" aria-hidden><i /><i /><i /></span></> : 'Começar'}</span>
    </button>
  )
}

/** As fotos da boas-vindas se revezam devagar, uma dissolvendo na outra. */
const FOTOS_BOAS_VINDAS: ChaveFoto[] = ['splash', 'retrato', 'emoFeliz']
function FotosRevezando() {
  const reduzido = useReducedMotion()
  const [i, setI] = useState(0)
  useEffect(() => {
    FOTOS_BOAS_VINDAS.forEach((k) => { const im = new Image(); im.src = urlLocal(k) })
    if (reduzido) return
    const t = setInterval(() => setI((x) => (x + 1) % FOTOS_BOAS_VINDAS.length), 4200)
    return () => clearInterval(t)
  }, [reduzido])
  return (
    <>
      <AnimatePresence initial={false}>
        <motion.div key={FOTOS_BOAS_VINDAS[i]} className="imp-boas__camada"
          initial={{ opacity: 0, scale: 1.14, filter: 'blur(10px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.98, filter: 'blur(4px)' }}
          transition={{ opacity: { duration: 1.3, ease: 'easeInOut' }, filter: { duration: 1.3, ease: 'easeOut' }, scale: { duration: 6, ease: [0.2, 0.7, 0.2, 1] } }}>
          <Foto chave={FOTOS_BOAS_VINDAS[i]!} prioridade />
        </motion.div>
      </AnimatePresence>
      {/* um brilho dourado atravessa a foto a cada troca */}
      {!reduzido && <motion.span key={`b${i}`} className="imp-boas__reflexo" aria-hidden initial={{ x: '-120%' }} animate={{ x: '120%' }} transition={{ duration: 1.5, ease: [0.4, 0, 0.2, 1], delay: i === 0 ? 0.6 : 0.15 }} />}
    </>
  )
}

export function BoasVindasImperio({ onComecar }: { onComecar: () => void }) {
  const loja = ehAppDaLoja()
  return (
    <div className="imp-boas">
      <motion.div className="imp-boas__foto" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}>
        <FotosRevezando />
        {/* no app das lojas o QR só identifica a unidade: lá o app é grátis, sem período de teste */}
        {!loja && (
          <motion.div className="imp-boas__selo" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}>
            <span>Você ganhou</span>
            <strong>{DIAS_IMPERIO} dias de teste <span aria-hidden>🎁</span></strong>
          </motion.div>
        )}
      </motion.div>
      <motion.div className="imp-boas__texto" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }}>
        <SimboloMeuLiso altura={34} />
        <p className="imp-boas__sobre">Seja bem-vinda, cliente Império</p>
        <h1>Seu liso merece continuar<br />lindo em casa</h1>
        <p>O Meu Liso cuida do seu cabelo depois da progressiva: cronograma, diário, dicas e lembretes no celular.{loja ? '' : ` ${DIAS_IMPERIO} dias completos, sem cartão.`}</p>
      </motion.div>
      <div className="ob-rodape">
        <BotaoComecar onComecar={onComecar} />
      </div>
    </div>
  )
}

/* ---------- kit ou produto: bloco com a foto em cima, em grade de dois ---------- */
export function KitTile({ k, selecionado, onClick, ordem = 0 }: { k: KitImperio; selecionado?: boolean; onClick?: () => void; ordem?: number }) {
  const base = import.meta.env.BASE_URL
  return (
    <motion.button type="button" className={`imp-kit${selecionado ? ' imp-kit--sel' : ''}`} aria-pressed={selecionado} onClick={onClick}
      initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.08 + ordem * 0.07, duration: 0.5, ease: [0.22, 0.7, 0.2, 1] }}
      whileTap={{ scale: 0.97 }}>
      <span className="imp-kit__foto" aria-hidden>
        <img src={`${base}img/kits/${k.id}-240.webp`} srcSet={`${base}img/kits/${k.id}-240.webp 240w, ${base}img/kits/${k.id}.webp 480w`} sizes="(max-width: 600px) 45vw, 220px" alt="" loading="lazy" decoding="async" />
        {k.indicadoPos && <small className="imp-kit__selo">Pós-progressiva</small>}
      </span>
      <strong className="imp-kit__nome">{k.nome}</strong>
      <span className="imp-kit__marca" aria-hidden>{selecionado && <Check size={14} strokeWidth={3} />}</span>
    </motion.button>
  )
}

const ICONE_CASA: Record<string, LucideIcon> = {
  shampoo: Droplets, condicionador: Waves, 'mascara-hidratacao': Droplet, 'mascara-nutricao': Leaf,
  'mascara-reconstrucao': Layers, 'leave-in': Wind, protetor: ShieldCheck, oleo: Sparkles, nada: CircleOff,
}

const ICONE_ESPERAVA: Record<string, LucideIcon> = {
  'mais-liso': AlignJustify, frizz: Wind, brilho: Sparkles, desigual: ArrowUpDown, 'sem-movimento': Waves, outro: MessageCircle,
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
    case 'imp-procedimento':
      return (
        <>
          <Pergunta titulo={r.apelido?.trim() ? `${primeiroNomeDe(r.apelido)}, qual progressiva você fez hoje?` : 'Qual progressiva você fez hoje?'} />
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
          <Pergunta titulo="Como foi a sua experiência?" texto="Toque nas estrelas. Sua resposta vai direto para a equipe." />
          <div className="imp-estrelas" role="radiogroup" aria-label="Nota da experiência">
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
            <textarea className="imp-comentario" rows={3} maxLength={400} placeholder="Quer contar mais? (opcional)" value={i.comentario ?? ''} onChange={(e) => mudarI({ comentario: e.target.value })} aria-label="Comentário sobre a experiência" />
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
              <Escolha key={o.id} emoji={o.emoji} rotulo={o.rotulo} detalhe={o.detalhe} selecionada={i.resultado === o.id}
                onClick={() => escolherI(o.id === 'esperava-mais' ? { resultado: o.id } : { resultado: o.id, esperava: undefined, esperavaTexto: undefined })} />
            ))}
          </div>
        </>
      )
    case 'imp-esperava': {
      const marcados = i.esperava ?? []
      return (
        <>
          <Pergunta titulo="O que você esperava?" texto="Conta pra gente o que não te agradou. Vai direto para a equipe da sua unidade, para cuidar de você." />
          <div className="ob-tiles imp-casa imp-esperava" role="group" aria-label="O que não agradou">
            {ESPERAVA.map((o) => {
              const sel = marcados.includes(o.id)
              const I = ICONE_ESPERAVA[o.id] ?? MessageCircle
              return (
                <button key={o.id} type="button" aria-pressed={sel} className={`ob-tile${sel ? ' ob-tile--sel' : ''}`} onClick={() => mudarI({ esperava: alternar(marcados, o.id) })}>
                  <span className="imp-casa__icone" aria-hidden><I size={22} strokeWidth={1.6} /></span>
                  <span>{o.rotulo}</span>
                  <span className="ob-tile__marca" aria-hidden>{sel && <Check size={14} strokeWidth={3} />}</span>
                </button>
              )
            })}
          </div>
          <textarea className="imp-comentario" rows={3} maxLength={400} placeholder="Quer contar mais? (opcional)" value={i.esperavaTexto ?? ''} onChange={(e) => mudarI({ esperavaTexto: e.target.value })} aria-label="O que você esperava" />
          <p className="imp-nota">Se quiser, a equipe da sua unidade pode avaliar o seu cabelo e te orientar.</p>
          <div className="ob-rodape"><Botao onClick={avancar} disabled={!marcados.length && !i.esperavaTexto?.trim()}>Continuar</Botao></div>
        </>
      )
    }
    case 'imp-comprou':
      return (
        <>
          <Pergunta titulo="Você comprou algum produto?" texto="Para cuidar do cabelo em casa depois da progressiva." />
          <div className="ob-lista" role="radiogroup" aria-label="Comprou algum produto">
            <Escolha emoji="🛍️" rotulo="Sim, da Império" selecionada={i.comprou === true && i.marca === 'imperio'} onClick={() => escolherI({ comprou: true, marca: 'imperio', marcaOutra: undefined, produtoOutra: undefined })} />
            <Escolha emoji="🧴" rotulo="Sim, de outra marca" selecionada={i.comprou === true && i.marca === 'outra'} onClick={() => escolherI({ comprou: true, marca: 'outra' })} />
            <Escolha emoji="🙅‍♀️" rotulo="Não comprei" selecionada={i.comprou === false} onClick={() => escolherI({ comprou: false, marca: undefined, marcaOutra: undefined, produtoOutra: undefined })} />
          </div>
        </>
      )
    case 'imp-outra':
      return (
        <>
          <Pergunta titulo="De qual marca?" texto="Escreva do jeito que está no frasco. Assim o seu plano considera o que você já tem." />
          <div className="imp-outra">
            <Campo rotulo="Marca" value={i.marcaOutra === 'Não lembro' ? '' : i.marcaOutra ?? ''} maxLength={60} autoComplete="off" placeholder="Nome da marca" onChange={(e) => mudarI({ marcaOutra: e.target.value })} />
            <Campo rotulo="O que você comprou? (opcional)" value={i.produtoOutra ?? ''} maxLength={80} autoComplete="off" placeholder="Ex.: shampoo e máscara" onChange={(e) => mudarI({ produtoOutra: e.target.value })} />
          </div>
          <div className="ob-rodape">
            <Botao onClick={avancar} disabled={!i.marcaOutra?.trim() || i.marcaOutra === 'Não lembro'}>Continuar</Botao>
            <Botao variante="texto" onClick={() => { mudarI({ marcaOutra: 'Não lembro' }); avancar() }}>Não lembro a marca</Botao>
          </div>
        </>
      )
    case 'imp-kit':
      return (
        <>
          <Pergunta titulo="Qual kit a profissional te recomendou?" texto="Marque o que você levou. Pode ser mais de um." />
          <div className="imp-kits">
            {KITS.map((k, n) => <KitTile key={k.id} k={k} ordem={n} selecionado={(pos.produtos ?? []).includes(k.id)} onClick={() => mudar({ pos: { ...pos, produtos: alternar(pos.produtos, k.id) } })} />)}
          </div>
          <div className="ob-rodape"><Botao onClick={avancar}>{pos.produtos?.length ? 'Continuar' : 'Não lembro, continuar'}</Botao></div>
        </>
      )
    case 'imp-indicacao': {
      const marcados = i.interesse ?? ['kit-equilibrio']
      return (
        <>
          <Pergunta titulo="Para o seu liso durar mais" texto="Os produtos certos em casa fazem a progressiva durar mais. Marque os que te interessam e fale com a Império." />
          <div className="imp-kits">
            {KITS.map((k, n) => <KitTile key={k.id} k={k} ordem={n} selecionado={marcados.includes(k.id)} onClick={() => mudarI({ interesse: alternar(marcados, k.id) })} />)}
          </div>
          <BotaoLink className="imp-indica__comprar" href={linkComprar(marcados, r.apelido?.trim() || undefined)} target="_blank" rel="noreferrer"
            onClick={() => { mudarI({ querComprar: true, interesse: marcados }); setTimeout(avancar, 400) }}>
            Quero comprar
          </BotaoLink>
          <a className="imp-indica__site" href={LOJA.site} target="_blank" rel="noreferrer">Ver na loja Império Professional <ExternalLink size={14} aria-hidden /></a>
          <div className="ob-rodape"><Botao variante="texto" onClick={avancar}>Agora não, continuar</Botao></div>
        </>
      )
    }
    case 'imp-casa':
      return (
        <>
          <Pergunta titulo="Quais produtos você tem em casa?" texto="Marque tudo o que você usa hoje, de qualquer marca. Se não tiver nenhum, tudo bem: o seu plano começa do zero." />
          <div className="ob-tiles imp-casa" role="group" aria-label="Produtos que você tem">
            {CASA.map((c) => {
              const sel = (pos.casa ?? []).includes(c.id)
              const I = ICONE_CASA[c.id] ?? Droplets
              return (
                <button key={c.id} type="button" aria-pressed={sel} className={`ob-tile${sel ? ' ob-tile--sel' : ''}`}
                  onClick={() => mudar({ pos: { ...pos, casa: c.id === 'nada' ? (sel ? [] : ['nada']) : alternar((pos.casa ?? []).filter((x) => x !== 'nada'), c.id) } })}>
                  <span className="imp-casa__icone" aria-hidden><I size={22} strokeWidth={1.6} /></span>
                  <span>{c.rotulo}</span>
                  <span className="ob-tile__marca" aria-hidden>{sel && <Check size={14} strokeWidth={3} />}</span>
                </button>
              )
            })}
          </div>
          <div className="ob-rodape"><Botao onClick={avancar} disabled={!pos.casa?.length}>Continuar</Botao></div>
        </>
      )
  }
}
