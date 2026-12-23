/**
 * Avisos de rotina (além do dia de cuidado do cronograma, que fica em lembretes.mjs):
 * - diário: no horário escolhido, se a cliente ainda não registrou o cabelo hoje;
 * - foto da semana: domingo às 10h, se a última foto da Evolução tem mais de 6 dias;
 * - Jornada do fio: quarta às 19h, um capítulo por semana, em rodízio.
 * - dica da semana: sábado às 10h, uma dica de cuidado em rodízio (o liga/desliga "dicas" vale também para o pós-progressiva).
 * Cada tipo pode ser desligado; nenhum sai depois das 21h nem mais de uma vez por dia.
 * Os textos são neutros (não citam nada pessoal), porque aparecem na tela bloqueada.
 */
import { relogioSalvador } from './lembretes.mjs'

export const PADRAO_AVISOS = { cronograma: true, horaCronograma: 9, diario: true, horaDiario: 20, evolucao: true, jornada: true, dicas: true }
const HORA_LIMITE = 21

// mesmos ids e títulos de src/conhecimento/jornada.ts (o teste confere)
export const CAPITULOS_JORNADA = [
  ['raiz', 'Raiz e folículo: onde o fio nasce'],
  ['ciclo', 'Ciclo do fio: crescer, parar, descansar, cair'],
  ['anatomia', 'Anatomia do fio: cutícula, córtex e medula'],
  ['formato', 'Formato e curvatura: liso, ondulado, cacheado, crespo'],
  ['porosidade', 'Porosidade e danos: o desgaste da raiz às pontas'],
  ['tratamentos', 'O que cada tratamento faz de verdade'],
  ['quimica', 'Química: alisamento, coloração e descoloração'],
  ['calor', 'Calor: secador, chapinha e babyliss'],
  ['limites', 'Limites honestos e quando procurar dermatologista'],
]

/** Dica da semana (sábado), em rodízio. Gerais e seguras, para todo tipo de cabelo. */
export const DICAS_SEMANA = [
  ['Água morna, não quente', 'Água muito quente abre a cutícula e leva a hidratação embora. Finalize com água fria ou morna.'],
  ['Máscara do comprimento às pontas', 'A raiz já tem a oleosidade natural. A máscara rende mais e não pesa.'],
  ['Protetor térmico sempre', 'Antes do secador, do difusor ou da prancha. É o que mais protege o fio do calor.'],
  ['Toalha sem esfregar', 'Aperte o cabelo com a toalha ou uma camiseta de algodão. Esfregar abre a cutícula e cria frizz.'],
  ['Fronha de cetim', 'Menos atrito à noite: menos frizz, menos nó e menos quebra nas pontas.'],
  ['Pentear com calma', 'Desembarace com o cabelo úmido e creme, das pontas para a raiz.'],
  ['Pontas em dia', 'Aparar as pontas a cada 2 ou 3 meses evita que a ponta dupla suba pelo fio.'],
  ['Prancha em temperatura moderada', 'Passe poucas vezes em cada mecha. Mais calor não é mais liso.'],
  ['Sol, piscina e mar', 'Molhe o cabelo com água doce e use leave-in antes. Depois, lave e hidrate.'],
  ['Cabelo pós-química pede rotina', 'Hidratação toda semana é a base. Nutrição e reconstrução quando o fio pedir.'],
  ['Shampoo antirresíduo com cuidado', 'Em cabelo com progressiva, ele encurta o liso. Use só com orientação.'],
  ['Água também é cuidado', 'Beber água e comer bem ajudam o fio que está nascendo.'],
]

export function lerPreferencias(db, usuarioId) {
  const r = db.prepare('SELECT preferencias FROM avisos_prefs WHERE usuario_id = ?').get(usuarioId)
  let salvo = {}
  try { salvo = r ? JSON.parse(r.preferencias) : {} } catch { /* volta ao padrão */ }
  return { ...PADRAO_AVISOS, ...salvo }
}

export function validarPreferencias(v) {
  if (!v || typeof v !== 'object') return null
  const out = {}
  for (const k of ['cronograma', 'diario', 'evolucao', 'jornada', 'dicas']) if (k in v) { if (typeof v[k] !== 'boolean') return null; out[k] = v[k] }
  for (const k of ['horaCronograma', 'horaDiario']) if (k in v) {
    const h = Number(v[k])
    if (!Number.isInteger(h) || h < 6 || h > 20) return null
    out[k] = h
  }
  return out
}

export function guardarPreferencias(db, usuarioId, mudancas, quando) {
  const p = { ...lerPreferencias(db, usuarioId), ...mudancas }
  db.prepare(`INSERT INTO avisos_prefs (usuario_id, preferencias, atualizado_em) VALUES (?,?,?)
    ON CONFLICT(usuario_id) DO UPDATE SET preferencias = excluded.preferencias, atualizado_em = excluded.atualizado_em`).run(usuarioId, JSON.stringify(p), quando)
  // o lembrete do cronograma usa a mesma hora e o mesmo liga/desliga
  db.prepare('UPDATE lembretes SET hora = ?, ativo = ? WHERE usuario_id = ?').run(p.horaCronograma, p.cronograma ? 1 : 0, usuarioId)
  return p
}

const semanaDoAno = (dia) => Math.floor((Date.parse(dia) - Date.parse('2026-01-05')) / (7 * 86_400_000))
const diaDaSemana = (dia) => new Date(dia + 'T12:00:00Z').getUTCDay() // 0 = domingo

export function conteudoDoAviso(tipo, dia) {
  if (tipo === 'diario') return { titulo: 'Como está o seu cabelo hoje?', texto: 'Leva um minuto: frizz, brilho e maciez. O painel mostra a evolução.', rota: '/diario', tag: 'diario' }
  if (tipo === 'evolucao') return { titulo: 'Foto da semana', texto: 'Uma foto no mesmo lugar e com a mesma luz ajuda a ver a diferença no antes e depois.', rota: '/evolucao', tag: 'evolucao' }
  if (tipo === 'jornada') {
    const n = ((semanaDoAno(dia) % CAPITULOS_JORNADA.length) + CAPITULOS_JORNADA.length) % CAPITULOS_JORNADA.length
    const [id, titulo] = CAPITULOS_JORNADA[n]
    return { titulo: 'Leitura da semana: Jornada do fio', texto: `${titulo}. Com animação e as fontes de cada informação.`, rota: `/jornada/${id}`, tag: 'jornada' }
  }
  if (tipo === 'dica') {
    const n = ((semanaDoAno(dia) % DICAS_SEMANA.length) + DICAS_SEMANA.length) % DICAS_SEMANA.length
    const [titulo, texto] = DICAS_SEMANA[n]
    return { titulo: `Dica da semana: ${titulo.toLowerCase()}`, texto, rota: '/dicas', tag: 'dica' }
  }
  if (tipo === 'teste') return { titulo: 'Avisos do Meu Liso ativos', texto: 'Tudo certo: os lembretes vão chegar neste aparelho.', rota: '/avisos', tag: 'teste' }
  return null
}

/** Quais avisos de rotina cabem agora para esta cliente (sem os já enviados hoje). */
function devidos(db, u, prefs, dia, hora) {
  const tipos = []
  const ja = new Set(db.prepare('SELECT tipo FROM avisos_enviados WHERE usuario_id = ? AND dia = ?').all(u, dia).map((r) => r.tipo))
  if (prefs.diario && hora >= prefs.horaDiario && !ja.has('diario')
    && !db.prepare('SELECT 1 FROM diario WHERE usuario_id = ? AND dia = ?').get(u, dia)) tipos.push('diario')
  if (prefs.evolucao && diaDaSemana(dia) === 0 && hora >= 10 && !ja.has('evolucao')) {
    const ultima = db.prepare("SELECT MAX(criado_em) AS c FROM fotos WHERE usuario_id = ? AND tipo = 'evolucao'").get(u)?.c
    if (!ultima || Date.parse(dia) - Date.parse(ultima.slice(0, 10)) > 6 * 86_400_000) tipos.push('evolucao')
  }
  if (prefs.jornada && diaDaSemana(dia) === 3 && hora >= 19 && !ja.has('jornada')) tipos.push('jornada')
  if (prefs.dicas && diaDaSemana(dia) === 6 && hora >= 10 && !ja.has('dica')) tipos.push('dica')
  return tipos
}

/** Uma rodada dos avisos de rotina. Devolve quantos avisos saíram. */
export async function rodarAvisos(db, enviar, ms = Date.now()) {
  const { dia, hora } = relogioSalvador(ms)
  if (hora >= HORA_LIMITE) return 0
  const usuarios = db.prepare('SELECT DISTINCT usuario_id AS u FROM push_inscricoes').all()
  let enviados = 0
  for (const { u } of usuarios) {
    const prefs = lerPreferencias(db, u)
    for (const tipo of devidos(db, u, prefs, dia, hora)) {
      db.prepare('INSERT OR IGNORE INTO avisos_enviados (usuario_id, tipo, dia) VALUES (?,?,?)').run(u, tipo, dia)
      enviados += await enviarParaAparelhos(db, enviar, u, conteudoDoAviso(tipo, dia))
    }
  }
  return enviados
}

export async function enviarParaAparelhos(db, enviar, usuarioId, conteudo) {
  let n = 0
  const aparelhos = db.prepare('SELECT endpoint, p256dh, auth FROM push_inscricoes WHERE usuario_id = ?').all(usuarioId)
  for (const a of aparelhos) {
    const r = await enviar({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, conteudo)
    if (r === 'ok') n++
    if (r === 'expirou') db.prepare('DELETE FROM push_inscricoes WHERE endpoint = ?').run(a.endpoint)
  }
  return n
}
