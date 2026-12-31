/**
 * Notificações do sistema (aparecem fora do app). Com a conta conectada, aceitar a permissão também inscreve
 * o aparelho nos avisos com o app fechado (lib/push.ts), enviados pelo servidor no dia de cada etapa.
 */
import { ativarAvisosApp, estadoAvisosApp, temApp } from './nativo'

/** No app do iPhone os avisos são do próprio iPhone (lib/nativo.ts), agendados no aparelho. */
export const suportaNotificacoes = () => temApp() || typeof Notification !== 'undefined'
export const notificacoesAtivas = () => !temApp() && typeof Notification !== 'undefined' && Notification.permission === 'granted'
/** A cliente já negou os avisos (só os Ajustes do celular reabrem). */
export async function avisosNegados() {
  if (temApp()) return (await estadoAvisosApp()) === 'negado'
  return typeof Notification !== 'undefined' && Notification.permission === 'denied'
}

export async function pedirPermissao() {
  if (temApp()) return ativarAvisosApp()
  if (!suportaNotificacoes()) return false
  const ok = (await Notification.requestPermission()) === 'granted'
  if (ok) void import('./push').then((m) => m.inscreverAparelho())
  return ok
}

export async function mostrarNotificacaoSistema(titulo: string, corpo: string) {
  if (!notificacoesAtivas()) return
  if (document.visibilityState === 'visible') void import('./sons').then((m) => m.tocar('notificacao'))
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(titulo, { body: corpo, icon: '/icon-192.png', badge: '/icon-192.png' })
    else new Notification(titulo, { body: corpo, icon: '/icon-192.png' })
  } catch {
    /* navegador sem suporte */
  }
}
