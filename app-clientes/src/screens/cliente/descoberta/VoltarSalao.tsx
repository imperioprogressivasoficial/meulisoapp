/**
 * Para quem fez a progressiva na Império: com o tempo a raiz natural cresce. A partir da 10ª semana
 * aparece a foto da raiz nascendo; a partir da 14ª, o convite para renovar o liso no salão.
 * Some quando ela fecha (cada fase uma vez). As semanas são uma referência, não regra da Império.
 */
import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MapPin, X } from 'lucide-react'
import type { Cliente } from '../../../types'
import { Foto } from '../../../ds/extras'
import { UNIDADES } from '../../../data/imperio'
import { diasEntre, hojeISO } from '../../../lib/regras'
import './voltar-salao.css'

const CHAVE = 'meuliso-voltar-salao-'

export function VoltarSalao({ cliente }: { cliente: Cliente }) {
  const data = cliente.onboarding?.pos?.dataProgressiva
  const semanas = data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? Math.floor(diasEntre(data, hojeISO()) / 7) : -1
  const fase = semanas >= 14 ? 'salao' : semanas >= 10 ? 'raiz' : null
  const [fechado, setFechado] = useState(() => { try { return !!fase && localStorage.getItem(CHAVE + fase + cliente.id) === '1' } catch { return false } })
  if (cliente.origem !== 'imperio' || !fase) return null
  const unidade = UNIDADES.find((u) => u.id === (cliente.unidade ?? cliente.onboarding?.imperio?.unidade))
  const fechar = () => { try { localStorage.setItem(CHAVE + fase + cliente.id, '1') } catch { /* sem armazenamento */ } setFechado(true) }
  return (
    <AnimatePresence>
      {!fechado && (
        <motion.section className="voltar" aria-label={fase === 'raiz' ? 'Sua raiz está crescendo' : 'Hora de renovar o liso'}
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginTop: 0 }} transition={{ duration: 0.6 }}>
          <div className="voltar__foto"><Foto chave={fase === 'raiz' ? 'raizCrescendo' : 'retornoSalao'} sizes="(max-width: 600px) 40vw, 220px" /></div>
          <div className="voltar__texto">
            <span className="voltar__sobre">{semanas} semanas de liso</span>
            <strong>{fase === 'raiz' ? 'Sua raiz nova já aparece?' : 'Hora de renovar o seu liso?'}</strong>
            <p>{fase === 'raiz'
              ? 'É o seu cabelo natural nascendo, normal com o tempo. Continue o cronograma: ele cuida do comprimento e da raiz nova.'
              : 'Quando a raiz ficar maior, é a hora do retoque. A equipe da Império te recebe para deixar tudo alinhado de novo.'}</p>
            {fase === 'salao' && unidade && <span className="voltar__unidade"><MapPin size={14} /> {unidade.nome} · {unidade.detalhe}</span>}
          </div>
          <button type="button" className="voltar__fechar" onClick={fechar} aria-label="Fechar"><X size={16} /></button>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
