import { useState } from 'react'
import { Star } from 'lucide-react'
import { AreaTexto, Botao, Cabecalho, Cartao } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { enviarOpiniao, mensagemErro } from '../../data/nuvem'
import { navegar, voltar } from '../../lib/rotas'
import './numeros.css'

const ROTULOS = ['', 'Não gostei', 'Pode melhorar', 'Mais ou menos', 'Gostei', 'Amei']

/** A cliente conta o que está achando do app (teste fechado). */
export function Opiniao() {
  const [nota, setNota] = useState(0)
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [enviada, setEnviada] = useState(false)

  if (enviada)
    return (
      <>
        <Cabecalho titulo="Sua opinião" onVoltar={() => voltar('/perfil')} />
        <div className="tela">
          <Cartao className="op-obrigada">
            <strong>Obrigada!</strong>
            <span className="suave">A equipe do Meu Liso lê cada opinião. É assim que o app fica do seu jeito.</span>
          </Cartao>
          <Botao onClick={() => navegar('/inicio')}>Voltar para o início</Botao>
        </div>
      </>
    )

  return (
    <>
      <Cabecalho titulo="Sua opinião" onVoltar={() => voltar('/perfil')} />
      <form
        className="tela"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!nota) return
          setEnviando(true); setErro('')
          try { await enviarOpiniao(nota, texto.trim()); setEnviada(true); toast('Opinião enviada') } catch (err) { setErro(mensagemErro(err)) }
          setEnviando(false)
        }}
      >
        <div className="op-topo">
          <h1>O que você está achando do Meu Liso?</h1>
          <p className="suave">Sua resposta vai direto para a equipe. Sem seu nome nem seu e-mail.</p>
        </div>
        <Cartao>
          <div className="op-estrelas" role="radiogroup" aria-label="Nota de 1 a 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={nota === n} aria-label={`${n} de 5: ${ROTULOS[n]}`}
                className={`op-estrela${n <= nota ? ' op-estrela--sel' : ''}`} onClick={() => setNota(n)}>
                <Star size={34} strokeWidth={1.6} />
              </button>
            ))}
          </div>
          <p className="op-rotulo" aria-live="polite">{nota ? ROTULOS[nota] : 'Toque nas estrelas'}</p>
        </Cartao>
        <AreaTexto rotulo="Quer contar mais? (opcional)" placeholder="O que ajudou, o que faltou, o que deu errado…" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} rows={5} />
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        <Botao type="submit" disabled={!nota || enviando}>{enviando ? 'Enviando…' : 'Enviar opinião'}</Botao>
      </form>
    </>
  )
}
