/**
 * Erros que acontecem no celular da cliente chegam à equipe (tela "Números do app").
 * Vai só a mensagem técnica, a tela e o navegador: nada do que a cliente digitou.
 */
const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')
const enviados = new Set<string>()

function relatar(mensagem: string, detalhe?: string) {
  if (!API || !mensagem) return
  const chave = mensagem.slice(0, 200)
  if (enviados.has(chave) || enviados.size >= 5) return // no máximo 5 erros diferentes por visita
  enviados.add(chave)
  const tela = location.hash.replace(/^#/, '').split('?')[0] || '/'
  try {
    void fetch(`${API}/erro`, {
      method: 'POST', credentials: 'same-origin', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensagem: chave, detalhe: detalhe?.slice(0, 2000), tela }),
    }).catch(() => undefined)
  } catch { /* sem rede: tudo bem */ }
}

window.addEventListener('error', (e) => {
  // erro de carregar imagem/arquivo não tem "error" e não interessa aqui
  if (!e.error && !e.message) return
  relatar(String(e.message || e.error), (e.error as Error | undefined)?.stack)
})
window.addEventListener('unhandledrejection', (e) => {
  const r = e.reason as Error | undefined
  const msg = r?.message ?? String(r ?? '')
  // falta de internet não é defeito do app
  if (/failed to fetch|network|load failed|sem conexão/i.test(msg)) return
  relatar(`Promessa rejeitada: ${msg}`, r?.stack)
})
