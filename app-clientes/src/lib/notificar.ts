/**
 * Notificações do sistema (aparecem fora do app). Com a conta conectada, aceitar a permissão também inscreve
 * o aparelho nos avisos com o app fechado (lib/push.ts), enviados pelo servidor no dia de cada etapa.
 */
export const suportaNotificacoes = () => typeof Notification !== 'undefined'
export const notificacoesAtivas = () => suportaNotificacoes() && Notification.permission === 'granted'

export async function pedirPermissao() {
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
