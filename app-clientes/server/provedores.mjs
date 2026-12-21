/**
 * Entrar com Google e com Apple.
 * O app recebe do Google/Apple um "ID token" (JWT assinado) e manda para cá. Aqui conferimos a
 * assinatura com as chaves públicas oficiais, o emissor, o destinatário (o ID do app) e a validade.
 * Só liga com o ID público de cada provedor na VPS: GOOGLE_CLIENT_ID e APPLE_CLIENT_ID (Services ID).
 * Nenhum segredo fica no app: esses IDs são públicos por natureza.
 */
import crypto from 'node:crypto'

export const PROVEDORES = {
  google: {
    chaves: 'https://www.googleapis.com/oauth2/v3/certs',
    emissores: ['https://accounts.google.com', 'accounts.google.com'],
  },
  apple: {
    chaves: 'https://appleid.apple.com/auth/keys',
    emissores: ['https://appleid.apple.com'],
  },
}

const b64 = (s) => Buffer.from(s, 'base64url')
const json = (s) => JSON.parse(b64(s).toString('utf8'))

/** IDs públicos configurados (null quando o provedor está desligado). */
export function configProvedores(env) {
  const limpo = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null)
  return { google: limpo(env.GOOGLE_CLIENT_ID), apple: limpo(env.APPLE_CLIENT_ID) }
}

/** Busca e guarda por 1 hora as chaves públicas de cada provedor. */
export function criarChaveiro(buscar = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw new Error(`chaves ${r.status}`)
  return r.json()
}) {
  const cache = new Map()
  return async function chave(provedor, kid) {
    const url = PROVEDORES[provedor].chaves
    let c = cache.get(url)
    const acha = () => c?.keys?.find((k) => k.kid === kid)
    // busca de novo se passou 1 hora ou se o kid é novo (o provedor troca as chaves de tempos em tempos)
    if (!c || Date.now() - c.em > 3_600_000 || (!acha() && Date.now() - c.em > 60_000)) {
      c = { ...(await buscar(url)), em: Date.now() }
      cache.set(url, c)
    }
    return acha() ?? null
  }
}

/**
 * Confere um ID token e devolve { sub, email, emailVerificado, nome } ou lança erro.
 * `clientId` é o ID do app no provedor; `agora` em segundos (para testes).
 */
export async function conferirToken(provedor, token, { clientId, chaveiro, agora = Math.floor(Date.now() / 1000) }) {
  const p = PROVEDORES[provedor]
  if (!p || !clientId) throw new Error('provedor desligado')
  const partes = String(token ?? '').split('.')
  if (partes.length !== 3 || token.length > 8000) throw new Error('token malformado')
  const [h, c, a] = partes
  const cab = json(h)
  if (cab.alg !== 'RS256' || typeof cab.kid !== 'string') throw new Error('algoritmo não aceito')
  const jwk = await chaveiro(provedor, cab.kid)
  if (!jwk) throw new Error('chave desconhecida')
  const publica = crypto.createPublicKey({ key: jwk, format: 'jwk' })
  if (!crypto.verify('RSA-SHA256', Buffer.from(`${h}.${c}`), publica, b64(a))) throw new Error('assinatura inválida')
  const d = json(c)
  if (!p.emissores.includes(d.iss)) throw new Error('emissor inválido')
  const aud = Array.isArray(d.aud) ? d.aud : [d.aud]
  if (!aud.includes(clientId)) throw new Error('destinatário inválido')
  if (typeof d.exp !== 'number' || d.exp < agora - 60) throw new Error('token vencido')
  if (typeof d.iat === 'number' && d.iat > agora + 300) throw new Error('token do futuro')
  if (typeof d.sub !== 'string' || !d.sub) throw new Error('sem identificador')
  const emailVerificado = d.email_verified === true || d.email_verified === 'true'
  return {
    sub: d.sub,
    email: typeof d.email === 'string' ? d.email.trim().toLowerCase() : null,
    emailVerificado,
    nome: typeof d.name === 'string' ? d.name : null,
  }
}

/**
 * Google pelo botão próprio do app (com o "G" oficial): o app recebe um token de acesso
 * (OAuth 2, escopos openid email profile). Conferimos direto no Google se ele foi emitido para
 * o NOSSO app (aud/azp), se não venceu e se o e-mail é confirmado; o nome vem do userinfo.
 */
export async function conferirAcessoGoogle(acesso, { clientId, consultar = consultarGoogle }) {
  if (!clientId) throw new Error('provedor desligado')
  const t = String(acesso ?? '')
  if (!/^[\w.\-~+/]{20,4096}={0,2}$/.test(t)) throw new Error('token malformado')
  const info = await consultar(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(t)}`)
  if (!info || (info.aud !== clientId && info.azp !== clientId)) throw new Error('destinatário inválido')
  if (!(Number(info.expires_in) > 0)) throw new Error('token vencido')
  if (typeof info.sub !== 'string' || !info.sub) throw new Error('sem identificador')
  let nome = null
  try {
    const u = await consultar('https://openidconnect.googleapis.com/v1/userinfo', { Authorization: `Bearer ${t}` })
    if (u?.sub === info.sub && typeof u.name === 'string') nome = u.name
  } catch { /* sem nome: segue com o e-mail */ }
  return {
    sub: info.sub,
    email: typeof info.email === 'string' ? info.email.trim().toLowerCase() : null,
    emailVerificado: info.email_verified === true || info.email_verified === 'true',
    nome,
  }
}

async function consultarGoogle(url, headers = {}) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw new Error(`google ${r.status}`)
  return r.json()
}
