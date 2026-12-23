/**
 * Planos do Meu Liso (vendidos pela Kiwify, na página de vendas) e detecção do app das lojas.
 * Dentro do app instalado pela Google Play (ou, no futuro, App Store) não aparece preço nem link de
 * compra: as lojas não permitem levar a cliente para pagar fora delas.
 */
export interface Plano { id: 'mensal' | 'anual'; nome: string; preco: string; periodo: string; detalhe: string; checkout: string; destaque?: boolean }

export const PLANOS: Plano[] = [
  { id: 'anual', nome: 'Anual', preco: 'R$ 97,90', periodo: 'por ano', detalhe: 'Sai por R$ 8,16 por mês. Economia de 59% em relação ao mensal.', checkout: 'https://pay.kiwify.com.br/NLkI2xA', destaque: true },
  { id: 'mensal', nome: 'Mensal', preco: 'R$ 19,90', periodo: 'por mês', detalhe: 'Cancele quando quiser, sem multa.', checkout: 'https://pay.kiwify.com.br/Kn2QakV' },
]

export const INCLUSO = [
  'Cronograma capilar montado para o seu cabelo',
  'Lembretes no celular no dia de cada cuidado',
  'Diário do cabelo com gráfico da evolução',
  'Fotos de antes e depois',
  'Jornada do fio com conteúdo de especialista',
]

const CHAVE = 'meuliso:app-da-loja'
/** O app aberto pela Google Play chega com referrer android-app://; guardamos para as próximas telas. */
export function ehAppDaLoja(): boolean {
  try {
    if (document.referrer.startsWith('android-app://')) localStorage.setItem(CHAVE, '1')
    return localStorage.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

/** Link do checkout já com o e-mail da conta, para a compra cair na conta certa. */
export const linkCompra = (p: Plano, email?: string) => (email ? `${p.checkout}?email=${encodeURIComponent(email)}` : p.checkout)
