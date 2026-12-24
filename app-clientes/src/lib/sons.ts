/**
 * Sons do Meu Liso: sons originais, feitos para o app (public/sons/*.mp3).
 * Tocam pelo Web Audio (sem atraso). No iPhone seguem a chave do silencioso
 * (audioSession "ambient") e não interrompem a música da pessoa.
 * Desligáveis em Configurações; no Android, alguns também vibram de leve.
 * Texturas de salão: escova (alternar, conquista), nota limpa de madeira clara (página, sem ruído), prancha (folha, alinhar, enviar), vapor (sucesso),
 * creme (toque, aviso, mensagem) e borrifador (notificação, lembrete). Gerador: docs/sons.md.
 */
const SONS = ['toque', 'alternar', 'folha', 'sucesso', 'conquista', 'aviso', 'erro',
  'notificacao', 'lembrete', 'mensagem', 'enviar', 'pagina', 'alinhar', 'presente'] as const
export type Som = (typeof SONS)[number]
const VOLUME: Record<Som, number> = {
  toque: .55, alternar: .6, folha: .6, sucesso: .75, conquista: .8, aviso: .75, erro: .65,
  notificacao: .75, lembrete: .75, mensagem: .6, enviar: .5, pagina: .45, alinhar: .75, presente: .8,
}
const VIBRAR: Partial<Record<Som, number | number[]>> = { sucesso: 12, conquista: [12, 60, 18], erro: [20, 40, 20], presente: [12, 60, 18], notificacao: 10, lembrete: 10 }
const CHAVE = 'ml-sons'
/** Volume geral do app: discreto, só um acompanhamento dos toques. */
const VOLUME_GERAL = 0.45

let ctx: AudioContext | undefined
const buffers = new Map<Som, AudioBuffer>()
let preparando: Promise<void> | undefined
const ultimo = new Map<Som, number>()

export const sonsLigados = () => { try { return localStorage.getItem(CHAVE) !== 'desligado' } catch { return true } }
export function ligarSons(ligado: boolean) {
  try { localStorage.setItem(CHAVE, ligado ? 'ligado' : 'desligado') } catch { /* sem armazenamento */ }
  if (ligado) { tocar('alternar'); void iniciarMusica() } else pararMusica()
}

/* ---------- Música de fundo: leve, bem baixinha (15%), em loop ---------- */
const CHAVE_MUSICA = 'ml-musica'
const VOLUME_MUSICA = 0.15
let musica: { fonte: AudioBufferSourceNode; ganho: GainNode } | undefined
let bufferMusica: Promise<AudioBuffer | undefined> | undefined
export const musicaLigada = () => { try { return localStorage.getItem(CHAVE_MUSICA) !== 'desligada' } catch { return true } }
export function ligarMusica(ligada: boolean) {
  try { localStorage.setItem(CHAVE_MUSICA, ligada ? 'ligada' : 'desligada') } catch { /* sem armazenamento */ }
  if (ligada) void iniciarMusica(); else pararMusica()
}
async function iniciarMusica() {
  if (musica || !musicaLigada() || !sonsLigados()) return
  const c = contexto()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  bufferMusica ??= fetch(`${import.meta.env.BASE_URL}sons/musica.mp3`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).catch(() => undefined)
  const b = await bufferMusica
  if (!b || musica || !musicaLigada() || !sonsLigados()) return
  const fonte = c.createBufferSource(); const ganho = c.createGain()
  fonte.buffer = b; fonte.loop = true
  ganho.gain.setValueAtTime(0, c.currentTime)
  ganho.gain.linearRampToValueAtTime(VOLUME_MUSICA, c.currentTime + 4) // entra devagar
  fonte.connect(ganho).connect(c.destination); fonte.start()
  musica = { fonte, ganho }
}
function pararMusica() {
  const m = musica; const c = ctx
  musica = undefined
  if (!m || !c) return
  m.ganho.gain.cancelScheduledValues(c.currentTime)
  m.ganho.gain.setValueAtTime(m.ganho.gain.value, c.currentTime)
  m.ganho.gain.linearRampToValueAtTime(0, c.currentTime + 0.8)
  m.fonte.stop(c.currentTime + 0.85)
}

function contexto() {
  if (ctx) return ctx
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return undefined
  try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'ambient' } catch { /* navegador sem audioSession */ }
  ctx = new AC()
  return ctx
}

/** Carrega os sons na primeira vez que a pessoa toca na tela (o navegador só libera áudio depois de um toque). */
export function prepararSons() {
  const c = contexto()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  preparando ??= Promise.all(SONS.map(async (s) => {
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}sons/${s}.mp3`)
      buffers.set(s, await c.decodeAudioData(await r.arrayBuffer()))
    } catch { /* sem o arquivo, fica sem esse som */ }
  })).then(() => undefined)
}

export function tocar(som: Som) {
  if (!sonsLigados() || typeof window === 'undefined') return
  const agora = performance.now()
  if (agora - (ultimo.get(som) ?? 0) < 90) return // não empilha o mesmo som
  ultimo.set(som, agora)
  const v = VIBRAR[som]
  if (v && 'vibrate' in navigator) try { navigator.vibrate(v) } catch { /* sem vibração */ }
  const c = contexto(); const b = buffers.get(som)
  if (!c || !b) { prepararSons(); return }
  if (c.state === 'suspended') void c.resume()
  const fonte = c.createBufferSource(); const ganho = c.createGain()
  fonte.buffer = b; ganho.gain.value = VOLUME[som] * VOLUME_GERAL
  fonte.connect(ganho).connect(c.destination); fonte.start()
}

/** Sons que valem para o app todo: troca de aba e chaves liga/desliga. */
export function instalarSons() {
  const primeiro = () => { prepararSons(); void iniciarMusica() }
  window.addEventListener('pointerdown', primeiro, { once: true, capture: true })
  // app em segundo plano ou tela bloqueada: a música para; voltou, continua de onde estava
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.visibilityState === 'hidden') void ctx.suspend()
    else void ctx.resume()
  })
  document.addEventListener('click', (e) => {
    const alvo = e.target as Element | null
    if (alvo?.closest?.('.ds-abas button:not(.ativa)')) tocar('toque')
  }, true)
  document.addEventListener('change', (e) => {
    const alvo = e.target as HTMLInputElement | null
    if (alvo?.matches?.('.interruptor input[type="checkbox"], input[role="switch"]')) tocar('alternar')
  }, true)
  // Aviso que chega pelo celular com o app aberto (o service worker avisa a página)
  navigator.serviceWorker?.addEventListener('message', (e: MessageEvent) => {
    const d = e.data as { tipo?: string; tag?: string } | undefined
    if (d?.tipo === 'push' && document.visibilityState === 'visible') tocar(/etapa|cronograma|lembrete/.test(d.tag ?? '') ? 'lembrete' : 'notificacao')
  })
}
