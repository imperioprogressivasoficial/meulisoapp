/**
 * Lembretes no app do iPhone: os mesmos textos e horários que o servidor manda pelo Web Push
 * (server/lembretes.mjs e server/avisos.mjs), mas agendados no próprio iPhone. Assim chegam mesmo sem internet
 * e sem depender de um serviço de push. A lista é refeita quando o cronograma, o diário ou as escolhas mudam.
 */
import type { Cliente } from '../types'
import { avisosNuvem, modoNuvem, type PreferenciasAvisos } from '../data/nuvem'
import { ETAPA } from '../data/etapas'
import { agendaDosLembretes } from '../data/cronograma'
import { registroDeHoje } from '../data/diario'
import { hojeISO, somarDias } from './regras'
import { agendarAvisosApp, temApp, type AvisoAgendado } from './nativo'

const PADRAO: PreferenciasAvisos = { cronograma: true, horaCronograma: 9, diario: true, horaDiario: 20, evolucao: true, jornada: true, dicas: true }
let prefs: PreferenciasAvisos | null = null
/** As escolhas mudaram na tela de Lembretes: usa estas na próxima vez. */
export const guardarPreferenciasApp = (p: PreferenciasAvisos) => { prefs = p }

const doisDigitos = (n: number) => String(n).padStart(2, '0')
const quando = (dia: string, hora: number) => `${dia}T${doisDigitos(hora)}:00`
/** 0 = domingo. */
const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00`).getDay()

/** Monta a lista de avisos dos próximos dias (sem os de hoje que já passaram da hora). */
export function montarAvisos(c: Cliente, p: PreferenciasAvisos, agora = new Date()): AvisoAgendado[] {
  const hoje = hojeISO()
  const horaAgora = agora.getHours()
  const futuro = (dia: string, hora: number) => dia > hoje || (dia === hoje && hora > horaAgora)
  const lista: AvisoAgendado[] = []
  const { ativo, agenda } = agendaDosLembretes(c)
  if (p.cronograma && ativo)
    for (const s of agenda)
      if (futuro(s.data, p.horaCronograma)) {
        const e = ETAPA[s.etapa]
        lista.push({ id: `cronograma-${s.data}`, quando: quando(s.data, p.horaCronograma), titulo: `Hoje é dia de ${e.nome.toLowerCase()}`, texto: `${e.tempo} de pausa. Toque para ver o passo a passo.`, rota: `/cuidados/${s.etapa}` })
      }
  const registrouHoje = !!registroDeHoje(c.id)
  for (let i = 0; i < 21; i++) {
    const dia = somarDias(hoje, i)
    const sem = diaDaSemana(dia)
    if (p.diario && futuro(dia, p.horaDiario) && !(i === 0 && registrouHoje))
      lista.push({ id: `diario-${dia}`, quando: quando(dia, p.horaDiario), titulo: 'Como está o seu cabelo hoje?', texto: 'Leva um minuto: frizz, brilho e maciez. O painel mostra a evolução.', rota: '/diario' })
    if (p.evolucao && sem === 0 && futuro(dia, 10))
      lista.push({ id: `evolucao-${dia}`, quando: quando(dia, 10), titulo: 'Foto da semana', texto: 'Uma foto no mesmo lugar e com a mesma luz ajuda a ver a diferença no antes e depois.', rota: '/evolucao' })
    if (p.jornada && sem === 3 && futuro(dia, 19))
      lista.push({ id: `jornada-${dia}`, quando: quando(dia, 19), titulo: 'Leitura da semana: Jornada do fio', texto: 'Um capítulo novo sobre o seu fio, com animação e as fontes de cada informação.', rota: '/jornada' })
    if (p.dicas && sem === 6 && futuro(dia, 10))
      lista.push({ id: `dica-${dia}`, quando: quando(dia, 10), titulo: 'Dica da semana', texto: 'Uma dica rápida de cuidado para o seu tipo de cabelo.', rota: '/dicas' })
  }
  return lista.sort((a, b) => a.quando.localeCompare(b.quando)).slice(0, 60)
}

let ultima = ''
/** Refaz os avisos agendados no iPhone. Fora do app do iPhone, não faz nada. */
export async function reagendarAvisosApp(c: Cliente) {
  if (!temApp()) return
  if (!prefs && modoNuvem()) prefs = await avisosNuvem().then((r) => r.preferencias, () => null)
  const lista = montarAvisos(c, prefs ?? PADRAO)
  const chave = JSON.stringify(lista)
  if (chave === ultima) return
  ultima = chave
  if ((await agendarAvisosApp(lista)) === undefined) ultima = '' // o app não atendeu: tenta de novo na próxima
}
