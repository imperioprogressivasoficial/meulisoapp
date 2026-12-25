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

/* ---------- Música de fundo: leve, bem baixinha (15%), em loop ----------
 * Duas faixas da mesma música: a principal e a do capítulo do tratamento (dois tons acima e mais
 * brilhante), para a música acompanhar o que o app está ensinando. A troca é um cruzamento suave. */
const CHAVE_MUSICA = 'ml-musica'
const VOLUME_MUSICA = 0.15
export type Faixa = 'principal' | 'tratamento'
const ARQUIVO: Record<Faixa, string> = { principal: 'musica.mp3', tratamento: 'musica-tratamento.mp3' }
let musica: { fonte: AudioBufferSourceNode; ganho: GainNode; faixa: Faixa } | undefined
let faixaAtual: Faixa = 'principal'
const bufferMusica = new Map<Faixa, Promise<AudioBuffer | undefined>>()
export const musicaLigada = () => { try { return localStorage.getItem(CHAVE_MUSICA) !== 'desligada' } catch { return true } }
export function ligarMusica(ligada: boolean) {
  try { localStorage.setItem(CHAVE_MUSICA, ligada ? 'ligada' : 'desligada') } catch { /* sem armazenamento */ }
  if (ligada) void iniciarMusica(); else pararMusica()
}
function carregarFaixa(c: AudioContext, f: Faixa) {
  if (!bufferMusica.has(f)) bufferMusica.set(f, fetch(`${import.meta.env.BASE_URL}sons/${ARQUIVO[f]}`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).catch(() => undefined))
  return bufferMusica.get(f)!
}
async function iniciarMusica(entrada = 4) {
  if (musica || !musicaLigada() || !sonsLigados()) return
  const c = contexto()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  const f = faixaAtual
  const b = await carregarFaixa(c, f)
  if (!b || musica || f !== faixaAtual || !musicaLigada() || !sonsLigados()) return
  const fonte = c.createBufferSource(); const ganho = c.createGain()
  fonte.buffer = b; fonte.loop = true
  ganho.gain.setValueAtTime(0, c.currentTime)
  ganho.gain.linearRampToValueAtTime(VOLUME_MUSICA, c.currentTime + entrada) // entra devagar
  fonte.connect(ganho).connect(c.destination); fonte.start()
  musica = { fonte, ganho, faixa: f }
}
function pararMusica(saida = 0.8) {
  const m = musica; const c = ctx
  musica = undefined
  if (!m || !c) return
  m.ganho.gain.cancelScheduledValues(c.currentTime)
  m.ganho.gain.setValueAtTime(m.ganho.gain.value, c.currentTime)
  m.ganho.gain.linearRampToValueAtTime(0, c.currentTime + saida)
  m.fonte.stop(c.currentTime + saida + 0.05)
}
/** Troca a faixa da música com um cruzamento de ~3 s (a outra entra enquanto esta sai). */
export function trocarMusica(f: Faixa) {
  if (f === faixaAtual) return
  faixaAtual = f
  const c = ctx
  if (c) void carregarFaixa(c, f)
  if (!musica) return
  pararMusica(3)
  void iniciarMusica(3)
}
/** Passagem de capítulo: um brilho que sobe, feito na hora (notas de sino suaves), bem baixinho. */
export function tocarPassagem() {
  if (!sonsLigados()) return
  const c = contexto()
  if (!c) return
  if (c.state === 'suspended') void c.resume()
  const t0 = c.currentTime + 0.05
  const saida = c.createGain(); saida.gain.value = 0.11 * VOLUME_GERAL / 0.45
  const eco = c.createDelay(); eco.delayTime.value = 0.28
  const volta = c.createGain(); volta.gain.value = 0.35
  saida.connect(c.destination); saida.connect(eco); eco.connect(volta).connect(eco); volta.connect(c.destination)
  // Ré maior subindo: ré, fá#, lá, ré
  ;[587.33, 739.99, 880, 1174.66].forEach((hz, k) => {
    const o = c.createOscillator(); const g = c.createGain()
    o.type = 'sine'; o.frequency.value = hz
    const t = t0 + k * 0.22
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8)
    o.connect(g).connect(saida); o.start(t); o.stop(t + 1.9)
  })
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
