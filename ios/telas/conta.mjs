// Conta descartável para o teste do app do iPhone, no servidor de demonstração montado no próprio teste
// (nunca o de produção). Uso: node ios/telas/conta.mjs criar | diario <sessão> | entrar
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.MEULISO_URL || 'http://localhost:4174'
const EMAIL = 'teste-iphone@exemplo.com'
const SENHA = 'SenhaBoa#2026'
const hoje = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10) // dia em Salvador
const segunda = (() => { const d = new Date(hoje + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) })()

async function chamar(metodo, rota, corpo, cookie) {
  const r = await fetch(BASE + '/api' + rota, {
    method: metodo,
    headers: { ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), Origin: BASE },
    body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
  })
  const sc = r.headers.get('set-cookie')
  return { status: r.status, corpo: await r.json().catch(() => null), cookie: sc ? sc.split(';')[0] : cookie }
}

const [acao, sessao] = process.argv.slice(2)
if (acao === 'criar') {
  // as mesmas respostas que o questionário do QR Code da unidade Norte grava
  const onboarding = {
    objetivos: ['hidratar', 'frizz'], ultimaProgressiva: 'semana', tipoCabelo: 'ondulado', apelido: 'Teste', comprimento: 'medio',
    quimicas: ['alisamento'], estado: 'ressecado', incomodos: ['frizz', 'pontas'], lavagens: 3, calor: 'as-vezes', lembretes: true,
    pos: { dataProgressiva: hoje, casa: ['shampoo', 'mascara-hidratacao'] },
    imperio: { unidade: 'norte', procedimento: 'ultra-liss', tratamento: 'sim', atendimento: 5, resultado: 'amei', comprou: false },
  }
  const c = await chamar('POST', '/cadastro', { email: EMAIL, senha: SENHA, nome: 'Teste iPhone', aceite: true, marketing: false, origem: 'imperio', unidade: 'norte', onboarding })
  if (c.status !== 201) throw new Error(`cadastro: ${c.status} ${JSON.stringify(c.corpo)}`)
  const cr = await chamar('PUT', '/cronograma', { perfil: { estado: 'ressecado', lavagens: 3, inicio: segunda, lembretes: true }, feitos: [] }, c.cookie)
  if (cr.status !== 200) throw new Error(`cronograma: ${cr.status}`)
  const img = fs.readFileSync(path.join(import.meta.dirname, '../../app-clientes/public/img/boas-vindas-liso-640.webp'))
  const f = await chamar('POST', '/fotos', { tipo: 'evolucao', imagem: `data:image/webp;base64,${img.toString('base64')}` }, c.cookie)
  if (f.status !== 201) throw new Error(`foto: ${f.status}`)
  console.error('conta criada:', EMAIL, '| cronograma desde', segunda, '| foto', f.corpo.id)
  console.log(c.cookie)
} else if (acao === 'diario') {
  const d = await chamar('GET', '/diario', undefined, sessao)
  console.log(JSON.stringify((d.corpo ?? []).find((x) => x.dia === hoje) ?? null))
} else if (acao === 'eu') {
  const d = await chamar('GET', '/eu', undefined, sessao)
  console.log(JSON.stringify({ status: d.status, acesso: d.corpo?.acesso, unidade: d.corpo?.unidade }))
} else if (acao === 'entrar') {
  console.log((await chamar('POST', '/entrar', { email: EMAIL, senha: SENHA })).status)
} else {
  console.error('uso: node ios/telas/conta.mjs criar | diario <sessão> | eu <sessão> | entrar')
  process.exit(2)
}
