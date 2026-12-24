/**
 * Momento 1 do resultado: logo depois do cadastro, a foto do "antes".
 * Ela vira a comparação da revelação do fim do ciclo (semana 4). Aparece uma vez,
 * depois que o círculo do Início carrega, só para quem ainda não tem foto de evolução.
 */
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Botao, Folha } from '../../../ds/componentes'
import { EntradaFoto, toast } from '../../../ds/extras'
import { festejar } from '../../../ds/confete'
import { adicionarFoto } from '../../../data/acoes'
import { diasEntre, hojeISO } from '../../../lib/regras'
import type { Cliente } from '../../../types'
import './foto-do-antes.css'

const chave = (id: string) => `ml-foto-antes-${id}`
const SUAVE = [0.2, 0.8, 0.2, 1] as const

export function FotoDoAntes({ cliente }: { cliente: Cliente }) {
  const temFoto = cliente.fotos.some((f) => f.tipo === 'evolucao')
  const recente = diasEntre(cliente.criadoEm.slice(0, 10), hojeISO()) <= 14
  const [aberta, setAberta] = useState(false)
  useEffect(() => {
    if (temFoto || !recente) return
    try { if (localStorage.getItem(chave(cliente.id))) return } catch { /* sem armazenamento */ }
    // espera o círculo do Início terminar de carregar
    const t = setTimeout(() => setAberta(true), 5200)
    return () => clearTimeout(t)
  }, [temFoto, recente, cliente.id])

  const fechar = () => { try { localStorage.setItem(chave(cliente.id), hojeISO()) } catch { /* sem armazenamento */ } setAberta(false) }
  const salvar = (id: string) => {
    adicionarFoto(cliente.id, { id, data: hojeISO(), tipo: 'evolucao' })
    fechar(); festejar(); toast('Pronto! Essa é a sua foto do antes.')
  }
  const posQuimica = !!cliente.onboarding?.imperio

  return (
    <Folha aberta={aberta} onFechar={fechar}>
      <div className="fda">
        <div className="fda__cena" aria-hidden>
          <motion.div className="fda__quadro fda__quadro--antes" initial={{ rotate: -10, x: 30, opacity: 0 }} animate={{ rotate: -6, x: 0, opacity: 1 }} transition={{ duration: 0.9, ease: SUAVE }}>
            <span className="fda__flash" />
            <small>Dia 1</small>
          </motion.div>
          <motion.div className="fda__quadro fda__quadro--depois" initial={{ rotate: 12, x: -30, opacity: 0 }} animate={{ rotate: 6, x: 0, opacity: 1 }} transition={{ delay: 0.35, duration: 0.9, ease: SUAVE }}>
            <motion.b animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 2.2, repeat: Infinity }}>?</motion.b>
            <small>Semana 4</small>
          </motion.div>
        </div>
        <h2>{posQuimica ? 'Registre o seu liso novinho' : 'Registre o seu cabelo de hoje'}</h2>
        <p>{posQuimica
          ? 'Essa foto vira o seu "antes". Daqui a 4 semanas, o app coloca ela lado a lado com uma de hoje, e você vê o seu liso preservado.'
          : 'Essa foto vira o seu "antes". Daqui a 4 semanas, o app coloca ela lado a lado com uma de hoje, e você vê a diferença.'}</p>
        <ul className="fda__dicas">
          <li>Cabelo solto e seco</li>
          <li>Luz de janela</li>
          <li>Sempre do mesmo ângulo</li>
        </ul>
        <EntradaFoto rotulo="Tirar a foto agora" onFoto={salvar} />
        <EntradaFoto camera={false} variante="botao" rotulo="Escolher da galeria" onFoto={salvar} />
        <Botao variante="texto" onClick={fechar}>Agora não</Botao>
        <small className="fda__privado">A foto fica só na sua conta. Ninguém mais vê.</small>
      </div>
    </Folha>
  )
}
