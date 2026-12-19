import { useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { Botao, Cabecalho, Campo } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { mensagemErro, redefinirSenhaNuvem } from '../../data/nuvem'
import { sincronizar } from '../../data/store'
import { navegar, useRota } from '../../lib/rotas'
import { Pergunta } from '../cliente/PerguntasCabelo'
import '../cliente/entrada.css'

/** Tela aberta pelo link do e-mail "Crie uma nova senha" (#/redefinir-senha?t=...). */
export function RedefinirSenha() {
  const { params } = useRota()
  const token = params.get('t') ?? ''
  const [senha, setSenha] = useState('')
  const [confirma, setConfirma] = useState('')
  const [ver, setVer] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const curta = senha.length > 0 && senha.length < 8
  const diferente = confirma.length > 0 && confirma !== senha
  const pronta = senha.length >= 8 && confirma === senha

  if (!token)
    return (
      <>
        <Cabecalho titulo="Nova senha" onVoltar={() => navegar('/')} />
        <div className="tela pilha">
          <Pergunta titulo="Link incompleto" texto="Abra o link direto do e-mail que enviamos. Se ele expirou, peça outro na tela de entrar, em “Esqueci minha senha”." />
          <Botao onClick={() => navegar('/')}>Ir para entrar</Botao>
        </div>
      </>
    )

  return (
    <>
      <Cabecalho titulo="Nova senha" onVoltar={() => navegar('/')} />
      <form
        className="tela pilha"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!pronta) return
          setEnviando(true); setErro('')
          try {
            await redefinirSenhaNuvem(token, senha)
            await sincronizar()
            toast('Senha nova salva. Bem-vinda de volta!')
            navegar('/inicio')
          } catch (err) {
            setErro(mensagemErro(err))
            setEnviando(false)
          }
        }}
      >
        <Pergunta titulo="Crie uma nova senha" texto="Use pelo menos 8 caracteres. Depois disso, você já entra no app." />
        <Campo icone={Lock} placeholder="Nova senha" type={ver ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" aria-label="Nova senha" autoFocus />
        <Campo icone={Lock} placeholder="Repita a nova senha" type={ver ? 'text' : 'password'} value={confirma} onChange={(e) => setConfirma(e.target.value)} autoComplete="new-password" aria-label="Repita a nova senha" />
        <button type="button" className="ob-ver-senha" onClick={() => setVer((v) => !v)}>{ver ? <EyeOff size={16} /> : <Eye size={16} />} {ver ? 'Ocultar senha' : 'Mostrar senha'}</button>
        {curta && <p className="fraco">A senha precisa ter pelo menos 8 caracteres.</p>}
        {diferente && <p className="fraco">As duas senhas não estão iguais.</p>}
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        <Botao type="submit" disabled={!pronta || enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</Botao>
        {erro && /expirou|usado/.test(erro) && <Botao type="button" variante="texto" onClick={() => navegar('/')}>Pedir um link novo</Botao>}
      </form>
    </>
  )
}
