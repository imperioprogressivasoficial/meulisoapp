import './lib/armazenamento'
import './lib/instalar'
import './lib/relatarErros'
import './lib/fotosDeNovo'
import { iniciarTema } from './lib/tema'
import { instalarSons } from './lib/sons'
import { StrictMode } from 'react'
import '@fontsource-variable/figtree/wght.css'
import { createRoot } from 'react-dom/client'
import './ds/tokens.css'
import './ds/componentes.css'
import './index.css'
import App from './App.tsx'
import './tema.css' /* o tema vence os estilos das telas */
import './apple.css' /* vidro, fonte do sistema e títulos grandes: a cara de app da Apple */
import './animacoes.css' /* por último: movimento */
import { MotionConfig } from 'motion/react'

iniciarTema()
instalarSons()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD && !import.meta.env.VITE_SEM_SW) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* ambiente sem service worker */ })
  })
}
