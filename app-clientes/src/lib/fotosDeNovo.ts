/**
 * Se uma foto não carregar (internet oscilando ou o servidor reiniciando), tenta de novo sozinha:
 * depois de 1,5 s, 4 s, 8 s e 15 s. Assim a cliente nunca fica com o quadrado quebrado na tela.
 */
const ESPERAS = [1500, 4000, 8000, 15000]
const tentativas = new WeakMap<HTMLImageElement, number>()

function tentarDeNovo(img: HTMLImageElement) {
  const n = tentativas.get(img) ?? 0
  const src = img.currentSrc || img.src
  if (n >= ESPERAS.length || !src || src.startsWith('data:') || src.startsWith('blob:')) return
  tentativas.set(img, n + 1)
  window.setTimeout(() => {
    if (!img.isConnected) return
    const srcset = img.srcset
    if (srcset) { img.srcset = ''; img.srcset = srcset }
    img.src = ''
    img.src = src
  }, ESPERAS[n])
}

window.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) tentarDeNovo(e.target) }, true)
window.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement) tentativas.delete(e.target) }, true)
// voltou a internet: tenta já as fotos que ficaram quebradas
window.addEventListener('online', () => {
  document.querySelectorAll('img').forEach((img) => { if (img.complete && img.naturalWidth === 0 && img.src) { tentativas.delete(img); tentarDeNovo(img) } })
})
export {}
