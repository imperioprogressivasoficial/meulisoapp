/**
 * Lembretes do cronograma que chegam no celular com o app fechado (Web Push).
 *
 * - O app manda a agenda das próximas sessões (data + etapa) e em quais aparelhos a cliente aceitou avisos.
 * - A cada 5 minutos o servidor confere: se hoje tem sessão, ela ainda não foi marcada como feita e já passou
 *   da hora escolhida (padrão 9h em Salvador), manda um aviso para cada aparelho, uma vez por dia.
 * - As chaves VAPID (que identificam o Meu Liso para o serviço de push) vêm do ambiente da VPS ou são criadas
 *   na primeira vez e guardadas em DATA_DIR/vapid.json, nunca no repositório.
 */
import fs from 'node:fs'
import path from 'node:path'
import webpush from 'web-push'

// mesmos nomes e tempos de src/data/etapas.ts (o teste confere)
const ETAPAS = {
  H: { nome: 'hidratação', tempo: '15 a 20 min' },
  N: { nome: 'nutrição', tempo: '20 min' },
  R: { nome: 'reconstrução', tempo: '10 a 15 min' },
}
export const HORA_PADRAO = 9
const HORA_LIMITE = 21 // depois disso não avisa mais naquele dia
const MAX_APARELHOS = 10
const MAX_AGENDA = 60

/** Dia e hora em Salvador (UTC-3, sem horário de verão). */
export function relogioSalvador(ms = Date.now()) {
  const d = new Date(ms - 3 * 3_600_000)
  return { dia: d.toISOString().slice(0, 10), hora: d.getUTCHours() }
}

/** Chaves VAPID: do ambiente (VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY) ou de DATA_DIR/vapid.json. */
export function chavesVapid(dataDir, env) {
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) return { publica: env.VAPID_PUBLIC_KEY, privada: env.VAPID_PRIVATE_KEY }
  const arq = path.join(dataDir, 'vapid.json')
  try {
    const k = JSON.parse(fs.readFileSync(arq, 'utf8'))
    if (k.publica && k.privada) return k
  } catch { /* ainda não existe */ }
  const nova = webpush.generateVAPIDKeys()
  const k = { publica: nova.publicKey, privada: nova.privateKey }
  fs.writeFileSync(arq, JSON.stringify(k), { mode: 0o600 })
  return k
}

/** Envio real: cifra o aviso para o aparelho e entrega ao serviço de push do navegador. */
export function criarEnvioPush({ chaves, contato }) {
  const opcoes = { vapidDetails: { subject: contato, publicKey: chaves.publica, privateKey: chaves.privada }, TTL: 6 * 3600, urgency: 'normal' }
  return async (inscricao, conteudo) => {
    try {
      await webpush.sendNotification(inscricao, JSON.stringify(conteudo), opcoes)
      return 'ok'
    } catch (e) {
      // 404/410: o aparelho cancelou ou a inscrição expirou
      if (e?.statusCode === 404 || e?.statusCode === 410) return 'expirou'
      console.error('Falha ao enviar lembrete', e?.statusCode ?? '', e?.body ?? e?.message ?? e)
      return 'falhou'
    }
  }
}

/* ---------- validação do que vem do app ---------- */
const DATA = /^\d{4}-\d{2}-\d{2}$/
const B64URL = /^[A-Za-z0-9_-]+=*$/

export function validarInscricao(v) {
  const endpoint = String(v?.endpoint ?? '')
  const p256dh = String(v?.keys?.p256dh ?? '')
  const auth = String(v?.keys?.auth ?? '')
  let url
  try { url = new URL(endpoint) } catch { return null }
  if (url.protocol !== 'https:' || endpoint.length > 1000) return null
  if (!B64URL.test(p256dh) || p256dh.length < 80 || p256dh.length > 100) return null
  if (!B64URL.test(auth) || auth.length < 16 || auth.length > 32) return null
  return { endpoint, p256dh, auth }
}

export function validarAgenda(v) {
  if (!Array.isArray(v) || v.length > MAX_AGENDA) return null
  const out = []
  for (const x of v) {
    if (!x || !DATA.test(String(x.data)) || !ETAPAS[x.etapa]) return null
    out.push({ data: String(x.data), etapa: x.etapa })
  }
  return out
}

/** Texto do aviso, o mesmo do lembrete dentro do app. */
export function conteudoDoLembrete(etapa) {
  const e = ETAPAS[etapa]
  return { titulo: `Hoje é dia de ${e.nome}`, texto: `${e.tempo} de pausa. Toque para ver o passo a passo.`, rota: `/cuidados/${etapa}`, tag: 'cronograma' }
}

/* ---------- banco ---------- */
export function guardarInscricao(db, usuarioId, i, quando) {
  db.prepare('INSERT INTO push_inscricoes (endpoint, usuario_id, p256dh, auth, criado_em) VALUES (?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth')
    .run(i.endpoint, usuarioId, i.p256dh, i.auth, quando)
  // guarda só os aparelhos mais recentes da cliente
  db.prepare(`DELETE FROM push_inscricoes WHERE usuario_id = ? AND endpoint NOT IN (
    SELECT endpoint FROM push_inscricoes WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT ${MAX_APARELHOS})`).run(usuarioId, usuarioId)
}

export function guardarLembretes(db, usuarioId, { ativo, hora, agenda }, quando) {
  db.prepare(`INSERT INTO lembretes (usuario_id, ativo, hora, agenda, atualizado_em) VALUES (?,?,?,?,?)
    ON CONFLICT(usuario_id) DO UPDATE SET ativo = excluded.ativo, hora = excluded.hora, agenda = excluded.agenda, atualizado_em = excluded.atualizado_em`)
    .run(usuarioId, ativo ? 1 : 0, hora, JSON.stringify(agenda), quando)
}

/**
 * Uma rodada: avisa quem tem sessão hoje, ainda não fez, já passou da hora e não foi avisada hoje.
 * Devolve quantos avisos saíram (para os testes).
 */
export async function rodarLembretes(db, enviar, ms = Date.now()) {
  const { dia, hora } = relogioSalvador(ms)
  if (hora >= HORA_LIMITE) return 0
  const linhas = db.prepare(`SELECT l.usuario_id, l.hora, l.agenda, c.feitos FROM lembretes l
    LEFT JOIN cronogramas c ON c.usuario_id = l.usuario_id
    WHERE l.ativo = 1 AND l.hora <= ? AND (l.enviado_dia IS NULL OR l.enviado_dia < ?)
      AND EXISTS (SELECT 1 FROM push_inscricoes p WHERE p.usuario_id = l.usuario_id)`).all(hora, dia)
  let enviados = 0
  for (const l of linhas) {
    let agenda, feitos
    try { agenda = JSON.parse(l.agenda); feitos = JSON.parse(l.feitos ?? '[]') } catch { continue }
    const sessao = agenda.find((x) => x.data === dia)
    // marca o dia mesmo sem sessão: a conferência não se repete a cada 5 minutos
    db.prepare('UPDATE lembretes SET enviado_dia = ? WHERE usuario_id = ?').run(dia, l.usuario_id)
    if (!sessao || feitos.includes(dia)) continue
    const conteudo = conteudoDoLembrete(sessao.etapa)
    const aparelhos = db.prepare('SELECT endpoint, p256dh, auth FROM push_inscricoes WHERE usuario_id = ?').all(l.usuario_id)
    for (const a of aparelhos) {
      const r = await enviar({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, conteudo)
      if (r === 'ok') enviados++
      if (r === 'expirou') db.prepare('DELETE FROM push_inscricoes WHERE endpoint = ?').run(a.endpoint)
    }
  }
  return enviados
}
