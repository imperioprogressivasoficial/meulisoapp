import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { Bell, BookOpen, Check, MessageCircleQuestion, MessageSquareHeart, Plus } from 'lucide-react'
import {
  IlCabelo, IlCronograma, IlDiagnostico, IlGaleria, IlHidratacao, IlNutricao, IlReconstrucao, IlSino, type Icone,
} from '../../ds/ilustras'
import { ETAPA, faseAtual, lembreteDoDia, resumoHoje, useCronograma } from '../../data/cronograma'
import { FASES } from '../../data/metodo'
import { useDiario } from '../../data/diario'
import { comoChamar, cronogramaDasRespostas, dicaDoPerfil, quimicaRecente } from '../../data/perfilCabelo'
import type { Cliente, Incomodo } from '../../types'
import { Cartao, ItemLista, SimboloMeuLiso, TituloSecao } from '../../ds/componentes'
import { navegar } from '../../lib/rotas'
import { criarCronogramaDasRespostas } from '../../data/criarCronograma'
import { InstalarApp } from './InstalarApp'
import { pesquisaPendente } from '../../data/pesquisa'
import { useAssistente } from '../../data/assistente'
import { formatarData, hojeISO, parseData, somarDias } from '../../lib/regras'
import { JornadaDestaque, PainelFio, ResumoPerfil } from './PainelFio'
import { Historias } from './descoberta/Historias'
import { PrimeirosPassos } from './descoberta/PrimeirosPassos'
import { VoltarSalao } from './descoberta/VoltarSalao'
import { FotoDoAntes } from './descoberta/FotoDoAntes'
import { EfeitoCuidado } from './descoberta/EfeitoCuidado'
import './inicio.css'

export function Sino({ cliente }: { cliente: Cliente }) {
  const n = cliente.notificacoes.filter((x) => !x.lida).length + (lembreteDoDia(cliente) ? 1 : 0)
  return (
    <button className="ds-sino" onClick={() => navegar('/notificacoes')} aria-label={`Notificações${n ? `, ${n} novas` : ''}`}>
      <Bell size={20} />
      {n > 0 && <span>{n > 9 ? '9+' : n}</span>}
    </button>
  )
}

/** Faixa da semana: hoje em destaque e os dias de cuidado do cronograma marcados. */
function Semana({ diasDeCuidado }: { diasDeCuidado: Set<string> }) {
  const hoje = hojeISO()
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i))
  return (
    <div className="semana" aria-label="Próximos 7 dias. Toque para abrir o calendário" role="button" tabIndex={0} onClick={() => navegar('/calendario')} onKeyDown={(e) => { if (e.key === 'Enter') navegar('/calendario') }}>
      {dias.map((d, i) => {
        const dt = parseData(d)
        return (
          <div key={d} className={`semana__dia ${i === 0 ? 'hoje' : ''} ${diasDeCuidado.has(d) ? 'marcado' : ''}`} title={diasDeCuidado.has(d) ? 'Dia de cuidado' : undefined}>
            <small>{i === 0 ? 'HOJE' : dt.toLocaleDateString('pt-BR', { weekday: 'narrow' }).toUpperCase()}</small>
            <span>{dt.getDate()}</span>
          </div>
        )
      })}
    </div>
  )
}

const DIA_MS = 86_400_000
const diasAte = (de: string, ate: string) => Math.round((parseData(ate).getTime() - parseData(de).getTime()) / DIA_MS)

/**
 * O círculo do dia: o centro do Início. Mostra o cuidado de hoje (ou quanto falta para o
 * próximo), com o anel de progresso do ciclo de 4 semanas em volta e a ação principal dentro.
 */
/** O círculo carrega uma vez por abertura do app (não a cada troca de aba). */
let circuloJaCarregou = false
const SUAVE = [0.2, 0.8, 0.2, 1] as const
const PECA = { fora: { opacity: 0, y: 12, filter: 'blur(6px)' }, dentro: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: SUAVE } } }

/** Carregamento do círculo: o anel dourado se completa enquanto o símbolo respira e a porcentagem sobe. */
function CirculoCarregando() {
  const n = useMotionValue(0)
  const texto = useTransform(n, (v) => `${Math.round(v)}%`)
  useEffect(() => { const c = animate(n, 100, { duration: 3.2, ease: [0.45, 0, 0.2, 1] }); return () => c.stop() }, [n])
  return (
    <motion.div className="circulo__carrega" exit={{ opacity: 0, scale: 0.9, filter: 'blur(6px)' }} transition={{ duration: 0.6, ease: SUAVE }}>
      <motion.span animate={{ scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
        <SimboloMeuLiso altura={40} />
      </motion.span>
      <motion.span className="circulo__porcento">{texto}</motion.span>
    </motion.div>
  )
}

function CirculoDoDia({ cliente }: { cliente: Cliente }) {
  const reduzido = useReducedMotion()
  const [carregando, setCarregando] = useState(() => !circuloJaCarregou && !reduzido)
  useEffect(() => {
    if (!carregando) return
    const t = setTimeout(() => { circuloJaCarregou = true; setCarregando(false) }, 3500)
    return () => clearTimeout(t)
  }, [carregando])
  useCronograma(cliente.id)
  const r = resumoHoje(cliente)
  const hoje = hojeISO()
  const progresso = r ? r.feitas / Math.max(1, r.plano.length) : 0
  // o cronograma já foi montado nas perguntas: ao entrar no app ele já está pronto, sem montar de novo
  const temRespostas = !r && !!cronogramaDasRespostas(cliente)
  useEffect(() => { if (temRespostas) criarCronogramaDasRespostas(cliente) }, [temRespostas]) // eslint-disable-line react-hooks/exhaustive-deps
  let tom = 'neutro'
  let linha: string, grande: string, sub: string | undefined, acao: string, rota: string
  if (!r) {
    linha = 'Comece pelo'; grande = 'Cronograma'; sub = '4 semanas, cada cuidado no dia certo'
    acao = 'Montar meu cronograma'; rota = '/cuidados'
  } else if (r.deHoje) {
    const e = ETAPA[r.deHoje.etapa]
    tom = e.tom
    linha = r.deHoje.feita ? 'Hoje você fez' : 'Hoje é dia de'
    grande = e.nome
    sub = `Fase ${FASES[faseAtual(r.perfil)].nome} · semana ${r.deHoje.semana + 1} de 4`
    acao = r.deHoje.feita ? 'Ver meu cronograma' : 'Ver o passo a passo'
    rota = r.deHoje.feita ? '/cuidados' : `/cuidados/${r.deHoje.etapa}`
  } else if (r.proxima) {
    const n = diasAte(hoje, r.proxima.data)
    linha = `${ETAPA[r.proxima.etapa].nome} em`
    grande = n === 1 ? '1 dia' : `${n} dias`
    sub = `${formatarData(r.proxima.data, { weekday: 'long', day: '2-digit', month: 'short' })} · hoje o cabelo descansa`
    acao = 'Ver meu cronograma'; rota = '/cuidados'
  } else {
    linha = 'Ciclo completo'; grande = '4 semanas'; sub = 'Comece um novo ciclo quando quiser'
    acao = 'Começar outro ciclo'; rota = '/cuidados'
  }
  return (
    <div className={`circulo circulo--${tom}${!r ? ' circulo--pulsa' : ''}`}>
      <svg className="circulo__anel" viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="96" className="circulo__trilho" />
        <AnimatePresence>
          {carregando && (
            <motion.circle key="carga" cx="100" cy="100" r="96" className="circulo__carga" transform="rotate(-90 100 100)"
              initial={{ pathLength: 0, opacity: 1 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }}
              transition={{ pathLength: { duration: 3.2, ease: [0.45, 0, 0.2, 1] }, opacity: { duration: 0.6 } }} />
          )}
        </AnimatePresence>
        {!carregando && progresso > 0 && <circle cx="100" cy="100" r="96" className="circulo__feito" pathLength={100} strokeDasharray="100" strokeDashoffset={100 - progresso * 100} transform="rotate(-90 100 100)" />}
      </svg>
      <AnimatePresence mode="wait">
        {carregando ? <CirculoCarregando key="carrega" /> : (
          <motion.div key="miolo" className="circulo__miolo" initial="fora" animate="dentro" variants={{ dentro: { transition: { staggerChildren: 0.18 } } }}>
            <motion.span variants={PECA} className="circulo__linha">{linha}</motion.span>
            <motion.strong variants={PECA} className="circulo__grande">{grande}</motion.strong>
            {sub && <motion.span variants={PECA} className="circulo__sub">{sub}</motion.span>}
            <motion.button variants={PECA} className="circulo__botao" onClick={() => navegar(rota)}>{acao}</motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Cartão alto da faixa "Seu dia" (rola para o lado). */
function CartaoDia({ tom = 'claro', icone, sobre, titulo, rodape, onClick, rotulo }: {
  tom?: 'claro' | 'ouro' | 'azul' | 'areia' | 'lavanda'; icone: ReactNode; sobre: string; titulo: string; rodape?: string; onClick: () => void; rotulo?: string
}) {
  return (
    <button className={`cdia cdia--${tom}`} onClick={onClick} aria-label={rotulo}>
      <span className="cdia__icone">{icone}</span>
      <span className="cdia__texto">
        <small>{sobre}</small>
        <strong>{titulo}</strong>
        {rodape && <small className="cdia__rodape">{rodape}</small>}
      </span>
    </button>
  )
}

const ICONE_DICA: Record<Incomodo, Icone> = {
  frizz: IlNutricao, volume: IlCabelo, definicao: IlHidratacao, pontas: IlNutricao, quebra: IlReconstrucao, oleosidade: IlHidratacao, brilho: IlNutricao, queda: IlCabelo,
}

/** A faixa "Seu dia": registro do diário primeiro, depois o que vale para hoje. */
function SeuDia({ cliente }: { cliente: Cliente }) {
  const registros = useDiario(cliente.id)
  const doDia = registros.find((x) => x.data === hojeISO())
  const dica = dicaDoPerfil(cliente)
  const semana = pesquisaPendente(cliente)
  const assistente = useAssistente()
  const DicaIcone = dica ? ICONE_DICA[dica.incomodo] : IlNutricao
  return (
    <div className="cdias" role="list">
      <CartaoDia
        tom="ouro"
        icone={doDia ? <Check size={22} /> : <Plus size={24} />}
        sobre="Diário do cabelo"
        titulo={doDia ? 'Registrado hoje' : 'Como está seu cabelo hoje?'}
        rodape={doDia ? `Frizz ${doDia.frizz} · brilho ${doDia.brilho} · maciez ${doDia.maciez}` : 'Leva um minuto'}
        onClick={() => navegar('/diario')}
      />
      {dica && <CartaoDia tom={dica.tom} icone={<DicaIcone size={40} />} sobre="Para o seu cabelo" titulo={dica.titulo} rodape={dica.acao} onClick={() => navegar(dica.rota)} />}
      {semana && <CartaoDia icone={<MessageSquareHeart size={24} />} sobre="3 perguntas rápidas" titulo={semana === 1 ? 'Como foi a sua primeira semana?' : 'Três semanas de Meu Liso: conta pra gente?'} rodape="Responder" onClick={() => navegar(`/pesquisa/${semana}`)} />}
      {assistente?.disponivel && <CartaoDia icone={<MessageCircleQuestion size={24} />} sobre="Dúvida rápida" titulo="Pergunte sobre o seu cabelo" rodape="Perguntar" onClick={() => navegar('/assistente')} />}
      <CartaoDia icone={<IlGaleria size={40} />} sobre="Evolução" titulo="A foto da semana" rodape="Comparar o antes e depois" onClick={() => navegar('/evolucao')} />
      <CartaoDia tom="areia" icone={<IlCabelo size={40} />} sobre="Jornada do fio" titulo="Entenda o seu cabelo, da raiz às pontas" rodape="Com animações" onClick={() => navegar('/jornada')} />
      <CartaoDia icone={<BookOpen size={24} />} sobre="Leituras de 2 minutos" titulo="Dicas para o seu cabelo" rodape="Ler" onClick={() => navegar('/dicas')} />
    </div>
  )
}

export function Inicio({ cliente }: { cliente: Cliente }) {
  useCronograma(cliente.id)
  const r = resumoHoje(cliente)
  const q = quimicaRecente(cliente)
  const diasDeCuidado = new Set((r?.plano ?? []).map((s) => s.data))

  return (
    <div className="painel-largo inicio">
      <section className="hoje">
        <header className="linha">
          <span className="hoje__ola">Olá, {comoChamar(cliente)}</span>
          <Sino cliente={cliente} />
        </header>
        <Semana diasDeCuidado={diasDeCuidado} />
        <CirculoDoDia cliente={cliente} />
      </section>

      <div className="tela inicio__conteudo">
        <div className="inicio__historias">
          <TituloSecao>Para você</TituloSecao>
          <Historias cliente={cliente} />
        </div>
        <EfeitoCuidado cliente={cliente} />
        <PrimeirosPassos cliente={cliente} />
        <VoltarSalao cliente={cliente} />
        <div className="inicio__dia">
          <TituloSecao>Seu dia</TituloSecao>
          <SeuDia cliente={cliente} />
        </div>

        {q && (
          <Cartao className="cuidado-quimica">
            <span className="linha" style={{ justifyContent: 'flex-start', gap: 10 }}><IlHidratacao size={40} /><strong>Cuidado pós-química</strong></span>
            <span className="suave">
              {q.semana ? 'Química feita nesta semana: siga o tempo sem lavar que o profissional indicou. ' : ''}
              Nas próximas semanas, priorize a hidratação, use protetor térmico e pegue leve no calor.
            </span>
          </Cartao>
        )}

        <PainelFio cliente={cliente} />
        <JornadaDestaque />

        <div className="inicio__rodape">
          <ResumoPerfil cliente={cliente} />
          <div className="inicio__mais">
            <TituloSecao>Mais para você</TituloSecao>
            <Cartao className="mais-lista">
              <ItemLista icone={IlDiagnostico} titulo="Teste da mecha" subtitulo="5 minutos, em casa" onClick={() => navegar('/teste-da-mecha')} seta />
              <ItemLista icone={IlCabelo} titulo="Meu perfil de cabelo" subtitulo="Tipo, química, rotina" onClick={() => navegar('/perfil-cabelo')} seta />
              <ItemLista icone={IlCronograma} titulo="Calendário do cabelo" subtitulo="Seu mês e seu ano de cuidados" onClick={() => navegar('/calendario')} seta />
              <ItemLista icone={IlCabelo} titulo="Fase do seu cabelo" subtitulo="Onde você está e o que vem agora" onClick={() => navegar('/fase')} seta />
              <ItemLista icone={IlSino} titulo="Ajuda" subtitulo="Dúvidas e contato com a equipe" onClick={() => navegar('/ajuda')} seta />
            </Cartao>
          </div>
        </div>

        <InstalarApp />
      </div>
      <FotoDoAntes cliente={cliente} />
    </div>
  )
}
