/**
 * Cronograma capilar: plano de 4 semanas que alterna Hidratação, Nutrição e
 * Reconstrução conforme o estado do fio e o tipo de cabelo (regras em sequencia.ts), quantas vezes
 * a cliente lava por semana e se ela fez uma química recente.
 *
 * O plano e o registro do que foi feito ficam no próprio aparelho (localStorage), para a tela
 * responder na hora. No modo conectado, cada alteração também é gravada na nuvem (tabela cronogramas)
 * e, ao entrar ou sincronizar, o que está na nuvem é carregado e mesclado (regras em mesclar.ts).
 */
import { useSyncExternalStore } from 'react'
import type { Cliente, EstadoFio, Lavagens } from '../types'
import { diasEntre, hojeISO, parseData, somarDias } from '../lib/regras'
import { quimicaRecente } from './perfilCabelo'
import { modoNuvem, nuvem, salvarLembretes, type CronogramaDaNuvem } from './nuvem'
import { mesclarCronograma, type Sinc } from './mesclar'
import { montarSequencia, type Ajuste, type Etapa } from './sequencia'
import { toast } from '../ds/extras'
import { registrosDe } from './diario'
import { CICLOS_NO_ANO, DIAS_DO_CICLO, FASES, avaliarCiclo, ciclosSeguidosNaFase, criteriosDaFase, faseDoEstado, type CicloFeito, type Fase, type SinaisDoCiclo } from './metodo'

export type { Etapa, Ajuste }
export type { EstadoFio, Lavagens }

export interface PerfilCronograma {
  estado: EstadoFio
  lavagens: Lavagens
  inicio: string // dia em que o ciclo atual começou (o 1º ciclo começa numa segunda)
  lembretes: boolean
  /** Dia do primeiro ciclo: começo do "ano do fio". */
  anoInicio?: string
  /** Ciclos já fechados (fases do cabelo). */
  ciclos?: CicloFeito[]
}
// feitos: datas ISO já feitas; sinc: só no modo conectado
interface Salvo { perfil?: PerfilCronograma; feitos: string[]; sinc?: Sinc }

import { ETAPA } from './etapas'
export { ETAPA }

/* dias da semana das lavagens (0 = segunda) */
const DIAS: Record<Lavagens, number[]> = { 2: [1, 5], 3: [0, 2, 5], 4: [0, 2, 4, 6] }

export const ROTULO_ESTADO: Record<EstadoFio, { titulo: string; texto: string }> = {
  saudavel: { titulo: 'Saudável', texto: 'Macio e com brilho, só quero manter' },
  ressecado: { titulo: 'Ressecado', texto: 'Áspero, com frizz e pontas secas' },
  danificado: { titulo: 'Danificado', texto: 'Quebrando, elástico ou muito poroso' },
}

export interface Sessao { data: string; etapa: Etapa; semana: number; feita: boolean }

/** Monta as 12 a 16 sessões do plano a partir do perfil. */
/** Sequência e ajustes do plano: estado do fio do cronograma + tipo, química, calor e incômodos do perfil. */
export function sequenciaDoPlano(perfil: PerfilCronograma, c: Cliente) {
  const r = c.onboarding
  return montarSequencia({ estado: perfil.estado, tipo: r?.tipoCabelo, quimicas: r?.quimicas, calor: r?.calor, incomodos: r?.incomodos })
}

export function montarPlano(perfil: PerfilCronograma, c: Cliente, feitos: string[]): Sessao[] {
  const { seq } = sequenciaDoPlano(perfil, c)
  const q = quimicaRecente(c)
  const sessoes: Sessao[] = []
  let k = 0
  for (let semana = 0; semana < 4; semana++) {
    for (const d of DIAS[perfil.lavagens]) {
      const data = somarDias(perfil.inicio, semana * 7 + d)
      let etapa = seq[k++ % seq.length]
      if (q) {
        // química recente: nas duas primeiras semanas depois da resposta, só hidratação
        const desde = diasEntre(q.desde, data)
        if (desde >= 0 && desde < 15 && etapa !== 'H') etapa = 'H'
      }
      sessoes.push({ data, etapa, semana, feita: feitos.includes(data) })
    }
  }
  return sessoes
}

/** Segunda-feira da semana de uma data. */
export function segundaDe(isoData: string) {
  const dia = (parseData(isoData).getDay() + 6) % 7
  return somarDias(isoData, -dia)
}

/* ---------- armazenamento no aparelho ---------- */
const chave = (id: string) => `imperio-cronograma-${id}`
const ouvintes = new Set<() => void>()
const cache = new Map<string, Salvo>()
function ler(id: string): Salvo {
  if (!cache.has(id)) {
    let v: Salvo = { feitos: [] }
    try { v = { feitos: [], ...JSON.parse(localStorage.getItem(chave(id)) ?? '{}') } } catch { /* vazio */ }
    cache.set(id, v)
  }
  return cache.get(id)!
}
function gravarLocal(id: string, v: Salvo) {
  cache.set(id, v)
  try { localStorage.setItem(chave(id), JSON.stringify(v)) } catch { /* sem espaço: fica na memória */ }
  ouvintes.forEach((o) => o())
}
/** Alteração feita pela cliente: no modo conectado também vai para a nuvem. */
function gravar(id: string, v: Salvo) {
  if (!modoNuvem()) return gravarLocal(id, v)
  gravarLocal(id, { ...v, sinc: { em: new Date().toISOString(), pendente: true } })
  void enviar(id)
}

/* ---------- modo conectado: nuvem ---------- */
const AVISO_FALHA = 'Não foi possível salvar o cronograma na nuvem agora. Ele ficou guardado neste aparelho e vai ser enviado de novo.'
let fila: Promise<void> = Promise.resolve()
/** Envia a versão do aparelho, uma de cada vez (a ordem das alterações é mantida). */
function enviar(id: string) {
  fila = fila.then(async () => {
    const s = ler(id)
    if (!s.sinc?.pendente) return
    try {
      const em = await nuvem.salvarCronograma(id, s.perfil, s.feitos)
      const agora = ler(id)
      // só marca como enviado se nada mudou enquanto o envio acontecia
      if (agora.sinc?.em === s.sinc.em) gravarLocal(id, { ...agora, sinc: { em, pendente: false } })
    } catch (e) {
      console.warn('Cronograma não foi para a nuvem', e)
      toast(AVISO_FALHA)
    }
  })
  return fila
}

const ESTADOS: EstadoFio[] = ['saudavel', 'ressecado', 'danificado']
/** O perfil vem de um jsonb: só aceita o formato que o app grava. */
function perfilDaNuvem(l: CronogramaDaNuvem): PerfilCronograma | null {
  const p = l.perfil as Partial<PerfilCronograma> | null
  const inicio = l.inicio ?? p?.inicio
  if (!p || !ESTADOS.includes(p.estado as EstadoFio) || ![2, 3, 4].includes(p.lavagens as number) || !inicio || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return null
  const data = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
  const ciclos = Array.isArray(p.ciclos)
    ? p.ciclos.filter((c) => c && data(c.inicio) && data(c.fim) && ['resgate', 'fortalecimento', 'equilibrio'].includes(c.fase) && [2, 3, 4].includes(c.lavagens) && Number.isInteger(c.feitas) && Number.isInteger(c.total)).slice(-60)
    : undefined
  return { estado: p.estado!, lavagens: p.lavagens!, inicio, lembretes: !!p.lembretes, ...(data(p.anoInicio) ? { anoInicio: p.anoInicio } : {}), ...(ciclos?.length ? { ciclos } : {}) }
}

/**
 * Modo conectado: carrega o cronograma da nuvem e mescla com o do aparelho.
 * A nuvem vence; o aparelho só vence com alteração ainda não enviada e mais nova.
 * Lança erro se a nuvem não responder (o que está no aparelho continua valendo).
 */
export async function sincronizarCronograma(id: string) {
  if (!modoNuvem()) return
  const linha = await nuvem.carregarCronograma(id)
  const r = mesclarCronograma(ler(id), linha && { perfil: perfilDaNuvem(linha), feitos: linha.feitos ?? [], atualizado_em: linha.atualizado_em })
  if (!r.enviar) return gravarLocal(id, r.valor)
  // o aparelho venceu (ou a nuvem ainda não tem nada): sobe
  gravarLocal(id, { ...r.valor, sinc: { em: r.valor.sinc?.em ?? new Date().toISOString(), pendente: true } })
  await enviar(id)
}

export function useCronograma(id: string) {
  return useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), () => ler(id))
}
export function salvarPerfil(id: string, perfil: PerfilCronograma) {
  gravar(id, { ...ler(id), perfil })
}
export function alternarFeito(id: string, data: string) {
  const s = ler(id)
  gravar(id, { ...s, feitos: s.feitos.includes(data) ? s.feitos.filter((d) => d !== data) : [...s.feitos, data] })
}
export function recomecar(id: string) {
  gravar(id, { feitos: [] })
}

/* ---------- Fases do cabelo: ciclos e o ano de cuidados ---------- */
export const fimDoCiclo = (inicio: string) => somarDias(inicio, DIAS_DO_CICLO - 1)
export const faseAtual = (p: PerfilCronograma): Fase => faseDoEstado(p.estado)
export const inicioDoAno = (p: PerfilCronograma) => p.anoInicio ?? p.ciclos?.[0]?.inicio ?? p.inicio

/** Número do ciclo atual dentro do ano (1 a 13; passa de 13 no 2º ano). */
export function numeroDoCiclo(p: PerfilCronograma) {
  return (p.ciclos?.filter((c) => c.inicio >= inicioDoAno(p)).length ?? 0) + 1
}

/** Sinais do fio dentro de um período: diário, teste da mecha e química. */
export function sinaisDoPeriodo(c: Cliente, de: string, ate: string): SinaisDoCiclo {
  const reg = registrosDe(c.id)
  const anteriorDe = somarDias(de, -DIAS_DO_CICLO)
  const teste = [...c.diagnosticos].filter((d) => d.origem === 'mecha' && d.estado && d.data.slice(0, 10) >= de && d.data.slice(0, 10) <= ate).sort((a, b) => b.data.localeCompare(a.data))[0]?.estado
  return {
    diario: reg.filter((r) => r.data >= de && r.data <= ate),
    diarioAnterior: reg.filter((r) => r.data >= anteriorDe && r.data < de),
    teste,
    quimicaRecente: !!quimicaRecente(c, ate),
  }
}

/** Situação do ciclo atual: fase, critérios para avançar e se ela parou. */
export function situacaoDoCiclo(c: Cliente, p: PerfilCronograma, feitos: string[], hoje = hojeISO()) {
  const plano = montarPlano(p, c, feitos)
  const fase = faseAtual(p)
  const fim = fimDoCiclo(p.inicio)
  const feitas = plano.filter((x) => x.feita).length
  const sinais = sinaisDoPeriodo(c, p.inicio, hoje < fim ? hoje : fim)
  const criterios = criteriosDaFase(fase, feitas, plano.length, sinais, ciclosSeguidosNaFase(p.ciclos ?? [], fase))
  return { plano, fase, fim, feitas, total: plano.length, criterios, parada: paradaNoCiclo(plano, hoje), numero: numeroDoCiclo(p) }
}

/** Ela parou? As 2 últimas etapas que já passaram ficaram sem fazer (e nada foi feito depois). */
export function paradaNoCiclo(plano: Sessao[], hoje = hojeISO()): { desde: string; perdidas: number } | undefined {
  const passadas = plano.filter((x) => x.data < hoje)
  let perdidas = 0
  for (let i = passadas.length - 1; i >= 0 && !passadas[i].feita; i--) perdidas++
  if (perdidas < 2) return undefined
  return { desde: passadas[passadas.length - perdidas].data, perdidas }
}

/** Dia em que começa o próximo ciclo: logo depois do fim; se ela ficou dias sem abrir o app, a partir de hoje
 * (o ciclo pode começar em qualquer dia da semana: os dias de lavagem seguem o mesmo espaçamento). */
function proximoInicio(fim: string, hoje: string) {
  const depois = somarDias(fim, 1)
  return diasEntre(depois, hoje) <= 1 ? depois : hoje
}

/**
 * Fecha o ciclo atual e abre o próximo com a fase decidida pelo método.
 * 'completo': o ciclo chegou ao fim. 'reorganizado': ela parou e quer recomeçar a partir de hoje (fica na mesma fase,
 * a não ser por química ou teste da mecha).
 */
export function fecharCiclo(c: Cliente, motivo: CicloFeito['motivo'], hoje = hojeISO()): { fase: Fase; mudou: boolean; texto: string; inicio: string } | undefined {
  const s = ler(c.id)
  const p = s.perfil
  if (!p) return undefined
  const plano = montarPlano(p, c, s.feitos)
  const fim = motivo === 'completo' ? fimDoCiclo(p.inicio) : somarDias(hoje, -1)
  const valendo = motivo === 'completo' ? plano : plano.filter((x) => x.data <= fim)
  const feitas = valendo.filter((x) => x.feita).length
  const fase = faseAtual(p)
  const ciclos = p.ciclos ?? []
  let proxima = fase, texto = 'Seu novo ciclo começou.'
  if (motivo === 'completo') {
    const a = avaliarCiclo(fase, feitas, plano.length, sinaisDoPeriodo(c, p.inicio, fim), ciclosSeguidosNaFase(ciclos, fase))
    proxima = a.proxima; texto = a.motivo
  } else {
    const sn = sinaisDoPeriodo(c, p.inicio, hoje)
    if (sn.quimicaRecente || sn.teste === 'danificado') { proxima = 'resgate'; texto = 'Química ou teste recente: recomeçando pelo Resgate.' }
    else texto = `Cronograma reorganizado. Você continua na fase ${FASES[fase].nome}.`
  }
  const ciclo: CicloFeito = { inicio: p.inicio, fim, fase, lavagens: p.lavagens, feitas, total: valendo.length, motivo }
  const inicio = motivo === 'completo' ? proximoInicio(fim, hoje) : hoje
  gravar(c.id, { ...s, perfil: { ...p, anoInicio: inicioDoAno(p), ciclos: [...ciclos, ciclo].slice(-60), estado: FASES[proxima].estado, inicio } })
  return { fase: proxima, mudou: proxima !== fase, texto, inicio }
}

/** O ciclo completo mais recente (ou o que começou em `inicio`), para a revelação do resultado. */
export function ultimoCicloCompleto(id: string, inicio?: string) {
  const ciclos = (ler(id).perfil?.ciclos ?? []).filter((c) => c.motivo === 'completo')
  return (inicio ? ciclos.find((c) => c.inicio === inicio) : undefined) ?? ciclos[ciclos.length - 1]
}

/** Ao abrir o app: se o ciclo acabou, fecha e abre o próximo sozinho (uma vez). */
export function renovarCicloSePreciso(c: Cliente, hoje = hojeISO()) {
  const p = ler(c.id).perfil
  if (!p || fimDoCiclo(p.inicio) >= hoje) return undefined
  return fecharCiclo(c, 'completo', hoje)
}

export interface SessaoNoCalendario extends Sessao { ciclo: number; fase: Fase; prevista?: boolean }
/**
 * Todas as sessões do ano do fio para o calendário: ciclos fechados (refeitos a partir do que foi guardado),
 * o ciclo atual e os próximos ciclos previstos (mesma fase de agora) até completar o ano.
 */
export function sessoesDoAno(c: Cliente, p: PerfilCronograma, feitos: string[]): SessaoNoCalendario[] {
  const out: SessaoNoCalendario[] = []
  const ano = inicioDoAno(p)
  let n = 0
  for (const ci of p.ciclos ?? []) {
    if (ci.inicio < ano) continue
    n++
    for (const x of montarPlano({ ...p, estado: FASES[ci.fase].estado, lavagens: ci.lavagens, inicio: ci.inicio }, c, feitos)) if (x.data <= ci.fim) out.push({ ...x, ciclo: n, fase: ci.fase })
  }
  n++
  const fase = faseAtual(p)
  for (const x of montarPlano(p, c, feitos)) out.push({ ...x, ciclo: n, fase })
  let inicio = somarDias(fimDoCiclo(p.inicio), 1)
  while (n < CICLOS_NO_ANO) {
    n++
    for (const x of montarPlano({ ...p, inicio }, c, [])) out.push({ ...x, ciclo: n, fase, prevista: true })
    inicio = somarDias(inicio, DIAS_DO_CICLO)
  }
  return out
}

/** Os 13 ciclos do ano: os que passaram (com fase e quanto foi feito), o atual e os previstos. */
export function cicloDoAno(c: Cliente, p: PerfilCronograma, feitos: string[]) {
  const ano = inicioDoAno(p)
  const passados = (p.ciclos ?? []).filter((x) => x.inicio >= ano).map((x) => ({ ...x, tipo: 'passado' as const }))
  const atual = situacaoDoCiclo(c, p, feitos)
  const lista: { numero: number; inicio: string; fim: string; fase: Fase; tipo: 'passado' | 'atual' | 'previsto'; feitas?: number; total?: number; motivo?: CicloFeito['motivo'] }[] =
    passados.map((x, i) => ({ numero: i + 1, inicio: x.inicio, fim: x.fim, fase: x.fase, tipo: x.tipo, feitas: x.feitas, total: x.total, motivo: x.motivo }))
  lista.push({ numero: lista.length + 1, inicio: p.inicio, fim: atual.fim, fase: atual.fase, tipo: 'atual', feitas: atual.feitas, total: atual.total })
  let inicio = somarDias(atual.fim, 1)
  while (lista.length < CICLOS_NO_ANO) {
    lista.push({ numero: lista.length + 1, inicio, fim: fimDoCiclo(inicio), fase: atual.fase, tipo: 'previsto' })
    inicio = somarDias(inicio, DIAS_DO_CICLO)
  }
  return lista
}

/** Resumo para o Início e lembretes: sessão de hoje ou a próxima. */
export function resumoHoje(c: Cliente) {
  const s = ler(c.id)
  if (!s.perfil) return undefined
  const plano = montarPlano(s.perfil, c, s.feitos)
  const hoje = hojeISO()
  const deHoje = plano.find((x) => x.data === hoje)
  const proxima = plano.find((x) => x.data > hoje)
  const fim = plano[plano.length - 1]?.data
  return { perfil: s.perfil, plano, deHoje, proxima, terminou: !!fim && fim < hoje, feitas: plano.filter((x) => x.feita).length }
}

/** Lembrete do dia (aparece no Início, no sino e, uma vez por dia, como aviso do sistema). */
export function lembreteDoDia(c: Cliente) {
  const r = resumoHoje(c)
  if (!r?.perfil.lembretes || !r.deHoje || r.deHoje.feita) return undefined
  const e = ETAPA[r.deHoje.etapa]
  return { titulo: `Hoje é dia de ${e.nome.toLowerCase()}`, texto: `${e.tempo} de pausa. Toque para ver o passo a passo.`, rota: `/cuidados/${r.deHoje.etapa}` }
}

export async function avisarCronograma(c: Cliente) {
  const l = lembreteDoDia(c)
  const k = `imperio-cronograma-aviso-${c.id}`
  if (!l || localStorage.getItem(k) === hojeISO()) return
  localStorage.setItem(k, hojeISO())
  const { mostrarNotificacaoSistema } = await import('../lib/notificar')
  await mostrarNotificacaoSistema(l.titulo, l.texto)
}

/**
 * Modo conectado: manda ao servidor as próximas sessões ainda não feitas, para ele avisar no celular
 * com o app fechado (server/lembretes.mjs). Só envia quando a agenda muda.
 */
/** Próximas sessões ainda não feitas (o ciclo atual e o próximo, previsto) e se os lembretes estão ligados. */
export function agendaDosLembretes(c: Cliente) {
  const r = resumoHoje(c)
  const hoje = hojeISO()
  // o ciclo atual e o próximo (previsto), para os lembretes seguirem mesmo se ela demorar a abrir o app
  const proximo = r ? montarPlano({ ...r.perfil, inicio: somarDias(fimDoCiclo(r.perfil.inicio), 1) }, c, []) : []
  const agenda = r ? [...r.plano, ...proximo].filter((x) => x.data >= hoje && !x.feita).slice(0, 60).map((x) => ({ data: x.data, etapa: x.etapa })) : []
  return { ativo: !!r?.perfil.lembretes, agenda }
}

let ultimaAgenda = ''
export async function enviarAgenda(c: Cliente) {
  void import('../lib/avisosApp').then((m) => m.reagendarAvisosApp(c)) // app do iPhone: avisos agendados no aparelho
  if (!modoNuvem()) return
  const { ativo, agenda } = agendaDosLembretes(c)
  const chave = `${c.id}|${ativo}|${JSON.stringify(agenda)}`
  if (chave === ultimaAgenda) return
  ultimaAgenda = chave
  try { await salvarLembretes(ativo, agenda) } catch { ultimaAgenda = '' /* tenta de novo na próxima mudança */ }
}
