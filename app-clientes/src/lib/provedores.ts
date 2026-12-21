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

/* ---------- Google (Google Identity Services) ---------- */
interface Gis {
  accounts: { id: {
    initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: 'popup'; auto_select?: boolean; itp_support?: boolean; use_fedcm_for_button?: boolean }): void
    renderButton(el: HTMLElement, o: Record<string, unknown>): void
  } }
}
declare global { interface Window { google?: Gis; AppleID?: AppleId } }

/** Desenha o botão oficial do Google em `el`; `aoEntrar` recebe o ID token. */
export async function botaoGoogle(el: HTMLElement, clientId: string, aoEntrar: (token: string) => void) {
  await carregar('https://accounts.google.com/gsi/client')
  const g = window.google
  if (!g) throw new Error('Google indisponível')
  g.accounts.id.initialize({ client_id: clientId, ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_button: true, callback: (r) => { if (r.credential) aoEntrar(r.credential) } })
  el.replaceChildren()
  g.accounts.id.renderButton(el, {
    type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center',
    locale: 'pt-BR', width: Math.min(400, Math.max(200, Math.round(el.getBoundingClientRect().width))),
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
