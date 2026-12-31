import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { BellOff, BellRing, BookOpen, Camera, CalendarHeart, Droplets, Send, Smartphone, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Botao, Cabecalho, Cartao, TituloSecao } from '../../ds/componentes'
import { Alerta, Carregando, toast } from '../../ds/extras'
import { avisoDeTeste, avisosNuvem, mensagemErro, modoNuvem, salvarAvisosNuvem, type PreferenciasAvisos } from '../../data/nuvem'
import { avisosNesteAparelho, ativarAvisos, desativarAvisos, suportaPush } from '../../lib/push'
import { voltar } from '../../lib/rotas'
import { abrirAjustesApp, ativarAvisosApp, avisoDeTesteApp, estadoAvisosApp, temApp } from '../../lib/nativo'
import { guardarPreferenciasApp, reagendarAvisosApp } from '../../lib/avisosApp'
import type { Cliente } from '../../types'
import './avisos.css'

type Permissao = 'ativo' | 'pode-pedir' | 'bloqueado' | 'instalar' | 'sem-suporte'

const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
const instalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

async function lerPermissao(): Promise<Permissao> {
  // app do iPhone: a permissão é do próprio iPhone
  if (temApp()) {
    const e = await estadoAvisosApp()
    return e === 'ligado' ? 'ativo' : e === 'negado' ? 'bloqueado' : e === 'perguntar' ? 'pode-pedir' : 'sem-suporte'
  }
  if (!suportaPush()) return ehIphone() && !instalado() ? 'instalar' : 'sem-suporte'
  if (Notification.permission === 'denied') return 'bloqueado'
  if (Notification.permission === 'granted') return (await avisosNesteAparelho()) ? 'ativo' : 'pode-pedir'
  return 'pode-pedir'
}

const HORAS = Array.from({ length: 15 }, (_, i) => i + 6)
const rotuloHora = (h: number) => `${String(h).padStart(2, '0')}:00`

interface Tipo { id: 'cronograma' | 'diario' | 'evolucao' | 'jornada' | 'dicas'; hora?: 'horaCronograma' | 'horaDiario'; icone: LucideIcon; titulo: string; quando: string; exemplo: [string, string] }
const TIPOS: Tipo[] = [
  { id: 'cronograma', hora: 'horaCronograma', icone: Droplets, titulo: 'Dia de cuidado', quando: 'No dia de cada etapa do cronograma, se ainda não foi feita. Se 2 etapas passarem sem marcar, um aviso para reorganizar', exemplo: ['Hoje é dia de hidratação', '15 a 20 min de pausa. Toque para ver o passo a passo.'] },
  { id: 'diario', hora: 'horaDiario', icone: CalendarHeart, titulo: 'Diário do cabelo', quando: 'Todo dia, só se você ainda não registrou. Se ficar uns dias sem abrir o app, um convite para voltar', exemplo: ['Como está o seu cabelo hoje?', 'Leva um minuto: frizz, brilho e maciez.'] },
  { id: 'evolucao', icone: Camera, titulo: 'Foto da semana', quando: 'Domingo de manhã, se a última foto tem mais de 6 dias', exemplo: ['Foto da semana', 'Mesmo lugar, mesma luz: assim dá para ver a diferença.'] },
  { id: 'jornada', icone: BookOpen, titulo: 'Leitura da semana', quando: 'Quarta à noite, um capítulo da Jornada do fio', exemplo: ['Leitura da semana: Jornada do fio', 'Calor: secador, chapinha e babyliss.'] },
  { id: 'dicas', icone: Sparkles, titulo: 'Dicas de cuidado', quando: 'Sábado de manhã, uma dica rápida. Se você fez progressiva, também as dicas de cada fase até o retoque', exemplo: ['Uma semana de liso', 'Como está o brilho e o frizz? Registrar no diário ajuda.'] },
]

/** Escolha dos lembretes, no modelo dos apps de rotina: cada tipo liga e desliga, com hora e prévia do aviso. */
export function Avisos({ cliente }: { cliente?: Cliente }) {
  const [perm, setPerm] = useState<Permissao | null>(null)
  const [prefs, setPrefs] = useState<PreferenciasAvisos | null>(null)
  const [previa, setPrevia] = useState<Tipo>(TIPOS[0])
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    void lerPermissao().then(setPerm)
    if (modoNuvem()) avisosNuvem().then((r) => { setPrefs(r.preferencias); guardarPreferenciasApp(r.preferencias) }).catch((e) => toast(mensagemErro(e)))
  }, [])
  // app do iPhone: cada mudança nas escolhas refaz os avisos agendados no aparelho
  useEffect(() => { if (prefs && cliente && temApp()) { guardarPreferenciasApp(prefs); void reagendarAvisosApp(cliente) } }, [prefs, cliente])

  const mudar = async (m: Partial<PreferenciasAvisos>) => {
    if (!prefs) return
    const antes = prefs
    setPrefs({ ...prefs, ...m })
    try { setPrefs((await salvarAvisosNuvem(m)).preferencias) } catch (e) { setPrefs(antes); toast(mensagemErro(e)) }
  }

  const ativar = async () => {
    setOcupado(true)
    const ok = temApp() ? await ativarAvisosApp() : await ativarAvisos()
    if (ok && cliente) void reagendarAvisosApp(cliente)
    setPerm(await lerPermissao())
    setOcupado(false)
    toast(ok ? 'Pronto: os lembretes vão chegar neste aparelho.' : 'Os avisos ficaram desligados. Dá para ligar nos ajustes do celular.')
  }

  const testar = async () => {
    setOcupado(true)
    if (temApp()) {
      const ok = await avisoDeTesteApp()
      setOcupado(false)
      toast(ok ? 'Aviso marcado: ele chega em 5 segundos. Pode bloquear a tela para ver.' : 'Os avisos estão desligados nos Ajustes do iPhone.')
      return
    }
    try {
      const { enviados } = await avisoDeTeste()
      toast(enviados ? 'Aviso enviado. Ele chega em alguns segundos.' : 'Nenhum aparelho com avisos ativos.')
    } catch (e) { toast(mensagemErro(e)) } finally { setOcupado(false) }
  }

  return (
    <>
      <Cabecalho titulo="Lembretes" onVoltar={() => voltar('/configuracoes')} />
      <div className="tela avisos">
        <section className="avisos__topo">
          <div className="avisos__celular" aria-hidden="true">
            <span className="avisos__hora">9:41</span>
            <motion.div key={previa.id} className="avisos__notif" initial={{ y: -14, opacity: 0, scale: .96 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
              <img src="/icon-192.png" alt="" />
              <span><strong>{previa.exemplo[0]}</strong><small>{previa.exemplo[1]}</small></span>
              <em>agora</em>
            </motion.div>
          </div>
          <div>
            <h1>Lembretes que cabem na sua rotina</h1>
            <p className="suave">Você escolhe quais recebe e em que hora. Nenhum chega depois das 21h, e o texto nunca mostra nada pessoal na tela bloqueada.</p>
          </div>
        </section>

        {perm === null ? <Carregando /> : <EstadoAparelho perm={perm} ocupado={ocupado} onAtivar={ativar} onDesligar={async () => { if (temApp()) { await abrirAjustesApp(); return } await desativarAvisos(); setPerm(await lerPermissao()); toast('Avisos desligados neste aparelho.') }} />}

        <TituloSecao>O que você quer receber</TituloSecao>
        {!modoNuvem() ? <Alerta tom="info"><span>Os lembretes chegam com a conta conectada.</span></Alerta> : !prefs ? <Carregando /> : (
          <div className="avisos__lista">
            {TIPOS.map((t) => {
              const ligado = prefs[t.id]
              return (
                <Cartao key={t.id} className={`avisos__tipo ${ligado ? 'ligado' : ''}`}>
                  <label className="avisos__linha" onMouseEnter={() => setPrevia(t)} onFocus={() => setPrevia(t)}>
                    <span className="avisos__icone"><t.icone size={20} /></span>
                    <span className="avisos__texto"><strong>{t.titulo}</strong><small>{t.quando}</small></span>
                    <span className="interruptor"><input type="checkbox" role="switch" checked={ligado} aria-label={t.titulo} onChange={(e) => { setPrevia(t); void mudar({ [t.id]: e.target.checked }) }} /></span>
                  </label>
                  {t.hora && ligado && (
                    <label className="avisos__horario">
                      <span>Horário</span>
                      <select value={prefs[t.hora]} onChange={(e) => void mudar({ [t.hora!]: Number(e.target.value) })}>
                        {HORAS.map((h) => <option key={h} value={h}>{rotuloHora(h)}</option>)}
                      </select>
                    </label>
                  )}
                </Cartao>
              )
            })}
          </div>
        )}

        {perm === 'ativo' && (modoNuvem() || temApp()) && <Botao variante="contorno" icone={Send} disabled={ocupado} onClick={testar}>Mandar um aviso de teste</Botao>}
        <p className="fraco avisos__rodape">Os avisos de dentro do app (o sininho) continuam aparecendo mesmo com os lembretes desligados.</p>
      </div>
    </>
  )
}

function EstadoAparelho({ perm, ocupado, onAtivar, onDesligar }: { perm: Permissao; ocupado: boolean; onAtivar: () => void; onDesligar: () => void }) {
  if (perm === 'ativo') return (
    <Cartao className="avisos__estado ativo">
      <BellRing size={22} />
      <span><strong>Lembretes ativos neste aparelho</strong><small className="suave">{temApp() ? 'Chegam mesmo com o app fechado e sem internet.' : 'Chegam mesmo com o app fechado.'}</small></span>
      <button className="ds-link" onClick={onDesligar}>{temApp() ? 'Ajustes' : 'Desligar'}</button>
    </Cartao>
  )
  if (perm === 'pode-pedir') return (
    <Cartao tom="creme" className="avisos__estado">
      <BellRing size={22} />
      <span><strong>Receber os lembretes neste aparelho</strong><small className="suave">O celular vai perguntar se você permite. Dá para desligar quando quiser.</small></span>
      <Botao variante="escuro" bloco={false} disabled={ocupado} onClick={onAtivar}>Permitir</Botao>
    </Cartao>
  )
  if (perm === 'bloqueado') return (
    <Cartao tom="creme" className="avisos__estado">
      <BellOff size={22} />
      <span><strong>Os avisos estão bloqueados no celular</strong><small className="suave">{temApp() ? 'Para receber: toque em Abrir Ajustes, entre em Notificações e ative Permitir Notificações.' : 'Para receber: abra os ajustes do celular, procure Meu Liso (ou o navegador) e ative as notificações.'}</small></span>
      {temApp() && <Botao variante="escuro" bloco={false} onClick={() => void abrirAjustesApp()}>Abrir Ajustes</Botao>}
    </Cartao>
  )
  if (perm === 'instalar') return (
    <Cartao tom="creme" className="avisos__estado">
      <Smartphone size={22} />
      <span><strong>No iPhone, instale o app primeiro</strong><small className="suave">Toque em Compartilhar e depois em "Adicionar à Tela de Início". Abra o Meu Liso por lá e volte aqui.</small></span>
    </Cartao>
  )
  return (
    <Cartao tom="creme" className="avisos__estado">
      <BellOff size={22} />
      <span><strong>Este navegador não recebe avisos</strong><small className="suave">Use o app instalado no celular para receber os lembretes.</small></span>
    </Cartao>
  )
}
