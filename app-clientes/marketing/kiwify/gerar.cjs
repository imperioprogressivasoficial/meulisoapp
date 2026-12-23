const { chromium } = require('playwright')
const fs = require('fs')
const P = '/tmp/claude-0/s/744825733432/scratchpad/pc/loja'
const A = '/home/user/meulisoapp/app-clientes'
const OUT = A + '/marketing/kiwify'
const b64 = (f) => fs.readFileSync(f).toString('base64')
const FONTE = A + '/node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2'
const SIMB = b64(A + '/public/marca/simbolo.png')
const TELA = b64(P + '/s1-inicio.png')
const css = `@font-face{font-family:F;src:url(data:font/woff2;base64,${b64(FONTE)}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}body{font-family:F;color:#3A3128;overflow:hidden;background:linear-gradient(120deg,#FFFDF8 0%,#F3EEE5 55%,#E8D9B9 100%)}
.simb{object-fit:contain} h1{font-weight:700;letter-spacing:-.03em;line-height:1.02} h1 span{color:#9A7B45;font-weight:600;display:block}
p{color:#756653;line-height:1.35} small{color:#9A7B45;letter-spacing:.18em;text-transform:uppercase;font-weight:600}
.tel{border-radius:40px;padding:10px;background:#2E261E;box-shadow:0 30px 70px rgba(58,49,40,.28)} .tel img{display:block;width:100%;border-radius:31px}
.selo{display:inline-block;background:#C6A56A;color:#2E261E;font-weight:700;border-radius:999px}`
const pecas = [
  ['capa-produto-1000x1000.png', 1000, 1000, `<style>body{width:1000px;height:1000px;display:flex;flex-direction:column;align-items:center;padding-top:70px}
    .simb{width:84px;height:84px} h1{font-size:72px;text-align:center;margin-top:20px} p{font-size:28px;margin-top:14px;text-align:center}
    .tel{width:360px;margin-top:44px;transform:translateY(0)}</style>
    <img class="simb" src="data:image/png;base64,${SIMB}"><h1>Meu Liso<span>cronograma capilar no app</span></h1>
    <p>Para liso, ondulado, cacheado e crespo</p><div class="tel"><img src="data:image/png;base64,${TELA}"></div>`],
  ['banner-checkout-computador-1200x300.png', 1200, 300, `<style>body{width:1200px;height:300px;display:flex;align-items:center;gap:36px;padding:0 70px;position:relative}
    .simb{width:110px;height:110px;flex:none} h1{font-size:54px} p{font-size:22px;margin-top:10px}
    .tel{position:absolute;right:90px;top:34px;width:260px;transform:rotate(-4deg)} .selo{font-size:18px;padding:8px 16px;margin-top:16px}</style>
    <img class="simb" src="data:image/png;base64,${SIMB}"><div><h1>Meu Liso</h1><p>Cronograma capilar, lembretes e diário<br>do cabelo, no seu celular.</p><span class="selo">Acesso pelo app com o e-mail da compra</span></div>
    <div class="tel"><img src="data:image/png;base64,${TELA}"></div>`],
  ['banner-checkout-celular-800x400.png', 800, 400, `<style>body{width:800px;height:400px;display:flex;align-items:center;gap:28px;padding:0 48px;position:relative}
    .simb{width:76px;height:76px;flex:none;align-self:flex-start;margin-top:64px} h1{font-size:56px} p{font-size:24px;margin-top:10px;max-width:400px} .txt{max-width:440px}
    .tel{position:absolute;right:48px;top:40px;width:230px;transform:rotate(-4deg)} .selo{font-size:17px;padding:7px 14px;margin-top:16px}</style>
    <img class="simb" src="data:image/png;base64,${SIMB}"><div class="txt"><h1>Meu Liso</h1><p>Seu cabelo, um dia de cada vez.</p><span class="selo">Use o e-mail da sua conta</span></div>
    <div class="tel"><img src="data:image/png;base64,${TELA}"></div>`],
]
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage()
  for (const [nome, w, h, html] of pecas) {
    await p.setViewportSize({ width: w, height: h })
    await p.setContent(`<style>${css}</style>${html}`); await p.waitForTimeout(300)
    await p.screenshot({ path: `${OUT}/${nome}` })
  }
  await b.close()
})()
