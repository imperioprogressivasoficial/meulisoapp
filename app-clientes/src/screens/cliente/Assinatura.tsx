import { useState } from 'react'
import { motion } from 'motion/react'
import { BadgeCheck, Check, RefreshCw, Sparkles } from 'lucide-react'
import type { Cliente } from '../../types'
import { Botao, Cabecalho, Cartao } from '../../ds/componentes'
import { Alerta, toast } from '../../ds/extras'
import { sincronizar } from '../../data/store'
import { INCLUSO, PLANOS, ehAppDaLoja, linkCompra } from '../../lib/assinatura'
import { formatarData } from '../../lib/regras'
import { useRota, voltar } from '../../lib/rotas'
import './assinatura.css'

/**
 * Tela da assinatura. No site: planos e compra pela Kiwify com o e-mail da conta.
 * No app das lojas: só a situação e como entrar com o e-mail da compra, sem preço nem link.
 * `bloqueio` = aberta no lugar de uma tela fechada (o mês grátis acabou).
 */
export function Assinatura({ cliente, bloqueio = false }: { cliente: Cliente; bloqueio?: boolean }) {
  const { params } = useRota()
  const voltouDaCompra = params.get('compra') === 'ok'
  const [conferindo, setConferindo] = useState(false)
  const loja = ehAppDaLoja()
  const acesso = cliente.acesso
  const a = acesso?.assinatura ?? cliente.assinatura

  const conferir = async () => {
    setConferindo(true)
    await sincronizar()
    setConferindo(false)
    toast('Situação atualizada.')
  }

  const situacao = (() => {
    if (!acesso) return null
    if (acesso.motivo === 'assinatura' && a) {
      if (a.situacao === 'cancelada') return { tom: 'aviso' as const, texto: `Assinatura cancelada. Seu acesso continua até ${formatarData(a.validaAte!)}.` }
      if (a.situacao === 'atrasada') return { tom: 'aviso' as const, texto: 'O pagamento da renovação ainda não foi confirmado. Seu acesso continua por enquanto.' }
      return { tom: 'sucesso' as const, texto: `Assinatura ativa${a.plano ? `, plano ${a.plano}` : ''}. Obrigada por cuidar do seu cabelo com a gente.` }
    }
    if (acesso.motivo === 'gratis') return { tom: 'info' as const, texto: acesso.diasRestantes === 1 ? 'Hoje é o último dia do seu período grátis.' : `Faltam ${acesso.diasRestantes} dias do seu período grátis.` }
    if (acesso.motivo === 'bloqueado') return { tom: 'aviso' as const, texto: 'Seu período grátis terminou. Seu cronograma, diário e fotos continuam guardados.' }
    if (acesso.motivo === 'equipe') return { tom: 'info' as const, texto: 'Conta da equipe: acesso liberado.' }
    if (acesso.motivo === 'demo') return { tom: 'info' as const, texto: 'Conta de demonstração: acesso liberado.' }
    return { tom: 'info' as const, texto: 'O app está liberado para todas as contas neste momento.' }
  })()
  const ativa = acesso?.motivo === 'assinatura' && a?.situacao === 'ativa'

  return (
    <>
      <Cabecalho titulo="Assinatura" onVoltar={bloqueio ? undefined : () => voltar('/configuracoes')} />
      <div className="tela assinatura">
        <motion.div className="assinatura__topo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <span className="assinatura__selo" aria-hidden>{ativa ? <BadgeCheck size={28} strokeWidth={1.6} /> : <Sparkles size={28} strokeWidth={1.6} />}</span>
          <h1>{bloqueio ? 'Continue a sua rotina' : ativa ? 'Você é assinante' : 'Meu Liso completo'}</h1>
          <p>{bloqueio ? 'Para seguir com o cronograma, os lembretes e o diário, ative a sua assinatura.' : 'Tudo o que o app faz pelo seu cabelo, em um só lugar.'}</p>
        </motion.div>

        {voltouDaCompra && !ativa && <Alerta tom="info">Recebemos você de volta. A confirmação da compra pode levar alguns minutos (Pix e boleto, um pouco mais). Toque em Já paguei para conferir.</Alerta>}
        {situacao && <Alerta tom={situacao.tom}>{situacao.texto}</Alerta>}

        <Cartao className="assinatura__incluso">
          <strong>O que está incluso</strong>
          <ul>{INCLUSO.map((t) => <li key={t}><Check size={18} strokeWidth={2.2} aria-hidden />{t}</li>)}</ul>
        </Cartao>

        {!ativa && !loja && (
          <div className="assinatura__planos">
            {PLANOS.map((p, i) => (
              <motion.a key={p.id} className={`assinatura__plano${p.destaque ? ' assinatura__plano--destaque' : ''}`} href={linkCompra(p, cliente.email)} target="_blank" rel="noopener"
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i + 0.1, duration: 0.35 }}>
                {p.destaque && <span className="assinatura__etiqueta">Mais escolhido</span>}
                <span className="assinatura__nome">{p.nome}</span>
                <span className="assinatura__preco">{p.preco}<small> {p.periodo}</small></span>
                <span className="assinatura__detalhe">{p.detalhe}</span>
                <span className="assinatura__botao">Assinar {p.nome.toLowerCase()}</span>
              </motion.a>
            ))}
            <p className="fraco centro">Pagamento seguro pela Kiwify, com cartão, Pix ou boleto. Use o e-mail <strong>{cliente.email}</strong> na compra: é por ele que o app libera o acesso. Garantia de 7 dias.</p>
          </div>
        )}
        {!ativa && loja && (
          <Cartao className="assinatura__loja">
            <p>Já é assinante? Entre no app com o mesmo e-mail usado na compra. Esta conta está com o e-mail <strong>{cliente.email}</strong>.</p>
          </Cartao>
        )}

        {!ativa && <Botao variante="contorno" icone={RefreshCw} onClick={conferir} disabled={conferindo}>{conferindo ? 'Conferindo…' : 'Já paguei, conferir agora'}</Botao>}
        {ativa && !loja && <p className="fraco centro">Para trocar de plano ou cancelar, use o e-mail que a Kiwify enviou na compra, ou fale com a nossa equipe na Ajuda.</p>}
      </div>
    </>
  )
}
