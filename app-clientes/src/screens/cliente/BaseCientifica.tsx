import { FlaskConical } from 'lucide-react'
import type { Regra } from '../../conhecimento/regras'
import { fontePorId } from '../../conhecimento/fontes'
import './base-cientifica.css'

const ROTULO: Record<Regra['confianca'], string> = {
  consolidada: 'Consolidado na literatura',
  consenso: 'Consenso das revisões',
  'a-validar': 'Prática de salão, em validação',
}

/** "Por que isso funciona": regras da base de conhecimento com as fontes de cada uma. */
export function BaseCientifica({ regras, titulo = 'Por que isso funciona' }: { regras: Regra[]; titulo?: string }) {
  if (!regras.length) return null
  return (
    <details className="base-cient">
      <summary><FlaskConical size={18} aria-hidden /> {titulo}</summary>
      <ul>
        {regras.map((r) => (
          <li key={r.id}>
            <strong>{r.titulo}</strong>
            <p>{r.texto}</p>
            <small className={`base-cient__nivel base-cient__nivel--${r.confianca}`}>{ROTULO[r.confianca]}</small>
            {r.fontes.length > 0 && (
              <ul className="base-cient__fontes">
                {r.fontes.map((id) => <li key={id}>{fontePorId(id)?.citacao ?? id}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}

/** Dica curta de uma regra (sem lista de fontes), para usar dentro das perguntas. */
export function DicaCientifica({ regra }: { regra?: Regra }) {
  if (!regra) return null
  return <p className="base-cient__dica"><FlaskConical size={16} aria-hidden /> <span><strong>{regra.titulo}.</strong> {regra.texto}</span></p>
}
