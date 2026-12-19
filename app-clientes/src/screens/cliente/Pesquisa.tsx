import { useState } from 'react'
import type { Cliente } from '../../types'
import { AreaTexto, Botao, Cabecalho, Cartao } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { enviarPesquisa, mensagemErro } from '../../data/nuvem'
import { FAIXAS, type Pagaria, type SemanaPesquisa } from '../../data/pesquisa'
import { sincronizar } from '../../data/store'
import { navegar, voltar } from '../../lib/rotas'
import './numeros.css'

/** Questionário curto do teste fechado: o que ajudou, o que confundiu e quanto pagaria. */
export function Pesquisa({ cliente, semana }: { cliente: Cliente; semana: SemanaPesquisa }) {
  const [ajudou, setAjudou] = useState('')
  const [confundiu, setConfundiu] = useState('')
  const [pagaria, setPagaria] = useState<Pagaria | ''>('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviada, setEnviada] = useState(cliente.pesquisas?.includes(semana) ?? false)

  if (enviada)
    return (
      <>
        <Cabecalho titulo="Como está sendo" onVoltar={() => voltar('/inicio')} />
        <div className="tela">
          <Cartao className="op-obrigada">
            <strong>Obrigada!</strong>
            <span className="suave">Suas respostas ajudam a decidir o que melhora primeiro no Meu Liso.</span>
          </Cartao>
          <Botao onClick={() => navegar('/inicio')}>Voltar para o início</Botao>
        </div>
      </>
    )

  return (
    <>
      <Cabecalho titulo="Como está sendo" onVoltar={() => voltar('/inicio')} />
      <form
        className="tela"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!pagaria) return setErro('Escolha quanto você pagaria por mês.')
          setEnviando(true); setErro('')
          try {
            await enviarPesquisa({ semana, ajudou: ajudou.trim(), confundiu: confundiu.trim(), pagaria })
            setEnviada(true); toast('Respostas enviadas')
            void sincronizar().catch(() => undefined)
          } catch (err) { setErro(mensagemErro(err)) }
          setEnviando(false)
        }}
      >
        <div className="op-topo">
          <h1>{semana === 1 ? 'Sua primeira semana com o Meu Liso' : 'Três semanas de Meu Liso'}</h1>
          <p className="suave">São 3 perguntas rápidas. A equipe lê sem ver seu nome nem seu e-mail.</p>
        </div>
        <AreaTexto rotulo="O que mais ajudou até agora? (opcional)" placeholder="O cronograma, o diário, os lembretes…" value={ajudou} onChange={(e) => setAjudou(e.target.value)} maxLength={1000} rows={3} />
        <AreaTexto rotulo="Alguma coisa confundiu ou deu errado? (opcional)" placeholder="Uma tela difícil, um botão que não funcionou…" value={confundiu} onChange={(e) => setConfundiu(e.target.value)} maxLength={1000} rows={3} />
        <fieldset className="pq-faixas">
          <legend>Quanto você pagaria por mês para continuar usando?</legend>
          {FAIXAS.map((f) => (
            <label key={f.id} className={`pq-faixa${pagaria === f.id ? ' pq-faixa--sel' : ''}`}>
              <input type="radio" name="pagaria" value={f.id} checked={pagaria === f.id} onChange={() => { setPagaria(f.id); setErro('') }} />
              <span>{f.rotulo}</span>
            </label>
          ))}
        </fieldset>
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        <Botao type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar respostas'}</Botao>
      </form>
    </>
  )
}
