/**
 * Avisos do pós-progressiva: uma sequência que acompanha a data da progressiva (respostas do app,
 * onboarding.pos.dataProgressiva), no ritmo da régua de pós-venda da Império (retorno por volta dos 90 dias).
 *
 * Cada aviso sai uma vez por progressiva, só nos 2 dias seguintes ao marco (quem chega no dia 40 não recebe
 * os avisos atrasados de uma vez), entre 10h e 21h, e entra também na caixa de notificações do app.
 * Respeita o liga/desliga "Dicas" dos lembretes. Os textos são neutros: aparecem na tela bloqueada.
 *
 * As dicas são gerais e seguras (pedem para seguir a orientação da profissional). O protocolo próprio
 * da Império, quando existir, entra aqui.
 */
import crypto from 'node:crypto'
import { relogioSalvador } from './lembretes.mjs'
import { enviarParaAparelhos, lerPreferencias } from './avisos.mjs'

export const AVISOS_POS = [
  { dia: 1, titulo: 'Primeiro dia da sua progressiva', texto: 'Deixe o resultado assentar e siga a orientação da sua profissional sobre lavar e prender o cabelo.' },
  { dia: 3, titulo: 'Primeira lavagem pós-progressiva', texto: 'Shampoo suave ou pós-química e máscara só do comprimento às pontas. O passo a passo está no app.' },
  { dia: 7, titulo: 'Uma semana de liso', texto: 'Como está o brilho e o frizz? Registrar no diário ajuda a ver quanto o liso dura.', rota: '/diario' },
  { dia: 15, titulo: 'Dica pós-progressiva', texto: 'Protetor térmico sempre antes do secador ou da prancha: o liso dura mais e o fio agradece.' },
  { dia: 21, titulo: 'Seus cuidados em casa', texto: 'Hidratação toda semana e protetor térmico antes do calor fazem o liso durar mais.' },
  { dia: 30, titulo: 'Um mês de progressiva', texto: 'Hidratação toda semana e nutrição nas pontas mantêm o brilho. Confira a sua rotina.' },
  { dia: 45, titulo: 'Sol, piscina ou mar?', texto: 'Molhe o cabelo com água doce antes e passe leave-in. Depois, lave e hidrate.' },
  { dia: 60, titulo: 'Como está o seu liso?', texto: 'Por volta dos 2 meses o efeito começa a suavizar. É natural. Conte no diário.', rota: '/diario' },
  { dia: 75, titulo: 'Já pensou no retoque?', texto: 'O retorno ideal é por volta dos 90 dias. Vale reservar a sua data na unidade.' },
  { dia: 90, titulo: 'Hora do retoque', texto: 'Sua progressiva completou 90 dias. Agende o retoque para manter o resultado impecável.' },
]
const JANELA = 2
const diasEntre = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86_400_000)
const DATA = /^\d{4}-\d{2}-\d{2}$/

/** Qual aviso cabe hoje para uma progressiva feita em `data` (ou null). */
export function avisoPosDoDia(data, dia) {
  if (!DATA.test(data ?? '')) return null
  const d = diasEntre(data, dia)
  for (let i = AVISOS_POS.length - 1; i >= 0; i--) {
    const a = AVISOS_POS[i]
    if (d >= a.dia && d - a.dia <= JANELA) return a
  }
  return null
}

/** Uma rodada. Devolve quantos avisos foram criados. */
export async function rodarPosProgressiva(db, enviar, ms = Date.now()) {
  const { dia, hora } = relogioSalvador(ms)
  if (hora < 10 || hora >= 21) return 0
  const quando = new Date(ms).toISOString()
  const ja = db.prepare('SELECT 1 FROM avisos_enviados WHERE usuario_id = ? AND tipo = ?')
  const marcar = db.prepare('INSERT OR IGNORE INTO avisos_enviados (usuario_id, tipo, dia) VALUES (?,?,?)')
  const contas = db.prepare(`SELECT id, onboarding FROM usuarios WHERE onboarding LIKE '%"dataProgressiva"%'`).all()
  let n = 0
  for (const u of contas) {
    let data
    try { data = JSON.parse(u.onboarding)?.pos?.dataProgressiva } catch { continue }
    const a = avisoPosDoDia(data, dia)
    if (!a || !lerPreferencias(db, u.id).dicas) continue
    const tipo = `pos:${data}:${a.dia}` // uma nova progressiva (retoque) recomeça a sequência
    if (ja.get(u.id, tipo)) continue
    marcar.run(u.id, tipo, dia)
    const conteudo = { titulo: a.titulo, texto: a.texto, rota: a.rota ?? '/dicas', tag: 'pos' }
    db.prepare('INSERT INTO notificacoes (id, usuario_id, titulo, texto, rota, chave, criado_em) VALUES (?,?,?,?,?,?,?)')
      .run(crypto.randomUUID(), u.id, conteudo.titulo, conteudo.texto, conteudo.rota, tipo, quando)
    await enviarParaAparelhos(db, enviar, u.id, conteudo)
    n++
  }
  return n
}
