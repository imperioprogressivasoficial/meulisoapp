import { useEffect, useState } from 'react'
import type { Cliente } from '../../types'
import { Cabecalho, Cartao } from '../../ds/componentes'
import { Alerta } from '../../ds/extras'
import { mensagemErro, numerosDeUso, opinioesDaEquipe, pesquisasDaEquipe, type NumerosDeUso, type OpinioesDaEquipe, type PesquisasDaEquipe } from '../../data/nuvem'
import { FAIXAS } from '../../data/pesquisa'
import { voltar } from '../../lib/rotas'
import './numeros.css'
import { PainelAssistente } from './PainelAssistente'
import { PainelAssinaturas } from './PainelAssinaturas'
import { PainelCronogramas } from './PainelCronogramas'
import { GraficoDias, GraficoPartes } from './Grafico'
import { ESTADOS, INCOMODOS, QUIMICAS_ATUAIS, TIPOS } from '../../data/perfilCabelo'

const NOMES: Record<string, string> = {
  cadastro: 'Cadastros', entrada: 'Entradas na conta', diario: 'Registros no diário', cronograma: 'Cronogramas salvos',
  foto: 'Fotos da evolução', diagnostico: 'Diagnósticos', opiniao: 'Opiniões enviadas', pesquisa_1: 'Questionários da 1ª semana', pesquisa_3: 'Questionários da 3ª semana', erro_app: 'Erros no app', pedido_nova_senha: 'Pedidos de nova senha', nova_senha: 'Senhas redefinidas', exclusao: 'Contas excluídas',
  assistente: 'Perguntas à assistente', assistente_loja: 'Assistente: encaminhou para a loja', assistente_dermatologista: 'Assistente: encaminhou para dermatologista', assistente_falha: 'Assistente: falhas da IA',
}
const PERIODOS = [7, 14, 30] as const

/** Painel da equipe: contas, uso, assinaturas e avisos. Nome e e-mail de cliente só aparecem na busca, para suporte. */
export function Numeros({ cliente }: { cliente: Cliente }) {
  const [dados, setDados] = useState<NumerosDeUso | null>(null)
  const [erro, setErro] = useState('')
  const [op, setOp] = useState<OpinioesDaEquipe | null>(null)
  const [pq, setPq] = useState<PesquisasDaEquipe | null>(null)
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]>(30)
  useEffect(() => {
    numerosDeUso().then(setDados, (e) => setErro(mensagemErro(e)))
    opinioesDaEquipe().then(setOp, () => undefined)
    pesquisasDaEquipe().then(setPq, () => undefined)
  }, [])

  if (!cliente.admin) return <><Cabecalho titulo="Números do app" onVoltar={() => voltar('/perfil')} /><div className="tela"><Alerta tom="aviso">Esta área é só para a equipe do Meu Liso.</Alerta></div></>

  const dias = dados?.dias.slice(-periodo) ?? []
  const serie = (k: 'contasNovas' | 'ativas' | 'vendas' | 'avisos') => dias.map((d) => ({ dia: d.dia, valor: d[k] ?? 0 }))
  const soma = (k: 'contasNovas') => dias.reduce((a, d) => a + (d[k] ?? 0), 0)
  const partes = (k: keyof NonNullable<NumerosDeUso['perfis']>, nomes: { id: string; rotulo: string }[]) =>
    Object.entries(dados?.perfis?.[k] ?? {}).map(([id, valor]) => ({ rotulo: nomes.find((n) => n.id === id)?.rotulo ?? id, valor }))
  const ret = dados?.retencao3aSemana
  const pct = ret && ret.turma ? Math.round((ret.voltaram / ret.turma) * 100) : null

  return (
    <>
      <Cabecalho titulo="Painel do Meu Liso" onVoltar={() => voltar('/perfil')} />
      <div className="tela painel-largo num-painel">
        {erro && <Alerta tom="erro">{erro}</Alerta>}
        {!dados && !erro && <p className="suave">Carregando…</p>}
        {dados && (
          <>
            <div className="num-filtro" role="group" aria-label="Período dos gráficos">
              {PERIODOS.map((n) => <button key={n} aria-pressed={periodo === n} onClick={() => setPeriodo(n)}>{n} dias</button>)}
            </div>
            <div className="num-grade">
              <Cartao className="num-bloco"><span className="num-valor">{dados.contas}</span><span className="num-rotulo">contas no total</span></Cartao>
              <Cartao className="num-bloco"><span className="num-valor">{soma('contasNovas')}</span><span className="num-rotulo">contas novas em {periodo} dias</span></Cartao>
              <Cartao className="num-bloco"><span className="num-valor">{dados.ativasHoje}</span><span className="num-rotulo">usaram hoje</span></Cartao>
              <Cartao className="num-bloco"><span className="num-valor">{periodo === 7 ? dados.ativas7 : periodo === 14 ? (dados.ativas14 ?? '—') : dados.ativas30}</span><span className="num-rotulo">usaram em {periodo} dias</span></Cartao>
            </div>
            <div className="num-graficos">
              <GraficoDias titulo="Contas novas por dia" dados={serie('contasNovas')} />
              <GraficoDias titulo="Pessoas que usaram por dia" dados={serie('ativas')} tipo="linha" />
              <GraficoDias titulo="Vendas e renovações por dia" dados={serie('vendas')} />
              <GraficoDias titulo="Avisos enviados por dia" dados={serie('avisos')} />
            </div>

            <PainelAssinaturas />

            <PainelCronogramas />

            <h2 className="num-secao">Perfil das clientes</h2>
            <div className="num-graficos">
              <GraficoPartes titulo="Tipo de cabelo" itens={partes('tipoCabelo', TIPOS)} />
              <GraficoPartes titulo="Maiores incômodos" itens={partes('incomodos', INCOMODOS)} nota="Cada cliente pode marcar mais de um." />
              <GraficoPartes titulo="Química no cabelo" itens={partes('quimicas', QUIMICAS_ATUAIS)} nota="Cada cliente pode marcar mais de uma." />
              <GraficoPartes titulo="Como está o fio" itens={partes('estado', ESTADOS)} />
            </div>

            <h2 className="num-secao">Uso do app</h2>
            <Cartao className="num-ret">
              <strong>Voltaram na 3ª semana</strong>
              {pct === null
                ? <span className="suave">Aparece quando houver contas criadas entre 14 e 21 dias atrás.</span>
                : <><span className="num-valor">{pct}%</span><span className="suave">{ret!.voltaram} de {ret!.turma} contas criadas há 2 a 3 semanas usaram o app nos últimos 7 dias. Meta do teste: 40%.</span></>}
            </Cartao>

            {dados.teste && (
              <Cartao className="num-totais">
                <strong>Teste fechado</strong>
                <div className="num-linha"><span>Terminaram o perfil de cabelo</span><span>{dados.teste.perfilCompleto} de {dados.contas}</span></div>
                <div className="num-linha"><span>Marcaram uma etapa na 2ª semana</span><span>{dados.teste.turmaSemana2 ? `${dados.teste.etapaSemana2} de ${dados.teste.turmaSemana2}` : '—'}</span></div>
                <div className="num-linha"><span>Registraram o diário 3 vezes ou mais</span><span>{dados.teste.diario3} de {dados.contas}</span></div>
                <span className="fraco">A 2ª semana conta só as contas com 14 dias ou mais.</span>
              </Cartao>
            )}


            <Cartao className="num-totais">
              <strong>Desde o início</strong>
              {Object.keys(NOMES).filter((k) => dados.totais[k]).map((k) => (
                <div key={k} className="num-linha"><span>{NOMES[k]}</span><span>{dados.totais[k]}</span></div>
              ))}
              {!Object.keys(dados.totais).length && <span className="suave">Ainda sem movimento.</span>}
            </Cartao>
            {op && (
              <Cartao className="num-totais">
                <strong>Opiniões das clientes{op.media !== null ? ` · média ${op.media.toLocaleString('pt-BR')} de 5` : ''}</strong>
                {!op.opinioes.length && <span className="suave">Nenhuma opinião ainda.</span>}
                {op.opinioes.slice(0, 30).map((o, i) => (
                  <div key={i} className="num-op">
                    <span className="num-op__nota" aria-label={`${o.nota} de 5`}>{'★'.repeat(o.nota)}{'☆'.repeat(5 - o.nota)}</span>
                    {o.texto && <span>{o.texto}</span>}
                    <span className="num-op__meta">{new Date(o.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
                  </div>
                ))}
              </Cartao>
            )}
            {pq && (
              <Cartao className="num-totais">
                <strong>Questionários do teste</strong>
                {pq.resumo.map((r) => (
                  <div key={r.semana} className="num-op">
                    <span><strong>{r.semana}ª semana</strong> · {r.total} {r.total === 1 ? 'resposta' : 'respostas'}</span>
                    {r.total > 0 && FAIXAS.map((f) => (
                      <div key={f.id} className="num-linha"><span>{f.rotulo}</span><span>{r.pagaria[f.id] ?? 0}</span></div>
                    ))}
                  </div>
                ))}
                {pq.respostas.filter((x) => x.ajudou || x.confundiu).slice(0, 30).map((x, i) => (
                  <div key={i} className="num-op">
                    {x.ajudou && <span><strong>Ajudou:</strong> {x.ajudou}</span>}
                    {x.confundiu && <span><strong>Confundiu:</strong> {x.confundiu}</span>}
                    <span className="num-op__meta">{x.semana}ª semana · {new Date(x.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
                  </div>
                ))}
              </Cartao>
            )}
            <PainelAssistente />
            {op && op.erros.length > 0 && (
              <Cartao className="num-totais">
                <strong>Erros no app (últimos 60 dias)</strong>
                {op.erros.map((e, i) => (
                  <div key={i} className="num-op">
                    <span className="num-erro">{e.mensagem}</span>
                    <span className="num-op__meta">{e.vezes}× · {e.tela ?? '—'} · último em {new Date(e.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
                  </div>
                ))}
              </Cartao>
            )}
            <p className="fraco centro">Nomes e e-mails só aparecem na busca de cliente; nas vendas, o e-mail vem mascarado.</p>
          </>
        )}
      </div>
    </>
  )
}
