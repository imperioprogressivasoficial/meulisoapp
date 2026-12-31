/**
 * Avisos com o app fechado (Web Push). O aparelho se inscreve no serviço de push do navegador com a chave
 * pública do Meu Liso; o servidor guarda a inscrição e manda "Hoje é dia de…" no dia de cada etapa.
 * No iPhone só funciona com o app instalado na tela de início (iOS 16.4 ou mais novo).
 */
import { cancelarPush, chavePush, inscreverPush, modoNuvem, type InscricaoPush } from '../data/nuvem'
import { temApp } from './nativo'

/** No app do iPhone os avisos são agendados no aparelho (lib/avisosApp.ts), não por Web Push. */
export const suportaPush = () =>
  !temApp() && modoNuvem() && typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined'

const deBase64Url = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4))
  return Uint8Array.from(b, (c) => c.charCodeAt(0))
}

async function registro() {
  return (await navigator.serviceWorker.getRegistration()) ?? navigator.serviceWorker.ready
}

/** Inscreve este aparelho (ou renova a inscrição) e avisa o servidor. Precisa da permissão já dada. */
export async function inscreverAparelho() {
  if (!suportaPush() || Notification.permission !== 'granted') return false
  try {
    const reg = await registro()
    const chave = deBase64Url(await chavePush())
    let insc = await reg.pushManager.getSubscription()
    // a chave do servidor mudou: refaz a inscrição
    const atual = insc?.options.applicationServerKey
    if (insc && atual && new Uint8Array(atual).join() !== chave.join()) { await insc.unsubscribe(); insc = null }
    insc ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave })
    await inscreverPush(insc.toJSON() as InscricaoPush)
    return true
  } catch (e) {
    console.warn('Não foi possível ativar os avisos com o app fechado', e)
    return false
  }
}

/** Pede a permissão do navegador e inscreve o aparelho. */
export async function ativarAvisos() {
  if (typeof Notification === 'undefined') return false
  const ok = Notification.permission === 'granted' || (await Notification.requestPermission()) === 'granted'
  if (!ok) return false
  await inscreverAparelho()
  return true
}

/** Para de receber avisos neste aparelho. */
export async function desativarAvisos() {
  if (!suportaPush()) return
  try {
    const insc = await (await registro()).pushManager.getSubscription()
    if (!insc) return
    await cancelarPush(insc.endpoint).catch(() => undefined)
    await insc.unsubscribe()
  } catch { /* nada a fazer */ }
}

export async function avisosNesteAparelho() {
  if (!suportaPush() || Notification.permission !== 'granted') return false
  try { return !!(await (await registro()).pushManager.getSubscription()) } catch { return false }
}
