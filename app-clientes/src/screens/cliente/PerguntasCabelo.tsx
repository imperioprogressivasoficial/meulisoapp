/**
 * Perguntas do perfil de cabelo, uma por tela. Usadas no primeiro acesso (Entrada)
 * e no "Meu perfil de cabelo" (para editar as respostas depois).
 */
import { DicaCientifica } from './BaseCientifica'
import { dicaLavagem } from '../../conhecimento/regras'
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, Check, ChevronDown, Lock } from 'lucide-react'
import { Botao, Campo } from '../../ds/componentes'
import { IlAgendar, IlCabelo, IlCronograma, IlDiagnostico, IlHidratacao, IlNutricao, IlPrancha, IlRaiz, IlReconstrucao, type Icone } from '../../ds/ilustras'
import {
  CALOR, COMPRIMENTOS, ESTADOS, INCOMODOS, LAVAGENS, OBJETIVOS, QUIMICAS_ATUAIS, TIPOS, ULTIMA, primeiroNomeDe, progressivaRecente, temQuimica,
} from '../../data/perfilCabelo'
import { avisosNegados, pedirPermissao, suportaNotificacoes } from '../../lib/notificar'
import { temApp } from '../../lib/nativo'
import { ehIOS, rodandoComoApp } from '../../lib/instalar'
import { focoFoto, urlMenor, type ChaveFoto } from '../../data/fotos'
import type { QuimicaAtual, RespostasOnboarding } from '../../types'
import './entrada.css'

export type IdPergunta =
  | 'nome' | 'objetivos' | 'cabelo' | 'quimicas' | 'ultima' | 'comprimento' | 'estado' | 'incomodos' | 'lavagens' | 'calor' | 'lembretes'

/** Ordem do primeiro acesso. */
export const ORDEM_ONBOARDING: IdPergunta[] = ['nome', 'objetivos', 'cabelo', 'quimicas', 'ultima', 'comprimento', 'estado', 'incomodos', 'lavagens', 'calor', 'lembretes']
/** As que dizem respeito ao cabelo (editáveis no perfil). */
export const ORDEM_PERFIL: IdPergunta[] = ['objetivos', 'cabelo', 'quimicas', 'ultima', 'comprimento', 'estado', 'incomodos', 'lavagens', 'calor']

/** Pode pular (objetivos, tipo de cabelo e química montam o básico do plano). */
export const OPCIONAL: Record<IdPergunta, boolean> = {
  nome: true, objetivos: false, cabelo: false, quimicas: false, ultima: true, comprimento: true,
  estado: true, incomodos: true, lavagens: true, calor: true, lembretes: true,
}

/** "Por que perguntamos?": o que cada resposta muda no app (padrão dos apps de rotina, para a cliente confiar). */
const PORQUE: Record<IdPergunta, string> = {
  nome: 'Para o app falar com você pelo nome. Pode ser só um apelido.',
  objetivos: 'Seus objetivos decidem o que aparece primeiro no Início e quais capítulos da Jornada do fio sugerimos para você.',
  cabelo: 'Cada curvatura tem pontos frágeis diferentes. O tipo muda a frequência de lavagem, as dicas e o capítulo da Jornada que sugerimos.',
  quimicas: 'Química muda a estrutura interna do fio. Isso muda a ordem das etapas do cronograma e os cuidados com o calor.',
  ultima: 'Nas primeiras semanas depois de uma química o fio está mais sensível: o plano começa com mais hidratação e menos calor.',
  comprimento: 'Para calcular a quantidade de produto e o tempo de cada etapa do cronograma.',
  estado: 'É o principal dado do cronograma: decide quantas hidratações, nutrições e reconstruções entram no mês.',
  incomodos: 'Usamos para escolher as dicas e o que o diário acompanha com mais atenção.',
  lavagens: 'Cada lavagem é um momento de cuidado: o cronograma é montado em cima delas.',
  calor: 'O calor é o que mais desgasta o fio no dia a dia. Com isso ajustamos a proteção e as dicas.',
  lembretes: 'Só para lembrar do que você escolheu, nunca propaganda. Dá para mudar cada lembrete depois.',
}

/** "Quando foi a última química?" só aparece para quem tem química. */
export const pularPergunta = (id: IdPergunta, r: RespostasOnboarding) => id === 'ultima' && !temQuimica(r)

export const vazio = (): RespostasOnboarding => ({ objetivos: [], ultimaProgressiva: '', tipoCabelo: '' })

/** Tira campos vazios (o servidor guarda só o que foi respondido). */
export function limparRespostas(r: RespostasOnboarding): RespostasOnboarding | undefined {
  const apelido = r.apelido ? primeiroNomeDe(r.apelido) : ''
  const out: RespostasOnboarding = { objetivos: r.objetivos ?? [], ultimaProgressiva: temQuimica(r) ? r.ultimaProgressiva ?? '' : '', tipoCabelo: r.tipoCabelo ?? '' }
  if (apelido) out.apelido = apelido
  if (r.comprimento) out.comprimento = r.comprimento
  if (r.quimicas?.length) out.quimicas = r.quimicas
  if (r.estado) out.estado = r.estado
  if (r.incomodos?.length) out.incomodos = r.incomodos
  if (r.lavagens) out.lavagens = r.lavagens
  if (r.calor) out.calor = r.calor
  if (r.lembretes !== undefined) out.lembretes = r.lembretes
  if (r.pos && Object.keys(r.pos).length) out.pos = r.pos
  if (r.imperio && Object.keys(r.imperio).length) out.imperio = r.imperio
  const algo = out.objetivos.length || out.ultimaProgressiva || out.tipoCabelo || Object.keys(out).length > 3
  return algo ? out : undefined
}

const ICONE_OBJETIVO: Record<string, Icone> = {
  hidratar: IlHidratacao, definir: IlCabelo, frizz: IlNutricao, crescimento: IlRaiz, recuperar: IlReconstrucao, liso: IlPrancha, entender: IlDiagnostico,
}

/** Foto de cada tipo de cabelo e de cada incômodo (Google Flow, modelos fictícias). */
const FOTO_TIPO: Record<string, ChaveFoto> = { liso: 'tipoLiso', ondulado: 'tipoOndulado', cacheado: 'tipoCacheado', crespo: 'tipoCrespo' }
const FOTO_COMPRIMENTO: Record<string, ChaveFoto> = { curto: 'comprimentoCurto', medio: 'comprimentoMedio', longo: 'comprimentoLongo', 'muito-longo': 'comprimentoMuitoLongo' }
const FOTO_ESTADO: Record<string, ChaveFoto> = { saudavel: 'fioSaudavel', ressecado: 'fioRessecado', danificado: 'fioDanificado' }
const FOTO_CALOR: Record<string, ChaveFoto> = { nunca: 'calorNunca', 'as-vezes': 'calorAsVezes', sempre: 'calorSempre' }
const FOTO_INCOMODO: Record<string, ChaveFoto> = {
  frizz: 'incFrizz', volume: 'incVolume', definicao: 'incDefinicao', pontas: 'incPontas', quebra: 'incQuebra', oleosidade: 'incOleosidade', brilho: 'incBrilho', queda: 'incQueda',
}

/** Opção com foto: a foto aparece devagar e, marcada, ganha o anel dourado e o selo (✓ ou a ordem). */
function OpcaoFoto({ chave, rotulo, detalhe, selecionada, ordem, radio, onClick }: { chave: ChaveFoto; rotulo: string; detalhe?: string; selecionada: boolean; ordem?: number; radio?: boolean; onClick: () => void }) {
  const [pronta, setPronta] = useState(false)
  return (
    <motion.button type="button" role={radio ? 'radio' : undefined} aria-checked={radio ? selecionada : undefined} aria-pressed={radio ? undefined : selecionada}
      className={`ob-foto${selecionada ? ' ob-foto--sel' : ''}`} onClick={onClick} whileTap={{ scale: 0.96 }}>
      <img src={urlMenor(chave)} alt="" style={focoFoto(chave)} className={pronta ? 'pronta' : ''} decoding="async"
        onLoad={() => setPronta(true)} ref={(el) => { if (el?.complete && el.naturalWidth) setPronta(true) }} />
      <span className="ob-foto__rotulo">{rotulo}{detalhe && <small>{detalhe}</small>}</span>
      <AnimatePresence>
        {selecionada && (
          <motion.span className="ob-foto__selo" aria-hidden initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}>
            {ordem !== undefined ? ordem + 1 : <Check size={14} strokeWidth={3} />}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

const TEXTO_LEMBRETE = {
  celular: { titulo: 'Lembretes ativados', texto: 'Vamos avisar no seu celular no dia de cada cuidado.' },
  ios: { titulo: 'Falta um passo no iPhone', texto: 'O iPhone só mostra os avisos do Meu Liso quando ele está na Tela de Início. Leva 10 segundos:' },
  bloqueado: { titulo: 'Os avisos ficaram bloqueados', texto: 'Para receber no celular, abra os Ajustes, procure o navegador (ou o Meu Liso) e ative as notificações. Enquanto isso, os lembretes aparecem dentro do app.' },
  app: { titulo: 'Combinado!', texto: 'Os lembretes aparecem dentro do app. Se quiser no celular, é só ativar depois no Perfil.' },
} as const

const alternar = <T,>(lista: T[] | undefined, v: T) => ((lista ?? []).includes(v) ? (lista ?? []).filter((x) => x !== v) : [...(lista ?? []), v])

export interface PropsPergunta {
  id: IdPergunta
  r: RespostasOnboarding
  mudar: (p: Partial<RespostasOnboarding>) => void
  /** Vai para a próxima tela (ou salva, no perfil). */
  avancar: () => void
  /** Texto do botão das perguntas de múltipla escolha. */
  rotuloAvancar?: string
  /** No primeiro acesso, quem acabou de fazer a progressiva responde sobre o fio de antes (no perfil, sempre o de hoje). */
  primeiroAcesso?: boolean
}

/** Pergunta de resposta única: marca e já avança. */
function useEscolher(mudar: PropsPergunta['mudar'], avancar: () => void) {
  return (p: Partial<RespostasOnboarding>) => { mudar(p); setTimeout(avancar, 260) }
}

export function CorpoPergunta({ id, r, mudar, avancar, rotuloAvancar = 'Continuar', primeiroAcesso = false }: PropsPergunta) {
  const escolher = useEscolher(mudar, avancar)
  // acabou de sair do salão: o fio de hoje está lindo, então perguntamos o natural e o de antes
  const posSalao = primeiroAcesso && progressivaRecente(r)
  const [pedindo, setPedindo] = useState(false)
  const [lembreteOk, setLembreteOk] = useState<'celular' | 'app' | 'ios' | 'bloqueado' | null>(null)

  switch (id) {
    case 'nome':
      return (
        <form className="ob-form" onSubmit={(e) => { e.preventDefault(); if (r.apelido?.trim()) avancar() }}>
          <Pergunta porque={PORQUE[id]} titulo="Como podemos te chamar?" texto="Seu primeiro nome ou apelido. É assim que o app vai falar com você." />
          <Campo placeholder="Seu nome" value={r.apelido ?? ''} onChange={(e) => mudar({ apelido: e.target.value.slice(0, 40) })} autoComplete="given-name" aria-label="Como podemos te chamar" autoFocus />
          <div className="ob-rodape"><Botao type="submit" disabled={!r.apelido?.trim()}>{rotuloAvancar}</Botao></div>
        </form>
      )
    case 'objetivos':
      return (
        <>
          <Pergunta porque={PORQUE[id]} titulo={r.apelido?.trim() ? `${primeiroNomeDe(r.apelido)}, o que você quer agora?` : 'O que você quer agora?'} texto="Escolha quantas quiser. Assim o app fica com a sua cara." />
          <div className="ob-tiles" role="group" aria-label="Objetivos">
            {OBJETIVOS.map((o) => {
              const sel = r.objetivos.includes(o.id)
              const I = ICONE_OBJETIVO[o.id] ?? IlCronograma
              return (
                <button key={o.id} className={`ob-tile${sel ? ' ob-tile--sel' : ''}`} aria-pressed={sel} onClick={() => mudar({ objetivos: alternar(r.objetivos, o.id) })}>
                  <I size={48} />
                  <span>{o.rotulo}</span>
                  <span className="ob-tile__marca" aria-hidden>{sel && <Check size={14} strokeWidth={3} />}</span>
                </button>
              )
            })}
          </div>
          <div className="ob-rodape"><Botao disabled={!r.objetivos.length} onClick={avancar}>{rotuloAvancar}</Botao></div>
        </>
      )
    case 'ultima':
      return (
        <>
          <Pergunta porque={PORQUE[id]} titulo="Quando foi a última química?" texto="Fio com química recente pede mais hidratação e menos calor nas primeiras semanas." />
          <div className="ob-lista" role="radiogroup" aria-label="Última química">
            {ULTIMA.map((o) => <Escolha key={o.id} rotulo={o.rotulo} selecionada={r.ultimaProgressiva === o.id} onClick={() => escolher({ ultimaProgressiva: o.id })} />)}
          </div>
        </>
      )
    case 'cabelo':
      return (
        <>
          {posSalao
            ? <Pergunta porque="A raiz que cresce vem com o seu formato natural. Com isso cuidamos da raiz nova e sabemos o que o fio pede até o retoque." titulo="Como é o seu cabelo natural?" texto="Sem a progressiva, do jeito que ele nasce na raiz." />
            : <Pergunta porque={PORQUE[id]} titulo="Como é o seu cabelo hoje?" texto="Se ele tem alisamento, escolha como ele está agora. Dá para mudar depois." />}
          <div className="ob-fotos ob-fotos--2" role="radiogroup" aria-label="Tipo de cabelo">
            {TIPOS.map((o) => (
              <OpcaoFoto key={o.id} radio chave={FOTO_TIPO[o.id]!} rotulo={o.rotulo} selecionada={r.tipoCabelo === o.id} onClick={() => escolher({ tipoCabelo: o.id })} />
            ))}
          </div>
        </>
      )
    case 'comprimento':
      return (
        <>
          <Pergunta porque={PORQUE[id]} titulo="Qual o comprimento do seu cabelo?" texto="Ajuda a saber quanto produto usar em cada etapa." />
          <div className="ob-fotos ob-fotos--2" role="radiogroup" aria-label="Comprimento">
            {COMPRIMENTOS.map((o) => <OpcaoFoto key={o.id} radio chave={FOTO_COMPRIMENTO[o.id]!} rotulo={o.rotulo} detalhe={o.detalhe} selecionada={r.comprimento === o.id} onClick={() => escolher({ comprimento: o.id })} />)}
          </div>
        </>
      )
    case 'quimicas':
      // veio da Império: a progressiva já está anotada, só pergunta se tem outra química
      if (r.pos?.dataProgressiva) {
        const outras: QuimicaAtual[] = (r.quimicas ?? []).filter((x) => x !== 'alisamento' && x !== 'nenhuma')
        return (
          <>
            <Pergunta porque={PORQUE[id]} titulo="Além da progressiva, tem outra química?" texto="A progressiva já está anotada. Marque se tiver mais alguma." />
            <div className="ob-lista" role="group" aria-label="Outra química no cabelo">
              <Escolha multipla rotulo="Só a progressiva" selecionada={!outras.length} onClick={() => mudar({ quimicas: ['alisamento'] })} />
              {QUIMICAS_ATUAIS.filter((o) => o.id !== 'nenhuma' && o.id !== 'alisamento').map((o) => (
                <Escolha key={o.id} multipla rotulo={o.rotulo} detalhe={o.detalhe} selecionada={outras.includes(o.id)}
                  onClick={() => mudar({ quimicas: ['alisamento', ...alternar(outras, o.id)] })} />
              ))}
            </div>
            <div className="ob-rodape"><Botao onClick={avancar}>{rotuloAvancar}</Botao></div>
          </>
        )
      }
      return (
        <>
          <Pergunta porque={PORQUE[id]} titulo="Tem química no cabelo?" texto="Pode marcar mais de uma. Isso muda o cuidado com o seu fio." />
          <div className="ob-lista" role="group" aria-label="Química no cabelo">
            {QUIMICAS_ATUAIS.map((o) => {
              const sel = !!r.quimicas?.includes(o.id)
              const proxima = (): QuimicaAtual[] => (o.id === 'nenhuma' ? (sel ? [] : ['nenhuma']) : alternar(r.quimicas?.filter((x) => x !== 'nenhuma'), o.id))
              return <Escolha key={o.id} multipla rotulo={o.rotulo} detalhe={o.detalhe} selecionada={sel} onClick={() => mudar({ quimicas: proxima() })} />
            })}
          </div>
          <div className="ob-rodape"><Botao disabled={!r.quimicas?.length} onClick={avancar}>{rotuloAvancar}</Botao></div>
        </>
      )
    case 'estado':
      return (
        <>
          {posSalao
            ? <Pergunta porque="A progressiva alinha o fio, mas não desfaz o que ele já passou. É o principal dado do cronograma: decide quantas hidratações, nutrições e reconstruções entram no mês." titulo="Antes da progressiva, como estava o seu fio?" texto="Hoje ele está lindo. Conta como ele era, para o cuidado de casa manter esse resultado." />
            : <Pergunta porque={PORQUE[id]} titulo="Como está seu fio hoje?" texto="Com isso o cronograma capilar já sai pronto." />}
          <div className="ob-fotos ob-fotos--3 ob-fotos--legenda" role="radiogroup" aria-label="Estado do fio">
            {ESTADOS.map((o) => <OpcaoFoto key={o.id} radio chave={FOTO_ESTADO[o.id]!} rotulo={o.rotulo} detalhe={o.detalhe} selecionada={r.estado === o.id} onClick={() => escolher({ estado: o.id })} />)}
          </div>
        </>
      )
    case 'incomodos': {
      const marcados = r.incomodos ?? []
      return (
        <>
          {posSalao
            ? <Pergunta porque={PORQUE[id]} titulo="O que você não quer que volte?" texto="Marque na ordem: o primeiro é o que mais pesa. O cronograma vai proteger o seu resultado." />
            : <Pergunta porque={PORQUE[id]} titulo="O que mais te incomoda?" texto="Marque na ordem: o primeiro é o que mais pesa para você." />}
          <div className="ob-fotos ob-fotos--3" role="group" aria-label={posSalao ? 'O que não quer que volte' : 'O que mais incomoda'}>
            {INCOMODOS.filter((o) => !posSalao || o.id !== 'definicao').map((o) => {
              const ordem = marcados.indexOf(o.id)
              return <OpcaoFoto key={o.id} chave={FOTO_INCOMODO[o.id]!} rotulo={o.rotulo} selecionada={ordem >= 0} ordem={ordem >= 0 ? ordem : undefined} onClick={() => mudar({ incomodos: alternar(marcados, o.id) })} />
            })}
          </div>
          <div className="ob-rodape"><Botao disabled={!marcados.length} onClick={avancar}>{rotuloAvancar}</Botao></div>
        </>
      )
    }
    case 'lavagens':
      return (
        <>
          <Pergunta porque={PORQUE[id]} titulo="Quantas vezes você lava o cabelo por semana?" texto="Cada lavagem vira uma etapa do cronograma." />
          <div className="ob-lista" role="radiogroup" aria-label="Lavagens por semana">
            {LAVAGENS.map((o) => <Escolha key={o.id} rotulo={o.rotulo} selecionada={r.lavagens === o.id} onClick={() => escolher({ lavagens: o.id })} />)}
          </div>
          <DicaCientifica regra={dicaLavagem(r.tipoCabelo)} />
        </>
      )
    case 'calor':
      return (
        <>
          <Pergunta porque={PORQUE[id]} titulo="Usa secador, difusor ou chapinha?" texto="O calor pede proteção extra para o fio." />
          <div className="ob-fotos ob-fotos--3 ob-fotos--legenda" role="radiogroup" aria-label="Uso de calor">
            {CALOR.map((o) => <OpcaoFoto key={o.id} radio chave={FOTO_CALOR[o.id]!} rotulo={o.rotulo} detalhe={o.detalhe} selecionada={r.calor === o.id} onClick={() => escolher({ calor: o.id })} />)}
          </div>
        </>
      )
    case 'lembretes':
      return (
        <>
          <div className="ob-lembrete__icone"><IlAgendar size={96} /></div>
          <Pergunta porque={PORQUE[id]} titulo="Quer receber lembretes?" texto="A gente avisa só o que importa para o seu cabelo:" />
          {lembreteOk ? (
            <motion.div className="ob-lembrete__ok" role="status" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
              <span className="ob-lembrete__ok-icone" aria-hidden><Check size={26} strokeWidth={2.6} /></span>
              <strong>{TEXTO_LEMBRETE[lembreteOk].titulo}</strong>
              <p>{TEXTO_LEMBRETE[lembreteOk].texto}</p>
              {lembreteOk === 'ios' && (
                <ol className="ob-lembrete__passos">
                  <li>Toque em <strong>Compartilhar</strong>, o quadrado com a seta, na barra do Safari.</li>
                  <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
                  <li>Abra o Meu Liso pelo ícone e, em <strong>Perfil › Configurações e privacidade › Avisos</strong>, toque em <strong>Permitir</strong>.</li>
                </ol>
              )}
            </motion.div>
          ) : (
          <ul className="ob-lembrete__lista">
            <li><Check size={16} strokeWidth={3} /> No dia de cada etapa do cronograma</li>
            <li><Check size={16} strokeWidth={3} /> Cuidados extras depois de uma química</li>
            <li><Check size={16} strokeWidth={3} /> Quando for hora de uma foto nova na Evolução</li>
          </ul>
          )}
          {lembreteOk ? <div className="ob-rodape"><Botao onClick={avancar}>Continuar</Botao></div> : <div className="ob-rodape pilha-sm">
            <Botao icone={Bell} disabled={pedindo} onClick={async () => {
              setPedindo(true)
              // o navegador mostra a pergunta dele; se demorar ou não houver suporte, segue com os lembretes do app
              // no iPhone, o Safari só deixa um site avisar depois de ele ir para a Tela de Início
              if (ehIOS() && !rodandoComoApp() && !temApp()) { setPedindo(false); mudar({ lembretes: true }); setLembreteOk('ios'); return }
              // no app do iPhone a pergunta é do próprio iPhone e espera a resposta dela, sem limite de tempo
              const ok = temApp() ? await pedirPermissao() : suportaNotificacoes() ? await Promise.race([pedirPermissao().catch(() => false), new Promise<boolean>((res) => setTimeout(() => res(false), 4000))]) : false
              setPedindo(false)
              mudar({ lembretes: true })
              setLembreteOk(ok ? 'celular' : (await avisosNegados()) ? 'bloqueado' : 'app')
            }}>Ativar lembretes</Botao>
            <Botao variante="texto" onClick={() => { mudar({ lembretes: false }); avancar() }}>Agora não</Botao>
          </div>}
        </>
      )
  }
}

export function Pergunta({ titulo, texto, porque }: { titulo: string; texto?: string; porque?: string }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="ob-pergunta">
      <h1>{titulo}</h1>
      {texto && <p>{texto}</p>}
      {porque && (
        <div className="ob-porque">
          <button type="button" className="ob-porque__botao" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
            Por que perguntamos? <ChevronDown size={15} className={aberto ? 'virado' : ''} aria-hidden />
          </button>
          <AnimatePresence initial={false}>
            {aberto && (
              <motion.div className="ob-porque__texto" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
                <p>{porque}</p>
                <small><Lock size={12} aria-hidden /> Suas respostas ficam só na sua conta. Nunca vendemos dados.</small>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

export function Escolha({ rotulo, detalhe, emoji, selecionada, desabilitada, multipla, onClick }: { rotulo: string; detalhe?: string; emoji?: string; selecionada: boolean; desabilitada?: boolean; multipla?: boolean; onClick: () => void }) {
  return (
    <button role={multipla ? undefined : 'radio'} aria-checked={multipla ? undefined : selecionada} aria-pressed={multipla ? selecionada : undefined}
      className={`ob-escolha${detalhe ? ' ob-escolha--detalhe' : ''}${selecionada ? ' ob-escolha--sel' : ''}`} disabled={desabilitada} onClick={onClick}>
      {emoji && <span className="ob-escolha__emoji" aria-hidden>{emoji}</span>}
      <span className="ob-escolha__texto">
        <span>{rotulo}</span>
        {detalhe && <small>{detalhe}</small>}
      </span>
      <span className={`ob-escolha__marca${multipla ? ' ob-escolha__marca--quadrada' : ''}`} aria-hidden>{selecionada && <Check size={14} strokeWidth={3} />}</span>
    </button>
  )
}
