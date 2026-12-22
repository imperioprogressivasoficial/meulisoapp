/**
 * Diagramas animados da Jornada do fio. Desenhados em SVG, com base na literatura citada em
 * conhecimento/jornada.ts (anatomia do folículo, ciclo, cutícula, ligações da queratina, calor).
 * São esquemas didáticos: proporções simplificadas, estruturas e sequência corretas.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

const C = {
  pele: '#EFCFBE', epiderme: '#E6B9A3', derme: '#F6E3D6', gordura: '#F3E3BC', foliculo: '#E9C2AE', bulbo: '#DDA28D',
  papila: '#C97F70', vaso: '#C2756A', sebo: '#E6C46E', fio: '#5B4330', fioMedio: '#7A5C42', fioClaro: '#9C7B5C',
  ouro: '#C6A56A', ouroClaro: '#E8D9B9', tinta: '#3A3128', suave: '#756653', agua: '#8DB4C4', branco: '#FFFDF8', alerta: '#B5653F',
}

/** Controle segmentado usado pelos diagramas interativos. */
function Abas<T extends string>({ opcoes, valor, onTrocar, rotulo }: { opcoes: { id: T; nome: string }[]; valor: T; onTrocar: (v: T) => void; rotulo: string }) {
  return (
    <div className="jd-abas" role="tablist" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.id} role="tab" aria-selected={valor === o.id} className={valor === o.id ? 'ativa' : ''} onClick={() => onTrocar(o.id)}>
          {o.nome}
        </button>
      ))}
    </div>
  )
}

function Palco({ titulo, children, controles, legenda, viewBox, rotulo }: { titulo: string; children: ReactNode; controles?: ReactNode; legenda?: ReactNode; viewBox: string; rotulo: string }) {
  return (
    <figure className="jd-palco">
      <figcaption className="jd-palco__titulo">{titulo}</figcaption>
      {controles}
      <svg viewBox={viewBox} className="jd-svg" role="img" aria-label={rotulo}>
        {children}
      </svg>
      {legenda && <div className="jd-palco__legenda">{legenda}</div>}
    </figure>
  )
}

/** Rótulo com linha-guia. */
function Rotulo({ x, y, para, texto, lado = 'dir', forte }: { x: number; y: number; para: [number, number]; texto: string; lado?: 'dir' | 'esq'; forte?: boolean }) {
  return (
    <g className="jd-rotulo">
      <line x1={para[0]} y1={para[1]} x2={x} y2={y} stroke={C.suave} strokeWidth={1} strokeDasharray="2 3" />
      <circle cx={para[0]} cy={para[1]} r={2.6} fill={C.tinta} />
      <text x={lado === 'dir' ? x + 6 : x - 6} y={y + 4} textAnchor={lado === 'dir' ? 'start' : 'end'} fontWeight={forte ? 700 : 500}>{texto}</text>
    </g>
  )
}

const useMov = () => {
  const reduzido = useReducedMotion()
  return { reduzido: !!reduzido, sempre: (dur: number, atraso = 0, extra: object = {}) => (reduzido ? { duration: 0 } : { duration: dur, delay: atraso, repeat: Infinity, ease: 'easeInOut' as const, ...extra }) }
}

/** Avança sozinho entre etapas (para quando a pessoa escolhe uma). */
function useCiclo<T>(itens: T[], ms: number) {
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(true)
  const reduzido = useReducedMotion()
  useEffect(() => {
    if (!auto || reduzido) return
    const t = setInterval(() => setI((v) => (v + 1) % itens.length), ms)
    return () => clearInterval(t)
  }, [auto, reduzido, itens.length, ms])
  return { atual: itens[i], indice: i, escolher: (n: number) => { setAuto(false); setI(n) } }
}

/* ------------------------------------------------------------------ 1. Raiz */
export function DiagramaRaiz() {
  const { sempre, reduzido } = useMov()
  const celulas = Array.from({ length: 9 }, (_, i) => i)
  return (
    <Palco titulo="Corte da pele: onde o fio nasce" viewBox="-70 0 880 440" rotulo="Corte da pele mostrando o folículo, o bulbo com a papila dérmica, a glândula sebácea e a haste do fio saindo da pele. Células sobem do bulbo e viram queratina."
      legenda={<><b>≈ 0,35 mm por dia</b> · cerca de 1 cm por mês. Só o bulbo é vivo: a haste que você vê é queratina.</>}>
      <defs>
        <linearGradient id="jr-haste" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={C.bulbo} /><stop offset=".28" stopColor="#B07A62" /><stop offset=".42" stopColor={C.fio} /><stop offset="1" stopColor={C.fio} />
        </linearGradient>
        <clipPath id="jr-pele"><rect x="120" y="140" width="400" height="300" rx="18" /></clipPath>
      </defs>
      {/* bloco de pele */}
      <g clipPath="url(#jr-pele)">
        <rect x="120" y="140" width="400" height="300" fill={C.derme} />
        <path d="M120 140 Q170 128 220 140 T320 140 T420 140 T520 140 V176 H120Z" fill={C.epiderme} />
        <path d="M120 176 Q170 186 220 176 T320 176 T420 176 T520 176" fill="none" stroke="#D9A792" strokeWidth={2} />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={130 + i * 36} cy={420 + (i % 2) * 8} r={22} fill={C.gordura} stroke="#EAD39C" />)}
        {/* vaso sanguíneo */}
        <motion.path d="M140 380 C220 360 250 400 320 392 S430 370 510 388" fill="none" stroke={C.vaso} strokeWidth={4} strokeLinecap="round" opacity={0.7}
          animate={reduzido ? undefined : { opacity: [0.55, 0.85, 0.55] }} transition={sempre(2.4)} />
        {/* folículo */}
        <path d="M300 150 C299 230 294 300 288 340 C282 382 358 382 352 340 C346 300 341 230 340 150 Z" fill={C.foliculo} stroke="#D7A48F" strokeWidth={1.5} />
        {/* glândula sebácea */}
        <g>
          {[[372, 214, 13], [388, 200, 11], [392, 222, 12], [378, 232, 10]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={C.sebo} stroke="#D4AE52" />)}
          <path d="M366 212 Q352 206 342 196" stroke="#D4AE52" strokeWidth={4} fill="none" strokeLinecap="round" />
          {[0, 1, 2].map((i) => (
            <motion.circle key={i} r={3.2} fill="#D9B24E" initial={{ cx: 370, cy: 212, opacity: 0 }}
              animate={reduzido ? { opacity: 0 } : { cx: [370, 346, 336, 330], cy: [212, 200, 178, 150], opacity: [0, 1, 1, 0] }}
              transition={sempre(3, i * 1, { ease: 'easeIn' })} />
          ))}
        </g>
        {/* bulbo e papila */}
        <ellipse cx={320} cy={350} rx={34} ry={28} fill={C.bulbo} />
        <motion.ellipse cx={320} cy={364} rx={13} ry={11} fill={C.papila} animate={reduzido ? undefined : { scale: [1, 1.12, 1] }} transition={sempre(1.6)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <path d="M320 375 C318 385 322 392 320 396" stroke={C.vaso} strokeWidth={3} fill="none" />
      </g>
      {/* haste */}
      <rect x={313} y={40} width={14} height={318} rx={7} fill="url(#jr-haste)" />
      {/* linha da queratinização */}
      <line x1={286} x2={354} y1={262} y2={262} stroke={C.ouro} strokeWidth={2} strokeDasharray="4 4" />
      {/* células subindo: vivas (rosadas) viram queratina (marrom) */}
      {celulas.map((i) => (
        <motion.circle key={i} cx={320} r={4.2} stroke={C.branco} strokeWidth={1}
          initial={{ cy: 340, fill: C.papila, opacity: 0 }}
          animate={reduzido ? { cy: 120 + i * 24, fill: i > 5 ? C.papila : C.fio, opacity: 1 } : { cy: [340, 262, 40], fill: [C.papila, '#B07A62', C.fio], opacity: [0, 1, 1, 0] }}
          transition={reduzido ? { duration: 0 } : { duration: 9, delay: i, repeat: Infinity, ease: 'linear', times: [0, 0.3, 1] }} />
      ))}
      <Rotulo x={410} y={66} para={[327, 80]} texto="Haste: queratina, sem vida" forte />
      <Rotulo x={548} y={158} para={[480, 158]} texto="Epiderme" />
      <Rotulo x={548} y={214} para={[398, 214]} texto="Glândula sebácea (oleosidade)" />
      <Rotulo x={548} y={262} para={[354, 262]} texto="Daqui para cima, não é mais vivo" />
      <Rotulo x={548} y={326} para={[350, 340]} texto="Bulbo: onde o fio é produzido" />
      <Rotulo x={100} y={364} para={[310, 364]} texto="Papila dérmica" lado="esq" forte />
      <Rotulo x={100} y={392} para={[200, 378]} texto="Vaso que nutre a raiz" lado="esq" />
      <Rotulo x={100} y={250} para={[300, 250]} texto="Folículo" lado="esq" />
    </Palco>
  )
}

/* ------------------------------------------------------------------ 2. Ciclo */
const FASES = [
  { id: 'anagena', nome: 'Anágena', tempo: '2 a 6 anos', fatia: 85, texto: 'Crescendo. A maioria dos fios está aqui.', profundo: 330, cor: C.ouro },
  { id: 'catagena', nome: 'Catágena', tempo: '≈ 2 semanas', fatia: 2, texto: 'Transição: o folículo encolhe e o fio para.', profundo: 250, cor: '#A1824C' },
  { id: 'telogena', nome: 'Telógena', tempo: '2 a 3 meses', fatia: 12, texto: 'Repouso. Cerca de 10 a 15% dos fios.', profundo: 200, cor: C.fioClaro },
  { id: 'exogena', nome: 'Exógena', tempo: 'a queda', fatia: 1, texto: 'O fio velho sai; o novo já está nascendo.', profundo: 330, cor: C.alerta },
] as const

const FATIAS = FASES.map((f, i) => ({ ...f, ini: FASES.slice(0, i).reduce((s, x) => s + x.fatia, 0) }))

export function DiagramaCiclo() {
  const { atual, indice, escolher } = useCiclo([...FASES], 3200)
  const raio = 92
  const fatias = FATIAS
  const meio = fatias[indice].ini + fatias[indice].fatia / 2
  const fioTopo = 40
  const descansando = useMemo(() => new Set(Array.from({ length: 12 }, (_, i) => (i * 37 + 11) % 100)), [])
  return (
    <Palco titulo="O ciclo de cada fio" viewBox="0 0 640 470" rotulo={`Ciclo do fio. Fase atual: ${atual.nome}, ${atual.tempo}. ${atual.texto}`}
      controles={<Abas rotulo="Fases do ciclo" opcoes={FASES.map((f) => ({ id: f.id, nome: f.nome }))} valor={atual.id} onTrocar={(id) => escolher(FASES.findIndex((f) => f.id === id))} />}
      legenda={<><b>{atual.nome}</b> · {atual.tempo}. {atual.texto}</>}>
      {/* roda */}
      <g transform="translate(150 190)">
        <circle r={raio} fill="none" stroke={C.ouroClaro} strokeWidth={26} />
        {fatias.map((f, i) => (
          <motion.circle key={f.id} r={raio} fill="none" stroke={f.cor} strokeWidth={26} pathLength={100}
            strokeDasharray={`${Math.max(f.fatia - 0.6, 0.8)} ${100 - Math.max(f.fatia - 0.6, 0.8)}`} strokeDashoffset={-f.ini} transform="rotate(-90)"
            animate={{ opacity: i === indice ? 1 : 0.35, strokeWidth: i === indice ? 32 : 24 }} transition={{ duration: 0.4 }} />
        ))}
        <motion.g animate={{ rotate: (meio / 100) * 360 }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}>
          <line x1={0} y1={0} x2={0} y2={-raio + 20} stroke={C.tinta} strokeWidth={2.5} strokeLinecap="round" />
        </motion.g>
        <circle r={5} fill={C.tinta} />
        <text y={raio + 42} textAnchor="middle" className="jd-texto-forte">{atual.nome}</text>
        <text y={raio + 60} textAnchor="middle" className="jd-texto-suave">{atual.tempo}</text>
      </g>
      {/* folículo que muda com a fase */}
      <g transform="translate(400 0)">
        <rect x={0} y={90} width={200} height={300} rx={16} fill={C.derme} />
        <path d="M0 90 Q50 80 100 90 T200 90 V118 H0Z" fill={C.epiderme} />
        <motion.path fill={C.foliculo} stroke="#D7A48F"
          animate={{ d: `M88 92 C88 ${atual.profundo - 80} 84 ${atual.profundo - 40} 80 ${atual.profundo - 14} C76 ${atual.profundo + 16} 124 ${atual.profundo + 16} 120 ${atual.profundo - 14} C116 ${atual.profundo - 40} 112 ${atual.profundo - 80} 112 92 Z` }}
          transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }} />
        <motion.ellipse cx={100} rx={atual.id === 'telogena' ? 9 : 20} ry={atual.id === 'telogena' ? 9 : 16} fill={atual.id === 'telogena' ? '#E3C8A8' : C.bulbo}
          animate={{ cy: atual.profundo - 6 }} transition={{ duration: 0.9 }} />
        {/* fio atual (sobe e sai na exógena) */}
        <motion.rect x={95} width={10} rx={5} fill={atual.id === 'telogena' || atual.id === 'exogena' ? C.fioClaro : C.fio}
          animate={{ y: atual.id === 'exogena' ? -60 : fioTopo, height: (atual.id === 'exogena' ? 200 : atual.profundo - 6) - fioTopo, opacity: atual.id === 'exogena' ? 0 : 1 }}
          transition={{ duration: atual.id === 'exogena' ? 2 : 0.9 }} />
        {/* fio novo */}
        <motion.rect x={97} width={6} rx={3} fill={C.fio} animate={{ y: atual.id === 'exogena' ? 200 : 324, height: atual.id === 'exogena' ? 124 : 0 }} transition={{ duration: 1.6, delay: 0.4 }} />
        <text x={100} y={30} textAnchor="middle" className="jd-texto-suave">{atual.id === 'exogena' ? 'fio velho caindo, novo nascendo' : 'o folículo'}</text>
      </g>
      {/* grade de 100 fios */}
      <g transform="translate(40 430)">
        <text x={0} y={-8} className="jd-texto-suave">100 fios num dia qualquer:</text>
        {Array.from({ length: 100 }, (_, i) => (
          <rect key={i} x={i * 5.6} y={4} width={3} height={22} rx={1.5} fill={descansando.has(i) ? C.ouro : C.fioMedio} />
        ))}
        <text x={560} y={-8} textAnchor="end" className="jd-texto-suave"><tspan fill={C.fioMedio} fontWeight={700}>■</tspan> crescendo   <tspan fill={C.ouro} fontWeight={700}>■</tspan> em repouso</text>
      </g>
    </Palco>
  )
}

/* ------------------------------------------------------------------ 3. Anatomia (corte transversal) */
const CAMADAS = [
  { id: 'mea', nome: '18-MEA', texto: 'Película de gordura presa à cutícula: deixa o fio escorregadio e faz a água escorrer.' },
  { id: 'cuticula', nome: 'Cutícula', texto: '5 a 10 camadas de células achatadas, sobrepostas como telhas. É a capa protetora.' },
  { id: 'cortex', nome: 'Córtex', texto: 'Feixes de queratina que dão força e elasticidade. Aqui fica a melanina, a cor do fio.' },
  { id: 'medula', nome: 'Medula', texto: 'Canal central de células soltas. Comum em fios grossos, pode faltar nos finos.' },
] as const

export function DiagramaAnatomia() {
  const { atual, escolher } = useCiclo([...CAMADAS], 3600)
  const { sempre, reduzido } = useMov()
  const fibras = useMemo(() => {
    const pts: { x: number; y: number; mel: boolean }[] = []
    for (let row = -12; row <= 12; row++) for (let col = -12; col <= 12; col++) {
      const x = col * 10 + (row % 2 ? 5 : 0), y = row * 8.7
      const d = Math.hypot(x, y)
      if (d < 112 && d > 26) pts.push({ x, y, mel: (row * 7 + col * 13) % 9 === 0 })
    }
    return pts
  }, [])
  const ativa = (id: string) => (atual.id === id ? 1 : 0.32)
  return (
    <Palco titulo="O fio por dentro (corte)" viewBox="0 0 640 380" rotulo={`Corte transversal do fio com cutícula, córtex, medula e a película 18-MEA. Em destaque: ${atual.nome}. ${atual.texto}`}
      controles={<Abas rotulo="Camadas do fio" opcoes={CAMADAS.map((c) => ({ id: c.id, nome: c.nome }))} valor={atual.id} onTrocar={(id) => escolher(CAMADAS.findIndex((c) => c.id === id))} />}
      legenda={<><b>{atual.nome}.</b> {atual.texto}</>}>
      <g transform="translate(220 190)">
        {/* 18-MEA */}
        <motion.circle r={152} fill="none" stroke={C.ouro} strokeWidth={3} strokeDasharray="3 5" animate={{ opacity: ativa('mea'), rotate: reduzido ? 0 : 360 }} transition={{ opacity: { duration: 0.4 }, rotate: sempre(40, 0, { ease: 'linear' }) }} />
        {/* cutícula: escamas sobrepostas */}
        <motion.g animate={{ opacity: ativa('cuticula') }}>
          {[0, 1, 2].map((anel) => Array.from({ length: 22 }, (_, i) => {
            const r = 146 - anel * 9, a0 = (i / 22) * Math.PI * 2 + anel * 0.12, a1 = a0 + (Math.PI * 2) / 22 + 0.09
            return <path key={`${anel}-${i}`} d={`M${Math.cos(a0) * r} ${Math.sin(a0) * r} A${r} ${r} 0 0 1 ${Math.cos(a1) * r} ${Math.sin(a1) * r}`} stroke={anel === 0 ? '#C9A77F' : '#B89470'} strokeWidth={8} fill="none" strokeLinecap="round" />
          }))}
        </motion.g>
        {/* córtex */}
        <circle r={122} fill="#8F6E50" />
        <motion.g animate={{ opacity: atual.id === 'cortex' ? 1 : 0.55 }}>
          {fibras.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4.4} fill="#A88563" stroke="#7D5E43" strokeWidth={0.8} />)}
          {fibras.filter((p) => p.mel).map((p, i) => <ellipse key={i} cx={p.x + 3} cy={p.y - 2} rx={2.6} ry={1.6} fill="#3B2A1D" />)}
        </motion.g>
        {/* medula */}
        <motion.path d="M-18 -6 C-14 -22 10 -24 18 -10 C26 4 12 22 -2 20 C-16 18 -24 8 -18 -6Z" fill="#D8C2A4" stroke="#B9A07F" animate={{ opacity: ativa('medula') + 0.2 }} />
        {/* gotas escorrendo pela película */}
        {atual.id === 'mea' && [0, 1].map((i) => (
          <motion.circle key={i} r={7} fill={C.agua} opacity={0.85} initial={{ cx: -40 + i * 80, cy: -168 }} animate={reduzido ? { cx: -40 + i * 80, cy: -162 } : { cx: [-40 + i * 80, -100 + i * 200, -150 + i * 300], cy: [-168, -130, -40] }} transition={sempre(2.6, i * 1.2, { ease: 'easeIn' })} />
        ))}
      </g>
      <Rotulo x={420} y={50} para={[328, 84]} texto="18-MEA (película)" forte={atual.id === 'mea'} />
      <Rotulo x={420} y={110} para={[350, 148]} texto="Cutícula" forte={atual.id === 'cuticula'} />
      <Rotulo x={420} y={200} para={[300, 200]} texto="Córtex com melanina" forte={atual.id === 'cortex'} />
      <Rotulo x={420} y={290} para={[232, 200]} texto="Medula" forte={atual.id === 'medula'} />
    </Palco>
  )
}

/* ------------------------------------------------------------------ 4. Formato */
function caminhoFio(tipo: number, cx: number, base: number) {
  const pts: string[] = []
  if (tipo === 3) {
    for (let t = 0; t <= 26; t += 0.25) pts.push(`${(cx + 15 * Math.sin(t)).toFixed(1)} ${(base - 5.6 * t - 13 * Math.cos(t) + 13).toFixed(1)}`)
  } else {
    const amp = [0, 9, 20][tipo], per = [1, 70, 38][tipo]
    for (let y = 0; y <= 150; y += 3) pts.push(`${(cx + amp * Math.sin((y / per) * Math.PI * 2)).toFixed(1)} ${(base - y).toFixed(1)}`)
  }
  return 'M' + pts.join(' L')
}
const TIPOS = [
  { nome: 'Liso', corte: [1, 1] },
  { nome: 'Ondulado', corte: [1, 0.82] },
  { nome: 'Cacheado', corte: [1, 0.68] },
  { nome: 'Crespo', corte: [1, 0.52] },
]
export function DiagramaFormato() {
  const { sempre, reduzido } = useMov()
  const foliculo = (i: number, cx: number) => {
    const curva = [0, 8, 18, 30][i]
    return `M${cx - 9} 206 C${cx - 9 + curva} 250 ${cx - 9 - curva} 280 ${cx - 6 + curva * 1.2} 312 L${cx + 10 + curva * 1.2} 312 C${cx + 9 - curva} 280 ${cx + 9 + curva} 250 ${cx + 9} 206 Z`
  }
  return (
    <Palco titulo="A curva vem da raiz" viewBox="0 0 640 420" rotulo="Quatro folículos: reto, levemente curvo, curvo e em gancho, produzindo fios liso, ondulado, cacheado e crespo. Abaixo, o corte de cada fio vai de redondo a achatado."
      legenda={<>Folículo reto dá fio liso; quanto mais curvo e assimétrico, mais cacheado. No crespo, cada curva (pontos dourados) concentra tensão ao pentear.</>}>
      <rect x={20} y={200} width={600} height={130} rx={14} fill={C.derme} />
      <path d="M20 200 Q120 192 220 200 T420 200 T620 200 V222 H20Z" fill={C.epiderme} />
      {TIPOS.map((t, i) => {
        const cx = 95 + i * 150
        return (
          <g key={t.nome}>
            <path d={foliculo(i, cx)} fill={C.foliculo} stroke="#D7A48F" />
            <ellipse cx={cx + [0, 8, 18, 30][i] * 1.2 + 2} cy={314} rx={15} ry={12} fill={C.bulbo} />
            <motion.path d={caminhoFio(i, cx, 204)} fill="none" stroke={C.fio} strokeWidth={4.5} strokeLinecap="round"
              initial={{ pathLength: reduzido ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: i * 0.35, ease: 'easeOut' }} />
            {i === 3 && [0, 1, 2, 3, 4].map((k) => (
              <motion.circle key={k} cx={cx + (k % 2 ? 15 : -15)} cy={196 - 14 - k * 27} r={5} fill={C.ouro}
                animate={reduzido ? { opacity: 1 } : { opacity: [0, 1, 0], scale: [0.6, 1.2, 0.6] }} transition={sempre(1.8, 2.6 + k * 0.25)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            ))}
            {/* corte do fio */}
            <ellipse cx={cx} cy={366} rx={16} ry={16 * t.corte[1]} fill="#8F6E50" stroke={C.ouro} strokeWidth={3} />
            <text x={cx} y={404} textAnchor="middle" className="jd-texto-forte">{t.nome}</text>
          </g>
        )
      })}
      <text x={20} y={358} className="jd-texto-suave" transform="rotate(-90 20 358)">corte</text>
    </Palco>
  )
}

/* ------------------------------------------------------------------ 5. Desgaste raiz → ponta */
export function DiagramaDesgaste() {
  const { reduzido } = useMov()
  const [rodada, setRodada] = useState(0)
  const N = 26
  const x0 = 40, x1 = 600, passo = (x1 - x0) / N
  return (
    <Palco titulo="Da raiz às pontas: o desgaste se acumula" viewBox="0 0 680 260" rotulo="Fio longo: perto da raiz a cutícula está lisa; no meio as escamas levantam; nas pontas elas somem e o fio se abre em ponta dupla."
      controles={<div className="jd-abas"><button onClick={() => setRodada((r) => r + 1)}>Ver de novo</button></div>}
      legenda={<>A ponta de um cabelo longo tem <b>anos</b> de lavagem, sol, escova e química. Ponta dupla não fecha: só o corte resolve de vez.</>}>
      <g key={rodada}>
        <rect x={x0 - 24} y={104} width={20} height={40} rx={10} fill={C.bulbo} />
        <rect x={x0} y={106} width={x1 - x0} height={36} fill="#8F6E50" />
        {Array.from({ length: N }, (_, i) => {
          const p = i / (N - 1)
          const angulo = p < 0.3 ? 0 : -Math.min(34, (p - 0.3) * 70)
          const some = p > 0.88
          return [0, 1].map((linha) => (
            <g key={`${i}-${linha}`} transform={`translate(${x0 + i * passo} ${linha ? 124 : 106})`}>
              <motion.path d={`M0 0 Q${passo * 0.55} -5 ${passo + 6} -1 L${passo + 6} 9 L0 9 Z`}
                fill={linha ? '#B89470' : '#C9A77F'} stroke="#7D5E43" strokeWidth={0.7}
                style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
                initial={{ rotate: 0, opacity: 1 }}
                animate={{ rotate: linha ? angulo * 0.4 : angulo, opacity: some && !linha ? 0 : 1 }}
                transition={{ duration: reduzido ? 0 : 1.2, delay: reduzido ? 0 : 0.4 + i * 0.12 }} />
            </g>
          ))
        })}
        {/* ponta dupla */}
        {[-1, 1].map((s) => (
          <g key={s} transform={`translate(${x1 - 4} ${124 + s * 8})`}>
            <motion.rect x={0} y={-8} width={60} height={16} rx={8} fill="#8F6E50"
              style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }} initial={{ rotate: 0 }} animate={{ rotate: s * 14 }}
              transition={{ duration: reduzido ? 0 : 1, delay: reduzido ? 0 : 3.6 }} />
          </g>
        ))}
      </g>
      <line x1={x0} x2={x1 + 40} y1={196} y2={196} stroke={C.ouroClaro} strokeWidth={3} strokeLinecap="round" />
      {[[x0, 'Raiz · semanas'], [(x0 + x1) / 2, 'Comprimento · meses'], [x1 + 30, 'Pontas · anos']].map(([x, t]) => (
        <g key={t as string}><circle cx={x as number} cy={196} r={5} fill={C.ouro} /><text x={x as number} y={222} textAnchor="middle" className="jd-texto-suave">{t}</text></g>
      ))}
      <text x={x0 + 20} y={86} className="jd-texto-suave">cutícula fechada</text>
      <text x={(x0 + x1) / 2 + 30} y={78} className="jd-texto-suave">escamas levantando</text>
      <text x={x1 - 70} y={70} className="jd-texto-suave">cutícula perdida</text>
    </Palco>
  )
}

/* ------------------------------------------------------------------ 6. Tratamentos */
const TRATS = [
  { id: 'H', nome: 'Hidratação', texto: 'Água e umectantes entram; o condicionador (carga +) gruda na superfície danificada (carga −) e reduz o atrito.', duracao: [100, 70, 45, 25, 10] },
  { id: 'N', nome: 'Nutrição', texto: 'Óleo de coco (molécula pequena) penetra no fio. Óleo mineral fica na superfície, lubrificando por fora.', duracao: [100, 80, 60, 40, 22] },
  { id: 'R', nome: 'Reconstrução', texto: 'Peptídeos pequenos de queratina entram no córtex; os grandes formam uma película. Em excesso, o fio fica rígido.', duracao: [100, 82, 64, 46, 30] },
  { id: 'pH', nome: 'pH ácido', texto: 'Produtos com pH até cerca de 5,5 ajudam a cutícula a assentar: o pente desliza com menos atrito.', duracao: [100, 70, 45, 25, 10] },
] as const
export function DiagramaTratamentos() {
  const [t, setT] = useState<(typeof TRATS)[number]['id']>('H')
  const { sempre, reduzido } = useMov()
  const atual = TRATS.find((x) => x.id === t)!
  const N = 16, x0 = 60, passo = 32
  const assenta = t === 'pH' || t === 'H'
  const gotas = Array.from({ length: 7 }, (_, i) => i)
  return (
    <Palco titulo="O que cada tratamento faz no fio" viewBox="0 0 640 400" rotulo={`${atual.nome}: ${atual.texto}`}
      controles={<Abas rotulo="Tratamentos" opcoes={TRATS.map((x) => ({ id: x.id, nome: x.nome }))} valor={t} onTrocar={setT} />}
      legenda={<><b>{atual.nome}.</b> {atual.texto}</>}>
      {/* fio danificado ampliado */}
      <rect x={x0} y={170} width={N * passo} height={80} rx={8} fill="#8F6E50" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={x0 + 8} x2={x0 + N * passo - 8} y1={186 + i * 7} y2={186 + i * 7} stroke="#7D5E43" strokeWidth={1.2} opacity={0.6} />)}
      {Array.from({ length: N }, (_, i) => (
        <g key={i} transform={`translate(${x0 + i * passo} 162)`}>
          <motion.path d={`M0 0 Q${passo * 0.5} -6 ${passo + 6} -1 L${passo + 6} 10 L0 10 Z`} fill="#C9A77F" stroke="#7D5E43" strokeWidth={0.8}
            style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
            animate={{ rotate: assenta ? -3 : -(14 + (i % 3) * 7) }} transition={{ duration: 1.4, delay: i * 0.05 }} />
        </g>
      ))}
      {t === 'H' && <>
        {gotas.map((i) => (
          <motion.path key={i} d="M0 -9 C5 -2 6 2 0 6 C-6 2 -5 -2 0 -9Z" fill={C.agua}
            initial={{ x: x0 + 40 + i * 70, y: 40, opacity: 0 }} animate={reduzido ? { y: 150, opacity: 1 } : { y: [40, 168, 200], opacity: [0, 1, 0] }} transition={sempre(2.2, i * 0.3, { ease: 'easeIn' })} />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <text x={x0 + 30 + i * 62} y={196} textAnchor="middle" fill={C.branco} fontSize={14} fontWeight={700}>−</text>
            <motion.g initial={{ x: x0 + 30 + i * 62, y: 70, opacity: 0 }} animate={{ y: 150, opacity: 1 }} transition={{ duration: reduzido ? 0 : 1.4, delay: reduzido ? 0 : 0.8 + i * 0.12 }}>
              <circle r={9} fill={C.ouro} /><text y={5} textAnchor="middle" fill={C.tinta} fontSize={14} fontWeight={700}>+</text>
            </motion.g>
          </g>
        ))}
      </>}
      {t === 'N' && <>
        {gotas.map((i) => {
          const coco = i % 2 === 0
          return (
            <motion.ellipse key={i} rx={coco ? 7 : 11} ry={coco ? 6 : 8} fill={coco ? C.sebo : '#CFC6B8'} stroke={coco ? '#C9A44C' : '#AFA597'}
              initial={{ cx: x0 + 40 + i * 70, cy: 40, opacity: 0 }}
              animate={reduzido ? { cy: coco ? 210 : 152, opacity: 1 } : { cy: coco ? [40, 160, 215] : [40, 150, 152], opacity: [0, 1, coco ? 0.2 : 1] }}
              transition={sempre(2.8, i * 0.35, { ease: 'easeIn', repeatDelay: 0.6 })} />
          )
        })}
        <g transform="translate(60 290)"><ellipse cx={8} cy={0} rx={7} ry={6} fill={C.sebo} /><text x={22} y={5} className="jd-texto-suave">óleo de coco: penetra</text>
          <ellipse cx={230} cy={0} rx={11} ry={8} fill="#CFC6B8" /><text x={248} y={5} className="jd-texto-suave">óleo mineral: fica por fora</text></g>
      </>}
      {t === 'R' && <>
        {gotas.map((i) => (
          <motion.circle key={i} r={3.5} fill={C.ouro} initial={{ cx: x0 + 30 + i * 70, cy: 40 }}
            animate={reduzido ? { cy: 210 } : { cy: [40, 160, 225], opacity: [0, 1, 0.5] }} transition={sempre(2.6, i * 0.3, { ease: 'easeIn' })} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <motion.g key={i} initial={{ x: x0 + 60 + i * 100, y: 50, opacity: 0 }} animate={{ y: 146, opacity: 1 }} transition={{ duration: reduzido ? 0 : 1.6, delay: reduzido ? 0 : 0.5 + i * 0.2 }}>
            {[0, 1, 2, 3].map((k) => <circle key={k} cx={k * 9} r={5} fill="#E3C890" stroke="#B9944F" />)}
          </motion.g>
        ))}
        <g transform="translate(60 290)"><circle cx={6} r={3.5} fill={C.ouro} /><text x={18} y={5} className="jd-texto-suave">peptídeo pequeno: entra</text>
          {[0, 1, 2].map((k) => <circle key={k} cx={240 + k * 9} r={5} fill="#E3C890" stroke="#B9944F" />)}<text x={272} y={5} className="jd-texto-suave">grande: película por fora</text></g>
      </>}
      {t === 'pH' && (
        <motion.g initial={{ x: -40 }} animate={reduzido ? { x: 200 } : { x: [-40, 470] }} transition={sempre(3.2, 0.6, { ease: 'easeInOut', repeatDelay: 0.8 })}>
          <rect x={60} y={86} width={60} height={22} rx={6} fill={C.tinta} />
          {Array.from({ length: 7 }, (_, k) => <rect key={k} x={63 + k * 8} y={106} width={4} height={50} rx={2} fill={C.tinta} />)}
        </motion.g>
      )}
      {/* efeito ao longo das lavagens */}
      <g transform="translate(60 345)">
        <text x={0} y={0} className="jd-texto-suave">Efeito depois de cada lavagem</text>
        {atual.duracao.map((v, i) => (
          <g key={i} transform={`translate(${250 + i * 56} -16)`}>
            <rect width={44} height={18} rx={9} fill={C.ouroClaro} />
            <motion.rect height={18} rx={9} fill={C.ouro} animate={{ width: (44 * v) / 100 }} transition={{ duration: 0.6, delay: i * 0.08 }} />
            <text x={22} y={34} textAnchor="middle" className="jd-texto-suave">{i + 1}ª</text>
          </g>
        ))}
      </g>
    </Palco>
  )
}

/* ------------------------------------------------------------------ 7. Química (ligações da queratina) */
const ACOES = [
  { id: 'agua', nome: 'Água e escova', texto: 'A água desfaz as pontes de hidrogênio: o fio molhado aceita a forma da escova. Secou e molhou de novo, volta ao natural. As pontes dissulfeto ficam intactas.' },
  { id: 'alisamento', nome: 'Alisamento', texto: 'O alisante rompe as pontes dissulfeto (as fortes), o fio é esticado e elas se refazem em outra posição. É permanente naquele comprimento; a raiz nova nasce com a curva original.' },
  { id: 'descoloracao', nome: 'Descoloração', texto: 'Meio alcalino e água oxigenada destroem a melanina, oxidam pontes dissulfeto e arrancam a película 18-MEA: o fio fica mais poroso e frágil.' },
] as const
function cadeia(y: number, amp: number) {
  const p: string[] = []
  for (let x = 40; x <= 600; x += 7) p.push(`${x} ${(y + amp * Math.sin(((x - 40) / 140) * Math.PI * 2)).toFixed(1)}`)
  return 'M' + p.join(' L')
}
export function DiagramaQuimica() {
  const [a, setA] = useState<(typeof ACOES)[number]['id']>('agua')
  return <CenaQuimica key={a} a={a} setA={setA} />
}
function CenaQuimica({ a, setA }: { a: (typeof ACOES)[number]['id']; setA: (v: (typeof ACOES)[number]['id']) => void }) {
  const reduzido = useReducedMotion()
  const [fase, setFase] = useState(reduzido ? 1 : 0)
  useEffect(() => {
    if (reduzido) return
    const t1 = setTimeout(() => setFase(1), 900), t2 = setTimeout(() => setFase(2), 2600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [reduzido])
  const atual = ACOES.find((x) => x.id === a)!
  const amp = a === 'alisamento' ? (fase === 0 ? 26 : 5) : a === 'agua' ? (fase === 1 ? 10 : 26) : 26
  const yA = 130, yB = 230
  const pontes = [110, 250, 390, 530]
  const hidro = [180, 320, 460]
  return (
    <Palco titulo="O que química, água e escova fazem com a queratina" viewBox="0 0 640 360" rotulo={`${atual.nome}: ${atual.texto}`}
      controles={<Abas rotulo="Ações sobre o fio" opcoes={ACOES.map((x) => ({ id: x.id, nome: x.nome }))} valor={a} onTrocar={setA} />}
      legenda={<><b>{atual.nome}.</b> {atual.texto}</>}>
      {/* 18-MEA */}
      <motion.line x1={40} x2={600} y1={64} y2={64} stroke={C.ouro} strokeWidth={4} strokeDasharray="6 6" animate={{ opacity: a === 'descoloracao' && fase > 0 ? 0 : 1 }} transition={{ duration: 1 }} />
      <text x={40} y={50} className="jd-texto-suave">película protetora (18-MEA)</text>
      {/* melanina */}
      {[150, 320, 470].map((x, i) => (
        <motion.ellipse key={x} cx={x} cy={180 + (i % 2) * 6} rx={14} ry={8} fill="#3B2A1D" animate={{ opacity: a === 'descoloracao' && fase > 0 ? 0.08 : 0.9 }} transition={{ duration: 1.4, delay: i * 0.2 }} />
      ))}
      {/* cadeias */}
      {[yA, yB].map((y, k) => (
        <motion.path key={y} fill="none" stroke={C.fioMedio} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round"
          animate={{ d: cadeia(y, k ? -amp : amp) }} transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }} />
      ))}
      {/* pontes de hidrogênio */}
      {hidro.map((x) => (
        <motion.line key={x} x1={x} x2={x} y1={yA + 10} y2={yB - 10} stroke={C.agua} strokeWidth={3} strokeDasharray="4 5"
          animate={{ opacity: a === 'agua' && fase === 1 ? 0 : 1 }} transition={{ duration: 0.6 }} />
      ))}
      {a === 'agua' && fase === 1 && hidro.map((x) => <motion.path key={x} d="M0 -9 C5 -2 6 2 0 6 C-6 2 -5 -2 0 -9Z" fill={C.agua} initial={{ x, y: 160, scale: 0 }} animate={{ scale: 1.3 }} />)}
      {/* pontes dissulfeto */}
      {pontes.map((x, i) => {
        const nova = a === 'alisamento' && fase === 2 ? x + 40 : x
        const rompida = a === 'alisamento' && fase === 1
        const oxidada = a === 'descoloracao' && fase > 0 && i % 2 === 0
        return (
          <g key={x}>
            <motion.line x1={nova} x2={nova} y1={yA + 8} stroke={oxidada ? C.alerta : C.ouro} strokeWidth={7} strokeLinecap="round"
              animate={{ x1: nova, x2: nova, y2: rompida ? yA + 40 : yB - 8, opacity: oxidada ? 0.45 : 1 }} transition={{ duration: 0.8 }} />
            <motion.line x1={nova} x2={nova} y2={yB - 8} stroke={oxidada ? C.alerta : C.ouro} strokeWidth={7} strokeLinecap="round"
              animate={{ x1: nova, x2: nova, y1: rompida ? yB - 40 : yA + 8, opacity: rompida || oxidada ? 0.6 : 0 }} transition={{ duration: 0.8 }} />
            <motion.text x={nova + 10} y={(yA + yB) / 2 + 4} className="jd-texto-suave" animate={{ x: nova + 10 }}>S–S</motion.text>
          </g>
        )
      })}
      <g transform="translate(40 300)">
        <line x1={0} x2={24} y1={0} y2={0} stroke={C.ouro} strokeWidth={7} strokeLinecap="round" /><text x={32} y={5} className="jd-texto-suave">ponte dissulfeto (forte: só química ou calor extremo)</text>
        <line x1={0} x2={24} y1={26} y2={26} stroke={C.agua} strokeWidth={3} strokeDasharray="4 5" /><text x={32} y={31} className="jd-texto-suave">ponte de hidrogênio (fraca: a água desfaz)</text>
      </g>
    </Palco>
  )
}

/* ------------------------------------------------------------------ 8. Calor (interativo) */
export function DiagramaCalor() {
  const [temp, setTemp] = useState(120)
  const [molhado, setMolhado] = useState(false)
  const [protetor, setProtetor] = useState(false)
  const { sempre, reduzido } = useMov()
  const dano = Math.max(0, Math.min(1, (temp - 170) / 60)) * (protetor ? 0.5 : 1)
  const bolhas = molhado && temp >= 150
  const estado = bolhas ? 'Fio molhado + calor forte: a água dentro do fio vira vapor e forma bolhas. O fio fica frágil nesse ponto.'
    : temp >= 200 ? `A partir de ~200 °C a queratina começa a se desorganizar.${protetor ? ' O protetor térmico absorve parte do calor, mas não blinda.' : ''}`
    : temp >= 150 ? 'Calor de escova e chapinha baixa: o fio perde água e a superfície resseca.'
    : 'Calor moderado: seca o fio sem desorganizar a queratina. Mantenha o secador a uns 15 cm, sempre em movimento.'
  const fibras = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ a: i * 2.4, r: 20 + (i * 37) % 80 })), [])
  const alturaTermo = ((temp - 50) / 200) * 220
  return (
    <Palco titulo="Calor: deslize e veja o que acontece" viewBox="0 0 640 340" rotulo={`Temperatura ${temp} graus. ${estado}`}
      controles={
        <div className="jd-calor-controles">
          <label className="jd-deslizar">
            <span><b>{temp} °C</b> {temp >= 200 ? '· chapinha' : temp >= 140 ? '· escova / babyliss' : '· secador'}</span>
            <input type="range" min={50} max={250} step={10} value={temp} onChange={(e) => setTemp(Number(e.target.value))} aria-label="Temperatura" />
          </label>
          <div className="jd-abas">
            <button className={molhado ? 'ativa' : ''} aria-pressed={molhado} onClick={() => setMolhado((v) => !v)}>Fio molhado</button>
            <button className={protetor ? 'ativa' : ''} aria-pressed={protetor} onClick={() => setProtetor((v) => !v)}>Com protetor</button>
          </div>
        </div>
      }
      legenda={estado}>
      {/* termômetro */}
      <g transform="translate(70 40)">
        <rect x={0} y={0} width={26} height={240} rx={13} fill={C.ouroClaro} />
        <motion.rect x={4} width={18} rx={9} fill={temp >= 200 ? C.alerta : C.ouro} animate={{ y: 236 - alturaTermo, height: alturaTermo }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
        <circle cx={13} cy={252} r={20} fill={temp >= 200 ? C.alerta : C.ouro} />
        {[50, 100, 150, 200, 250].map((v) => <text key={v} x={34} y={240 - ((v - 50) / 200) * 220 + 4} className="jd-texto-suave">{v}°</text>)}
      </g>
      {/* corte do fio */}
      <g transform="translate(380 170)">
        {protetor && <motion.circle r={128} fill="none" stroke={C.ouro} strokeWidth={8} opacity={0.5} initial={{ scale: 0.9 }} animate={{ scale: 1 }} />}
        <circle r={118} fill="#C9A77F" />
        <motion.circle r={106} animate={{ fill: dano > 0.5 ? '#6E5038' : '#8F6E50' }} />
        {fibras.map((f, i) => {
          const tremor = dano * 9
          const x = Math.cos(f.a) * f.r, y = Math.sin(f.a) * f.r
          return (
            <motion.circle key={i} r={6} fill="#A88563" stroke="#7D5E43"
              animate={reduzido || !tremor ? { cx: x, cy: y } : { cx: [x, x + tremor * Math.sin(i), x], cy: [y, y + tremor * Math.cos(i), y] }}
              transition={reduzido || !tremor ? { duration: 0.3 } : sempre(0.9 + (i % 5) * 0.1)} />
          )
        })}
        {bolhas && Array.from({ length: 7 }, (_, i) => (
          <motion.circle key={i} cx={Math.cos(i * 1.7) * 55} cy={Math.sin(i * 1.7) * 55} fill={C.branco} stroke={C.agua} strokeWidth={2}
            initial={{ r: 0 }} animate={reduzido ? { r: 10 } : { r: [2, 9 + (i % 3) * 4, 2 + (i % 3) * 3] }} transition={sempre(1.6, i * 0.2)} />
        ))}
        {/* vapor saindo */}
        {temp > 90 && [0, 1, 2].map((i) => (
          <motion.path key={i} d="M0 0 C-8 -14 8 -24 0 -38" fill="none" stroke={C.suave} strokeWidth={2.5} strokeLinecap="round" opacity={0.5}
            initial={{ x: -40 + i * 40, y: -126 }} animate={reduzido ? { opacity: 0.4 } : { y: [-126, -160], opacity: [0, molhado ? 0.8 : 0.45, 0] }} transition={sempre(1.8, i * 0.5)} />
        ))}
      </g>
    </Palco>
  )
}

/* ------------------------------------------------------------------ 9. Quebra x queda */
export function DiagramaQuebraQueda() {
  const { sempre } = useMov()
  return (
    <Palco titulo="Quebra ou queda? Olhe a ponta do fio" viewBox="0 0 640 320" rotulo="À esquerda, quebra: o fio parte no meio do comprimento e não tem bulbo. À direita, queda: o fio sai inteiro, com a raiz esbranquiçada."
      legenda={<>Quebra costuma melhorar com cuidado (menos atrito, calor e química). Queda acima do normal por semanas, falhas, dor ou coceira: procure um dermatologista.</>}>
      {[0, 1].map((lado) => {
        const cx = lado ? 470 : 170
        return (
          <g key={lado}>
            <rect x={cx - 130} y={20} width={260} height={250} rx={20} fill={lado ? C.ouroClaro : '#F3EEE5'} />
            <text x={cx} y={56} textAnchor="middle" className="jd-texto-forte">{lado ? 'Queda' : 'Quebra'}</text>
            <text x={cx} y={78} textAnchor="middle" className="jd-texto-suave">{lado ? 'sai inteiro, com raiz' : 'parte no comprimento'}</text>
            {lado === 0 ? (
              <>
                <path d={`M${cx - 6} 250 L${cx - 6} 186 L${cx - 2} 180 L${cx + 3} 186 L${cx + 6} 182 L${cx + 6} 250 Z`} fill={C.fio} />
                <motion.g animate={{ y: [0, -14, -14], rotate: [0, -10, -10], opacity: [1, 1, 0] }} transition={sempre(2.6, 0.4, { times: [0, 0.6, 1], repeatDelay: 0.6 })} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                  <path d={`M${cx - 6} 118 L${cx - 6} 174 L${cx - 1} 168 L${cx + 2} 174 L${cx + 6} 170 L${cx + 6} 118 Z`} fill={C.fio} />
                </motion.g>
              </>
            ) : (
              <motion.g animate={{ y: [0, -18, -18], opacity: [1, 1, 0] }} transition={sempre(2.6, 0.4, { times: [0, 0.6, 1], repeatDelay: 0.6 })}>
                <rect x={cx - 5} y={118} width={10} height={122} rx={5} fill={C.fio} />
                <ellipse cx={cx} cy={244} rx={10} ry={13} fill="#F4EDE2" stroke="#D9CBB4" />
              </motion.g>
            )}
            <rect x={cx - 110} y={236} width={220} height={8} rx={4} fill={lado ? C.epiderme : 'transparent'} opacity={lado ? 0.7 : 0} />
          </g>
        )
      })}
    </Palco>
  )
}
