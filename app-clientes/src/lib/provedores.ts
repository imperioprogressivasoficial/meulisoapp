/**
 * Botões oficiais "Continuar com Google" e "Continuar com Apple".
 * Carrega os scripts oficiais só quando a tela de entrar/cadastro abre, e devolve o ID token
 * (JWT assinado) que o servidor confere. Nada de segredo aqui: o ID do app é público.
 */
import { provedoresNuvem } from '../data/nuvem'

type Ids = { google: string | null; apple: string | null }
let ids: Promise<Ids> | null = null
/** IDs ligados no servidor (busca uma vez por sessão; se falhar, tenta de novo na próxima). */
export function idsProvedores(): Promise<Ids> {
  ids ??= provedoresNuvem().catch(() => { ids = null; return { google: null, apple: null } })
  return ids
}

const scripts = new Map<string, Promise<void>>()
function carregar(src: string) {
  let p = scripts.get(src)
  if (!p) {
    p = new Promise<void>((ok, falha) => {
      const s = document.createElement('script')
      s.src = src; s.async = true
      s.onload = () => ok()
      s.onerror = () => { scripts.delete(src); falha(new Error('Sem conexão. Verifique a internet e tente de novo.')) }
      document.head.appendChild(s)
    })
    scripts.set(src, p)
  }
  return p
}

/* ---------- Google (Google Identity Services, botão próprio com o "G" oficial) ---------- */
interface Gis {
  accounts: { oauth2: {
    initTokenClient(o: {
      client_id: string; scope: string; prompt?: string
      callback: (r: { access_token?: string; error?: string }) => void
      error_callback?: (e: { type?: string }) => void
    }): { requestAccessToken(): void }
  } }
}
declare global { interface Window { google?: Gis; AppleID?: AppleId } }

/** Já deixa o script do Google pronto (a janela precisa abrir logo no toque). */
export const prepararGoogle = () => carregar('https://accounts.google.com/gsi/client').catch(() => undefined)

/** Abre a janela do Google e devolve o token de acesso (o servidor confere no Google). null = fechou. */
export async function entrarGoogle(clientId: string): Promise<string | null> {
  await carregar('https://accounts.google.com/gsi/client')
  const g = window.google
  if (!g) throw new Error('Google indisponível')
  return new Promise((ok, falha) => {
    const cliente = g.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: 'openid email profile', prompt: 'select_account',
      callback: (r) => (r.access_token ? ok(r.access_token) : r.error === 'access_denied' ? ok(null) : falha(new Error(r.error ?? 'google'))),
      error_callback: (e) => (e.type === 'popup_closed' ? ok(null) : falha(new Error(e.type ?? 'google'))),
    })
    cliente.requestAccessToken()
  })
}

/* ---------- Apple (Sign in with Apple JS) ---------- */
interface AppleId {
  auth: {
    init(o: { clientId: string; scope: string; redirectURI: string; usePopup: boolean; state?: string }): void
    signIn(): Promise<{ authorization: { id_token: string }; user?: { name?: { firstName?: string; lastName?: string }; email?: string } }>
  }
}

/** Abre a janela da Apple e devolve o ID token (e o nome, que a Apple só manda na primeira vez). */
export async function entrarApple(clientId: string): Promise<{ token: string; nome?: string } | null> {
  await carregar('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/pt_BR/appleid.auth.js')
  const a = window.AppleID
  if (!a) throw new Error('Apple indisponível')
  a.auth.init({ clientId, scope: 'name email', redirectURI: `${location.origin}/`, usePopup: true, state: crypto.randomUUID() })
  try {
    const r = await a.auth.signIn()
    const n = r.user?.name
    const nome = [n?.firstName, n?.lastName].filter(Boolean).join(' ').trim()
    return { token: r.authorization.id_token, nome: nome || undefined }
  } catch (e) {
    // a cliente fechou a janela: não é erro
    if (/popup_closed_by_user|user_cancelled_authorize/.test(String((e as { error?: string })?.error ?? e))) return null
    throw e
  }
}
