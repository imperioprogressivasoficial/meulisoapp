/**
 * Página de vendas do app (/conheca): segue a estrutura das páginas de app de saúde
 * (topo com nota e selos das lojas, celular com cartões flutuando, recursos um a um com a tela
 * real, "por que", dúvidas e rodapé), nas cores do Meu Liso. A barra do topo segue o padrão
 * limpo de site de produto: marca à esquerda, links e dois botões à direita; no celular,
 * menu de tela inteira. Sem "usar no navegador" e sem atalho para o diagnóstico.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { CalendarCheck2, Check, ChevronDown, ChevronRight, HeartHandshake, LockKeyhole, ShieldCheck, X } from 'lucide-react'
import { MarcaMeuLiso, SimboloMeuLiso } from '../../ds/componentes'
import { toast } from '../../ds/extras'
import { navegar } from '../../lib/rotas'
import { INCLUSO, PLANOS, ehAppDaLoja } from '../../lib/assinatura'
import './vendas.css'
import './vendas-flo.css'

const tela = (n: string) => `${import.meta.env.BASE_URL}img/telas/${n}.webp`

/* ---------- celular com uma tela real do app ---------- */
export function Celular({ n, alt, className }: { n: string; alt: string; className?: string }) {
  return (
    <div className={['vd-celular', className].filter(Boolean).join(' ')}>
      <span className="vd-celular__ilha" aria-hidden />
      <img src={tela(n)} alt={alt} loading="lazy" decoding="async" draggable={false} />
    </div>
  )
}

/* ---------- selos das lojas (app ainda não publicado nas lojas) ---------- */
function LogoApple() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden fill="currentColor">
      <path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.24 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.85.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.3-.88-2.32-3.52zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.69-.92 2.68.97.08 1.96-.49 2.56-1.23z" />
    </svg>
  )
}
function LogoPlay() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      <path d="M3.6 2.4 13.3 12l-9.7 9.6c-.35-.2-.6-.6-.6-1.1V3.5c0-.5.25-.9.6-1.1z" fill="#2196F3" />
      <path d="M16.6 8.7 13.3 12 3.6 2.4c.1-.06.22-.1.35-.12.3-.04.6.02.88.18l11.77 6.24z" fill="#4CAF50" />
      <path d="M16.6 15.3 4.83 21.54c-.28.16-.58.22-.88.18-.13-.02-.25-.06-.35-.12L13.3 12l3.3 3.3z" fill="#F44336" />
      <path d="M20.4 12c0 .5-.27.96-.7 1.2l-3.1 2.1L13.3 12l3.3-3.3 3.1 2.1c.43.24.7.7.7 1.2z" fill="#FFC107" />
    </svg>
  )
}
const avisarLoja = (loja: string) => toast(`O Meu Liso chega em breve na ${loja}. Toque em Baixar o app para instalar agora.`)
export function SelosLojas({ claro }: { claro?: boolean }) {
  return (
    <div className={`vd-lojas${claro ? ' vd-lojas--claro' : ''}`}>
      <button className="vd-loja" onClick={() => avisarLoja('App Store')} aria-label="Em breve na App Store">
        <LogoApple />
        <span><small>Em breve na</small><strong>App Store</strong></span>
      </button>
      <button className="vd-loja" onClick={() => avisarLoja('Google Play')} aria-label="Em breve no Google Play">
        <LogoPlay />
        <span><small>Em breve no</small><strong>Google Play</strong></span>
      </button>
    </div>
  )
}

/* ---------- barra do topo ---------- */
const ease = [0.2, 0.8, 0.2, 1] as const
const rolar = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

type LinkNav = { rotulo: string; acao: () => void }
function IconeMenu() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M3 6h16M3 11h16M8 16h11" />
    </svg>
  )
}

export function NavSite({ links = [] }: { links?: LinkNav[] }) {
  const [aberto, setAberto] = useState(false)
  const [rolou, setRolou] = useState(false)
  useEffect(() => {
    const f = () => setRolou(window.scrollY > 8)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    if (!aberto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.documentElement.style.overflow = 'hidden'
    window.addEventListener('keydown', tecla)
    return () => { document.documentElement.style.overflow = ''; window.removeEventListener('keydown', tecla) }
  }, [aberto])
  const ir = (f: () => void) => () => { setAberto(false); f() }
  const todos: LinkNav[] = [...links, { rotulo: 'Ajuda', acao: () => navegar('/ajuda') }]
  return (
    <header className={`vs-nav${rolou ? ' vs-nav--rolou' : ''}`}>
      <div className="vs-nav__linha">
        <button className="vs-nav__marca" onClick={() => navegar('/conheca')} aria-label="Meu Liso, início"><MarcaMeuLiso tamanho="sm" horizontal /></button>
        <nav className="vs-nav__links" aria-label="Principal">
          {links.map((l) => <button key={l.rotulo} className="vs-nav__link" onClick={l.acao}>{l.rotulo}</button>)}
          <button className="vs-nav__link" onClick={() => navegar('/')}>Entrar</button>
          <button className="vs-btn vs-btn--contorno" onClick={() => navegar('/ajuda')}>Ajuda</button>
          <button className="vs-btn vs-btn--cheio" onClick={() => navegar('/baixar')}>Baixar o app</button>
        </nav>
        <button className="vs-nav__menu" onClick={() => setAberto(true)} aria-label="Abrir menu" aria-expanded={aberto}><IconeMenu /></button>
      </div>

      <AnimatePresence>
        {aberto && (
          <motion.div className="vs-menu" role="dialog" aria-modal="true" aria-label="Menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="vs-nav__linha">
              <MarcaMeuLiso tamanho="sm" horizontal />
              <button className="vs-nav__menu" onClick={() => setAberto(false)} aria-label="Fechar menu" autoFocus><X size={22} strokeWidth={1.6} /></button>
            </div>
            <ul className="vs-menu__lista">
              {[...todos, { rotulo: 'Entrar', acao: () => navegar('/') }].map((l, i) => (
                <motion.li key={l.rotulo} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i + 0.05, duration: 0.25, ease }}>
                  <button onClick={ir(l.acao)}><span>{l.rotulo}</span><ChevronRight size={20} strokeWidth={1.5} /></button>
                </motion.li>
              ))}
            </ul>
            <div className="vs-menu__botoes">
              <button className="vs-btn vs-btn--contorno" onClick={ir(() => navegar('/ajuda'))}>Ajuda</button>
              <button className="vs-btn vs-btn--cheio" onClick={ir(() => navegar('/baixar'))}>Baixar o app</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/* ---------- animações ---------- */
function Surge({ children, atraso = 0, className, y = 28 }: { children: ReactNode; atraso?: number; className?: string; y?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7, delay: atraso, ease }}>
      {children}
    </motion.div>
  )
}

/** Cartão que flutua em volta do celular do topo. */
function Flutua({ children, className, atraso, amplitude = 8 }: { children: ReactNode; className: string; atraso: number; amplitude?: number }) {
  return (
    <motion.div className={`vf-flutua ${className}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: atraso, duration: 0.6, ease }}>
      <motion.div animate={{ y: [0, -amplitude, 0] }} transition={{ duration: 5 + atraso, repeat: Infinity, ease: 'easeInOut' }}>{children}</motion.div>
    </motion.div>
  )
}

/* ---------- conteúdo ---------- */
const RECURSOS: { n: string; alt: string; titulo: string; texto: string }[] = [
  { n: 'inicio', alt: 'Tela Início do Meu Liso com o cuidado do dia', titulo: 'Saiba o que fazer hoje', texto: 'O Início mostra o cuidado do dia, quanto falta para o próximo e o que vale para o seu tipo de cabelo. Abriu, já sabe.' },
  { n: 'cronograma', alt: 'Tela do cronograma capilar', titulo: 'Siga o seu cronograma capilar', texto: 'Hidratação, nutrição e reconstrução organizadas em 4 semanas, na ordem que o seu fio precisa. Você marca o que fez e vê o ciclo andar.' },
  { n: 'hidratacao', alt: 'Tela com o passo a passo da hidratação', titulo: 'Faça cada etapa do jeito certo', texto: 'Para que serve, quanto tempo deixar agir e como aplicar, em linguagem simples, para fazer em casa sem erro.' },
  { n: 'diario', alt: 'Tela do diário do cabelo', titulo: 'Descubra o que funciona com você', texto: 'Um minuto por dia para registrar frizz, brilho e maciez. Com o tempo, o gráfico mostra o que muda quando você muda a rotina.' },
  { n: 'plano', alt: 'Tela Seu plano está pronto', titulo: 'Um plano que é só seu', texto: 'Liso, ondulado, cacheado ou crespo, com química ou sem: você responde perguntas rápidas e o app monta o plano a partir disso.' },
]

const PORQUE: { icone: typeof CalendarCheck2; titulo: string; link?: string; acao?: () => void }[] = [
  { icone: CalendarCheck2, titulo: 'Cada cuidado no dia certo', link: 'Veja como funciona', acao: () => rolar('recursos') },
  { icone: LockKeyhole, titulo: 'Seus dados ficam só com você', link: 'Nossa política de privacidade', acao: () => navegar('/privacidade') },
  { icone: HeartHandshake, titulo: 'Feito por quem cuida de cabelo de verdade', link: 'Fale com a nossa equipe', acao: () => navegar('/ajuda') },
]

const TIPOS_FAIXA = ['Liso', 'Ondulado', 'Cacheado', 'Crespo', 'Com química', 'Sem química', 'Fio fino', 'Fio grosso']

const PERGUNTAS: { p: string; r: string }[] = [
  { p: 'Quanto custa?', r: 'A primeira semana é grátis, sem cartão. Depois, você escolhe: R$ 19,90 por mês ou R$ 97,90 por ano (sai por R$ 8,16 por mês).' },
  { p: 'Como eu assino?', r: 'Escolha o plano aqui nesta página e pague com cartão, Pix ou boleto. Use na compra o mesmo e-mail da sua conta no app: o acesso é liberado sozinho, em poucos minutos.' },
  { p: 'Posso cancelar?', r: 'Pode, quando quiser e sem multa. Você continua com acesso até o fim do período já pago. E tem 7 dias de garantia: se não gostar, devolvemos o valor.' },
  { p: 'Como eu baixo o app?', r: 'Toque em Baixar o app. Em segundos ele fica na tela inicial do seu celular, como qualquer outro app. Na App Store e no Google Play, chega em breve.' },
  { p: 'Serve para cabelo cacheado e crespo?', r: 'Sim. O Meu Liso é para todos os tipos de cabelo: liso, ondulado, cacheado e crespo. O cronograma e as dicas mudam conforme as suas respostas.' },
  { p: 'Preciso comprar algum produto específico?', r: 'Não. O app indica o tipo de produto de cada etapa, por exemplo "máscara de hidratação", sem marca. Você usa os que já tem.' },
  { p: 'Substitui um profissional?', r: 'Não. São orientações de cuidado em casa. Queda forte, coceira ou feridas no couro cabeludo pedem um dermatologista.' },
  { p: 'Meus dados ficam seguros?', r: 'Sim. Usamos seus dados só para personalizar o app, nunca vendemos, e você pode baixar ou apagar tudo pelo próprio app.' },
]

function Pergunta({ p, r, aberta, onTrocar, id }: { p: string; r: string; aberta: boolean; onTrocar: () => void; id: string }) {
  return (
    <div className="vf-faq__item">
      <button className="vf-faq__pergunta" aria-expanded={aberta} aria-controls={id} onClick={onTrocar}>
        <span>{p}</span>
        <motion.span className="vf-faq__seta" animate={{ rotate: aberta ? 180 : 0 }} transition={{ duration: 0.25 }}><ChevronDown size={20} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {aberta && (
          <motion.div id={id} className="vf-faq__resposta" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease }}>
            <p>{r}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function GrupoRodape({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className={`vf-rodape__grupo${aberto ? ' aberto' : ''}`}>
      <button className="vf-rodape__titulo" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{titulo}<ChevronDown size={18} /></button>
      <div className="vf-rodape__links">{children}</div>
    </div>
  )
}

export function Vendas() {
  const [aberta, setAberta] = useState<number | null>(null)
  const [loja] = useState(ehAppDaLoja)
  const perguntas = loja ? PERGUNTAS.filter((q) => !['Quanto custa?', 'Como eu assino?', 'Posso cancelar?'].includes(q.p)) : PERGUNTAS
  return (
    <MotionConfig reducedMotion="user">
      <div className="vendas vf">
        <NavSite links={[{ rotulo: 'Recursos', acao: () => rolar('recursos') }, ...(loja ? [] : [{ rotulo: 'Planos', acao: () => rolar('planos') }]), { rotulo: 'Dúvidas', acao: () => rolar('duvidas') }]} />

        {/* ---------- topo ---------- */}
        <section className="vf-hero">
          <div className="vd-container vf-hero__grade">
            <div className="vf-hero__texto">
              <motion.p className="vf-hero__selo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
                <SimboloMeuLiso altura={18} /> by Império Progressivas · Bahia
              </motion.p>
              <motion.h1 className="vf-titulo" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease }}>
                Somos o Meu Liso, o app que organiza o cuidado do seu cabelo
              </motion.h1>
              <motion.p className="vf-hero__sub" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.16, ease }}>
                Cronograma capilar, diário e evolução para cabelo liso, ondulado, cacheado e crespo. Cada cuidado no dia certo, no seu ritmo.
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.24, ease }}>
                <SelosLojas />
              </motion.div>
              <motion.div className="vf-nota" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.7 }}>
                <svg width="46" height="34" viewBox="0 0 46 34" fill="none" aria-hidden>
                  <motion.path d="M44 30C30 31 12 26 5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.8, duration: 0.7, ease }} />
                  <motion.path d="M2 12 5 5l7 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.4, duration: 0.3 }} />
                </svg>
                <span>É grátis e serve para<br />todo tipo de cabelo.</span>
              </motion.div>
            </div>

            <div className="vf-hero__visual">
              <svg className="vf-anel" viewBox="0 0 400 400" aria-hidden>
                <circle cx="200" cy="200" r="180" className="vf-anel__trilho" />
                <motion.circle cx="200" cy="200" r="180" className="vf-anel__arco" transform="rotate(-90 200 200)" initial={{ pathLength: 0 }} animate={{ pathLength: 0.72 }} transition={{ duration: 1.6, delay: 0.3, ease }} />
              </svg>
              <motion.div className="vf-hero__celular" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease }}>
                <Celular n="inicio" alt="Tela Início do app Meu Liso" />
              </motion.div>
              <Flutua className="vf-flutua--a" atraso={0.6}>
                <div className="vf-mini">
                  <small>Diário do cabelo</small>
                  <svg viewBox="0 0 120 40" className="vf-mini__graf" aria-hidden>
                    <motion.path d="M4 30 L22 26 L40 28 L58 18 L76 20 L94 12 L116 8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1, duration: 1.2, ease }} />
                  </svg>
                  <strong>Brilho subindo</strong>
                </div>
              </Flutua>
              <Flutua className="vf-flutua--b" atraso={0.8}>
                <div className="vf-mini">
                  <small>Próximo cuidado</small>
                  <strong>Nutrição em 2 dias</strong>
                </div>
              </Flutua>
              <Flutua className="vf-flutua--c" atraso={1}>
                <div className="vf-mini vf-mini--linha">
                  <span className="vf-mini__bola">3</span>
                  <span><small>Cronograma</small><strong>3 de 8 feitas</strong></span>
                </div>
              </Flutua>
            </div>
          </div>
        </section>

        {/* ---------- faixa de tipos (rolando) ---------- */}
        <div className="vf-faixa" aria-label="Para todo tipo de cabelo">
          <div className="vf-faixa__trilho">
            {[...TIPOS_FAIXA, ...TIPOS_FAIXA].map((t, i) => <span key={i} aria-hidden={i >= TIPOS_FAIXA.length}>{t}</span>)}
          </div>
        </div>

        {/* ---------- o que dá para fazer ---------- */}
        <section className="vf-secao" id="recursos">
          <div className="vd-container">
            <Surge><h2 className="vf-titulo vf-titulo--secao">O que dá para fazer com o Meu Liso?</h2></Surge>
            <div className="vf-recursos">
              {RECURSOS.map((r, i) => (
                <article key={r.n} className={`vf-recurso${i % 2 ? ' vf-recurso--inverso' : ''}`}>
                  <Surge className="vf-recurso__visual" y={48}>
                    <span className="vf-recurso__fundo" aria-hidden />
                    <Celular n={r.n} alt={r.alt} />
                  </Surge>
                  <Surge className="vf-recurso__texto" atraso={0.1}>
                    <h3>{r.titulo}</h3>
                    <p>{r.texto}</p>
                  </Surge>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- planos (só no site; dentro do app das lojas não aparece preço) ---------- */}
        {!loja && (
          <section className="vf-secao vf-secao--planos" id="planos">
            <div className="vd-container">
              <Surge><h2 className="vf-titulo vf-titulo--secao">Comece com 7 dias grátis</h2></Surge>
              <Surge atraso={0.05}><p className="vf-planos__sub">Baixe o app e use tudo por uma semana, sem cartão. Gostou? Escolha o seu plano.</p></Surge>
              <div className="vf-planos">
                {PLANOS.map((p, i) => (
                  <Surge key={p.id} className={`vf-plano${p.destaque ? ' vf-plano--destaque' : ''}`} atraso={0.08 * i + 0.1}>
                    {p.destaque && <span className="vf-plano__etiqueta">Mais escolhido</span>}
                    <span className="vf-plano__nome">{p.nome}</span>
                    <span className="vf-plano__preco">{p.preco}<small> {p.periodo}</small></span>
                    <span className="vf-plano__detalhe">{p.detalhe}</span>
                    <ul>{INCLUSO.map((t) => <li key={t}><Check size={18} strokeWidth={2.2} aria-hidden />{t}</li>)}</ul>
                    <a className={`vs-btn vs-btn--grande ${p.destaque ? 'vs-btn--ouro' : 'vs-btn--cheio'}`} href={p.checkout} target="_blank" rel="noopener">Assinar {p.nome.toLowerCase()}</a>
                  </Surge>
                ))}
              </div>
              <Surge atraso={0.2}>
                <p className="vf-planos__garantia"><ShieldCheck size={20} strokeWidth={1.6} aria-hidden /> Pagamento seguro pela Kiwify, com cartão, Pix ou boleto. 7 dias de garantia. Use o mesmo e-mail da sua conta no app.</p>
              </Surge>
            </div>
          </section>
        )}

        {/* ---------- por que ---------- */}
        <section className="vf-secao vf-secao--porque" id="porque">
          <div className="vd-container">
            <Surge><h2 className="vf-titulo vf-titulo--secao">Por que o Meu Liso?</h2></Surge>
            <div className="vf-porque">
              {PORQUE.map((q, i) => (
                <Surge key={q.titulo} className="vf-porque__item" atraso={0.08 * i}>
                  <q.icone size={40} strokeWidth={1.4} className="vf-porque__icone" />
                  <h3>{q.titulo}</h3>
                  {q.link && <button className="vf-link" onClick={q.acao}>{q.link} <ChevronRight size={16} /></button>}
                </Surge>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- dúvidas ---------- */}
        <section className="vf-secao" id="duvidas">
          <div className="vd-container vd-container--estreito">
            <Surge><h2 className="vf-titulo vf-titulo--secao">Dúvidas sobre o app</h2></Surge>
            <Surge className="vf-faq" atraso={0.08}>
              {perguntas.map((q, i) => (
                <Pergunta key={q.p} id={`vf-faq-${i}`} p={q.p} r={q.r} aberta={aberta === i} onTrocar={() => setAberta(aberta === i ? null : i)} />
              ))}
            </Surge>
          </div>
        </section>

        {/* ---------- chamada final e rodapé ---------- */}
        <footer className="vf-rodape">
          <div className="vd-container">
            <Surge className="vf-rodape__chamada">
              <SimboloMeuLiso altura={44} />
              <h2>Conheça seu cabelo. Cuide do seu jeito.</h2>
              <small>BAIXE O MEU LISO</small>
              <SelosLojas />
              <button className="vs-btn vs-btn--cheio vs-btn--grande" onClick={() => navegar('/baixar')}>Baixar o app</button>
            </Surge>
            <div className="vf-rodape__grupos">
              <GrupoRodape titulo="MEU LISO">
                <button onClick={() => navegar('/baixar')}>Baixar o app</button>
                <button onClick={() => rolar('recursos')}>Recursos</button>
                <button onClick={() => rolar('duvidas')}>Dúvidas</button>
              </GrupoRodape>
              <GrupoRodape titulo="AJUDA">
                <button onClick={() => navegar('/ajuda')}>Central de ajuda</button>
                <button onClick={() => navegar('/')}>Entrar na conta</button>
              </GrupoRodape>
              <GrupoRodape titulo="LEGAL">
                <button onClick={() => navegar('/privacidade')}>Política de Privacidade</button>
                <button onClick={() => navegar('/termos')}>Termos de Uso</button>
              </GrupoRodape>
            </div>
            <p className="vf-rodape__fim">© {new Date().getFullYear()} Meu Liso, by Império Progressivas. Orientações gerais de cuidado em casa, sem substituir um profissional de saúde. Apple e App Store são marcas da Apple Inc. Google Play é marca da Google LLC.</p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
