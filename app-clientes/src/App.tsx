import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AbaAgenda, AbaClub, AbaCuidados, AbaInicio, AbaJornada, AbaPerfil } from './ds/ilustras'
import { BarraAbas, MarcaMeuLiso, Script } from './ds/componentes'
import { Carregando, Foto, Toaster, toast } from './ds/extras'
import { CamadaConfete } from './ds/confete'
import { avisarCronograma, enviarAgenda, renovarCicloSePreciso, ultimoCicloCompleto, useCronograma } from './data/cronograma'
import { limparRevelacao, marcarRevelacao, useRevelacaoPendente } from './data/revelacao'
import { Revelacao } from './screens/cliente/revelacao/Revelacao'
import { FASES } from './data/metodo'
import { tocar } from './lib/sons'
import { estaCarregando, useClienteLogada } from './data/store'
import { modoNuvem } from './data/nuvem'
import { entrar, entrarDemo, verificarEventos } from './data/acoes'
import { navegar, substituir, useRota } from './lib/rotas'
import { registrarVisita } from './data/descoberta'
import { Entrada } from './screens/cliente/Entrada'
import { useEntradaSegura } from './lib/segurarEntrada'
import { Inicio } from './screens/cliente/Inicio'
import { Cuidados, EtapaCuidado } from './screens/cliente/Cuidados'
import { Diario } from './screens/cliente/Diario'
import { Evolucao } from './screens/cliente/Evolucao'
import { Diagnostico } from './screens/cliente/Diagnostico'
import { Dicas } from './screens/cliente/Dicas'
import { Notificacoes } from './screens/cliente/Notificacoes'
import { Perfil } from './screens/cliente/Perfil'
import { PerfilCabelo } from './screens/cliente/PerfilCabelo'
import { Configuracoes } from './screens/cliente/Configuracoes'
import { useDiario } from './data/diario'
import { Avisos } from './screens/cliente/Avisos'
import { Ajuda } from './screens/cliente/Ajuda'
import { Numeros } from './screens/cliente/Numeros'
import { Calendario } from './screens/cliente/Calendario'
import { Fase } from './screens/cliente/Fase'
import { Assinatura } from './screens/cliente/Assinatura'
import { Opiniao } from './screens/cliente/Opiniao'
import { Pesquisa } from './screens/cliente/Pesquisa'
import { Assistente } from './screens/cliente/Assistente'
import { Jornada } from './screens/cliente/Jornada'
import { guardarConvite } from './data/imperio'
import { ehAppDaLoja, qualLoja } from './lib/assinatura'
import { temApp } from './lib/nativo'
import { trazerDiarioDoApp } from './data/diario'
import { avisarAppDaLoja } from './data/nuvem'
import { capituloPorId } from './conhecimento/jornada'
import { Vendas } from './screens/publico/Vendas'
import { Baixar } from './screens/publico/Baixar'
import { Privacidade, Termos } from './screens/publico/Legal'
import { RedefinirSenha } from './screens/publico/RedefinirSenha'
import { ExcluirConta } from './screens/publico/ExcluirConta'

/** Troca de aba: entra pelo lado para onde a aba está (custom = -1, 0 ou 1). */
const VAI_E_VEM = {
  entra: (d: number) => ({ opacity: 0, x: d * 28, y: d ? 0 : 10 }),
  fica: { opacity: 1, x: 0, y: 0 },
  sai: (d: number) => ({ opacity: 0, x: d * -28, y: 0 }),
}

/* Ícones das abas: os nomes vêm da versão anterior (AbaAgenda é um calendário, AbaClub um brilho). */
const ABAS = [
  { id: 'inicio', rotulo: 'Início', icone: AbaInicio },
  { id: 'cuidados', rotulo: 'Cronograma', icone: AbaCuidados },
  { id: 'diario', rotulo: 'Diário', icone: AbaAgenda },
  { id: 'evolucao', rotulo: 'Evolução', icone: AbaClub },
  { id: 'jornada', rotulo: 'Jornada do fio', icone: AbaJornada, soPc: true },
  { id: 'perfil', rotulo: 'Perfil', icone: AbaPerfil },
]
const ABA_DA_ROTA: Record<string, string> = {
  diagnostico: 'inicio', 'teste-da-mecha': 'inicio', calendario: 'cuidados', fase: 'cuidados', dicas: 'inicio', notificacoes: 'perfil', configuracoes: 'perfil', avisos: 'perfil', 'perfil-cabelo': 'perfil',
}
/** Rotas da área logada; `true` = aceita uma subrota (ex.: /cuidados/H). */
const ROTAS_CLIENTE: Record<string, boolean> = {
  inicio: false, cuidados: true, diario: false, evolucao: false, diagnostico: false, 'teste-da-mecha': false, dicas: false,
  notificacoes: false, perfil: false, 'perfil-cabelo': false, configuracoes: false, avisos: false, numeros: false, assinatura: false, opiniao: false, pesquisa: false, assistente: false, jornada: true, calendario: false, fase: false,
}
const ETAPAS_VALIDAS = ['H', 'N', 'R']
/** Telas que continuam abertas depois do período grátis (conta, dados, ajuda). */
const TELAS_LIVRES = ['perfil', 'configuracoes', 'assinatura', 'avisos', 'notificacoes', 'opiniao', 'numeros']
/** No app das lojas não existe venda: estas telas voltam para o começo. */
const FORA_DO_APP_DA_LOJA = ['conheca', 'baixar', 'assinatura']


export default function App() {
  const indiceAbaAnterior = useRef(0)
  const { partes } = useRota()
  const cliente = useClienteLogada()
  const entradaSegura = useEntradaSegura()
  const raiz = partes[0] ?? ''
  const sub = partes[1]
  const loja = ehAppDaLoja()
  useEffect(() => { if (cliente) registrarVisita(raiz) }, [raiz, cliente])

  // Demonstração: só entra como cliente de exemplo quando pedida (#/demo ou o botão "Cliente demo").
  // Quem abre o link vê o onboarding e o cadastro, como a cliente de verdade.
  useEffect(() => {
    if (raiz !== 'demo' || !modoNuvem()) return
    void entrarDemo().then((ok) => substituir(ok ? '/inicio' : '/'))
  }, [raiz])
  useLayoutEffect(() => {
    if (raiz !== 'demo' || modoNuvem()) return
    try { sessionStorage.removeItem('imperio-demo-saiu') } catch { /* sem sessionStorage */ }
    entrar('demo')
    navegar('/inicio')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raiz])

  useEffect(() => {
    if (cliente) {
      verificarEventos(cliente.id)
      // ciclo de 4 semanas terminou: o método fecha, decide a fase e abre o próximo sozinho
      const novo = renovarCicloSePreciso(cliente)
      // o ciclo que acabou de fechar vira a revelação do resultado (tela cheia, uma vez)
      const fechado = novo && ultimoCicloCompleto(cliente.id)
      if (fechado) marcarRevelacao(cliente.id, fechado.inicio)
      else if (novo) { tocar('aviso'); toast(novo.mudou ? `Novo ciclo: fase ${FASES[novo.fase].nome}. ${novo.texto}` : `Seu novo ciclo de 4 semanas começou. ${novo.texto}`) }
      void avisarCronograma(cliente)
    }
    // roda ao entrar e ao trocar de tela principal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cliente?.id, raiz])

  // lembretes com o app fechado: agenda atualizada no servidor e inscrição do aparelho renovada
  const cronograma = useCronograma(cliente?.id ?? '')
  const revelacaoPendente = useRevelacaoPendente(cliente?.id ?? '')
  const diarioDoDia = useDiario(cliente?.id ?? '') // o aviso do diário de hoje sai da lista quando ela registra
  useEffect(() => {
    if (cliente) void enviarAgenda(cliente)
  }, [cliente, cronograma, diarioDoDia])
  useEffect(() => {
    if (cliente && modoNuvem()) void import('./lib/push').then((m) => m.inscreverAparelho())
  }, [cliente?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // app do iPhone: o diário feito na tela sem internet entra na conta quando a página abre
  useEffect(() => {
    if (cliente && temApp()) void trazerDiarioDoApp(cliente.id)
  }, [cliente?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.classList.add('app-cliente')
  }, [])

  // app das lojas: o servidor deixa de mandar avisos de período grátis e de pagamento para esta conta
  useEffect(() => {
    const qual = qualLoja()
    if (cliente && qual && modoNuvem()) void avisarAppDaLoja(qual)
  }, [cliente?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // app das lojas: venda, assinatura e página de baixar não existem lá dentro
  useLayoutEffect(() => {
    if (loja && FORA_DO_APP_DA_LOJA.includes(raiz)) substituir(cliente ? '/inicio' : '/')
  }, [loja, raiz, cliente])

  // Link/QR Code da Império (#/imperio/<unidade>): guarda o convite neste aparelho e segue para a entrada
  // (quem já tem conta vai para o Início).
  useLayoutEffect(() => {
    if (raiz !== 'imperio') return
    guardarConvite(sub)
    substituir(cliente ? '/inicio' : '/')
  }, [raiz, sub, cliente])

  // Endereço que não existe: leva para a tela inicial em vez de mostrar um beco sem saída.
  const ehDemo = raiz === 'demo'
  const PUBLICAS = ['conheca', 'baixar', 'ajuda', 'suporte', 'privacidade', 'termos', 'redefinir-senha', 'excluir-conta']
  const conhecida = !raiz || raiz === 'imperio' || PUBLICAS.includes(raiz) || (raiz in ROTAS_CLIENTE && (!sub || (ROTAS_CLIENTE[raiz] && ETAPAS_VALIDAS.includes(sub)) || (raiz === 'pesquisa' && (sub === '1' || sub === '3')) || (raiz === 'jornada' && !!capituloPorId(sub))))
  useLayoutEffect(() => { if (!conhecida && !ehDemo) substituir(cliente ? '/inicio' : '/') }, [conhecida, ehDemo, cliente])
  if ((!conhecida && !ehDemo) || raiz === 'imperio' || (loja && FORA_DO_APP_DA_LOJA.includes(raiz))) return null

  if (estaCarregando() || (raiz === 'demo' && modoNuvem()))
    return <div className="carregando-tela"><MarcaMeuLiso tamanho="md" /><Carregando /></div>

  const lateral = (
    <aside className="lateral-marca" aria-hidden>
      <Foto chave="retrato" />
      <MarcaMeuLiso tamanho="sm" horizontal />
      <Script>Seu cabelo, do seu jeito</Script>
      <p>Cronograma capilar, diário e evolução para todo tipo de cabelo.{loja ? '' : ' Instale no celular para a melhor experiência.'}</p>
    </aside>
  )
  const publica = (conteudo: ReactNode) => <>{lateral}<div className="app">{conteudo}<Toaster /></div></>

  // Telas públicas (com ou sem login)
  if (raiz === 'conheca') return <><Vendas /><Toaster /></>
  if (raiz === 'baixar') return <><Baixar /><Toaster /></>
  if (raiz === 'ajuda') return publica(<Ajuda cliente={cliente} />)
  // página de suporte (link da ficha nas lojas): abre sem login, com o contato no topo
  if (raiz === 'suporte') return publica(<Ajuda cliente={cliente} suporte />)
  if (raiz === 'privacidade') return publica(<Privacidade />)
  if (raiz === 'termos') return publica(<Termos />)
  if (raiz === 'redefinir-senha') return publica(<RedefinirSenha />)
  if (raiz === 'excluir-conta') return publica(<ExcluirConta />)

  if (!cliente || entradaSegura) {
    return <>{lateral}<Entrada /><Toaster /><CamadaConfete /></>
  }

  let tela
  switch (raiz) {
    case 'cuidados': tela = sub ? <EtapaCuidado cliente={cliente} etapa={sub as 'H' | 'N' | 'R'} /> : <Cuidados cliente={cliente} />; break
    case 'diario': tela = <Diario cliente={cliente} />; break
    case 'evolucao': tela = <Evolucao cliente={cliente} />; break
    case 'diagnostico': case 'teste-da-mecha': tela = <Diagnostico cliente={cliente} />; break
    case 'dicas': tela = <Dicas cliente={cliente} />; break
    case 'notificacoes': tela = <Notificacoes cliente={cliente} />; break
    case 'perfil': tela = <Perfil cliente={cliente} />; break
    case 'perfil-cabelo': tela = <PerfilCabelo cliente={cliente} />; break
    case 'configuracoes': tela = <Configuracoes cliente={cliente} />; break
    case 'avisos': tela = <Avisos cliente={cliente} />; break
    case 'numeros': tela = <Numeros cliente={cliente} />; break
    case 'calendario': tela = <Calendario cliente={cliente} />; break
    case 'fase': tela = <Fase cliente={cliente} />; break
    case 'assinatura': tela = <Assinatura cliente={cliente} />; break
    case 'opiniao': tela = <Opiniao />; break
    case 'pesquisa': tela = <Pesquisa key={sub} cliente={cliente} semana={sub === '3' ? 3 : 1} />; break
    case 'assistente': tela = <Assistente cliente={cliente} />; break
    case 'jornada': tela = <Jornada cliente={cliente} capitulo={sub} />; break
    default: tela = <Inicio cliente={cliente} />
  }
  // período grátis acabou e sem assinatura: as telas de uso mostram a assinatura; conta, ajuda e avisos seguem abertos
  // no app das lojas ninguém fica bloqueado: lá o app é grátis
  const bloqueada = !loja && cliente.acesso?.liberado === false && !TELAS_LIVRES.includes(raiz)
  if (bloqueada) tela = <Assinatura cliente={cliente} bloqueio />
  const aba = ABA_DA_ROTA[raiz] ?? (ABAS.some((a) => a.id === raiz) ? raiz : 'inicio')
  /* a tela entra pelo lado para onde a aba está: Cronograma→Diário vem da direita, o contrário vem da esquerda */
  const indiceAba = ABAS.findIndex((a) => a.id === aba)
  const direcaoAba = indiceAba > indiceAbaAnterior.current ? 1 : indiceAba < indiceAbaAnterior.current ? -1 : 0
  indiceAbaAnterior.current = indiceAba

  return (
    <div className="layout-app">
    <div className="app">
      {!modoNuvem() && raiz === 'inicio' && <p className="faixa-demo">Demonstração: dados de exemplo guardados neste aparelho.</p>}
      {!loja && raiz === 'inicio' && cliente.acesso?.motivo === 'gratis' && (cliente.acesso.diasRestantes ?? 9) <= 3 && (
        <button className="faixa-gratis" onClick={() => navegar('/assinatura')}>
          {cliente.acesso.diasRestantes === 1 ? 'Hoje é o último dia do seu período grátis' : `Faltam ${cliente.acesso.diasRestantes} dias do seu período grátis`}
          <span>Ver assinatura</span>
        </button>
      )}
      <AnimatePresence>
        {revelacaoPendente && (() => {
          const ciclo = ultimoCicloCompleto(cliente.id, revelacaoPendente)
          return ciclo ? <Revelacao key="revelacao" cliente={cliente} ciclo={ciclo} onFechar={() => limparRevelacao(cliente.id)} /> : null
        })()}
      </AnimatePresence>
      <AnimatePresence mode="wait" initial={false} custom={direcaoAba}>
        <motion.main
          key={raiz + (sub ?? '') + (bloqueada ? ':bloqueio' : '')}
          custom={direcaoAba}
          variants={VAI_E_VEM}
          initial="entra"
          animate="fica"
          exit="sai"
          transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {tela}
        </motion.main>
      </AnimatePresence>
      <BarraAbas itens={ABAS} ativa={aba} onTrocar={(id) => navegar(`/${id}`)} topo={<MarcaMeuLiso tamanho="sm" horizontal />} />
      <Toaster />
      <CamadaConfete />
    </div>
    </div>
  )
}
