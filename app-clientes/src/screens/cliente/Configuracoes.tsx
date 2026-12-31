import { useEffect, useState } from 'react'
import { BadgeCheck, BellRing, Copy, Database, Download, FileText, KeyRound, Mail, MessageCircleQuestion, ShieldCheck, Trash2 } from 'lucide-react'
import type { Cliente } from '../../types'
import { Botao, Cabecalho, Campo, Cartao, Folha, ItemLista, TituloSecao } from '../../ds/componentes'
import { Alerta, Segmento, toast } from '../../ds/extras'
import { atualizarCliente, excluirConta, exportarDados } from '../../data/acoes'
import { consentirIa, mensagemErro, modoNuvem, nuvem } from '../../data/nuvem'
import { atualizarConsentimento, useAssistente } from '../../data/assistente'
import { notificacoesAtivas } from '../../lib/notificar'
import { avisosNesteAparelho, suportaPush } from '../../lib/push'
import { navegar, voltar } from '../../lib/rotas'
import { formatarData } from '../../lib/regras'
import { ehAppDaLoja } from '../../lib/assinatura'
import { compartilharArquivoApp, temApp } from '../../lib/nativo'
import { ligarMusica, ligarSons, musicaLigada, sonsLigados } from '../../lib/sons'
import { definirTema, usePreferenciaTema } from '../../lib/tema'

export function Configuracoes({ cliente }: { cliente: Cliente }) {
  const tema = usePreferenciaTema()
  const [push, setPush] = useState(notificacoesAtivas())
  const [sons, setSons] = useState(sonsLigados)
  const [musica, setMusica] = useState(musicaLigada)
  // com a conta conectada, "ativo" quer dizer inscrito nos avisos com o app fechado
  useEffect(() => { if (suportaPush()) void avisosNesteAparelho().then(setPush) }, [])
  const [excluir, setExcluir] = useState(false)
  const [confirmacao, setConfirmacao] = useState('')
  const [excluindo, setExcluindo] = useState(false)
  const [trocarSenha, setTrocarSenha] = useState(false)
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [salvando, setSalvando] = useState(false)
  const assistente = useAssistente()
  const [ia, setIa] = useState<boolean | null>(null)
  const iaPermitida = ia ?? (assistente?.disponivel ? !!assistente.consentido : false)

  const salvarSenha = async () => {
    setSalvando(true)
    try {
      await nuvem.alterarSenha(atual, nova)
      setTrocarSenha(false); setAtual(''); setNova('')
      toast('Senha alterada. Em outros aparelhos você precisará entrar de novo.')
    } catch (e) {
      toast(mensagemErro(e))
    } finally {
      setSalvando(false)
    }
  }

  const exportar = async () => {
    const json = JSON.stringify(await exportarDados(cliente.id), null, 2)
    const nome = `meus-dados-meu-liso-${new Date().toISOString().slice(0, 10)}.json`
    // app do iPhone: a folha do iPhone deixa salvar em Arquivos, mandar por e-mail ou AirDrop
    if (temApp()) {
      if (await compartilharArquivoApp(nome, json, 'application/json')) return
    }
    try {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = nome
      a.click()
      URL.revokeObjectURL(url)
      toast('Arquivo com seus dados baixado.')
    } catch {
      await navigator.clipboard?.writeText(json)
      toast('Seus dados foram copiados.')
    }
  }

  return (
    <>
      <Cabecalho titulo="Configurações e privacidade" onVoltar={() => voltar('/perfil')} />
      <div className="tela">
        {!modoNuvem() && (
          <Alerta tom="aviso">
            <Database size={18} />
            <span>Modo demonstração: seus dados ficam só neste aparelho e não são enviados a nenhum servidor.</span>
          </Alerta>
        )}

        <TituloSecao>Aparência</TituloSecao>
        <Cartao>
          <p className="suave" style={{ marginBottom: 'var(--e-3)' }}>Automático acompanha o modo claro ou escuro do seu celular.</p>
          <Segmento
            opcoes={[{ id: 'auto', rotulo: 'Automático' }, { id: 'claro', rotulo: 'Claro' }, { id: 'escuro', rotulo: 'Escuro' }]}
            valor={tema}
            onTrocar={definirTema}
          />
        </Cartao>

        {modoNuvem() && (
          <>
            <TituloSecao>Sua conta</TituloSecao>
            <Cartao>
              <ItemLista icone={Mail} titulo="E-mail de acesso" subtitulo={cliente.email ?? ''} />
              <ItemLista icone={KeyRound} titulo="Alterar senha" onClick={() => setTrocarSenha(true)} seta />
              {!ehAppDaLoja() && (cliente.acesso || cliente.assinatura) && <ItemLista icone={BadgeCheck} titulo="Assinatura" subtitulo={cliente.acesso?.motivo === 'gratis' ? `Mês grátis: faltam ${cliente.acesso.diasRestantes} ${cliente.acesso.diasRestantes === 1 ? 'dia' : 'dias'}` : textoAssinatura(cliente.acesso?.assinatura ?? cliente.assinatura!)} onClick={() => navegar('/assinatura')} seta />}
            </Cartao>
          </>
        )}

        <TituloSecao>Avisos</TituloSecao>
        <Cartao>
          <ItemLista icone={BellRing} titulo="Lembretes" subtitulo={push ? 'Ativos neste aparelho' : 'Dia de cuidado, diário, foto da semana'} onClick={() => navegar('/avisos')} seta />
          <label className="linha interruptor">
            <span>Dicas e novidades<br /><small className="suave">Novidades do Meu Liso pelo WhatsApp</small></span>
            <input type="checkbox" checked={!!cliente.consentimentoMarketing} onChange={(e) => atualizarCliente(cliente.id, { consentimentoMarketing: e.target.checked })} />
          </label>
          <label className="linha interruptor">
            <span>Sons do app<br /><small className="suave">Toques suaves ao marcar etapas e trocar de tela. No iPhone, seguem a chave do silencioso.</small></span>
            <input type="checkbox" checked={sons} onChange={(e) => { setSons(e.target.checked); ligarSons(e.target.checked) }} />
          </label>
          {sons && (
            <label className="linha interruptor">
              <span>Música de fundo<br /><small className="suave">Uma música leve, bem baixinha, enquanto você usa o app.</small></span>
              <input type="checkbox" checked={musica} onChange={(e) => { setMusica(e.target.checked); ligarMusica(e.target.checked) }} />
            </label>
          )}
        </Cartao>

        <TituloSecao>Seus dados</TituloSecao>
        <Cartao>
          <span className="linha" style={{ justifyContent: 'flex-start', gap: 10 }}><ShieldCheck size={20} className="ouro" /><strong>Como cuidamos dos seus dados</strong></span>
          <p className="suave">
            Usamos seus dados só para personalizar o app: seu perfil de cabelo, o cronograma, os diagnósticos e as fotos da Evolução.
            {modoNuvem() ? 'Tudo fica guardado na sua conta, protegido por senha, e acompanha você em qualquer aparelho.' : 'O diário e o cronograma ficam guardados neste aparelho.'} As fotos são vistas só por você.
            Nunca vendemos seus dados.
          </p>
          {cliente.consentimentoLgpdEm && <p className="fraco">Política aceita em {formatarData(cliente.consentimentoLgpdEm.slice(0, 10))}.</p>}
          <Botao variante="contorno" icone={Copy} onClick={exportar}>Baixar uma cópia dos meus dados</Botao>
        </Cartao>

        {assistente?.disponivel && (
          <Cartao>
            <label className="linha interruptor">
              <span><span className="linha" style={{ justifyContent: 'flex-start', gap: 8 }}><MessageCircleQuestion size={18} className="ouro" /><strong>Assistente com IA</strong></span>
                <small className="suave">Enviar a pergunta e um resumo do perfil de cabelo (sem nome, e-mail ou fotos) para a IA responder</small></span>
              <input type="checkbox" role="switch" checked={iaPermitida} onChange={async (e) => {
                const v = e.target.checked
                try { await consentirIa(v); atualizarConsentimento(v); setIa(v); toast(v ? 'Assistente liberada.' : 'Permissão retirada. Nada mais é enviado à IA.') } catch (err) { toast(mensagemErro(err)) }
              }} />
            </label>
          </Cartao>
        )}

        <Cartao>
          <strong>Com quem os dados são compartilhados</strong>
          <ul className="config-lista suave">
            <li>Anthropic: a pergunta da assistente, só se você permitir acima.</li>
            {!ehAppDaLoja() && <li>Google ou Apple: só se você entrar com essas contas.</li>}
            <li>Serviço de avisos do seu celular: o lembrete, sem dado pessoal.</li>
            <li>Ninguém mais. Nunca vendemos dados.</li>
          </ul>
        </Cartao>

        <Cartao>
          <ItemLista icone={ShieldCheck} titulo="Política de Privacidade" onClick={() => navegar('/privacidade')} seta />
          <ItemLista icone={FileText} titulo="Termos de Uso" onClick={() => navegar('/termos')} seta />
        </Cartao>

        <Cartao tom="creme">
          <strong>Excluir minha conta</strong>
          <p className="suave">Apaga seu perfil, as respostas sobre o cabelo, os diagnósticos, as fotos, o diário e o cronograma.</p>
          <Botao variante="texto" icone={Trash2} onClick={() => setExcluir(true)}>Excluir conta</Botao>
        </Cartao>
      </div>

      <Folha aberta={trocarSenha} onFechar={() => setTrocarSenha(false)}>
        <h2>Alterar senha</h2>
        <Campo rotulo="Senha atual" type="password" value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" />
        <Campo rotulo="Nova senha (mínimo 8 caracteres)" type="password" value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" />
        <Botao disabled={!atual || nova.length < 8 || salvando} onClick={salvarSenha}>{salvando ? 'Salvando…' : 'Salvar nova senha'}</Botao>
        <Botao variante="contorno" onClick={() => setTrocarSenha(false)}>Cancelar</Botao>
      </Folha>

      <Folha aberta={excluir} onFechar={() => setExcluir(false)}>
        <h2>Excluir a conta?</h2>
        <p className="suave">Seu perfil de cabelo, {cliente.fotos.length === 1 ? 'sua foto' : cliente.fotos.length ? `suas ${cliente.fotos.length} fotos` : 'suas fotos'}, o diário, o cronograma, as conversas com a assistente e os lembretes serão apagados na hora. Isso não pode ser desfeito.</p>
        <Botao variante="contorno" icone={Download} onClick={exportar}>Antes, baixar uma cópia dos meus dados</Botao>
        <label className="ds-campo" style={{ width: '100%', textAlign: 'left' }}>
          <span className="ds-campo__rotulo">Digite EXCLUIR para confirmar</span>
          <span className="ds-campo__caixa"><input value={confirmacao} onChange={(e) => setConfirmacao(e.target.value.toUpperCase())} /></span>
        </label>
        <Botao variante="escuro" disabled={confirmacao !== 'EXCLUIR' || excluindo} onClick={async () => {
          setExcluindo(true)
          const ok = await excluirConta(cliente.id)
          setExcluindo(false)
          if (!ok) return // o motivo já apareceu num aviso; a conta continua como estava
          setExcluir(false)
          navegar('/')
          toast('Conta excluída.')
        }}>{excluindo ? 'Excluindo…' : 'Excluir definitivamente'}</Botao>
        <Botao variante="contorno" onClick={() => setExcluir(false)}>Manter minha conta</Botao>
      </Folha>
    </>
  )
}

/** Uma linha sobre a compra feita na página de vendas (Kiwify). Sem preço nem link de compra: vale também nas lojas de apps. */
function textoAssinatura(a: NonNullable<Cliente['assinatura']>) {
  const ate = a.validaAte ? ` até ${formatarData(a.validaAte)}` : ''
  if (a.situacao === 'sem-assinatura') return 'Nenhuma assinatura neste e-mail'
  if (a.situacao === 'encerrada' || !a.ativo) return 'Encerrada'
  if (a.situacao === 'cancelada') return `Cancelada: acesso garantido${ate}`
  if (a.situacao === 'atrasada') return `Pagamento pendente: acesso${ate}`
  return `Ativa${a.plano ? ` · ${a.plano}` : ''}`
}
