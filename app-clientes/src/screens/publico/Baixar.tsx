/**
 * Página de download (/baixar): leva a pessoa do link até o app instalado.
 * Enquanto o Meu Liso não está nas lojas, ele instala como app pelo navegador (PWA):
 * Android com um toque, iPhone em 3 passos e, no computador, um QR code para abrir no celular.
 */
import { MotionConfig } from 'motion/react'
import { Download, MoreVertical, Share, Smartphone, SquarePlus, Sparkles } from 'lucide-react'
import { Botao, MarcaMeuLiso } from '../../ds/componentes'
import { QR, toast } from '../../ds/extras'
import { instalarAgora, useInstalacao } from '../../lib/instalar'
import { navegar } from '../../lib/rotas'
import { Celular, SelosLojas } from './Vendas'
import './baixar.css'

const noCelular = () => /android|mobile/i.test(navigator.userAgent)
const ENDERECO = () => `${location.origin}${import.meta.env.BASE_URL}`

export function Baixar() {
  const { modo } = useInstalacao()

  const instalar = async () => {
    if (await instalarAgora()) toast('Pronto! O Meu Liso está na sua tela inicial.')
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="vendas baixar">
        <header className="vd-topo">
          <div className="vd-container vd-topo__linha">
            <button className="baixar__marca" onClick={() => navegar('/conheca')} aria-label="Conheça o Meu Liso"><MarcaMeuLiso tamanho="sm" horizontal /></button>
            <Botao tamanho="sm" bloco={false} variante="contorno" onClick={() => navegar('/')}>Entrar</Botao>
          </div>
        </header>

        <section className="vd-hero">
          <div className="vd-container vd-hero__grade">
            <div className="vd-hero__texto">
              <span className="vd-rotulo">Grátis · Android, iPhone e computador</span>
              <h1 className="vd-titulo">Baixe o <span className="vd-marcador">Meu Liso</span></h1>
              <p className="vd-hero__sub">Instale em segundos, sem loja e sem ocupar espaço. O app abre da tela inicial, igual aos outros, e te lembra do cronograma.</p>

              {modo === 'instalado' && (
                <div className="baixar__caixa">
                  <strong>Você já está usando o app.</strong>
                  <Botao bloco={false} icone={Sparkles} onClick={() => navegar('/')}>Abrir o Meu Liso</Botao>
                </div>
              )}
              {modo === 'nativo' && (
                <div className="baixar__caixa">
                  <strong>Seu navegador instala o app com um toque.</strong>
                  <Botao bloco={false} icone={Download} onClick={instalar}>Instalar agora</Botao>
                </div>
              )}
              {modo === 'ios' && (
                <div className="baixar__caixa">
                  <strong>No iPhone, são 3 toques no Safari:</strong>
                  <PassosIPhone />
                </div>
              )}
              {modo === 'manual' && noCelular() && (
                <div className="baixar__caixa">
                  <strong>No Android, são 3 toques no Chrome:</strong>
                  <PassosAndroid />
                </div>
              )}
              {modo === 'manual' && !noCelular() && (
                <div className="baixar__caixa baixar__caixa--qr">
                  <QR valor={ENDERECO()} tamanho={150} />
                  <div>
                    <strong>Abra no seu celular</strong>
                    <p>Aponte a câmera do celular para o código e instale por lá. Ou siga os passos do seu aparelho, logo abaixo.</p>
                  </div>
                </div>
              )}

              <SelosLojas />
              <p className="baixar__nota">Na App Store e no Google Play em breve. Hoje a instalação é pelo navegador, e é a mesma versão do app.</p>
            </div>
            <div className="vd-hero__visual">
              <span className="vd-hero__brilho" aria-hidden />
              <Celular n="plano" alt="Tela Seu plano do app Meu Liso" className="vd-celular--tras" />
              <Celular n="inicio" alt="Tela inicial do app Meu Liso" className="vd-celular--frente" />
            </div>
          </div>
        </section>

        <section className="vd-secao vd-secao--nude">
          <div className="vd-container">
            <div className="vd-cabeca">
              <span className="vd-rotulo">Passo a passo</span>
              <h2 className="vd-titulo vd-titulo--secao">Escolha o seu <span className="vd-marcador">aparelho</span></h2>
            </div>
            <div className="vd-grade vd-grade--3 baixar__aparelhos">
              <article className="vd-cartao baixar__aparelho">
                <h3><Smartphone size={20} /> iPhone e iPad</h3>
                <p className="suave">Use o Safari.</p>
                <PassosIPhone />
              </article>
              <article className="vd-cartao baixar__aparelho">
                <h3><Smartphone size={20} /> Android</h3>
                <p className="suave">Use o Chrome.</p>
                <PassosAndroid />
              </article>
              <article className="vd-cartao baixar__aparelho">
                <h3><Smartphone size={20} /> Computador</h3>
                <p className="suave">Chrome ou Edge.</p>
                <ol className="baixar__passos">
                  <li><Download size={18} /> <span>Na barra de endereço, clique no ícone <strong>Instalar</strong>.</span></li>
                  <li><SquarePlus size={18} /> <span>Confirme. O app abre numa janela só dele.</span></li>
                </ol>
              </article>
            </div>
            <div className="vd-centro">
              <p className="suave">Prefere não instalar agora?</p>
              <Botao bloco={false} variante="contorno" icone={Sparkles} onClick={() => navegar('/')}>Usar no navegador</Botao>
            </div>
          </div>
        </section>

        <footer className="baixar__rodape">
          <div className="vd-container">
            <button onClick={() => navegar('/conheca')}>Conheça o app</button>
            <button onClick={() => navegar('/ajuda')}>Ajuda</button>
            <button onClick={() => navegar('/privacidade')}>Privacidade</button>
            <button onClick={() => navegar('/termos')}>Termos</button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}

function PassosIPhone() {
  return (
    <ol className="baixar__passos">
      <li><Share size={18} /> <span>Toque em <strong>Compartilhar</strong>, na barra de baixo.</span></li>
      <li><SquarePlus size={18} /> <span>Role e toque em <strong>Adicionar à Tela de Início</strong>.</span></li>
      <li><Download size={18} /> <span>Toque em <strong>Adicionar</strong>. O Meu Liso aparece junto dos seus apps.</span></li>
    </ol>
  )
}

function PassosAndroid() {
  return (
    <ol className="baixar__passos">
      <li><MoreVertical size={18} /> <span>Toque no menu <strong>⋮</strong>, no canto de cima.</span></li>
      <li><Download size={18} /> <span>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</span></li>
      <li><SquarePlus size={18} /> <span>Confirme. O Meu Liso aparece junto dos seus apps.</span></li>
    </ol>
  )
}
