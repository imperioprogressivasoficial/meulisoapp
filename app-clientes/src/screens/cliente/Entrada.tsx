import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, Eye, EyeOff, MessageCircle } from 'lucide-react'
import { Botao, Campo, CampoAniversario, TituloDestaque } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { IlCabelo, IlCronograma, IlDiagnostico, IlEstrela, IlHidratacao, IlNutricao, IlPrancha, IlReconstrucao, type Icone } from '../../ds/ilustras'
import { cadastrar, clientePorTelefone, enviarCodigo, entrar, entrarComEmail, entrarComProvedor, verificarCodigo } from '../../data/acoes'
import type { DadosProvedor } from '../../data/nuvem'
import { entrarApple, entrarGoogle, idsProvedores, prepararGoogle } from '../../lib/provedores'
import { navegar } from '../../lib/rotas'
import { Intro } from './Intro'
import { MontandoCronograma } from './MontandoCronograma'
import { segurarEntrada } from '../../lib/segurarEntrada'
import { faseDoEstado } from '../../data/metodo'
import { Alinhar, CriandoConta, FichaDoFio, FioDesenhado, Presente, Privacidade, SuaFase } from './Momentos'
import { AberturaFase, BarraFases } from './Fases'
import { FASES_GERAL, FASES_IMPERIO, type IdFase } from '../../data/fases'
import { EntendaFio } from './EntendaFio'
import { VoceSabia, type IdSaiba } from './VoceSabia'
import { festejar } from '../../ds/confete'
import { mensagemErro, modoNuvem, pedirNovaSenha } from '../../data/nuvem'
import { montarPlanoInicial, primeiroNomeDe, type IlustraPlano } from '../../data/perfilCabelo'
import { hojeISO } from '../../lib/regras'
import { urlLocal, urlMenor, type ChaveFoto } from '../../data/fotos'
import type { RespostasOnboarding } from '../../types'
import { CorpoPergunta, OPCIONAL, ORDEM_ONBOARDING, Pergunta, limparRespostas, pularPergunta, vazio, type IdPergunta } from './PerguntasCabelo'
import { BoasVindasImperio, CorpoImperio } from './PerguntasImperio'
import { ehAppDaLoja } from '../../lib/assinatura'
import { DIAS_IMPERIO, ORDEM_IMPERIO, aplicarProgressiva, ehImperio, esquecerConvite, lerConvite, pularImperio, type IdImperio } from '../../data/imperio'
import './entrada.css'

/* ---------- etapas: boas-vindas, perguntas (uma por tela), plano e conta ---------- */
type Passagem = 'privacidade' | 'fio' | 'entenda' | 'ficha' | 'alinhar' | 'fase' | 'presente'
/** Telas que abrem cada parte do primeiro acesso (Fases.tsx). */
type AberturaParte = 'fase-experiencia' | 'fase-cabelo' | 'fase-plano' | 'fase-conta'
type Etapa = 'boas-vindas' | IdPergunta | IdImperio | IdSaiba | Passagem | AberturaParte | 'montando' | 'plano' | 'conta' | 'entrar' | 'esqueci' | 'telefone' | 'codigo' | 'cadastro' | 'cadastro-whats' | 'cadastro-senha' | 'cadastro-niver' | 'criando'
/**
 * O primeiro acesso em partes, cada uma aberta por uma tela de passagem:
 * início (privacidade e nome) → [Império: como foi hoje] → Entenda o seu fio → O seu cabelo (perguntas, com
 * "Você sabia?" e deslizar para alinhar no meio) → O seu plano (ficha, plano e presente) → A sua conta.
 */
const DEPOIS: Partial<Record<IdPergunta, Etapa[]>> = { cabelo: ['saber-formato'], estado: ['saber-dano'], incomodos: ['alinhar'] }
const CABELO: Etapa[] = ORDEM_ONBOARDING.filter((id) => id !== 'nome').flatMap((id): Etapa[] => [id, ...(DEPOIS[id] ?? [])])
const ENTENDA_ATE_PLANO: Etapa[] = ['fio', 'entenda', 'fase-cabelo', ...CABELO, 'fase-plano', 'ficha', 'plano']
const QUIZ: Etapa[] = ['privacidade', 'nome', ...ENTENDA_ATE_PLANO]
/** Clientes da Império (link/QR Code): depois do nome, como foi o atendimento de hoje. */
const QUIZ_IMPERIO: Etapa[] = ['privacidade', 'nome', 'fase-experiencia', ...ORDEM_IMPERIO, ...ENTENDA_ATE_PLANO]
/** Onde começa cada parte (a conta começa no cadastro). */
const INICIO_PARTE: Record<Exclude<IdFase, 'conta'>, Etapa> = { experiencia: 'fase-experiencia', entenda: 'fio', cabelo: 'fase-cabelo', plano: 'fase-plano' }
/** Telas que só passam (sem botão de voltar para elas). */
const SO_PASSA: Etapa[] = ['montando', 'fio', 'alinhar', 'criando', 'fase-experiencia', 'fase-cabelo', 'fase-plano', 'fase-conta']
/** Cadastro (com servidor) em etapas curtas: nome e e-mail, WhatsApp, senha, aniversário. */
const CADASTRO: Etapa[] = ['cadastro', 'cadastro-whats', 'cadastro-senha', 'cadastro-niver']
const ehSaiba = (e: Etapa): e is IdSaiba => e === 'saber-formato' || e === 'saber-dano'
const ehPergunta = (e: Etapa): e is IdPergunta => (ORDEM_ONBOARDING as Etapa[]).includes(e)

const ILUSTRA: Record<IlustraPlano, Icone> = {
  reconstrucao: IlReconstrucao, hidratacao: IlHidratacao, nutricao: IlNutricao, cronograma: IlCronograma,
  prancha: IlPrancha, cabelo: IlCabelo, diario: IlEstrela, diagnostico: IlDiagnostico,
}

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const mascara = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/* ---------- logos oficiais (botões seguem as regras de marca do Google e da Apple) ---------- */
const LogoGoogle = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
)
const LogoApple = () => (
  <svg width="18" height="20" viewBox="0 0 814 1000" aria-hidden fill="currentColor">
    <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
  </svg>
)

const TRANSICAO = { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] as const }

/**
 * Entrar com Google ou Apple (modo conectado). Só aparece quando o servidor tem os IDs dos provedores.
 * Se ainda não existe conta, ela é criada com o que `extra` trouxer (respostas do questionário etc.).
 */
/** Se o servidor tem Google ou Apple ligados (para o texto da tela de cadastro não prometer o que não aparece). */
function useTemProvedor() {
  const [tem, setTem] = useState(false)
  useEffect(() => { let vivo = true; idsProvedores().then((v) => vivo && setTem(!!(v.google || v.apple))); return () => { vivo = false } }, [])
  return tem
}

function BotoesProvedores({ extra }: { extra: Omit<DadosProvedor, 'provedor' | 'token' | 'acesso'> }) {
  const [ids, setIds] = useState<{ google: string | null; apple: string | null } | null>(null)
  const [ocupado, setOcupado] = useState(false)

  async function concluir(d: { provedor: 'google' | 'apple'; token?: string; acesso?: string; nome?: string }) {
    setOcupado(true)
    const ok = await entrarComProvedor({ ...extra, ...d, nome: d.nome || extra.nome })
    setOcupado(false)
    if (ok) { esquecerConvite(); navegar('/inicio') }
  }

  // baixa as fotos do caminho logo no começo: cada tela já abre com a imagem pronta
  useEffect(() => {
    const t = setTimeout(() => {
      const base = import.meta.env.BASE_URL
      const urls = [
        ...(['faseResgate', 'faseFortalecimento', 'faseEquilibrio'] as ChaveFoto[]).map(urlLocal),
        ...(['tipoLiso', 'tipoOndulado', 'tipoCacheado', 'tipoCrespo', 'incFrizz', 'incVolume', 'incDefinicao', 'incPontas', 'incQuebra', 'incOleosidade', 'incBrilho', 'incQueda',
          'comprimentoCurto', 'comprimentoMedio', 'comprimentoLongo', 'comprimentoMuitoLongo', 'fioSaudavel', 'fioRessecado', 'fioDanificado', 'calorNunca', 'calorAsVezes', 'calorSempre', 'mechaAntes'] as ChaveFoto[]).map(urlMenor),
        `${base}img/mecha/q01.webp`, `${base}img/mecha/q39.webp`,
        ...['raiz', 'ciclo', 'anatomia', 'dano'].map((n) => `${base}img/jornada/${n}-640.webp`),
      ]
      urls.forEach((u) => { const img = new Image(); img.decoding = 'async'; img.src = u })
    }, 300)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => { let vivo = true; idsProvedores().then((v) => vivo && setIds(v)); return () => { vivo = false } }, [])
  useEffect(() => { if (ids?.google) void prepararGoogle() }, [ids?.google])

  // no app das lojas só e-mail e senha (o Google não deixa entrar por dentro de um app, e a Apple pede as duas opções juntas)
  if (!ids || (!ids.google && !ids.apple) || ehAppDaLoja()) return null
  return (
    <div className="ob-provedores" aria-busy={ocupado}>
      {ids.google && (
        <button
          type="button" className="ob-provedor ob-provedor--google" disabled={ocupado}
          onClick={async () => {
            try { const acesso = await entrarGoogle(ids.google!); if (acesso) await concluir({ provedor: 'google', acesso }) }
            catch { toast('Não foi possível entrar com o Google agora. Tente de novo.') }
          }}
        >
          <LogoGoogle /> Continuar com o Google
        </button>
      )}
      {ids.apple && (
        <button
          type="button" className="ob-provedor ob-provedor--apple" disabled={ocupado}
          onClick={async () => {
            try { const r = await entrarApple(ids.apple!); if (r) await concluir({ provedor: 'apple', token: r.token, nome: r.nome }) }
            catch { toast('Não foi possível entrar com a Apple agora. Tente de novo.') }
          }}
        >
          <LogoApple /> Continuar com Apple
        </button>
      )}
      <p className="ob-letras">Ao continuar com Google ou Apple, você aceita os <LinkLegal rota="/termos">Termos de Uso</LinkLegal> e a <LinkLegal rota="/privacidade">Política de Privacidade</LinkLegal>. Não postamos nada nas suas redes.</p>
      <div className="ob-ou" role="separator"><span>ou com e-mail</span></div>
    </div>
  )
}

/** Links legais abrem em outra aba, para não perder o que já foi respondido. */
const LinkLegal = ({ rota, children }: { rota: string; children: ReactNode }) => (
  <a href={`#${rota}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{children}</a>
)

export function Entrada() {
  const temProvedor = useTemProvedor()
  const [historico, setHistorico] = useState<Etapa[]>(['boas-vindas'])
  const [direcao, setDirecao] = useState(1)
  const etapa = historico[historico.length - 1]!
  // veio pelo link/QR Code da Império?
  const [convite] = useState(lerConvite)
  const quiz = convite ? QUIZ_IMPERIO : QUIZ
  const fases = convite ? FASES_IMPERIO : FASES_GERAL

  // respostas do perfil de cabelo (e, para a Império, do atendimento). O QR Code é entregue no dia da progressiva:
  // a data já conta como hoje (não perguntamos).
  const [r, setR] = useState<RespostasOnboarding>(() => {
    if (!convite) return vazio()
    const hoje = hojeISO()
    return { ...vazio(), ...aplicarProgressiva(vazio(), hoje, hoje), pos: { dataProgressiva: hoje }, imperio: convite.unidade ? { unidade: convite.unidade } : {} }
  })
  const mudar = (p: Partial<RespostasOnboarding>) => setR((x) => ({ ...x, ...p }))
  // a escolha avança depois de um instante: lê as respostas já atualizadas
  const rAtual = useRef(r)
  // corrigindo uma resposta pela ficha: depois dela, volta para a ficha
  const corrigindo = useRef(false)
  useLayoutEffect(() => { rAtual.current = r }, [r])
  // login
  const [tel, setTel] = useState('')
  const [codigo, setCodigo] = useState('')
  const [pedirWhats, setPedirWhats] = useState(false)
  const [whats, setWhats] = useState('')
  // cadastro
  const [nome, setNome] = useState('')
  const [aniversario, setAniversario] = useState('')
  const [aceite, setAceite] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [enviando, setEnviando] = useState(false)
  // conta com e-mail e senha (modo conectado)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [linkPedido, setLinkPedido] = useState(false)
  const digitos = tel.replace(/\D/g, '')
  const digitosWhats = whats.replace(/\D/g, '')

  /** Respostas já chegam ao cadastro: o nome vem preenchido. */
  const preencherCadastro = (resp: RespostasOnboarding) => {
    if (resp.apelido) setNome((n) => n || resp.apelido!.trim())
  }
  const irPara = (e: Etapa) => {
    if (e === 'cadastro') preencherCadastro(r)
    setDirecao(1); setHistorico((h) => [...h, e]); window.scrollTo({ top: 0 })
  }
  const voltar = () => {
    corrigindo.current = false
    setDirecao(-1)
    // a tela "Montando o seu plano" é só uma transição: voltar do plano vai direto à última pergunta
    setHistorico((h) => { let n = h.slice(0, -1); while (n.length > 1 && SO_PASSA.includes(n[n.length - 1]!)) n = n.slice(0, -1); return n.length ? n : h })
    window.scrollTo({ top: 0 })
  }
  /** Avança a partir de uma pergunta (dois toques rápidos não pulam a seguinte). */
  const avancarDe = (de: Etapa) => {
    const r = rAtual.current
    if (corrigindo.current && ehPergunta(de)) {
      corrigindo.current = false
      setDirecao(1)
      setHistorico((h) => (h[h.length - 1] === de ? [...h.slice(0, -2), 'ficha'] : h))
      window.scrollTo({ top: 0 })
      return
    }
    let i = quiz.indexOf(de) + 1
    const pula = (e: Etapa) => (ehPergunta(e) && (pularPergunta(e, r) || (e === 'ultima' && !!r.pos?.dataProgressiva)))
      || (ehImperio(e) && pularImperio(e, r, convite?.unidade))
    while (i < quiz.length && pula(quiz[i]!)) i++
    const proxima: Etapa = (quiz[i] ?? 'plano') === 'plano' ? 'montando' : quiz[i]!
    setDirecao(1)
    setHistorico((h) => (h[h.length - 1] === de ? [...h, proxima] : h))
    window.scrollTo({ top: 0 })
  }

  const origem = convite ? { origem: 'imperio' as const, unidade: r.imperio?.unidade ?? convite.unidade } : {}
  const limpas = limparRespostas(r)
  const respostas: RespostasOnboarding | undefined = limpas && { ...limpas, atualizadoEm: hojeISO() }

  /** Demonstração: não há login de verdade com Google/Apple; segue para o cadastro pedindo o WhatsApp. */
  function comProvedor(provedor: 'google' | 'apple') {
    toast(`Demonstração: no app publicado, aqui abre a sua conta ${provedor === 'google' ? 'Google' : 'Apple'}`)
    setPedirWhats(true)
    irPara('cadastro')
  }

  let tela: ReactNode
  if (etapa === 'boas-vindas' && convite)
    tela = <BoasVindasImperio onComecar={() => irPara('privacidade')} />
  else if (etapa === 'boas-vindas')
    tela = (
      <Intro
        onComecar={() => irPara('privacidade')}
        onTenhoConta={() => irPara(modoNuvem() ? 'entrar' : 'conta')}
        rodape={
          <div className="ob-links">
            {!ehAppDaLoja() && <button onClick={() => navegar('/conheca')}>Conheça o Meu Liso</button>}
            {!modoNuvem() && <button onClick={() => { entrar('demo'); navegar('/inicio') }}>Cliente demo</button>}
          </div>
        }
      />
    )
  else if (ehImperio(etapa))
    tela = <CorpoImperio id={etapa} r={r} mudar={mudar} avancar={() => avancarDe(etapa)} />
  else if (ehPergunta(etapa))
    tela = <CorpoPergunta id={etapa} r={r} mudar={mudar} avancar={() => avancarDe(etapa)} primeiroAcesso />
  else if (ehSaiba(etapa))
    tela = <VoceSabia id={etapa} r={r} avancar={() => avancarDe(etapa)} />
  else if (etapa === 'presente')
    tela = <Presente nome={r.apelido?.trim() ? primeiroNomeDe(r.apelido) : undefined} dias={convite ? DIAS_IMPERIO : undefined} imperio={!!convite} avancar={() => irPara('fase-conta')} />
  else if (etapa === 'fase-conta')
    tela = <AberturaFase titulo="Falta só guardar tudo isso" texto="Crie a sua conta para não perder o seu plano. Leva menos de 1 minuto."
      aoTerminar={() => {
        const prox: Etapa = modoNuvem() ? 'cadastro' : 'conta'
        if (prox === 'cadastro') preencherCadastro(r)
        setDirecao(1); setHistorico((h) => (h[h.length - 1] === 'fase-conta' ? [...h, prox] : h)); window.scrollTo({ top: 0 })
      }} />
  else if (etapa === 'fase-experiencia')
    tela = <AberturaFase titulo={`${primeiroNomeDe(r.apelido ?? '') || 'Agora'}, conta pra gente como foi hoje`}
      texto="Perguntas rápidas sobre a sua progressiva. As respostas vão para a equipe da sua unidade." aoTerminar={() => avancarDe('fase-experiencia')} />
  else if (etapa === 'fase-cabelo')
    tela = <AberturaFase titulo="Agora vamos planejar o seu cuidado"
      texto="Me conta como o seu cabelo é. Com isso, o app monta o seu cronograma." aoTerminar={() => avancarDe('fase-cabelo')} />
  else if (etapa === 'fase-plano')
    tela = <AberturaFase titulo={r.apelido?.trim() ? `Pronto, ${primeiroNomeDe(r.apelido)}. Hora do seu plano` : 'Pronto. Hora do seu plano'}
      texto="Juntamos tudo o que você contou para montar o seu cuidado." aoTerminar={() => avancarDe('fase-plano')} />
  else if (etapa === 'privacidade')
    tela = <Privacidade aoAceitar={() => { setAceite(true); avancarDe('privacidade') }} />
  else if (etapa === 'fio')
    tela = <AberturaFase visual={<FioDesenhado />} titulo={r.apelido?.trim() ? `${primeiroNomeDe(r.apelido)}, cada fio conta uma história` : 'Cada fio conta uma história'}
      texto="Em poucos minutos, você vai entender o seu cabelo como nunca te explicaram." aoTerminar={() => avancarDe('fio')} />
  else if (etapa === 'entenda')
    tela = <EntendaFio aoTerminar={() => avancarDe('entenda')} aoVoltar={voltar} />
  else if (etapa === 'ficha')
    tela = <FichaDoFio r={r} confirmar={() => avancarDe('ficha')} editar={(campo) => { corrigindo.current = true; irPara(campo) }} />
  else if (etapa === 'alinhar')
    tela = <Alinhar aoTerminar={() => avancarDe('alinhar')} />
  else if (etapa === 'fase' && r.estado)
    tela = <SuaFase estado={r.estado} avancar={() => { setDirecao(1); setHistorico((h) => [...h, 'plano']); window.scrollTo({ top: 0 }); setTimeout(() => festejar({ forte: false }), 450) }} />
  else if (etapa === 'montando')
    // a análise abre por cima da tela (a mesma roda do cronograma), com o cálculo da fase
    tela = <MontandoCronograma fase={r.estado ? faseDoEstado(r.estado) : undefined} aoTerminar={() => {
      setDirecao(1)
      const depois: Etapa = r.estado ? 'fase' : 'plano'
      setHistorico((h) => (h[h.length - 1] === 'montando' ? [...h, depois] : h))
      if (!r.estado) setTimeout(() => festejar({ forte: false }), 350)
    }} />
  else if (etapa === 'plano') {
    const plano = montarPlanoInicial(r)
    tela = (
      <>
        <div className="ob-plano__topo">
          <TituloDestaque linha={r.apelido?.trim() ? `${r.apelido.trim()}, seu plano` : 'Seu plano'} destaque="está pronto" tom="lavanda" />
          <p className="ob-texto">Montamos com base nas suas respostas. Tudo isso já fica no seu app.</p>
        </div>
        <div className="ob-plano">
          {plano.cartoes.map((c, i) => {
            const I = ILUSTRA[c.ilustra]
            return (
              <motion.div key={c.id} className={`ob-cartao ob-cartao--${c.tom}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...TRANSICAO, delay: 0.08 * i + 0.1 }}>
                <I size={40} />
                <div>
                  <strong>{c.titulo}</strong>
                  <p>{c.texto}</p>
                </div>
              </motion.div>
            )
          })}
        </div>
        {plano.aviso && <Alerta tom="aviso">{plano.aviso}</Alerta>}
        {/* no app das lojas não há período grátis para apresentar: segue direto para a conta */}
        <div className="ob-rodape"><Botao onClick={() => irPara(ehAppDaLoja() ? 'fase-conta' : 'presente')}>Continuar</Botao></div>
      </>
    )
  }
  else if (etapa === 'criando')
    tela = <CriandoConta nome={r.apelido?.trim() ? primeiroNomeDe(r.apelido) : undefined} dias={convite ? DIAS_IMPERIO : undefined} loja={ehAppDaLoja()} />
  else if (etapa === 'conta')
    tela = (
      <>
        <Pergunta titulo={respostas ? 'Falta pouco!' : 'Que bom te ver'} texto={respostas ? 'Crie sua conta para guardar seu plano, seu diário e sua evolução.' : 'Entre na sua conta do Meu Liso ou crie uma nova.'} />
        <div className="ob-provedores">
          <button className="ob-provedor ob-provedor--google" onClick={() => comProvedor('google')} disabled={enviando}>
            <LogoGoogle /> Continuar com Google
          </button>
          <button className="ob-provedor ob-provedor--apple" onClick={() => comProvedor('apple')} disabled={enviando}>
            <LogoApple /> Continuar com Apple
          </button>
          <Botao icone={MessageCircle} onClick={() => { setPedirWhats(false); irPara('telefone') }} disabled={enviando}>Continuar com WhatsApp</Botao>
        </div>
        <p className="ob-letras">Ao continuar, você concorda com os <LinkLegal rota="/termos">Termos de Uso</LinkLegal> e a <LinkLegal rota="/privacidade">Política de Privacidade</LinkLegal> do Meu Liso. Não postamos nada nas suas redes.</p>
      </>
    )
  else if (etapa === 'entrar')
    tela = (
      <form
        className="pilha"
        onSubmit={async (e) => {
          e.preventDefault()
          setEnviando(true)
          const ok = await entrarComEmail(email.trim(), senha)
          setEnviando(false)
          if (ok) navegar('/inicio')
        }}
      >
        <Pergunta titulo="Que bom te ver" texto="Entre na sua conta do Meu Liso." />
        <BotoesProvedores extra={{}} />
        <Campo rotulo="E-mail" placeholder="Seu e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" aria-label="E-mail" autoFocus />
        <Campo rotulo="Senha" placeholder="Sua senha" type={verSenha ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" aria-label="Senha" />
        <button type="button" className="ob-ver-senha" onClick={() => setVerSenha((v) => !v)}>{verSenha ? <EyeOff size={16} /> : <Eye size={16} />} {verSenha ? 'Ocultar senha' : 'Mostrar senha'}</button>
        <Botao type="submit" disabled={!EMAIL_OK.test(email.trim()) || senha.length < 1 || enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Botao>
        <Botao type="button" variante="texto" onClick={() => irPara('privacidade')}>Ainda não tenho conta</Botao>
        <Botao type="button" variante="texto" onClick={() => { setLinkPedido(false); irPara('esqueci') }}>Esqueci minha senha</Botao>
      </form>
    )
  else if (etapa === 'esqueci')
    tela = linkPedido ? (
      <div className="pilha">
        <Pergunta titulo="Confira o seu e-mail" texto={`Se houver uma conta com ${email.trim()}, enviamos um link para criar uma nova senha. Ele vale por 1 hora.`} />
        <Alerta tom="info">Não chegou em alguns minutos? Olhe a caixa de spam ou promoções.</Alerta>
        <Botao type="button" onClick={voltar}>Voltar para entrar</Botao>
        <Botao type="button" variante="texto" onClick={() => setLinkPedido(false)}>Mandar de novo</Botao>
      </div>
    ) : (
      <form
        className="pilha"
        onSubmit={async (e) => {
          e.preventDefault()
          setEnviando(true)
          try { await pedirNovaSenha(email.trim()); setLinkPedido(true) } catch (err) { toast(mensagemErro(err)) }
          setEnviando(false)
        }}
      >
        <Pergunta titulo="Vamos criar uma nova senha" texto="Digite o e-mail da sua conta. Mandamos um link para você escolher a nova senha." />
        <Campo rotulo="E-mail" placeholder="Seu e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" aria-label="E-mail" autoFocus />
        <Botao type="submit" disabled={!EMAIL_OK.test(email.trim()) || enviando}>{enviando ? 'Enviando…' : 'Enviar link'}</Botao>
      </form>
    )
  else if (etapa === 'telefone')
    tela = (
      <form
        className="pilha"
        onSubmit={(e) => {
          e.preventDefault()
          // Demonstração: o código aparece na tela.
          toast(`Demonstração: seu código é ${enviarCodigo(digitos)}`)
          irPara('codigo')
        }}
      >
        <Pergunta titulo="Entre com seu WhatsApp" texto="Vamos enviar um código de 6 dígitos para confirmar que é você." />
        <Campo rotulo="WhatsApp" placeholder="(11) 99999-9999" value={tel} onChange={(e) => setTel(mascara(e.target.value))} inputMode="tel" autoComplete="tel" aria-label="WhatsApp" autoFocus />
        <Botao type="submit" disabled={digitos.length < 10}>Receber código</Botao>
      </form>
    )
  else if (etapa === 'codigo')
    tela = (
      <form
        className="pilha"
        onSubmit={(e) => {
          e.preventDefault()
          if (!verificarCodigo(digitos, codigo)) return toast('Código incorreto. Confira e tente de novo.')
          const existente = clientePorTelefone(digitos)
          if (existente) {
            entrar(existente.id)
            navegar('/inicio')
          } else { setPedirWhats(false); irPara('cadastro') }
        }}
      >
        <Pergunta titulo="Digite o código" texto={`Enviado para ${tel}`} />
        <Campo rotulo="Código" placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" aria-label="Código" autoFocus style={{ letterSpacing: '.4em', fontWeight: 700 }} />
        <Botao type="submit" disabled={codigo.length !== 6}>Confirmar</Botao>
        <Botao type="button" variante="texto" onClick={() => toast(`Demonstração: seu código é ${enviarCodigo(digitos)}`)}>Reenviar código</Botao>
      </form>
    )
  else {
    const online = modoNuvem()
    const senhaOk = senha.length >= 8
    const emailOk = EMAIL_OK.test(email.trim())
    const nomeOk = nome.trim().length >= 2
    const whatsCompleto = digitosWhats.length >= 10 && digitosWhats.length <= 11
    const whatsOk = online ? whatsCompleto : !pedirWhats || digitosWhats.length >= 10
    const niverOk = /^\d{2}-\d{2}$/.test(aniversario)
    const criarConta = async () => {
      if (!online && pedirWhats && clientePorTelefone(digitosWhats)) return toast('Este WhatsApp já tem cadastro. Entre com "Continuar com WhatsApp".')
      setEnviando(true)
      segurarEntrada(true)
      irPara('criando')
      // a conta é criada enquanto a animação de "criando sua conta" roda (cerca de 5 s); depois o app abre o Início
      const [id] = await Promise.all([cadastrar({
        marketing, nome: nome.trim(), aniversario: aniversario || undefined, onboarding: respostas,
        telefone: online ? digitosWhats : pedirWhats ? digitosWhats : digitos,
        ...(online ? { email: email.trim(), senha } : {}),
        ...origem,
      }), new Promise((ok) => setTimeout(ok, 5800))])
      setEnviando(false)
      segurarEntrada(false)
      if (!id) { setDirecao(-1); setHistorico((h) => (h[h.length - 1] === 'criando' ? h.slice(0, -1) : h)); return } // o erro já apareceu num aviso
      esquecerConvite()
      navegar('/inicio')
    }
    const aceiteTermos = (
      <label className="aceite">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
        <span>Li e aceito os <LinkLegal rota="/termos">Termos de Uso</LinkLegal> e a <LinkLegal rota="/privacidade">Política de Privacidade</LinkLegal>. Minhas respostas sobre o cabelo são usadas só para personalizar o app.</span>
      </label>
    )
    const avancarCadastro = (e: FormEvent, pode: boolean) => {
      e.preventDefault()
      if (!pode) return
      const i = CADASTRO.indexOf(etapa)
      if (i >= 0 && i < CADASTRO.length - 1) irPara(CADASTRO[i + 1]!)
      else void criarConta()
    }
    if (online && etapa === 'cadastro')
      tela = (
        <form className="ob-form ob-cad" onSubmit={(e) => avancarCadastro(e, nomeOk && emailOk)}>
          <Pergunta titulo="Crie a sua conta" texto={temProvedor ? 'Entre com Google ou Apple, ou comece pelo seu nome e e-mail.' : 'Primeiro, o seu nome e o seu e-mail.'} />
          <BotoesProvedores extra={{ onboarding: respostas, nome: nome.trim() || r.apelido?.trim() || undefined, marketing, ...origem }} />
          <Campo rotulo="Nome completo" placeholder="Seu nome e sobrenome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" aria-label="Nome completo" autoFocus={!nome} />
          <Campo rotulo="E-mail" placeholder="Seu melhor e-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" aria-label="E-mail" autoFocus={!!nome} />
          {email.includes('@') && !emailOk && email.length > 5 && <Alerta tom="aviso">Confira o e-mail: falta alguma parte, como o .com.</Alerta>}
          <div className="ob-rodape pilha-sm">
            <Botao type="submit" disabled={!nomeOk || !emailOk}>Continuar</Botao>
            <Botao type="button" variante="texto" onClick={() => irPara('entrar')}>Já tenho conta</Botao>
          </div>
        </form>
      )
    else if (online && etapa === 'cadastro-whats')
      tela = (
        <form className="ob-form ob-cad" onSubmit={(e) => avancarCadastro(e, whatsCompleto)}>
          <Pergunta titulo="Qual é o seu WhatsApp?" texto="Para a equipe do Meu Liso falar com você quando precisar." />
          <Campo rotulo="WhatsApp com DDD" placeholder="(71) 99999-9999" value={whats} onChange={(e) => setWhats(mascara(e.target.value))} inputMode="tel" autoComplete="tel" aria-label="Seu WhatsApp" autoFocus />
          {whats && !whatsCompleto && digitosWhats.length >= 8 && <Alerta tom="aviso">Digite o DDD e o número, por exemplo (71) 99999-9999.</Alerta>}
          <label className="aceite">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
            <span>Quero receber dicas e novidades do Meu Liso pelo WhatsApp (opcional).</span>
          </label>
          <div className="ob-rodape"><Botao type="submit" disabled={!whatsCompleto}>Continuar</Botao></div>
        </form>
      )
    else if (online && etapa === 'cadastro-senha')
      tela = (
        <form className="ob-form ob-cad" onSubmit={(e) => avancarCadastro(e, senhaOk)}>
          <Pergunta titulo="Crie uma senha" texto="Com ela você entra no app em qualquer celular." />
          <Campo rotulo="Senha" placeholder="Mínimo de 8 caracteres" type={verSenha ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" aria-label="Senha" autoFocus />
          <button type="button" className="ob-ver-senha" onClick={() => setVerSenha((v) => !v)}>{verSenha ? <EyeOff size={16} /> : <Eye size={16} />} {verSenha ? 'Ocultar senha' : 'Mostrar senha'}</button>
          <div className="ob-senha-forca" aria-hidden><i style={{ width: `${Math.min(100, (senha.length / 8) * 100)}%` }} className={senhaOk ? 'ok' : ''} /></div>
          <small className="ob-senha-dica">{senhaOk ? 'Senha boa.' : `Faltam ${8 - senha.length} ${8 - senha.length === 1 ? 'caractere' : 'caracteres'}.`}</small>
          <div className="ob-rodape"><Botao type="submit" disabled={!senhaOk}>Continuar</Botao></div>
        </form>
      )
    else if (online && etapa === 'cadastro-niver')
      tela = (
        <form className="ob-form ob-cad" onSubmit={(e) => avancarCadastro(e, niverOk && aceite && !enviando)}>
          <Pergunta titulo="Quando é o seu aniversário?" texto="Só o dia e o mês, para a gente lembrar do seu dia." />
          <CampoAniversario rotulo="Aniversário" valor={aniversario || undefined} onTrocar={(v) => setAniversario(v ?? '')} />
          {aceiteTermos}
          <div className="ob-rodape"><Botao type="submit" disabled={!niverOk || !aceite || enviando}>{enviando ? 'Criando…' : 'Criar minha conta'}</Botao></div>
        </form>
      )
    else
      tela = (
      <form className="pilha" onSubmit={(e) => { e.preventDefault(); void criarConta() }}>
        <Pergunta titulo="Faça seu cadastro" texto="Só o essencial para guardar o seu plano." />
        <Campo rotulo="Nome completo" placeholder="Como você quer ser chamada" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" aria-label="Nome completo" />
        {pedirWhats && (
          <>
            <Campo rotulo="Seu WhatsApp (para entrar na conta)" placeholder="(11) 99999-9999" value={whats} onChange={(e) => setWhats(mascara(e.target.value))} inputMode="tel" autoComplete="tel" aria-label="Seu WhatsApp" required />
            {whats && digitosWhats.length < 10 && <Alerta tom="aviso">Digite o DDD e o número, por exemplo (11) 99999-9999.</Alerta>}
          </>
        )}
        <CampoAniversario rotulo="Aniversário (opcional)" valor={aniversario || undefined} onTrocar={(v) => setAniversario(v ?? '')} />
        {aceiteTermos}
        <label className="aceite">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <span>Quero receber dicas e novidades do Meu Liso pelo WhatsApp (opcional).</span>
        </label>
        <Botao type="submit" disabled={!nomeOk || !aceite || !whatsOk || enviando}>
          {enviando ? 'Criando…' : 'Criar minha conta'}
        </Botao>
      </form>
    )
  }

  /** Em que parte ela está e quanto dessa parte já foi (para o topo). */
  const parteDe = (e: Etapa): { id: IdFase | null; fracao: number } | null => {
    const c = CADASTRO.indexOf(e)
    if (c >= 0) return modoNuvem() ? { id: 'conta', fracao: (c + 1) / CADASTRO.length } : null
    if (e === 'presente') return { id: 'plano', fracao: 1 }
    const i = quiz.indexOf(e)
    if (i < 0) return null
    let id: IdFase | null = null, ini = 0, fim = quiz.length
    const comInicio = fases.filter((f) => f.id !== 'conta').map((f) => ({ id: f.id, s: quiz.indexOf(INICIO_PARTE[f.id as Exclude<IdFase, 'conta'>]) })).filter((x) => x.s >= 0)
    comInicio.forEach((x, k) => { if (x.s <= i) { id = x.id; ini = x.s; fim = comInicio[k + 1]?.s ?? quiz.length } })
    return { id, fracao: id ? (i - ini + 1) / Math.max(1, fim - ini) : 0 }
  }
  const parte = parteDe(etapa)
  // o nome abre o caminho e aparece nas perguntas seguintes: não dá para pular
  const podePular = ehPergunta(etapa) && etapa !== 'nome' && OPCIONAL[etapa]
  return (
    <div className="ob">
      {!['boas-vindas', 'montando', 'fio', 'alinhar', 'entenda', 'fase', 'criando', ...SO_PASSA].includes(etapa) && (
        <header className="ob-topo">
          <button className="ob-voltar" onClick={voltar} aria-label="Voltar"><ChevronLeft size={22} /></button>
          {parte ? <BarraFases fases={fases} atual={parte.id} fracao={parte.fracao} /> : <span />}
          {podePular ? <button className="ob-pular" onClick={() => avancarDe(etapa)}>Pular</button> : <span className="ob-topo__espaco" />}
        </header>
      )}
      <AnimatePresence mode="wait" initial={false} custom={direcao}>
        <motion.section
          key={etapa}
          className={`ob-tela ob-tela--${etapa}`}
          custom={direcao}
          variants={{
            entra: (d: number) => ({ opacity: 0, x: 28 * d }),
            fica: { opacity: 1, x: 0 },
            sai: (d: number) => ({ opacity: 0, x: -28 * d }),
          }}
          initial="entra"
          animate="fica"
          exit="sai"
          transition={TRANSICAO}
        >
          {tela}
        </motion.section>
      </AnimatePresence>
    </div>
  )
}
