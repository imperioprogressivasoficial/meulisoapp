/**
 * Teste da mecha: a cliente faz em casa, guiada passo a passo (separar a mecha, toque, água,
 * elasticidade com o fio molhado, pontas e foto). O resultado diz o estado do fio e a etapa que
 * mais pesa, e ajusta o cronograma com um toque. Fica salvo no histórico (mesma tabela dos antigos
 * diagnósticos) para comparar a cada 4 semanas.
 * É um teste caseiro: mostra sinais do fio, não é análise de laboratório nem avaliação profissional.
 */
import { useEffect, useState } from 'react'
import { ArrowRight, Check, Clock3, Droplets, Hand, RefreshCw, Scissors, SunMedium, Timer } from 'lucide-react'
import type { Cliente, Diagnostico as Diag } from '../../types'
import { Botao, Cabecalho, Cartao, Etiqueta, Progresso, TituloSecao } from '../../ds/componentes'
import { EntradaFoto, FotoSalva, VideoLoop, toast } from '../../ds/extras'
import { FOTOS } from '../../data/fotos'
import { salvarDiagnostico } from '../../data/acoes'
import { ETAPA, ROTULO_ESTADO, salvarPerfil, useCronograma } from '../../data/cronograma'
import { temQuimica } from '../../data/perfilCabelo'
import { DANOS, lerMecha, ultimoTesteMecha, type RespMecha as Resp } from '../../data/testeMecha'
import { navegar, voltar } from '../../lib/rotas'
import { formatarData, hojeISO, uid } from '../../lib/regras'
import { Escolha, Pergunta } from './PerguntasCabelo'
import './teste-mecha.css'


interface Passo {
  id: keyof Resp
  titulo: string
  instrucao: string[]
  icone: typeof Hand
  opcoes: { id: string; rotulo: string; detalhe: string }[]
  cronometro?: number
}

const PASSOS: Passo[] = [
  {
    id: 'toque', icone: Hand, titulo: 'Sinta a mecha',
    instrucao: ['Com a mecha seca, deslize dois dedos da ponta até a raiz, devagar.', 'Preste atenção no caminho: escorrega ou agarra?'],
    opcoes: [
      { id: 'liso', rotulo: 'Lisinha', detalhe: 'Os dedos escorregam fácil' },
      { id: 'medio', rotulo: 'Um pouco áspera', detalhe: 'Agarra em alguns pontos' },
      { id: 'aspero', rotulo: 'Bem áspera', detalhe: 'Parece ter “degraus” no caminho' },
    ],
  },
  {
    id: 'agua', icone: Droplets, titulo: 'Borrife água', cronometro: 30,
    instrucao: ['Ainda com a mecha seca, borrife água nela.', 'Olhe por 30 segundos o que a água faz.'],
    opcoes: [
      { id: 'baixa', rotulo: 'Fica em gotinhas', detalhe: 'A água fica por cima do fio' },
      { id: 'media', rotulo: 'Molha aos poucos', detalhe: 'Entra devagar' },
      { id: 'alta', rotulo: 'Some na hora', detalhe: 'O fio encharca rápido' },
    ],
  },
  {
    id: 'elastico', icone: RefreshCw, titulo: 'Estique um fio molhado',
    instrucao: ['Molhe bem a mecha e solte um fio só.', 'Segure as pontas com as duas mãos e estique devagar, sem dar tranco.'],
    opcoes: [
      { id: 'volta', rotulo: 'Estica um pouco e volta', detalhe: 'Como um elástico firme' },
      { id: 'chiclete', rotulo: 'Estica muito e não volta', detalhe: 'Parece chiclete, fica mole' },
      { id: 'quebra', rotulo: 'Quebra logo', detalhe: 'Quase não estica' },
    ],
  },
  {
    id: 'pontas', icone: SunMedium, titulo: 'Olhe as pontas',
    instrucao: ['Leve a mecha para perto da luz, de preferência da janela.', 'Olhe bem as pontas dos fios.'],
    opcoes: [
      { id: 'inteiras', rotulo: 'Inteiras', detalhe: 'Fios terminam fechados' },
      { id: 'algumas', rotulo: 'Algumas abertas', detalhe: 'Uma ou outra ponta dupla' },
      { id: 'muitas', rotulo: 'Muitas abertas', detalhe: 'Pontas duplas ou esbranquiçadas' },
    ],
  },
]

const ROTULO_PASSOS = ['Separar', 'Toque', 'Água', 'Elasticidade', 'Pontas', 'Foto']
export function Diagnostico({ cliente }: { cliente: Cliente }) {
  const [passo, setPasso] = useState(-1) // -1 = abertura; 0 = separar; 1..4 = PASSOS; 5 = foto
  const [resp, setResp] = useState<Resp>({})
  const [foto, setFoto] = useState<string>()
  const [resultado, setResultado] = useState<{ d: Diag; anterior?: Diag }>()

  const finalizar = () => {
    const l = lerMecha(resp)
    const d: Diag = {
      id: uid(), data: hojeISO(), respostas: { tipo: 'mecha', ...resp } as Record<string, string>, fotoId: foto, origem: 'mecha',
      estado: l.estado, fio: ROTULO_ESTADO[l.estado].titulo, porosidade: l.porosidade, danos: DANOS[l.estado], foco: l.foco,
      rotina: [], observacoes: l.observacoes,
    }
    const anterior = ultimoTesteMecha(cliente) // antes de salvar: senão compara o teste com ele mesmo
    salvarDiagnostico(cliente.id, d)
    setResultado({ d, anterior })
    window.scrollTo({ top: 0 })
  }

  const sair = () => voltar('/cuidados')
  const voltarPasso = () => (resultado ? sair() : passo === -1 ? sair() : setPasso(passo - 1))

  if (resultado) return <Resultado cliente={cliente} d={resultado.d} anterior={resultado.anterior} onRefazer={() => { setResultado(undefined); setResp({}); setFoto(undefined); setPasso(-1) }} />

  return (
    <>
      <Cabecalho titulo="Teste da mecha" onVoltar={voltarPasso} />
      <div className="tela mecha">
        {passo >= 0 && <Progresso valor={(passo + 1) / ROTULO_PASSOS.length} fina rotulo={`Passo ${passo + 1} de ${ROTULO_PASSOS.length}: ${ROTULO_PASSOS[passo]}`} />}

        {passo === -1 && <Abertura cliente={cliente} onComecar={() => setPasso(0)} />}

        {passo === 0 && (
          <>
            <Pergunta titulo="Separe uma mecha" texto="Pegue uma mecha fina da nuca, por baixo do cabelo. É a parte que mais sofre e a que menos aparece." />
            <ol className="mecha-instrucao">
              <li>Prenda o resto do cabelo para cima.</li>
              <li>Separe uma mecha da espessura de um lápis.</li>
              <li>Penteie a mecha devagar, das pontas para a raiz.</li>
            </ol>
            <div className="ob-rodape"><Botao icone={ArrowRight} onClick={() => setPasso(1)}>Já separei</Botao></div>
          </>
        )}

        {passo >= 1 && passo <= PASSOS.length && (() => {
          const p = PASSOS[passo - 1]
          return (
            <>
              {p.id === 'elastico'
                ? <div className="mecha-video"><VideoLoop nome="teste-elastico" rotulo="Dedos esticando devagar um fio de cabelo molhado" prioridade /></div>
                : <span className="mecha-icone" aria-hidden><p.icone size={28} strokeWidth={1.6} /></span>}
              <Pergunta titulo={p.titulo} />
              <ol className="mecha-instrucao">{p.instrucao.map((t) => <li key={t}>{t}</li>)}</ol>
              {p.cronometro && <Cronometro segundos={p.cronometro} />}
              <h2 className="mecha-pergunta">O que aconteceu?</h2>
              <div className="ob-lista" role="radiogroup" aria-label={p.titulo}>
                {p.opcoes.map((o) => (
                  <Escolha key={o.id} rotulo={o.rotulo} detalhe={o.detalhe} selecionada={resp[p.id] === o.id}
                    onClick={() => { setResp({ ...resp, [p.id]: o.id }); setTimeout(() => setPasso(passo + 1), 200) }} />
                ))}
              </div>
            </>
          )
        })()}

        {passo === PASSOS.length + 1 && (
          <>
            <Pergunta titulo="Foto da mecha" texto="Opcional. Fica guardada só para você comparar no próximo teste." />
            {foto ? <FotoSalva id={foto} className="foto-larga" /> : <EntradaFoto onFoto={setFoto} />}
            <div className="ob-rodape"><Botao icone={Check} onClick={finalizar}>{foto ? 'Ver o resultado' : 'Pular e ver o resultado'}</Botao></div>
          </>
        )}
      </div>
    </>
  )
}

function Abertura({ cliente, onComecar }: { cliente: Cliente; onComecar: () => void }) {
  const historico = cliente.diagnosticos.filter((d) => d.origem === 'mecha').slice(0, 4)
  return (
    <>
      <div className="mecha-capa"><VideoLoop nome="teste-agua" rotulo={FOTOS.mechaTeste.alt} prioridade /></div>
      <div className="mecha-topo">
        <span className="mecha-topo__tempo"><Clock3 size={16} aria-hidden /> 5 minutos</span>
        <h1>Teste da mecha</h1>
        <p>Você mesma faz, em casa, e a sua mecha mostra o que o fio está pedindo. O resultado ajusta o seu cronograma.</p>
      </div>
      <Cartao tom="creme">
        <TituloSecao>Separe antes</TituloSecao>
        <ul className="mecha-lista">
          <li><Droplets size={18} aria-hidden /> Borrifador ou um copo com água</li>
          <li><Scissors size={18} aria-hidden /> Pente fino e um prendedor</li>
          <li><SunMedium size={18} aria-hidden /> Um lugar com boa luz, perto da janela</li>
        </ul>
        <p className="fraco">Faça com o cabelo lavado e seco, sem creme, óleo ou finalizador.</p>
      </Cartao>
      <Botao icone={ArrowRight} onClick={onComecar}>Começar o teste</Botao>
      <p className="suave mecha-roteiro">{ROTULO_PASSOS.length} passos: {ROTULO_PASSOS.join(' · ')}</p>
      {historico.length > 0 && (
        <Cartao>
          <TituloSecao>Seus testes</TituloSecao>
          {historico.map((d) => (
            <div key={d.id} className="linha">
              <span>{formatarData(d.data, { day: '2-digit', month: 'short' })}</span>
              <span className="mecha-hist"><Etiqueta tom={d.estado === 'saudavel' ? 'sucesso' : d.estado === 'danificado' ? 'erro' : 'aviso'}>{d.fio}</Etiqueta> <Etiqueta tom="ouro">{ETAPA[d.foco]?.nome}</Etiqueta></span>
            </div>
          ))}
        </Cartao>
      )}
    </>
  )
}

function Cronometro({ segundos }: { segundos: number }) {
  const [resta, setResta] = useState<number>()
  useEffect(() => {
    if (!resta) return
    const t = setTimeout(() => setResta(resta - 1), 1000)
    return () => clearTimeout(t)
  }, [resta])
  if (resta === undefined) return <Botao variante="contorno" icone={Timer} onClick={() => setResta(segundos)}>Contar {segundos} segundos</Botao>
  return (
    <div className="mecha-cronometro" role="timer" aria-live="polite">
      {resta > 0 ? <><strong>{resta}</strong><span>segundos</span></> : <><Check size={20} aria-hidden /><span>Pronto, pode responder</span></>}
    </div>
  )
}

function Resultado({ cliente, d, anterior, onRefazer }: { cliente: Cliente; d: Diag; anterior?: Diag; onRefazer: () => void }) {
  const { perfil } = useCronograma(cliente.id)
  const e = ETAPA[d.foco]
  const estado = d.estado ?? 'ressecado'
  const [ajustado, setAjustado] = useState(perfil?.estado === estado)
  const ajustar = () => {
    if (!perfil) return navegar('/cuidados')
    salvarPerfil(cliente.id, { ...perfil, estado })
    setAjustado(true)
    toast(`Cronograma ajustado para fio ${ROTULO_ESTADO[estado].titulo.toLowerCase()}.`)
  }
  const nivel = { saudavel: 0.85, ressecado: 0.5, danificado: 0.2 }[estado]
  return (
    <>
      <Cabecalho titulo="Teste da mecha" onVoltar={() => voltar('/cuidados')} />
      <div className="tela mecha">
        <div className="mecha-topo">
          <span className="mecha-topo__tempo"><Check size={16} aria-hidden /> Teste feito em {formatarData(d.data)}</span>
          <h1>Seu fio está {ROTULO_ESTADO[estado].titulo.toLowerCase()}</h1>
          <p>Foco em <strong>{e.nome.toLowerCase()}</strong> nas próximas semanas.</p>
        </div>
        {d.fotoId && <FotoSalva id={d.fotoId} className="foto-larga" />}
        <Cartao>
          <span className="suave">Saúde da mecha</span>
          <Progresso valor={nivel} tom={nivel < 0.35 ? 'erro' : nivel < 0.7 ? 'aviso' : 'sucesso'} />
          <div className="grade-3 mecha-numeros">
            <div><small className="suave">Estado</small><strong>{d.fio}</strong></div>
            <div><small className="suave">Porosidade</small><strong>{d.porosidade}</strong></div>
            <div><small className="suave">Foco</small><strong>{e.nome}</strong></div>
          </div>
        </Cartao>
        {anterior && (
          <Cartao tom="creme" className="mecha-compara">
            <span className="suave">Teste anterior, {formatarData(anterior.data)}</span>
            <strong>{anterior.fio} <ArrowRight size={16} aria-hidden /> {d.fio}</strong>
          </Cartao>
        )}
        <Cartao tom="ouro">
          <TituloSecao>O que a sua mecha mostrou</TituloSecao>
          <ul className="mecha-obs">{d.observacoes.map((o) => <li key={o}><Check size={16} aria-hidden /> {o}</li>)}</ul>
        </Cartao>
        {temQuimica(cliente.onboarding) && (
          <p className="suave">Pensando em progressiva ou outra química? O teste de mecha antes da química é outro: o profissional aplica o próprio produto numa mecha escondida e confere como o fio reage.</p>
        )}
        {ajustado
          ? <Botao onClick={() => navegar('/cuidados')}>Ver meu cronograma</Botao>
          : <Botao onClick={ajustar}>{perfil ? 'Ajustar meu cronograma' : 'Montar meu cronograma'}</Botao>}
        <Botao variante="contorno" onClick={() => navegar(`/cuidados/${d.foco}`)}>Como fazer a {e.nome.toLowerCase()}</Botao>
        <Botao variante="texto" icone={RefreshCw} onClick={onRefazer}>Refazer o teste</Botao>
        <p className="fraco">Refaça a cada 4 semanas para ver a mudança. É um teste caseiro: mostra sinais do fio, não substitui a avaliação de um profissional. Queda forte, coceira ou feridas no couro cabeludo pedem um dermatologista.</p>
      </div>
    </>
  )
}
