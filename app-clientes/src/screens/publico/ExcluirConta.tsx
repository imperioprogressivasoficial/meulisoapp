import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Botao, Cabecalho, Campo, Cartao } from '../../ds/componentes'
import { Alerta } from '../../ds/extras'
import { confirmarExclusaoNuvem, mensagemErro, pedirExclusaoNuvem } from '../../data/nuvem'
import { sincronizar } from '../../data/store'
import { navegar, useRota } from '../../lib/rotas'
import { Pergunta } from '../cliente/PerguntasCabelo'
import '../cliente/entrada.css'

/**
 * Página pública de exclusão de conta (#/excluir-conta), exigida pelo Google Play: funciona sem o app instalado.
 * Sem token: pede o e-mail e manda o link. Com ?t=: confirma e apaga.
 */
export function ExcluirConta() {
  const { params } = useRota()
  const token = params.get('t') ?? ''
  const [email, setEmail] = useState('')
  const [estado, setEstado] = useState<'inicio' | 'enviando' | 'pedido' | 'apagada'>('inicio')
  const [erro, setErro] = useState('')

  const voltarInicio = <Cabecalho titulo="Excluir conta" onVoltar={() => navegar('/')} />

  if (estado === 'apagada')
    return (
      <>{voltarInicio}
        <div className="tela pilha">
          <Pergunta titulo="Conta excluída" texto="Apagamos o seu perfil, as respostas sobre o cabelo, o diário, o cronograma, as fotos e as conversas com a assistente. Obrigada por ter usado o Meu Liso." />
          <Botao onClick={() => navegar('/')}>Ir para o início</Botao>
        </div>
      </>
    )

  if (token)
    return (
      <>{voltarInicio}
        <div className="tela pilha">
          <Pergunta titulo="Confirmar a exclusão" texto="Ao confirmar, a sua conta e tudo o que está nela são apagados. Isso não pode ser desfeito." />
          {erro && <Alerta tom="erro">{erro}</Alerta>}
          <Botao variante="escuro" icone={Trash2} disabled={estado === 'enviando'} onClick={async () => {
            setEstado('enviando'); setErro('')
            try { await confirmarExclusaoNuvem(token); void sincronizar(); setEstado('apagada') } catch (e) { setErro(mensagemErro(e)); setEstado('inicio') }
          }}>{estado === 'enviando' ? 'Excluindo…' : 'Excluir minha conta'}</Botao>
          <Botao variante="contorno" onClick={() => navegar('/')}>Manter minha conta</Botao>
        </div>
      </>
    )

  return (
    <>{voltarInicio}
      <div className="tela pilha">
        <Pergunta titulo="Excluir a sua conta do Meu Liso" texto="Você pode excluir pelo app ou por esta página, mesmo sem o app instalado." />
        <Cartao>
          <strong>Pelo app</strong>
          <p className="suave">Perfil › Configurações e privacidade › Excluir conta.</p>
          <strong>Por aqui</strong>
          <p className="suave">Digite o e-mail da conta. Mandamos um link de confirmação que vale por 1 hora.</p>
        </Cartao>
        <Cartao tom="creme">
          <strong>O que é apagado</strong>
          <p className="suave">Nome, e-mail, aniversário, respostas sobre o cabelo, cronograma, diário, fotos da Evolução e do teste da mecha, conversas com a assistente, lembretes e aparelhos cadastrados. A exclusão é imediata e definitiva.</p>
          <strong>O que pode ficar</strong>
          <p className="suave">Só números de uso do app sem identificação (por exemplo, "uma conta foi excluída hoje") e cópias de segurança do banco, que são substituídas em até 7 dias.</p>
        </Cartao>
        {estado === 'pedido' ? (
          <Alerta tom="sucesso"><span>Se houver uma conta com este e-mail, o link de confirmação chega em alguns minutos. Olhe também a caixa de spam.</span></Alerta>
        ) : (
          <form className="pilha" onSubmit={async (e) => {
            e.preventDefault(); setEstado('enviando'); setErro('')
            try { await pedirExclusaoNuvem(email.trim()); setEstado('pedido') } catch (err) { setErro(mensagemErro(err)); setEstado('inicio') }
          }}>
            <Campo rotulo="E-mail da conta" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            {erro && <Alerta tom="erro">{erro}</Alerta>}
            <Botao type="submit" variante="escuro" disabled={!/.+@.+\..+/.test(email) || estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Mandar link de confirmação'}</Botao>
          </form>
        )}
      </div>
    </>
  )
}
