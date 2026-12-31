/**
 * Planos do Meu Liso (vendidos pela Kiwify, na página de vendas) e detecção do app das lojas.
 * Dentro do app instalado pela Google Play ou pela App Store não aparece preço, plano, período grátis nem link de
 * compra: as lojas não permitem levar a cliente para pagar fora delas. Lá o app é grátis e nenhuma conta fica bloqueada.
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
/** Marca que o app do iPhone põe no nome do navegador (ios/MeuLiso/Navegador.swift). */
const MARCA_IOS = /MeuLisoiOS\//

/**
 * De qual loja veio o app aberto agora: 'ios' (app do iPhone, por ?app=ios ou pela marca no navegador),
 * 'android' (Google Play: chega com referrer android-app:// e fica guardado para as próximas telas) ou null (site).
 */
export function qualLoja(): 'ios' | 'android' | null {
  try {
    const busca = new URLSearchParams(location.search)
    const doHash = new URLSearchParams(location.hash.split('?')[1] ?? '')
    if (busca.get('app') === 'ios' || doHash.get('app') === 'ios' || MARCA_IOS.test(navigator.userAgent)) {
      sessionStorage.setItem(CHAVE, 'ios')
      return 'ios'
    }
    if (sessionStorage.getItem(CHAVE) === 'ios') return 'ios'
    if (document.referrer.startsWith('android-app://')) localStorage.setItem(CHAVE, '1')
    return localStorage.getItem(CHAVE) === '1' ? 'android' : null
  } catch {
    return null
  }
}

/** Aberto pelo app de uma loja (Google Play ou App Store): sem preço, sem venda, sem instalar, ninguém bloqueado. */
export const ehAppDaLoja = (): boolean => qualLoja() !== null

/** Link do checkout já com o e-mail da conta, para a compra cair na conta certa. */
export const linkCompra = (p: Plano, email?: string) => (email ? `${p.checkout}?email=${encodeURIComponent(email)}` : p.checkout)
