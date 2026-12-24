/** Cartão do Início: "Seu cuidado funcionou", com a nota de antes e de depois animando. */
import { motion, useReducedMotion } from 'motion/react'
import { Sparkles } from 'lucide-react'
import type { Cliente } from '../../../types'
import { useDiario } from '../../../data/diario'
import { resumoHoje, useCronograma } from '../../../data/cronograma'
import { efeitoDoCuidado } from '../../../data/efeito'
import { diasEntre, hojeISO } from '../../../lib/regras'
import './efeito-cuidado.css'

const SUAVE = [0.2, 0.8, 0.2, 1] as const

export function EfeitoCuidado({ cliente }: { cliente: Cliente }) {
  useCronograma(cliente.id)
  const registros = useDiario(cliente.id)
  const reduzido = useReducedMotion()
  const r = resumoHoje(cliente)
  const e = r ? efeitoDoCuidado(registros, r.plano) : undefined
  // fica no Início por alguns dias depois do registro que mostrou a melhora
  if (!e || diasEntre(e.depoisEm, hojeISO()) > 4) return null
  const frizz = e.metrica === 'frizz'
  return (
    <motion.section className="efc" aria-label="Seu cuidado funcionou"
      initial={reduzido ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease: SUAVE }}>
      <span className="efc__sobre"><Sparkles size={14} /> Seu cuidado funcionou</span>
      <p className="efc__texto">{e.texto}</p>
      <div className="efc__barras" aria-hidden>
        {[{ rot: 'Antes', v: e.de, ouro: false }, { rot: 'Depois', v: e.para, ouro: true }].map((b, k) => (
          <div key={b.rot} className="efc__barra">
            <span className="efc__trilho">
              <motion.i className={b.ouro ? 'ouro' : ''} initial={{ height: 0 }} whileInView={{ height: `${(b.v / 5) * 100}%` }} viewport={{ once: true }}
                transition={{ delay: 0.3 + k * 0.45, duration: 1.1, ease: SUAVE }} />
            </span>
            <strong>{b.v}</strong>
            <small>{b.rot}</small>
          </div>
        ))}
        <small className="efc__nota">{frizz ? 'Frizz: quanto menor, melhor' : `${e.nome[0]!.toUpperCase()}${e.nome.slice(1)}, de 1 a 5`}</small>
      </div>
    </motion.section>
  )
}
