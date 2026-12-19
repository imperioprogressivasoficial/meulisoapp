import { useEffect, useState } from 'react'
import type { Cliente } from '../../types'
import { Cabecalho, Cartao } from '../../ds/componentes'
import { Alerta } from '../../ds/extras'
import { mensagemErro, numerosDeUso, type NumerosDeUso } from '../../data/nuvem'
import { voltar } from '../../lib/rotas'
import './numeros.css'

const NOMES: Record<string, string> = {
  cadastro: 'Cadastros', entrada: 'Entradas na conta', diario: 'Registros no diário', cronograma: 'Cronogramas salvos',
  foto: 'Fotos da evolução', diagnostico: 'Diagnósticos', pedido_nova_senha: 'Pedidos de nova senha', nova_senha: 'Senhas redefinidas', exclusao: 'Contas excluídas',
}
const diaCurto = (iso: string) => { const [, m, d] = iso.split('-'); return `${d}/${m}` }

/** Painel simples para a equipe: só contagens, sem nome nem e-mail de cliente. */
export function Numeros({ cliente }: { cliente: Cliente }) {
  const [dados, setDados] = useState<NumerosDeUso | null>(null)
  const [erro, setErro] = useState('')
  useEffect(() => { numerosDeUso().then(setDados, (e) => setErro(mensagemErro(e))) }, [])

  if (!cliente.admin) return <><Cabecalho titulo="Números do app" onVoltar={() => voltar('/perfil')} /><div className="tela"><Alerta tom="aviso">Esta área é só para a equipe do Meu Liso.</Alerta></div></>

  const maxAtivas = Math.max(1, ...(dados?.dias.map((d) => d.ativas) ?? [1]))
  const ret = dados?.retencao3aSemana
  const pct = ret && ret.turma ? Math.round((ret.voltaram / ret.turma) * 100) : null

  return (
    <>
      <Cabecalho titulo="Números do app" onVoltar={() => voltar('/perfil')} />
      <div className="tela">
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        {!dados && !erro && <p className="suave">Carregando…</p>}
        {dados && (
          <>
            <div className="num-grade">
              <Cartao className="num-bloco"><span className="num-valor">{dados.contas}</span><span className="num-rotulo">contas no total</span></Cartao>
              <Cartao className="num-bloco"><span className="num-valor">{dados.novas7}</span><span className="num-rotulo">novas em 7 dias</span></Cartao>
              <Cartao className="num-bloco"><span className="num-valor">{dados.ativasHoje}</span><span className="num-rotulo">usaram hoje</span></Cartao>
              <Cartao className="num-bloco"><span className="num-valor">{dados.ativas7}</span><span className="num-rotulo">usaram em 7 dias</span></Cartao>
            </div>

            <Cartao className="num-ret">
              <strong>Voltaram na 3ª semana</strong>
              {pct === null
                ? <span className="suave">Aparece quando houver contas criadas entre 14 e 21 dias atrás.</span>
                : <><span className="num-valor">{pct}%</span><span className="suave">{ret!.voltaram} de {ret!.turma} contas criadas há 2 a 3 semanas usaram o app nos últimos 7 dias. Meta do teste: 40%.</span></>}
            </Cartao>

            <Cartao className="num-dias">
              <strong>Pessoas que usaram, por dia</strong>
              <ul aria-label="Pessoas que usaram o app nos últimos 14 dias">
                {dados.dias.map((d) => (
                  <li key={d.dia}>
                    <span className="num-dia">{diaCurto(d.dia)}</span>
                    <span className="num-barra"><span style={{ width: `${(d.ativas / maxAtivas) * 100}%` }} /></span>
                    <span className="num-qtd">{d.ativas}</span>
                  </li>
                ))}
              </ul>
            </Cartao>

            <Cartao className="num-totais">
              <strong>Desde o início</strong>
              {Object.keys(NOMES).filter((k) => dados.totais[k]).map((k) => (
                <div key={k} className="num-linha"><span>{NOMES[k]}</span><span>{dados.totais[k]}</span></div>
              ))}
              {!Object.keys(dados.totais).length && <span className="suave">Ainda sem movimento.</span>}
            </Cartao>
            <p className="fraco centro">Só contagens. Nenhum nome, e-mail ou conteúdo das clientes aparece aqui.</p>
          </>
        )}
      </div>
    </>
  )
}
