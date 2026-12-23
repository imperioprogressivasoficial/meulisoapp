/**
 * Pagamento pela Kiwify (página de vendas): a Kiwify avisa o servidor a cada compra, renovação, atraso,
 * cancelamento, reembolso ou chargeback, e o acesso fica ligado ao e-mail da compradora.
 *
 * - O aviso chega em POST /api/kiwify/webhook?signature=..., e a assinatura é o HMAC-SHA1 do corpo com o token
 *   do webhook (KIWIFY_TOKEN, só na VPS). Sem token configurado, nenhum aviso é aceito.
 * - KIWIFY_PRODUTOS (ids separados por vírgula) limita aos produtos do Meu Liso: a loja vende outros produtos.
 * - A compra pode vir antes do cadastro: quando a cliente cria a conta com o mesmo e-mail, o acesso já está lá.
 * - Guardamos só o necessário: e-mail, situação, ids da Kiwify e datas. Nada de CPF, telefone ou cartão.
 */
import crypto from 'node:crypto'

export const ESQUEMA_KIWIFY = `
CREATE TABLE IF NOT EXISTS assinaturas (
  email TEXT PRIMARY KEY,
  situacao TEXT NOT NULL,
  produto_id TEXT,
  plano TEXT,
  pedido_id TEXT,
  assinatura_id TEXT,
  valida_ate TEXT,
  atualizado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS kiwify_eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT,
  tipo TEXT,
  email TEXT,
  aplicado INTEGER NOT NULL,
  recebido_em TEXT NOT NULL
);
`

/** Dias de tolerância depois da data da próxima cobrança (Pix e boleto compensam com atraso). */
export const TOLERANCIA_DIAS = 3

export function assinaturaValida(corpo, assinatura, token) {
  if (!token || !/^[0-9a-f]{40}$/i.test(String(assinatura ?? ''))) return false
  const esperado = crypto.createHmac('sha1', token).update(corpo).digest()
  return crypto.timingSafeEqual(esperado, Buffer.from(String(assinatura), 'hex'))
}

const dataISO = (v) => {
  const t = Date.parse(String(v ?? '').replace(' ', 'T'))
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null
}
const somaDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)

/**
 * Lê o aviso da Kiwify e diz o que muda no acesso.
 * situacao: ativa | atrasada | cancelada (acesso até valida_ate) | encerrada (sem acesso: reembolso ou chargeback);
 * null quando o aviso não muda o acesso (Pix gerado, boleto gerado, cartão recusado...).
 */
export function lerEvento(b) {
  const tipo = String(b?.webhook_event_type ?? '').toLowerCase()
  const status = String(b?.order_status ?? '').toLowerCase()
  const email = String(b?.Customer?.email ?? '').trim().toLowerCase()
  const sub = b?.Subscription ?? {}
  const proxima = dataISO(sub.next_payment ?? sub.charges?.future?.[0]?.charge_date)
  let situacao = null
  if (tipo === 'order_refunded' || tipo === 'chargeback' || status === 'refunded' || status === 'chargedback') situacao = 'encerrada'
  else if (tipo === 'subscription_canceled') situacao = 'cancelada'
  else if (tipo === 'subscription_late') situacao = 'atrasada'
  else if (tipo === 'order_approved' || tipo === 'subscription_renewed' || (status === 'paid' && !tipo)) situacao = 'ativa'
  return {
    tipo: tipo || status || 'desconhecido',
    situacao,
    email,
    produtoId: String(b?.Product?.product_id ?? '') || null,
    plano: String(sub.plan?.name ?? sub.plan?.frequency ?? '') || null,
    pedidoId: String(b?.order_id ?? '') || null,
    assinaturaId: String(b?.subscription_id ?? sub.id ?? '') || null,
    // compra única (sem assinatura): sem data de fim; assinatura: até a próxima cobrança, com tolerância
    validaAte: proxima ? somaDias(proxima, TOLERANCIA_DIAS) : null,
  }
}

/** Grava o aviso. Devolve true quando o acesso mudou. */
export function aplicarEvento(db, ev, { produtos = [], quando = new Date().toISOString() } = {}) {
  const doMeuLiso = !produtos.length || (ev.produtoId && produtos.includes(ev.produtoId))
  const aplicavel = !!(ev.situacao && ev.email.includes('@') && doMeuLiso)
  db.prepare('INSERT INTO kiwify_eventos (pedido_id, tipo, email, aplicado, recebido_em) VALUES (?,?,?,?,?)')
    .run(ev.pedidoId, ev.tipo, ev.email || null, aplicavel ? 1 : 0, quando)
  if (!aplicavel) return false
  const atual = db.prepare('SELECT * FROM assinaturas WHERE email = ?').get(ev.email)
  // cancelar ou atrasar não encurta o período já pago; reembolso e chargeback cortam na hora
  const validaAte = ev.situacao === 'encerrada' ? quando.slice(0, 10)
    : ev.situacao === 'ativa' ? ev.validaAte
      : ev.validaAte ?? atual?.valida_ate ?? null
  db.prepare(`INSERT INTO assinaturas (email, situacao, produto_id, plano, pedido_id, assinatura_id, valida_ate, atualizado_em) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(email) DO UPDATE SET situacao = excluded.situacao, produto_id = COALESCE(excluded.produto_id, produto_id),
      plano = COALESCE(excluded.plano, plano), pedido_id = COALESCE(excluded.pedido_id, pedido_id),
      assinatura_id = COALESCE(excluded.assinatura_id, assinatura_id), valida_ate = excluded.valida_ate, atualizado_em = excluded.atualizado_em`)
    .run(ev.email, ev.situacao, ev.produtoId, ev.plano, ev.pedidoId, ev.assinaturaId, validaAte, quando)
  return true
}

/** Situação do acesso de um e-mail, para o app. */
export function acessoDe(db, email, hoje = new Date().toISOString().slice(0, 10)) {
  const a = db.prepare('SELECT situacao, plano, valida_ate FROM assinaturas WHERE email = ?').get(String(email).toLowerCase())
  if (!a) return { ativo: false, situacao: 'sem-assinatura' }
  const dentroDoPrazo = !a.valida_ate || a.valida_ate >= hoje
  const ativo = a.situacao !== 'encerrada' && dentroDoPrazo
  return { ativo, situacao: a.situacao, plano: a.plano ?? undefined, validaAte: a.valida_ate ?? undefined }
}
