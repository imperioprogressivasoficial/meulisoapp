import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Em desenvolvimento, as chamadas /api vão para o servidor local (node server/index.mjs).
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
