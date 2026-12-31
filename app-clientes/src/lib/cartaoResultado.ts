/**
 * Imagem para os Stories (1080×1920) com o resultado do ciclo: antes e depois dela, as notas
 * do diário e a marca. Feita no aparelho (canvas); nada é enviado para fora.
 */
import type { Revelacao } from '../data/revelacao'
import { compartilharArquivoApp, temApp } from './nativo'
import { lerImagem } from './imagem'
import { formatarData } from './regras'

const W = 1080, H = 1920
const OURO = '#C6A56A', TEXTO = '#2E261E', SUAVE = '#756653'

async function srcFoto(id: string) {
  if (id.startsWith('nuvem:')) { const { nuvem } = await import('../data/nuvem'); return nuvem.urlFoto(id.slice(6)) }
  return lerImagem(id)
}
const carregar = (src: string) => new Promise<HTMLImageElement>((ok, erro) => {
  const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = erro; i.src = src
})

function cobrir(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  ctx.save()
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip()
  const s = Math.max(w / img.width, h / img.height)
  const iw = img.width * s, ih = img.height * s
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2.6, iw, ih)
  ctx.restore()
}

export async function gerarCartao(rev: Revelacao, nome: string): Promise<Blob> {
  await document.fonts?.ready
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')!
  const fundo = ctx.createLinearGradient(0, 0, 0, H)
  fundo.addColorStop(0, '#FFFDF8'); fundo.addColorStop(0.6, '#F3EEE5'); fundo.addColorStop(1, '#E8D9B9')
  ctx.fillStyle = fundo; ctx.fillRect(0, 0, W, H)
  ctx.textAlign = 'center'

  try { const s = await carregar('/marca/simbolo.png'); const h = 120; ctx.drawImage(s, W / 2 - (s.width * h / s.height) / 2, 96, s.width * h / s.height, h) } catch { /* sem símbolo */ }
  ctx.fillStyle = SUAVE; ctx.font = '600 30px Figtree, sans-serif'
  ctx.fillText('MEU LISO BY IMPÉRIO PROGRESSIVAS', W / 2, 270)
  ctx.fillStyle = TEXTO; ctx.font = '700 76px Figtree, sans-serif'
  ctx.fillText('4 semanas de cuidado', W / 2, 380)
  ctx.fillStyle = SUAVE; ctx.font = '500 36px Figtree, sans-serif'
  ctx.fillText(nome ? `O liso da ${nome}` : 'O meu liso', W / 2, 440)

  let y = 510
  const fotos = await Promise.all([rev.antes, rev.depois].map(async (f) => {
    if (!f) return undefined
    try { const src = await srcFoto(f.id); return src ? await carregar(src) : undefined } catch { return undefined }
  }))
  const data = (d: string) => formatarData(d, { day: '2-digit', month: 'short' }).replace('.', '')
  if (fotos[0] && fotos[1]) {
    const w = 450, h = 760
    ;[0, 1].forEach((k) => {
      const x = k === 0 ? 70 : W - 70 - w
      ctx.save(); ctx.shadowColor = 'rgba(46,38,30,.18)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 10, y - 10, w + 20, h + 20, 44); ctx.fill(); ctx.restore()
      cobrir(ctx, fotos[k]!, x, y, w, h, 36)
      ctx.fillStyle = 'rgba(255,253,248,.92)'; ctx.beginPath(); ctx.roundRect(x + w / 2 - 110, y + h - 80, 220, 56, 28); ctx.fill()
      ctx.fillStyle = TEXTO; ctx.font = '700 28px Figtree, sans-serif'
      ctx.fillText(k === 0 ? `Antes · ${data(rev.antes!.data)}` : `Depois · ${data(rev.depois!.data)}`, x + w / 2, y + h - 42)
    })
    y += h + 90
  } else if (fotos[0]) {
    const w = 600, h = 720, x = (W - w) / 2
    cobrir(ctx, fotos[0], x, y, w, h, 40); y += h + 90
  } else y += 120

  ctx.fillStyle = TEXTO; ctx.font = '700 54px Figtree, sans-serif'
  ctx.fillText(rev.titulo, W / 2, y); y += 90
  if (rev.metricas.length) {
    for (const m of rev.metricas) {
      ctx.fillStyle = 'rgba(255,253,248,.85)'; ctx.beginPath(); ctx.roundRect(140, y - 56, W - 280, 84, 42); ctx.fill()
      ctx.textAlign = 'left'; ctx.fillStyle = TEXTO; ctx.font = '600 34px Figtree, sans-serif'; ctx.fillText(m.nome, 190, y)
      ctx.textAlign = 'right'; ctx.fillStyle = m.melhorou ? OURO : SUAVE; ctx.font = '700 36px Figtree, sans-serif'
      ctx.fillText(`${String(m.de).replace('.', ',')}  →  ${String(m.para).replace('.', ',')}`, W - 190, y)
      ctx.textAlign = 'center'; y += 104
    }
  } else {
    ctx.fillStyle = SUAVE; ctx.font = '600 40px Figtree, sans-serif'
    ctx.fillText(`${rev.feitas} de ${rev.total} cuidados feitos`, W / 2, y); y += 80
  }
  ctx.fillStyle = SUAVE; ctx.font = '500 30px Figtree, sans-serif'
  ctx.fillText('Cuidado acompanhado no app Meu Liso', W / 2, H - 90)
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível criar a imagem.'))), 'image/png'))
}

/** Abre o compartilhar do celular (Stories, WhatsApp...) ou baixa a imagem. */
export async function compartilharCartao(blob: Blob) {
  const arquivo = new File([blob], 'meu-liso-resultado.png', { type: 'image/png' })
  // app do iPhone: a folha de compartilhar do próprio iPhone (Stories, WhatsApp, Salvar imagem)
  if (temApp()) {
    const base64 = await new Promise<string>((ok) => { const l = new FileReader(); l.onload = () => ok(String(l.result).split(',')[1] ?? ''); l.readAsDataURL(blob) })
    if (await compartilharArquivoApp(arquivo.name, base64, 'image/png', true)) return 'compartilhado' as const
  }
  if (navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], title: 'Meu resultado no Meu Liso' }); return 'compartilhado' as const } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado' as const }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = arquivo.name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'baixado' as const
}
