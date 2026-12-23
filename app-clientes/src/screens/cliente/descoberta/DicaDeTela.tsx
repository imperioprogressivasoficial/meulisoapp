import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Check } from 'lucide-react'
import { Botao, Folha } from '../../../ds/componentes'
import { focoFoto, urlLocal, type ChaveFoto } from '../../../data/fotos'
import { dicaJaVista, marcarDicaVista } from '../../../data/descoberta'
import './primeiros-passos.css'

/** Na primeira vez em cada tela, uma folha curta explica para que ela serve (só uma vez por tela). */
const DICAS: Record<string, { foto: ChaveFoto; titulo: string; itens: string[] }> = {
  cuidados: { foto: 'splash', titulo: 'Este é o seu cronograma', itens: ['Hidratação, nutrição e reconstrução, cada uma no dia certo.', 'Toque numa etapa para ver o passo a passo.', 'Marque como feita e o anel do Início avança.'] },
  diario: { foto: 'espelho', titulo: 'Este é o seu diário', itens: ['Dê uma nota de 1 a 5 para frizz, brilho e maciez.', 'Leva um minuto, uma vez por dia.', 'Com alguns dias, o gráfico mostra o que está melhorando.'] },
  evolucao: { foto: 'costas', titulo: 'Aqui fica a sua evolução', itens: ['Uma foto por semana, com a mesma luz e no mesmo lugar.', 'As fotos ficam só na sua conta.', 'Escolha duas e compare o antes e o depois.'] },
  jornada: { foto: 'fios', titulo: 'A Jornada do fio', itens: ['Capítulos curtos, da raiz às pontas, com animações.', 'Cada informação mostra a fonte científica.', 'Comece pelo capítulo sugerido para o seu cabelo.'] },
  calendario: { foto: 'produtos', titulo: 'O calendário do seu cabelo', itens: ['Cada dia de lavagem mostra a etapa: hidratação, nutrição ou reconstrução.', 'Verde é feito. Contorno cinza é uma etapa que passou sem marcar.', 'Em "Ano do cabelo" você vê os 13 ciclos do seu ano.'] },
  fase: { foto: 'espelho', titulo: 'A fase do seu cabelo', itens: ['O cabelo passa por 3 fases: Resgate, Fortalecimento e Equilíbrio.', 'Cada fase muda o que entra no seu cronograma.', 'A cada 4 semanas, o app ajusta a fase pelo que você fez e como o cabelo respondeu.'] },
  perfil: { foto: 'retrato', titulo: 'Este é o seu perfil', itens: ['Atualize as respostas quando o cabelo mudar.', 'Escolha quais lembretes quer receber.', 'Baixe ou exclua os seus dados quando quiser.'] },
}

export function DicaDeTela({ tela }: { tela: string }) {
  const dica = DICAS[tela]
  const [aberta, setAberta] = useState(false)
  useEffect(() => {
    if (!dica || dicaJaVista(tela)) return
    const t = setTimeout(() => setAberta(true), 650)
    return () => clearTimeout(t)
  }, [tela, dica])
  if (!dica) return null
  const fechar = () => { marcarDicaVista(tela); setAberta(false) }
  return (
    <Folha aberta={aberta} onFechar={fechar}>
      <div className="dica-tela">
        <motion.img src={urlLocal(dica.foto)} alt="" className="dica-tela__foto" style={focoFoto(dica.foto)} initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
        <h2>{dica.titulo}</h2>
        <ul>
          {dica.itens.map((t, i) => (
            <motion.li key={t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.1 }}>
              <span aria-hidden><Check size={14} strokeWidth={3} /></span>{t}
            </motion.li>
          ))}
        </ul>
        <Botao onClick={fechar}>Entendi</Botao>
      </div>
    </Folha>
  )
}
