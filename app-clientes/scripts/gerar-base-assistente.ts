/**
 * Monta server/base-assistente.md: o conteúdo do Meu Liso que a assistente pode usar nas respostas
 * (regras da base de conhecimento, as três etapas do cronograma e as dicas por tipo de cabelo).
 *
 * Rodar depois de mudar regras.ts, etapas.ts ou sequencia.ts:  npm run base:assistente
 * Com --conferir, só confere se o arquivo está em dia (usado nos testes).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { REGRAS } from '../src/conhecimento/regras.ts'
import { ETAPA } from '../src/data/etapas.ts'
import { DICA_DO_TIPO, NUTRICOES_MIN } from '../src/data/sequencia.ts'

const destino = path.join(path.dirname(fileURLToPath(import.meta.url)), '../server/base-assistente.md')
const NOME_TIPO = { liso: 'liso', ondulado: 'ondulado', cacheado: 'cacheado', crespo: 'crespo' } as const
const ROTULO_TIPOS = (t?: string[]) => (t?.length && t.length < 4 ? ` (cabelo ${t.join(', ')})` : '')

// notas internas da equipe ("validar com o material dos cursos") não entram na base
const semNotaInterna = (texto: string) =>
  texto.split(/(?<=[.;])\s+/).filter((f) => !/validar|falta fonte/i.test(f)).join(' ').replace(/;$/, '.')

function gerar(): string {
  const l: string[] = []
  l.push('# Base do Meu Liso', '')
  l.push('## O que a ciência e a prática dizem', '')
  for (const r of REGRAS) {
    const nivel = r.confianca === 'a-validar' ? ' [prática de salão, sem estudo direto: apresente como prática comum]' : ''
    l.push(`- ${r.titulo}${ROTULO_TIPOS(r.tipos)}: ${semNotaInterna(r.texto)}${nivel}`)
  }
  l.push('', '## O cronograma capilar do app', '')
  l.push('O app monta um plano de 4 semanas com 12 sessões, que alterna Hidratação (H), Nutrição (N) e Reconstrução (R) conforme o estado do fio (saudável, ressecado ou danificado), o tipo de cabelo, a química e o uso de calor. Toda sessão acontece num dia de lavagem. O plano começa sempre com hidratação, tem no mínimo 4 hidratações e nunca põe duas reconstruções seguidas.')
  l.push(`Nutrições mínimas no ciclo por tipo de cabelo: ${Object.entries(NUTRICOES_MIN).map(([t, n]) => `${NOME_TIPO[t as keyof typeof NOME_TIPO]} ${n}`).join(', ')}. Descoloração, luzes ou mechas recentes garantem ao menos 2 reconstruções. Calor quase todo dia soma uma nutrição. Fio liso com raiz oleosa fica com no máximo 3 nutrições.`)
  for (const [, e] of Object.entries(ETAPA)) {
    l.push('', `### ${e.nome} (${e.tempo})`, '', e.para, '', 'Passo a passo:')
    e.passos.forEach((p, i) => l.push(`${i + 1}. ${p}`))
    l.push('', `Tipos de produto (sem marca): ${e.produtos.map((p) => `${p.nome} (${p.detalhe.toLowerCase()})`).join('; ')}.`)
    if (e.evite) l.push(`Evite: ${e.evite}`)
  }
  l.push('', '## Cuidados por tipo de cabelo', '')
  for (const [tipo, dicas] of Object.entries(DICA_DO_TIPO)) {
    l.push(`### Cabelo ${tipo}`, '')
    for (const [etapa, dica] of Object.entries(dicas)) l.push(`- ${ETAPA[etapa as 'H' | 'N' | 'R'].nome}: ${dica}`)
    l.push('')
  }
  return l.join('\n').trimEnd() + '\n'
}

const texto = gerar()
if (process.argv.includes('--conferir')) {
  const atual = fs.existsSync(destino) ? fs.readFileSync(destino, 'utf8') : ''
  if (atual !== texto) {
    console.error('server/base-assistente.md está desatualizado. Rode: npm run base:assistente')
    process.exit(1)
  }
  console.log('ok  base da assistente em dia')
} else {
  fs.writeFileSync(destino, texto)
  console.log(`Gravado ${path.relative(process.cwd(), destino)} (${texto.length} caracteres)`)
}
