import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronRight, X } from 'lucide-react'
import { focoFoto, urlLocal, type ChaveFoto } from '../../../data/fotos'
import { historiasVistas, marcarHistoriaVista } from '../../../data/descoberta'
import { navegar } from '../../../lib/rotas'
import type { Cliente } from '../../../types'
import './historias.css'

/**
 * Histórias no Início (como os apps de rotina fazem): bolinhas com foto, que abrem em tela cheia,
 * com 3 telas curtas cada. Só fatos comprovados da Jornada do fio, com a fonte em cada tela.
 */
type Tela = { foto?: ChaveFoto; jornada?: string; titulo: string; texto: string; fonte?: string; acao?: { texto: string; rota: string } }
type Historia = { id: string; rotulo: string; capa: ChaveFoto; telas: Tela[] }

const curvo = (c: Cliente) => c.onboarding?.tipoCabelo === 'cacheado' || c.onboarding?.tipoCabelo === 'crespo'

function historias(c: Cliente): Historia[] {
  const tipo = c.onboarding?.tipoCabelo
  return [
    {
      id: 'comece', rotulo: 'Comece aqui', capa: 'boasVindas', telas: [
        { foto: 'boasVindas', titulo: 'Seu plano de 4 semanas', texto: 'Cada etapa do cronograma cai no dia certo. O círculo do Início mostra o cuidado de hoje.' },
        { foto: 'emoFeliz', titulo: 'Um minuto por dia', texto: 'No diário você marca frizz, brilho e maciez. Em poucos dias aparece o que está funcionando.', acao: { texto: 'Abrir o diário', rota: '/diario' } },
        { foto: 'rotinaFoto', titulo: 'A foto da semana', texto: 'Uma foto por semana, sempre com a mesma luz. Depois você compara o antes e o depois lado a lado.', acao: { texto: 'Ir para a Evolução', rota: '/evolucao' } },
      ],
    },
    {
      id: 'tipo', rotulo: 'Seu fio', capa: tipo === 'crespo' ? 'tipoCrespo' : tipo === 'cacheado' ? 'tipoCacheado' : tipo === 'ondulado' ? 'tipoOndulado' : 'tipoLiso', telas: [
        { jornada: 'formato', titulo: 'O formato nasce na raiz', texto: 'Folículo reto faz fio liso; folículo curvo faz cacho e crespo. O fio já sai com a curva.', fonte: 'Thibaut et al., 2005' },
        { foto: 'amigas', titulo: 'Nenhum tipo é melhor', texto: 'A curvatura vai do bem liso ao bem crespo, sem degraus. Cada tipo tem necessidades diferentes.', fonte: 'Loussouarn et al., 2007' },
        curvo(c)
          ? { foto: 'escova', titulo: 'Na prática', texto: 'Cada curva concentra tensão. Penteie com o fio molhado e com condicionador, das pontas para a raiz.', fonte: 'Camacho-Bragado et al., 2015', acao: { texto: 'Ler o capítulo', rota: '/jornada/formato' } }
          : { foto: 'escova', titulo: 'Na prática', texto: 'No fio liso, o que mais desgasta é o atrito e o calor do dia a dia. Condicionador e menos passadas de chapinha ajudam.', fonte: 'Gavazzoni Dias, 2015', acao: { texto: 'Ler o capítulo', rota: '/jornada/formato' } },
      ],
    },
    {
      id: 'frizz', rotulo: 'Frizz', capa: 'incFrizz', telas: [
        { jornada: 'dano', titulo: 'Fio poroso puxa água', texto: 'Fio poroso absorve água mais rápido, incha e embaraça. Por isso o frizz aparece mais nas pontas, a parte mais antiga do fio.', fonte: 'Robbins, 2012; Gavazzoni Dias, 2015' },
        { foto: 'escova', titulo: 'Condicionador é escudo', texto: 'Ele gruda na superfície danificada, que tem carga negativa, e diminui o atrito e o frizz.', fonte: 'Gavazzoni Dias, 2015' },
        { foto: 'fioSaudavel', titulo: 'pH baixo ajuda', texto: 'Produtos com pH até cerca de 5,5 ajudam a cutícula a ficar mais lisa e fechada.', fonte: 'Gavazzoni Dias et al., 2014', acao: { texto: 'Entender a porosidade', rota: '/jornada/porosidade' } },
      ],
    },
    {
      id: 'calor', rotulo: 'Calor', capa: 'rotinaSecador', telas: [
        { foto: 'fioDanificado', titulo: 'Chapinha passa de 200 °C', texto: 'Em laboratório, passadas repetidas perto de 230 °C danificaram a queratina e aumentaram a quebra.', fonte: 'Zhou et al., 2011' },
        { foto: 'rotinaToalha', titulo: 'Nunca no fio molhado', texto: 'Calor forte no fio molhado vira vapor dentro dele e forma bolhas que deixam o fio frágil.', fonte: 'Gummer, 1994' },
        { foto: 'rotinaSecador', titulo: 'Secador: longe e mexendo', texto: 'Secar a cerca de 15 cm, mexendo sempre, danificou menos que secar quente e perto.', fonte: 'Lee et al., 2011', acao: { texto: 'Ler sobre o calor', rota: '/jornada/calor' } },
      ],
    },
    {
      id: 'quimica', rotulo: 'Química', capa: 'madura', telas: [
        { jornada: 'anatomia', titulo: 'A raiz nasce como era', texto: 'O alisamento muda o fio que já existe. A raiz nova nasce com a curvatura original.', fonte: 'Bolduc & Shapiro, 2001; Robbins, 2012' },
        { foto: 'produtos', titulo: 'Formol não é alisante', texto: 'No Brasil, formol é proibido como alisante. Na dúvida, pergunte ao profissional o que tem no produto.', fonte: 'Anvisa, RDC 645/2022' },
        { foto: 'madura', titulo: 'Depois da química', texto: 'Coloração e descoloração deixam o fio mais poroso. Nas semanas seguintes, priorize hidratação e pegue leve no calor.', fonte: 'Robbins, 2012', acao: { texto: 'Ver meu cronograma', rota: '/cuidados' } },
      ],
    },
  ]
}

const urlJornada = (a: string) => `${import.meta.env.BASE_URL}img/jornada/${a}-640.webp`
const urlTela = (t: Tela) => (t.jornada ? urlJornada(t.jornada) : urlLocal(t.foto ?? 'splash'))
const DURACAO = 6500

export function Historias({ cliente }: { cliente: Cliente }) {
  const lista = historias(cliente)
  const [vistas, setVistas] = useState(historiasVistas)
  const [aberta, setAberta] = useState<number | null>(null)
  // as não vistas primeiro
  const ordem = [...lista].sort((a, b) => Number(vistas.includes(a.id)) - Number(vistas.includes(b.id)))
  return (
    <>
      <div className="hist-fila" role="list" aria-label="Histórias para você">
        {ordem.map((h, i) => {
          const vista = vistas.includes(h.id)
          return (
            <motion.button
              key={h.id} role="listitem" className={`hist-bola${vista ? ' hist-bola--vista' : ''}`}
              onClick={() => setAberta(lista.indexOf(h))}
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 * i, type: 'spring', stiffness: 380, damping: 26 }}
              whileTap={{ scale: 0.92 }}
              aria-label={`${h.rotulo}${vista ? '' : ', nova'}`}
            >
              <span className="hist-bola__anel"><img src={urlLocal(h.capa)} alt="" loading="lazy" style={focoFoto(h.capa)} /></span>
              <span className="hist-bola__rotulo">{h.rotulo}</span>
            </motion.button>
          )
        })}
      </div>
      {createPortal(
        <AnimatePresence>
          {aberta !== null && (
            <Visor
              key="visor" lista={lista} inicial={aberta}
              aoVer={(id) => { marcarHistoriaVista(id); setVistas(historiasVistas()) }}
              aoFechar={() => setAberta(null)}
            />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

function Visor({ lista, inicial, aoVer, aoFechar }: { lista: Historia[]; inicial: number; aoVer: (id: string) => void; aoFechar: () => void }) {
  const [h, setH] = useState(inicial)
  const [t, setT] = useState(0)
  const [pausa, setPausa] = useState(false)
  const reduzido = useReducedMotion()
  const historia = lista[h]!
  const tela = historia.telas[t]!
  const inicioToque = useRef(0)

  const [progresso, setProgresso] = useState(0)
  const decorrido = useRef(0)
  const irPara = (nh: number, nt: number) => { decorrido.current = 0; setProgresso(0); setH(nh); setT(nt) }
  const proxima = () => {
    if (t < historia.telas.length - 1) irPara(h, t + 1)
    else { aoVer(historia.id); if (h < lista.length - 1) irPara(h + 1, 0); else aoFechar() }
  }
  const anterior = () => {
    if (t > 0) irPara(h, t - 1)
    else if (h > 0) irPara(h - 1, 0)
  }
  const proximaRef = useRef(proxima)
  useEffect(() => { proximaRef.current = proxima })

  // relógio da tela: avança sozinho e para enquanto ela segura o dedo
  useEffect(() => {
    if (pausa) return
    let ultimo = performance.now(), quadro = 0
    const passo = (agora: number) => {
      decorrido.current += agora - ultimo; ultimo = agora
      const p = Math.min(1, decorrido.current / DURACAO)
      setProgresso(p)
      if (p < 1) quadro = requestAnimationFrame(passo)
      else proximaRef.current()
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [pausa, h, t])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar()
      if (e.key === 'ArrowRight') proxima()
      if (e.key === 'ArrowLeft') anterior()
    }
    window.addEventListener('keydown', tecla)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = antes }
  })

  return (
    <motion.div
      className="hist-visor" role="dialog" aria-modal="true" aria-label={historia.rotulo}
      initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      drag={reduzido ? false : 'y'} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
      onDragEnd={(_, info) => { if (info.offset.y > 120) aoFechar() }}
    >
      <div className="hist-visor__barras" aria-hidden>
        {historia.telas.map((_, i) => (
          <span key={i} className="hist-visor__barra">
            {i < t && <i style={{ width: '100%' }} />}
            {i === t && <i style={{ width: `${progresso * 100}%` }} />}
          </span>
        ))}
      </div>
      <header className="hist-visor__topo">
        <span className="hist-visor__quem"><img src={urlLocal(historia.capa)} alt="" style={focoFoto(historia.capa)} /> {historia.rotulo}</span>
        <button onClick={aoFechar} aria-label="Fechar"><X size={24} /></button>
      </header>

      <AnimatePresence initial={false}>
        <motion.img
          key={`${h}-${t}`} className="hist-visor__foto" src={urlTela(tela)} alt=""
          style={tela.jornada ? undefined : { ...focoFoto(tela.foto ?? 'splash'), transformOrigin: '50% 0%' }}
          initial={{ opacity: 0, scale: reduzido ? 1 : 1.04 }}
          animate={{ opacity: 1, scale: reduzido ? 1 : 1.14, x: reduzido ? 0 : t % 2 ? -10 : 10 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 0.45 }, scale: { duration: DURACAO / 1000 + 1, ease: 'linear' }, x: { duration: DURACAO / 1000 + 1, ease: 'linear' } }}
        />
      </AnimatePresence>
      <div className="hist-visor__veu" aria-hidden />

      <div
        className="hist-visor__toque"
        onPointerDown={() => { inicioToque.current = Date.now(); setPausa(true) }}
        onPointerUp={(e) => {
          setPausa(false)
          if (Date.now() - inicioToque.current > 350) return // segurou para ler
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
          if (e.clientX - r.left < r.width / 3) anterior(); else proxima()
        }}
        onPointerLeave={() => setPausa(false)}
      />

      <AnimatePresence mode="wait">
        <motion.div key={`${h}-${t}`} className="hist-visor__texto" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, delay: 0.08 }}>
          <h2>{tela.titulo}</h2>
          <p>{tela.texto}</p>
          {tela.fonte && <small>Fonte: {tela.fonte}</small>}
          {tela.acao && (
            <button className="hist-visor__acao" onClick={() => { aoVer(historia.id); aoFechar(); navegar(tela.acao!.rota) }}>
              {tela.acao.texto} <ChevronRight size={18} />
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}
