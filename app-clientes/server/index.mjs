import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { criarServidor } from './app.mjs'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const porta = Number(process.env.PORT ?? 3000)
const servidor = criarServidor({
  dataDir: path.resolve(process.env.DATA_DIR ?? path.join(aqui, '../dados')),
  dist: path.resolve(process.env.DIST ?? path.join(aqui, '../dist')),
})
servidor.listen(porta, () => console.log(`Meu Liso no ar na porta ${porta}`))
const parar = () => servidor.close(() => process.exit(0))
process.on('SIGTERM', parar)
process.on('SIGINT', parar)
