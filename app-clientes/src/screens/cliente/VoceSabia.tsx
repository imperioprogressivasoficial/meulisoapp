import { motion } from 'motion/react'
import { BookOpen } from 'lucide-react'
import { Botao } from '../../ds/componentes'
import { fontePorId } from '../../conhecimento/fontes'
import type { RespostasOnboarding } from '../../types'

/**
 * Telas "Você sabia?" no meio do questionário (como os apps de rotina fazem entre as perguntas):
 * ensinam uma coisa que tem a ver com a resposta que ela acabou de dar, sempre com a fonte.
 * Só usa fatos marcados como comprovados na Jornada do fio.
 */
export type IdSaiba = 'saber-formato' | 'saber-dano'

/** "Thibaut et al., 2005" a partir da citação completa. */
function curta(id: string) {
  const f = fontePorId(id)
  if (!f) return id
  const sobrenome = f.citacao.split(/[ ,.]/)[0]
  const ano = /\b(19|20)\d{2}\b/.exec(f.citacao)?.[0] ?? ''
  const varios = /^[^.]*,[^.]*,/.test(f.citacao) || /^[^.]*,\s*[A-Z][a-z]+ [A-Z]{1,3},/.test(f.citacao)
  return `${sobrenome}${varios ? ' et al.' : ''}${ano ? `, ${ano}` : ''}`
}

function conteudo(id: IdSaiba, r: RespostasOnboarding) {
  if (id === 'saber-formato') {
    const curvo = r.tipoCabelo === 'cacheado' || r.tipoCabelo === 'crespo'
    return {
      img: 'formato', titulo: 'Sabia que o formato do fio vem lá da raiz?',
      texto: curvo
        ? 'Pois é: no cabelo cacheado e crespo, o folículo é curvinho, e o fio já sai dele com a curva. Cada curva é um ponto que pede mais carinho na hora de pentear.'
        : 'Pois é: o fio liso sai de um folículo reto, e o ondulado de um levemente curvo. Existe de tudo no caminho, do bem liso ao bem crespo, e nenhum tipo é melhor que o outro.',
      dica: curvo ? 'Dica de amiga: penteie com o fio molhado e com condicionador, das pontas pra raiz.' : 'O que mais desgasta o fio liso é o atrito e o calor do dia a dia, viu?',
      fontes: curvo ? ['thibaut2005', 'camacho2015'] : ['thibaut2005', 'westgate2017'],
    }
  }
  const danificado = r.estado === 'danificado' || r.estado === 'ressecado'
  return {
    img: 'ponta', titulo: 'Sabia que a ponta é a parte mais velhinha do seu cabelo?',
    texto: 'Pensa comigo: a ponta de um cabelo longo pode ter anos de lavagem, sol, escova e química. Esse desgaste vai abrindo a cutícula, por isso as pontas ficam mais secas e frágeis que a raiz.',
    dica: danificado ? 'O atrito é um vilão e tanto: toalha esfregando, pentear seco, elástico apertado. É por isso que o condicionador protege tanto.' : 'Pra continuar assim, o cronograma cuida do comprimento antes de o desgaste aparecer.',
    fontes: danificado ? ['robbins2012', 'gavazzoni2015'] : ['robbins2012', 'camacho2015'],
  }
}

export function VoceSabia({ id, r, avancar }: { id: IdSaiba; r: RespostasOnboarding; avancar: () => void }) {
  const c = conteudo(id, r)
  return (
    <div className="ob-saiba">
      <motion.div className="ob-saiba__imagem" initial={{ scale: 1.06, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
        <img src={`/img/jornada/${c.img}-640.webp`} alt="" />
      </motion.div>
      <motion.span className="ob-saiba__selo" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }}><BookOpen size={14} aria-hidden /> Você sabia?</motion.span>
      <motion.h1 initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.22 }}>{c.titulo}</motion.h1>
      <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>{c.texto}</motion.p>
      <motion.div className="ob-saiba__dica" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>
        <strong>Na prática</strong>
        <span>{c.dica}</span>
      </motion.div>
      <p className="ob-saiba__fonte">Fonte: {c.fontes.map(curta).join('; ')}. Mais na Jornada do fio, dentro do app.</p>
      <div className="ob-rodape"><Botao onClick={avancar}>Continuar</Botao></div>
    </div>
  )
}
