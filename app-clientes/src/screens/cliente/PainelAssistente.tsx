import { useEffect, useState } from 'react'
import { Botao, Cartao } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { aprovarTesteAssistente, assistenteDaEquipe, mensagemErro, rodarTesteAssistente, type AssistenteDaEquipe } from '../../data/nuvem'
import './assistente.css'

const DESTINO = { nenhum: '', loja: 'encaminha para a loja', dermatologista: 'encaminha para dermatologista' } as const

/** Parte do painel da equipe: uso da assistente e as 30 perguntas que a Tássia aprova antes de liberar. */
export function PainelAssistente() {
  const [d, setD] = useState<AssistenteDaEquipe | null>(null)
  const [erro, setErro] = useState('')
  const [rodando, setRodando] = useState(false)
  const carregar = () => assistenteDaEquipe().then(setD, (e) => setErro(mensagemErro(e)))
  useEffect(() => { void carregar() }, [])

  if (erro) return <Alerta tom="erro">{erro}</Alerta>
  if (!d) return null

  const respondidas = d.teste.filter((t) => t.resposta).length
  const aprovadas = d.teste.filter((t) => t.aprovada === 1).length
  const reprovadas = d.teste.filter((t) => t.aprovada === 0).length

  async function rodar(todas: boolean) {
    setRodando(true)
    try {
      const r = await rodarTesteAssistente(todas)
      toast(r.falhas ? `${r.rodadas} respondidas, ${r.falhas} falharam` : `${r.rodadas} perguntas respondidas`)
      await carregar()
    } catch (e) { setErro(mensagemErro(e)) }
    setRodando(false)
  }
  async function marcar(n: number, aprovada: boolean | null) {
    setD((x) => x && { ...x, teste: x.teste.map((t) => (t.n === n ? { ...t, aprovada: aprovada === null ? null : aprovada ? 1 : 0 } : t)) })
    await aprovarTesteAssistente(n, aprovada).catch((e) => { setErro(mensagemErro(e)) })
  }

  return (
    <>
      <Cartao className="num-totais">
        <strong>Assistente</strong>
        {!d.configurada && <Alerta tom="aviso">Falta a chave da IA na VPS (ANTHROPIC_API_KEY). Sem ela a assistente não aparece no app.</Alerta>}
        <div className="num-linha"><span>Situação</span><span>{!d.configurada ? 'Desligada' : d.liberada ? 'Aberta para as clientes' : 'Só a equipe usa'}</span></div>
        <div className="num-linha"><span>Perguntas hoje</span><span>{d.hoje}</span></div>
        <div className="num-linha"><span>Perguntas em 7 dias</span><span>{d.semana}</span></div>
        <div className="num-linha"><span>Ajudou / não ajudou</span><span>{d.ajudou} / {d.naoAjudou}</span></div>
        <div className="num-linha"><span>Limite por cliente</span><span>{d.limiteDia} por dia</span></div>
      </Cartao>

      <Cartao className="num-totais">
        <strong>30 perguntas de teste</strong>
        <span className="suave">
          {aprovadas} aprovadas, {reprovadas} reprovadas, {respondidas - aprovadas - reprovadas} para revisar.
          {!d.liberada && ' Com as 30 aprovadas, a assistente pode ser aberta para as clientes (ASSISTENTE_LIBERADO=1 na VPS).'}
        </span>
        {d.configurada && (
          <div className="as-teste__acoes">
            <Botao tamanho="sm" bloco={false} disabled={rodando} onClick={() => void rodar(false)}>
              {rodando ? 'Rodando… (até 1 minuto)' : respondidas < 30 ? 'Rodar as que faltam' : 'Tudo respondido'}
            </Botao>
            {respondidas > 0 && <Botao tamanho="sm" bloco={false} variante="contorno" disabled={rodando} onClick={() => void rodar(true)}>Rodar todas de novo</Botao>}
          </div>
        )}
        {d.teste.map((t) => (
          <div key={t.n} className="as-teste">
            <span><strong>{t.n}. {t.pergunta}</strong></span>
            {t.resposta ? (
              <>
                <span>{t.resposta}</span>
                {t.encaminhar && t.encaminhar !== 'nenhum' && <span className="as-marca">{DESTINO[t.encaminhar]}</span>}
                {t.origem === 'regra' && <span className="num-op__meta">Resposta fixa (sem IA)</span>}
                <div className="as-teste__acoes">
                  {t.aprovada === 1 && <span className="as-marca as-marca--ok">Aprovada</span>}
                  {t.aprovada === 0 && <span className="as-marca as-marca--nao">Reprovada</span>}
                  {t.aprovada !== 1 && <Botao tamanho="sm" bloco={false} variante="contorno" onClick={() => void marcar(t.n, true)}>Aprovar</Botao>}
                  {t.aprovada !== 0 && <Botao tamanho="sm" bloco={false} variante="texto" onClick={() => void marcar(t.n, false)}>Reprovar</Botao>}
                  {t.aprovada != null && <Botao tamanho="sm" bloco={false} variante="texto" onClick={() => void marcar(t.n, null)}>Desfazer</Botao>}
                </div>
              </>
            ) : <span className="num-op__meta">Ainda sem resposta</span>}
          </div>
        ))}
      </Cartao>

      {d.recentes.length > 0 && (
        <Cartao className="num-totais">
          <strong>Últimas perguntas das clientes</strong>
          {d.recentes.slice(0, 30).map((r, i) => (
            <div key={i} className="num-op">
              <span><strong>{r.pergunta}</strong></span>
              <span>{r.resposta}</span>
              <span className="num-op__meta">
                {new Date(r.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                {r.encaminhar !== 'nenhum' ? ` · ${DESTINO[r.encaminhar]}` : ''}
                {r.util === 1 ? ' · ajudou' : r.util === 0 ? ' · não ajudou' : ''}
              </span>
            </div>
          ))}
        </Cartao>
      )}
    </>
  )
}
