/**
 * Ícones próprios de cada etapa do cronograma: cada um com o seu símbolo e a sua cor.
 * Hidratação = gota com ondas (água), Nutrição = conta-gotas de óleo com brilho, Reconstrução = fio com as pontes refeitas (proteína).
 */
import { COR_ETAPA, type EtapaIcone } from '../data/corEtapa'
import type { IconeProps } from './ilustras'

/** Versões no formato dos ícones do app (para trocar onde hoje há IlHidratacao, IlNutricao, IlReconstrucao). */
export const IlEtapaH = ({ size = 48 }: IconeProps) => <IconeEtapa etapa="H" size={Number(size)} />
export const IlEtapaN = ({ size = 48 }: IconeProps) => <IconeEtapa etapa="N" size={Number(size)} />
export const IlEtapaR = ({ size = 48 }: IconeProps) => <IconeEtapa etapa="R" size={Number(size)} />

export function IconeEtapa({ etapa, size = 48 }: { etapa: EtapaIcone; size?: number }) {
  const c = COR_ETAPA[etapa]
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="24" fill={`var(--etapa-${etapa.toLowerCase()}-fundo, ${c.fundo})`} />
      {etapa === 'H' && <>
        <path d="M24 10c5.4 6.4 9.4 11 9.4 15.8a9.4 9.4 0 0 1-18.8 0C14.6 21 18.6 16.4 24 10Z" fill={c.cor} />
        <path d="M15.4 27.6c2.6-1.6 4.8-1.6 7.2 0s4.8 1.6 7.4 0" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M17.6 31.6c2-1.2 3.8-1.2 5.8 0s3.8 1.2 5.8 0" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
        <circle cx="20" cy="20.5" r="1.8" fill="#FFFFFF" opacity=".9" />
        <circle cx="35" cy="14" r="1.6" fill={c.cor} /><circle cx="38" cy="19" r="1" fill={c.cor} />
      </>}
      {etapa === 'N' && <>
        <rect x="20" y="8" width="8" height="5" rx="2" fill="#B98A3E" />
        <path d="M21.5 13h5v5.5a2.5 2.5 0 0 1-5 0Z" fill="#E2B866" />
        <path d="M24 22c3.8 4.4 6.6 7.6 6.6 11a6.6 6.6 0 0 1-13.2 0c0-3.4 2.8-6.6 6.6-11Z" fill={c.cor} />
        <path d="M21 33.2a3 3 0 0 0 2.6 2.8" fill="none" stroke="#FFF3D6" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M35 27l1.2 2.6L39 30.8l-2.8 1.2L35 34.6l-1.2-2.6L31 30.8l2.8-1.2Z" fill="#E2B866" />
      </>}
      {etapa === 'R' && <>
        <path d="M19 9c-3 5 3 10 0 15s3 10 0 15M29 9c3 5-3 10 0 15s-3 10 0 15" fill="none" stroke={c.cor} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M20.2 13.5h7.6M20.2 24h7.6M20.2 34.5h7.6" stroke="#E3A57C" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="24" cy="13.5" r="1.6" fill={c.cor} /><circle cx="24" cy="24" r="1.6" fill={c.cor} /><circle cx="24" cy="34.5" r="1.6" fill={c.cor} />
      </>}
    </svg>
  )
}
