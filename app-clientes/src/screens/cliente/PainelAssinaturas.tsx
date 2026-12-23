import { useEffect, useState, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import { Botao, Cartao } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { assinaturasDaEquipe, buscarClienteDaEquipe, liberarCortesia, mensagemErro, type ClienteDoPainel, type PainelAssinaturas as Dados } from '../../data/nuvem'
import { formatarData } from '../../lib/regras'

const SITUACAO: Record<string, string> = { ativa: 'Ativas', atrasada: 'Pagamento pendente', cancelada: 'Canceladas (ainda no período pago)', encerrada: 'Encerradas' }
const AVISOS: Record<string, string> = {
  cronograma: 'Dia de cuidado', diario: 'Diário do cabelo', evolucao: 'Foto da semana', jornada: 'Leitura da semana',
  'gratis-amanha': 'Mês grátis termina amanhã', 'gratis-fim': 'Mês grátis terminou', 'pagamento-pendente': 'Pagamento pendente', 'sentimos-falta': 'Sentimos sua falta', 'parou-cronograma': 'Cronograma parado',
}
const EVENTO: Record<string, string> = {
  order_approved: 'Compra aprovada', subscription_renewed: 'Renovação', subscription_canceled: 'Cancelamento', subscription_late: 'Pagamento atrasado',
  order_refunded: 'Reembolso', chargeback: 'Chargeback', pix_created: 'Pix gerado', billet_created: 'Boleto gerado',
}
const real = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const MOTIVO: Record<string, string> = { aberto: 'Liberado (cobrança desligada)', equipe: 'Equipe', demo: 'Demonstração', assinatura: 'Assinante', gratis: 'Período grátis', bloqueado: 'Sem acesso (período grátis acabou)' }

/** Assinaturas, vendas da Kiwify, avisos enviados e busca de cliente para suporte. */
export function PainelAssinaturas() {
  const [d, setD] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  const [email, setEmail] = useState('')
  const [achada, setAchada] = useState<ClienteDoPainel | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const carregar = () => assinaturasDaEquipe().then(setD, (e) => setErro(mensagemErro(e)))
  useEffect(() => { void carregar() }, [])

  const buscar = async (e?: FormEvent) => {
    e?.preventDefault()
    setOcupado(true)
    try { setAchada(await buscarClienteDaEquipe(email.trim())) } catch (er) { toast(mensagemErro(er)) } finally { setOcupado(false) }
  }
  const cortesia = async (dias: number) => {
    if (!confirm(`Liberar ${dias} dias de acesso para ${email.trim()}?`)) return
    setOcupado(true)
    try {
      const r = await liberarCortesia(email.trim(), dias)
      toast(`Acesso liberado até ${formatarData(r.validaAte)}.`)
      await buscar(); void carregar()
    } catch (er) { toast(mensagemErro(er)) } finally { setOcupado(false) }
  }

  if (erro) return <Alerta tom="erro">{erro}</Alerta>
  if (!d) return null
  const totalAvisos = Object.values(d.avisos.ultimos7).reduce((a, b) => a + b, 0)
  return (
    <>
      <h2 className="num-secao">Assinaturas e vendas</h2>
      {!d.cobranca.webhook && <Alerta tom="aviso">A cobrança está desligada: falta o token do webhook da Kiwify na VPS (KIWIFY_TOKEN). Enquanto isso, todas as contas usam o app livremente.</Alerta>}
      {d.cobranca.webhook && !d.cobranca.produtos && <Alerta tom="aviso">O webhook está ligado, mas falta o id do produto Meu Liso na VPS (KIWIFY_PRODUTOS). Sem ele, as compras não liberam acesso.</Alerta>}
      <div className="num-grade">
        <Cartao className="num-bloco"><span className="num-valor">{d.contas.assinantes}</span><span className="num-rotulo">assinantes</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{d.contas.gratis}</span><span className="num-rotulo">no período grátis</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{real(d.receitaMensal)}</span><span className="num-rotulo">receita mensal estimada</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{d.contas.gratisVencido ? `${Math.round((d.contas.assinaramDepoisDoGratis / d.contas.gratisVencido) * 100)}%` : '—'}</span><span className="num-rotulo">assinaram depois do período grátis</span></Cartao>
      </div>
      {d.imperio && <PainelImperio dados={d.imperio} />}
      <Cartao className="num-totais">
        <strong>Situação das assinaturas</strong>
        {Object.keys(SITUACAO).map((k) => <div key={k} className="num-linha"><span>{SITUACAO[k]}</span><span>{d.porSituacao[k] ?? 0}</span></div>)}
        {Object.entries(d.porPlano).map(([p, n]) => <div key={p} className="num-linha"><span>Plano {p}</span><span>{n}</span></div>)}
        <div className="num-linha"><span>Contas sem acesso (período grátis acabou)</span><span>{d.contas.bloqueadas}</span></div>
        <span className="fraco">{d.cobranca.ligada ? `Cobrança ligada desde ${formatarData(d.cobranca.desde!)}.` : 'Cobrança desligada.'} A receita estimada soma os planos mensal e anual ativos (anual dividido por 12), sem as taxas da Kiwify.</span>
      </Cartao>
      <Cartao className="num-totais">
        <strong>Últimos avisos da Kiwify</strong>
        {!d.eventos.length && <span className="suave">Nenhum aviso de venda recebido ainda.</span>}
        {d.eventos.map((e, i) => (
          <div key={i} className="num-op">
            <span>{EVENTO[e.tipo ?? ''] ?? e.tipo ?? 'Pagamento'} · {e.email}</span>
            <span className="num-op__meta">{new Date(e.recebido_em).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}{e.aplicado ? '' : ' · sem efeito no acesso'}</span>
          </div>
        ))}
      </Cartao>

      <h2 className="num-secao">Avisos no celular</h2>
      <Cartao className="num-totais">
        <div className="num-linha"><span>Clientes com avisos ligados</span><span>{d.avisos.aparelhos}</span></div>
        <div className="num-linha"><span>Avisos enviados nos últimos 7 dias</span><span>{totalAvisos}</span></div>
        {Object.entries(d.avisos.ultimos7).sort((a, b) => b[1] - a[1]).map(([t, n]) => <div key={t} className="num-linha num-linha--sub"><span>{AVISOS[t] ?? t}</span><span>{n}</span></div>)}
      </Cartao>

      <h2 className="num-secao">Buscar cliente</h2>
      <Cartao className="num-totais">
        <form className="num-busca" onSubmit={buscar}>
          <input type="email" inputMode="email" placeholder="e-mail da cliente" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mail da cliente" required />
          <Botao type="submit" icone={Search} bloco={false} disabled={ocupado || !email.includes('@')}>Buscar</Botao>
        </form>
        {achada && !achada.conta && <span className="suave">Nenhuma conta com este e-mail. Assinatura na Kiwify: {achada.assinatura?.ativo ? 'ativa (libera ao criar a conta)' : 'nenhuma'}.</span>}
        {achada?.conta && achada.acesso && (
          <>
            <div className="num-linha"><span>Nome</span><span>{achada.nome}</span></div>
            <div className="num-linha"><span>Conta criada</span><span>{formatarData(achada.criadoEm!)}</span></div>
            <div className="num-linha"><span>Último uso</span><span>{achada.ultimoUso ? formatarData(achada.ultimoUso) : '—'}</span></div>
            <div className="num-linha"><span>Acesso</span><span>{MOTIVO[achada.acesso.motivo]}</span></div>
            {achada.acesso.assinatura.plano && <div className="num-linha"><span>Plano</span><span>{achada.acesso.assinatura.plano}{achada.acesso.assinatura.validaAte ? ` · até ${formatarData(achada.acesso.assinatura.validaAte)}` : ''}</span></div>}
            <div className="num-linha"><span>Aparelhos com avisos</span><span>{achada.aparelhosComAvisos}</span></div>
          </>
        )}
        {achada && (
          <div className="num-cortesia">
            <span className="fraco">Liberar acesso de cortesia (suporte, parcerias):</span>
            <div>{[7, 30, 365].map((n) => <Botao key={n} variante="contorno" tamanho="sm" bloco={false} disabled={ocupado} onClick={() => cortesia(n)}>{n === 365 ? '1 ano' : `${n} dias`}</Botao>)}</div>
          </div>
        )}
      </Cartao>
    </>
  )
}

const NOME_UNIDADE: Record<string, string> = { norte: 'Salvador Norte Shopping', sumare: 'Shopping Sumaré', feira: 'Feira de Santana', 'sem-unidade': 'Sem unidade' }
const RESULTADO_TXT: Record<string, string> = { amei: 'amei', gostei: 'gostei', 'esperava-mais': 'esperava mais' }

/** Clientes que chegaram pelo link/QR Code da Império: nota do atendimento, resultado e produtos, por unidade. */
function PainelImperio({ dados }: { dados: NonNullable<Dados['imperio']> }) {
  const unidades = Object.entries(dados.porUnidade)
  return (
    <>
      <h2 className="num-secao">Clientes da Império (link e QR Code)</h2>
      <div className="num-grade">
        <Cartao className="num-bloco"><span className="num-valor">{dados.contas}</span><span className="num-rotulo">contas pelo link</span></Cartao>
        <Cartao className="num-bloco"><span className="num-valor">{dados.notaMedia ?? '—'}</span><span className="num-rotulo">nota média do atendimento (1 a 5)</span></Cartao>
      </div>
      {unidades.map(([id, g]) => (
        <Cartao key={id} className="num-totais">
          <strong>{NOME_UNIDADE[id] ?? id}</strong>
          <div className="num-linha"><span>Contas</span><span>{g.contas}</span></div>
          <div className="num-linha"><span>Nota do atendimento</span><span>{g.notaMedia ?? '—'}</span></div>
          <div className="num-linha"><span>Resultado: amei · gostei · esperava mais</span><span>{g.amei} · {g.gostei} · {g.esperavaMais}</span></div>
          <div className="num-linha"><span>Levaram produtos da Império</span><span>{g.comprou}</span></div>
          <div className="num-linha"><span>Compraram de outra marca</span><span>{g.outraMarca}</span></div>
          {!!g.outrasMarcas?.length && (
            <div className="num-linha"><span>Outras marcas citadas</span><span>{g.outrasMarcas.map((m) => `${m.nome} (${m.n})`).join(' · ')}</span></div>
          )}
          <div className="num-linha"><span>Não compraram</span><span>{g.naoComprou}</span></div>
          <div className="num-linha"><span>Tocaram em "Quero comprar"</span><span>{g.querComprar}</span></div>
        </Cartao>
      ))}
      {dados.comentarios.length > 0 && (
        <Cartao className="num-totais">
          <strong>Comentários e quem esperava mais</strong>
          {dados.comentarios.map((c, i) => (
            <div key={i} className="num-op">
              <span>{c.texto || 'Sem comentário'}</span>
              <span className="num-op__meta">{NOME_UNIDADE[c.unidade] ?? c.unidade}{c.nota ? ` · nota ${c.nota}` : ''}{c.resultado ? ` · ${RESULTADO_TXT[c.resultado] ?? c.resultado}` : ''} · {formatarData(c.dia)}</span>
            </div>
          ))}
        </Cartao>
      )}
    </>
  )
}
