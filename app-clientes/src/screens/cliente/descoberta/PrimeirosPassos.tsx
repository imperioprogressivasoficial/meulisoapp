import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check, ChevronRight, Clock, Lock, X } from 'lucide-react'
import { focoFoto, urlLocal, type ChaveFoto } from '../../../data/fotos'
import { useDiario } from '../../../data/diario'
import { inicioDaSemana, marcarPassoFestejado, ocultarSemana, passosFestejados, semanaOculta, visitou } from '../../../data/descoberta'
import { festejar } from '../../../ds/confete'
import { toast } from '../../../ds/extras'
import { navegar } from '../../../lib/rotas'
import { hojeISO, parseData } from '../../../lib/regras'
import type { Cliente } from '../../../types'
import './primeiros-passos.css'

/**
 * "Sua primeira semana": um passo novo por dia, no tempo certo, para a cliente ir descobrindo o app
 * sem ver tudo de uma vez. Cada passo explica por que existe e fica marcado quando é feito.
 */
type Passo = { id: string; dia: number; foto: ChaveFoto; titulo: string; porque: string; tempo: string; rota: string; acao: string; feito: boolean }

const capitulosLidos = (): string[] => { try { return JSON.parse(localStorage.getItem('ml-jornada-lidos') ?? '[]') } catch { return [] } }
const DIA_MS = 86_400_000

function montar(c: Cliente, diario: number): Passo[] {
  return [
    { id: 'plano', dia: 0, foto: 'boasVindas', titulo: 'Conheça o seu plano', porque: 'As 4 semanas de cuidado já estão montadas com as suas respostas.', tempo: '1 min', rota: '/cuidados', acao: 'Ver meu plano', feito: visitou('cuidados') },
    { id: 'diario', dia: 0, foto: 'emoFeliz', titulo: 'Registre o cabelo de hoje', porque: 'Frizz, brilho e maciez de hoje viram o seu ponto de partida.', tempo: '1 min', rota: '/diario', acao: 'Abrir o diário', feito: diario > 0 },
    { id: 'foto', dia: 0, foto: 'rotinaFoto', titulo: 'Tire a foto do antes', porque: 'No fim das 4 semanas, o app coloca esta foto lado a lado com uma nova, e você vê o resultado.', tempo: '2 min', rota: '/evolucao', acao: 'Tirar a foto', feito: c.fotos.length > 0 },
    { id: 'jornada', dia: 2, foto: 'fioSaudavel', titulo: 'Entenda como o fio nasce', porque: 'Um capítulo curto, com animação, sobre a raiz do seu cabelo.', tempo: '3 min', rota: '/jornada', acao: 'Começar a leitura', feito: capitulosLidos().length > 0 },
    { id: 'lembretes', dia: 2, foto: 'amigas', titulo: 'Escolha seus lembretes', porque: 'Só o que importa, na hora que você escolher. Nada de propaganda.', tempo: '1 min', rota: '/avisos', acao: 'Escolher lembretes', feito: visitou('avisos') },
    { id: 'mecha', dia: 4, foto: 'mechaTeste', titulo: 'Faça o teste da mecha', porque: 'Em casa, com um fio, você descobre a porosidade e a elasticidade.', tempo: '5 min', rota: '/teste-da-mecha', acao: 'Fazer o teste', feito: visitou('teste-da-mecha') },
    { id: 'semana', dia: 6, foto: 'retrato', titulo: 'Veja a sua primeira semana', porque: 'O diário junta os seus dias e mostra o que melhorou.', tempo: '1 min', rota: '/diario', acao: 'Ver a semana', feito: diario >= 5 && visitou('diario') },
  ]
}

export function PrimeirosPassos({ cliente }: { cliente: Cliente }) {
  const diario = useDiario(cliente.id).length
  const [oculta, setOculta] = useState(() => semanaOculta(cliente.id))
  const reduzido = useReducedMotion()
  const inicio = inicioDaSemana(cliente.id)
  const diaAtual = Math.max(0, Math.round((parseData(hojeISO()).getTime() - parseData(inicio).getTime()) / DIA_MS))
  const passos = montar(cliente, diario)
  const feitos = passos.filter((p) => p.feito).length
  const atual = passos.find((p) => !p.feito && p.dia <= diaAtual)
  const proximoBloqueado = passos.find((p) => !p.feito && p.dia > diaAtual)
  const completa = feitos === passos.length

  // festeja o que ficou pronto desde a última vez
  useEffect(() => {
    const ja = passosFestejados()
    const novos = passos.filter((p) => p.feito && !ja.includes(p.id))
    if (!novos.length) return
    novos.forEach((p) => marcarPassoFestejado(p.id))
    const t = setTimeout(() => {
      festejar({ forte: completa })
      toast(completa ? 'Primeira semana completa. Você já conhece o Meu Liso inteiro!' : `Passo feito: ${novos[novos.length - 1]!.titulo.toLowerCase()}.`)
    }, 500)
    return () => clearTimeout(t)
  }, [feitos]) // eslint-disable-line react-hooks/exhaustive-deps

  if (oculta || diaAtual > 30) return null
  const fechar = () => { ocultarSemana(cliente.id); setOculta(true) }
  const liberaEm = (p: Passo) => { const n = p.dia - diaAtual; return n === 1 ? 'Libera amanhã' : `Libera em ${n} dias` }

  return (
    <section className="pp" aria-label="Sua primeira semana">
      <header className="pp__topo">
        <div>
          <small>Dia {Math.min(diaAtual + 1, 7)} de 7</small>
          <h2>{completa ? 'Semana completa!' : 'Sua primeira semana'}</h2>
        </div>
        <div className="pp__anel" role="img" aria-label={`${feitos} de ${passos.length} passos feitos`}>
          <svg viewBox="0 0 44 44" aria-hidden>
            <circle cx="22" cy="22" r="19" className="pp__trilho" />
            <motion.circle cx="22" cy="22" r="19" className="pp__feito" pathLength={1} strokeDasharray="1 1" transform="rotate(-90 22 22)"
              initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 1 - feitos / passos.length }} transition={{ duration: reduzido ? 0 : 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
          </svg>
          <span>{feitos}/{passos.length}</span>
        </div>
        <button className="pp__fechar" onClick={fechar} aria-label="Ocultar a primeira semana"><X size={18} /></button>
      </header>

      <ol className="pp__bolas">
        {passos.map((p, i) => {
          const bloqueado = !p.feito && p.dia > diaAtual
          const estado = p.feito ? 'feito' : bloqueado ? 'bloqueado' : p === atual ? 'atual' : 'livre'
          return (
            <motion.li key={p.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduzido ? 0 : 0.05 * i }}>
              <button
                className={`pp__bola pp__bola--${estado}`}
                onClick={() => (bloqueado ? toast(`${liberaEm(p)}. Um passo por dia, para não virar obrigação.`) : navegar(p.rota))}
                aria-label={`${p.titulo}${p.feito ? ', feito' : bloqueado ? `, ${liberaEm(p).toLowerCase()}` : ''}`}
              >
                <span className="pp__bola-anel">
                  <img src={urlLocal(p.foto)} alt="" loading="lazy" style={focoFoto(p.foto)} />
                  <span className="pp__bola-marca" aria-hidden>{p.feito ? <Check size={12} strokeWidth={3} /> : bloqueado ? <Lock size={11} /> : i + 1}</span>
                </span>
                <span className="pp__bola-rotulo">{bloqueado ? liberaEm(p).replace('Libera ', '') : p.titulo}</span>
              </button>
            </motion.li>
          )
        })}
      </ol>

      {atual ? (
        <button className="pp__agora" onClick={() => navegar(atual.rota)}>
          <span><small><Clock size={12} aria-hidden /> Agora · {atual.tempo}</small><strong>{atual.titulo}</strong></span>
          <ChevronRight size={20} aria-hidden />
        </button>
      ) : (
        <div className="pp__espera">
          {completa
            ? <><strong>Você já conhece tudo.</strong><button onClick={fechar}>Ocultar</button></>
            : <><strong>Por hoje é isso.</strong><span>{proximoBloqueado ? `${liberaEm(proximoBloqueado)}: ${proximoBloqueado.titulo.toLowerCase()}.` : 'Um passo por dia.'}</span></>}
        </div>
      )}
    </section>
  )
}
