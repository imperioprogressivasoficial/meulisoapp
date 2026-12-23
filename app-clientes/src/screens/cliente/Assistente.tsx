import { tocar } from '../../lib/sons'
import { useEffect, useRef, useState } from 'react'
import { Flag, MessageCircleQuestion, SendHorizontal, ShieldCheck, ThumbsDown, ThumbsUp } from 'lucide-react'
import type { Cliente } from '../../types'
import { AreaTexto, Botao, Cabecalho, Cartao, Folha } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { avaliarResposta, consentirIa, denunciarResposta, mensagemErro, perguntarAssistente, type MotivoDenuncia } from '../../data/nuvem'
import { SUGESTOES, TEXTO_ENCAMINHAR, atualizarConsentimento, atualizarRestantes, gravarConversa, lerConversa, useAssistente, type Troca } from '../../data/assistente'
import { navegar, voltar } from '../../lib/rotas'
import './assistente.css'

/** Dúvidas rápidas sobre o cabelo, respondidas com o conteúdo do Meu Liso. */
export function Assistente({ cliente }: { cliente: Cliente }) {
  const estado = useAssistente()
  const [trocas, setTrocas] = useState<Troca[]>(() => lerConversa(cliente.id))
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  const [erro, setErro] = useState('')
  const [restantesPergunta, setRestantes] = useState<number | null>(null)
  const [aceitou, setAceitou] = useState<boolean | null>(null)
  const [denunciar, setDenunciar] = useState<Troca | null>(null)
  const fim = useRef<HTMLDivElement>(null)

  useEffect(() => { gravarConversa(cliente.id, trocas) }, [cliente.id, trocas])
  useEffect(() => { fim.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [trocas.length, pensando])

  const cabecalho = <Cabecalho titulo="Tire sua dúvida" onVoltar={() => voltar('/inicio')} />
  if (!estado) return <>{cabecalho}<div className="tela"><p className="suave">Carregando…</p></div></>
  if (!estado.disponivel)
    return <>{cabecalho}<div className="tela"><Alerta tom="info">A assistente ainda não está disponível para a sua conta. Enquanto isso, as Dicas e o passo a passo do Cronograma têm as respostas mais comuns.</Alerta></div></>

  if (!(aceitou ?? estado.consentido))
    return (
      <>
        {cabecalho}
        <div className="tela as-tela">
          <div className="as-topo">
            <span className="as-selo" aria-hidden><ShieldCheck size={22} /></span>
            <h1>Antes da primeira pergunta</h1>
            <p className="suave">A assistente usa inteligência artificial para escrever a resposta. Para isso, enviamos:</p>
          </div>
          <Cartao>
            <ul className="as-consent">
              <li><strong>A sua pergunta</strong>, do jeito que você escrever.</li>
              <li><strong>Um resumo do seu perfil de cabelo</strong>: tipo, estado do fio, química, calor e lavagens.</li>
              <li><strong>Nunca</strong> o seu nome, e-mail, telefone ou fotos.</li>
            </ul>
            <p className="suave">Quem processa é a Anthropic (empresa dos Estados Unidos que fornece a IA), só para responder, sem usar os dados para treinar modelos. A pergunta e a resposta ficam guardadas na sua conta para a equipe do Meu Liso melhorar as respostas.</p>
            <p className="fraco">Você pode retirar esta permissão quando quiser em Perfil › Configurações e privacidade. <button type="button" className="ds-link" onClick={() => navegar('/privacidade')}>Ler a Política de Privacidade</button></p>
          </Cartao>
          <Botao onClick={async () => {
            try { await consentirIa(true); atualizarConsentimento(true); setAceitou(true) } catch (e) { toast(mensagemErro(e)) }
          }}>Aceito e quero perguntar</Botao>
          <Botao variante="contorno" onClick={() => voltar('/inicio')}>Agora não</Botao>
        </div>
      </>
    )

  const restantes = restantesPergunta ?? estado.restantes
  const semPerguntas = restantes <= 0
  async function perguntar(p: string) {
    const pergunta = p.trim()
    if (pergunta.length < 3 || pensando) return
    setPensando(true); setErro(''); tocar('enviar')
    try {
      const historico = trocas.slice(-3).map(({ pergunta, resposta }) => ({ pergunta, resposta }))
      const r = await perguntarAssistente(pergunta, historico)
      setTrocas((t) => [...t, { id: r.id, pergunta, resposta: r.resposta, encaminhar: r.encaminhar }])
      tocar('mensagem')
      setRestantes(r.restantes); atualizarRestantes(r.restantes)
      setTexto('')
    } catch (e) { setErro(mensagemErro(e)) }
    setPensando(false)
  }
  async function avaliar(t: Troca, util: boolean) {
    setTrocas((ts) => ts.map((x) => (x.id === t.id ? { ...x, util } : x)))
    await avaliarResposta(t.id, util).catch(() => undefined)
  }

  const sugestoes = SUGESTOES[cliente.onboarding?.tipoCabelo ?? ''] ?? SUGESTOES['']
  return (
    <>
      {cabecalho}
      <div className="tela as-tela">
        {trocas.length === 0 && (
          <div className="as-topo">
            <span className="as-selo" aria-hidden><MessageCircleQuestion size={22} /></span>
            <h1>Pergunte sobre o seu cabelo</h1>
            <p className="suave">Respondo em poucas linhas, com o conteúdo do Meu Liso. Não substituo a avaliação de um profissional.</p>
            <div className="as-sugestoes" aria-label="Sugestões de pergunta">
              {sugestoes.map((s) => (
                <button key={s} type="button" className="as-sugestao" disabled={pensando || semPerguntas} onClick={() => void perguntar(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        <div className="as-conversa" aria-live="polite">
          {trocas.map((t) => (
            <div key={t.id} className="as-troca">
              <p className="as-balao as-balao--cliente">{t.pergunta}</p>
              <div className="as-balao as-balao--ml">
                <p>{t.resposta}</p>
                {t.encaminhar !== 'nenhum' && (
                  <div className="as-encaminhar">
                    <strong>{TEXTO_ENCAMINHAR[t.encaminhar].titulo}</strong>
                    <span>{TEXTO_ENCAMINHAR[t.encaminhar].texto}</span>
                  </div>
                )}
                <div className="as-util">
                  {t.util === undefined ? (
                    <>
                      <span className="fraco">Ajudou?</span>
                      <button type="button" className="as-util__botao" aria-label="Sim, ajudou" onClick={() => void avaliar(t, true)}><ThumbsUp size={16} /></button>
                      <button type="button" className="as-util__botao" aria-label="Não ajudou" onClick={() => void avaliar(t, false)}><ThumbsDown size={16} /></button>
                    </>
                  ) : (
                    <span className="fraco">{t.util ? 'Que bom! Obrigada.' : 'Obrigada. Vamos melhorar esta resposta.'}</span>
                  )}
                  {t.denunciada
                    ? <span className="fraco as-denuncia">Denúncia enviada</span>
                    : <button type="button" className="as-util__botao as-denuncia" aria-label="Denunciar esta resposta" title="Denunciar esta resposta" onClick={() => setDenunciar(t)}><Flag size={15} /></button>}
                </div>
              </div>
            </div>
          ))}
          {pensando && <p className="as-balao as-balao--ml as-pensando">Pensando<span aria-hidden>…</span></p>}
        </div>

        {erro && <Alerta tom="erro">{erro}</Alerta>}
        {semPerguntas ? (
          <Cartao tom="creme"><strong>Por hoje é isso</strong><span className="suave"> Você já fez as {estado.limite} perguntas do dia. Amanhã tem mais.</span></Cartao>
        ) : (
          <form className="as-form" onSubmit={(e) => { e.preventDefault(); void perguntar(texto) }}>
            <AreaTexto
              rotulo="Sua pergunta" placeholder="Ex.: posso hidratar no mesmo dia da nutrição?" value={texto} maxLength={500} rows={2}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void perguntar(texto) } }}
            />
            <Botao type="submit" icone={SendHorizontal} disabled={pensando || texto.trim().length < 3}>{pensando ? 'Respondendo…' : 'Perguntar'}</Botao>
            <p className="fraco centro">{restantes === 1 ? 'Resta 1 pergunta hoje' : `Restam ${restantes} perguntas hoje`}</p>
          </form>
        )}
        <div ref={fim} />
        <p className="fraco centro as-aviso-ia">Resposta escrita por inteligência artificial. Pode conter erros e não substitui um profissional.</p>
      </div>
      <Folha aberta={!!denunciar} onFechar={() => setDenunciar(null)}>
        <h2>Denunciar esta resposta</h2>
        <p className="suave">A equipe do Meu Liso revisa cada denúncia. O que há de errado?</p>
        {([['incorreta', 'Informação errada'], ['perigosa', 'Pode fazer mal ao cabelo ou à saúde'], ['ofensiva', 'Ofensiva ou inadequada'], ['outro', 'Outro motivo']] as [MotivoDenuncia, string][]).map(([m, rotulo]) => (
          <Botao key={m} variante="contorno" onClick={async () => {
            const t = denunciar!
            setDenunciar(null)
            try {
              await denunciarResposta(t.id, m)
              setTrocas((ts) => ts.map((x) => (x.id === t.id ? { ...x, denunciada: true } : x)))
              toast('Obrigada. A equipe vai revisar esta resposta.')
            } catch (e) { toast(mensagemErro(e)) }
          }}>{rotulo}</Botao>
        ))}
      </Folha>
    </>
  )
}
