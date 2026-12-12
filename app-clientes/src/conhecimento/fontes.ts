/**
 * Fontes da base de conhecimento do Meu Liso.
 * Cada regra em regras.ts aponta para uma ou mais destas fontes pelo `id`.
 * Para somar o material dos cursos/treinamentos da Império, acrescente aqui uma fonte do tipo 'curso'
 * e use o id nas regras novas.
 */
export type TipoFonte = 'livro' | 'artigo' | 'norma' | 'curso'
export interface Fonte { id: string; tipo: TipoFonte; citacao: string }

export const FONTES: Fonte[] = [
  { id: 'robbins2012', tipo: 'livro', citacao: 'Robbins CR. Chemical and Physical Behavior of Human Hair. 5ª ed. Springer; 2012.' },
  { id: 'gavazzoni2015', tipo: 'artigo', citacao: 'Gavazzoni Dias MFR. Hair cosmetics: an overview. Int J Trichology. 2015;7(1):2-15.' },
  { id: 'draelos2013', tipo: 'artigo', citacao: 'Draelos ZD. Shampoos, conditioners, and camouflage techniques. Dermatol Clin. 2013;31(1):173-178.' },
  { id: 'bolduc2001', tipo: 'artigo', citacao: 'Bolduc C, Shapiro J. Hair care products: waving, straightening, conditioning, and coloring. Clin Dermatol. 2001;19(4):431-436.' },
  { id: 'rele2003', tipo: 'artigo', citacao: 'Rele AS, Mohile RB. Effect of mineral oil, sunflower oil, and coconut oil on prevention of hair damage. J Cosmet Sci. 2003;54(2):175-192.' },
  { id: 'cruz2013', tipo: 'artigo', citacao: 'Cruz CF et al. Keratins and lipids in ethnic hair. Int J Cosmet Sci. 2013;35(3):244-249.' },
  { id: 'loussouarn2007', tipo: 'artigo', citacao: 'Loussouarn G et al. Worldwide diversity of hair curliness: a new method of assessment. Int J Dermatol. 2007;46(Supl 1):2-6.' },
  { id: 'loussouarn2001', tipo: 'artigo', citacao: 'Loussouarn G. African hair growth parameters. Br J Dermatol. 2001;145(2):294-297.' },
  { id: 'harrison2009', tipo: 'artigo', citacao: 'Harrison S, Bergfeld W. Diffuse hair loss: its triggers and management. Cleve Clin J Med. 2009;76(6):361-367.' },
  { id: 'anvisa-formol', tipo: 'norma', citacao: 'Anvisa. Normas sobre formaldeído (formol) em produtos cosméticos e alisantes. Conferir o número da resolução vigente antes de citar.' },
]

export const fontePorId = (id: string) => FONTES.find((f) => f.id === id)
