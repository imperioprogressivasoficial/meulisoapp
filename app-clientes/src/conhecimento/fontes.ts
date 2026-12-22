/**
 * Fontes da base de conhecimento do Meu Liso (livros, artigos revisados por pares e normas da Anvisa).
 * Cada regra em regras.ts e cada fato da Jornada do fio (jornada.ts) aponta para uma ou mais destas fontes pelo `id`.
 * Para somar o material dos cursos/treinamentos da Império, acrescente aqui uma fonte do tipo 'curso'.
 */
export type TipoFonte = 'livro' | 'artigo' | 'norma' | 'curso'
export interface Fonte { id: string; tipo: TipoFonte; citacao: string; url?: string }

export const FONTES: Fonte[] = [
  { id: "robbins2012", tipo: 'livro', citacao: "Robbins CR. Chemical and physical behavior of human hair. 5ª ed. Berlim: Springer; 2012. 724 p.", url: "https://doi.org/10.1007/978-3-642-25611-0" },
  { id: "gavazzoni2015", tipo: 'artigo', citacao: "Gavazzoni Dias MFR. Hair cosmetics: an overview. Int J Trichology. 2015;7(1):2-15.", url: "https://doi.org/10.4103/0974-7753.153450" },
  { id: "gavazzoni2014", tipo: 'artigo', citacao: "Gavazzoni Dias MFR, de Almeida AM, Cecato PM, Adriano AR, Pichler J. The shampoo pH can affect the hair: myth or reality? Int J Trichology. 2014;6(3):95-9.", url: "https://doi.org/10.4103/0974-7753.139078" },
  { id: "draelos2013", tipo: 'artigo', citacao: "Draelos ZD. Shampoos, conditioners, and camouflage techniques. Dermatol Clin. 2013;31(1):173-8." },
  { id: "bolduc2001", tipo: 'artigo', citacao: "Bolduc C, Shapiro J. Hair care products: waving, straightening, conditioning, and coloring. Clin Dermatol. 2001;19(4):431-6." },
  { id: "rele2003", tipo: 'artigo', citacao: "Rele AS, Mohile RB. Effect of mineral oil, sunflower oil, and coconut oil on prevention of hair damage. J Cosmet Sci. 2003;54(2):175-92. PMID: 12715094.", url: "https://pubmed.ncbi.nlm.nih.gov/12715094/" },
  { id: "keis2005", tipo: 'artigo', citacao: "Keis K, Persaud D, Kamath YK, Rele AS. Investigation of penetration abilities of various oils into human hair fibers. J Cosmet Sci. 2005;56(5):283-95.", url: "https://library.scconline.org/v056n05/1" },
  { id: "cruz2013", tipo: 'artigo', citacao: "Cruz CF, Fernandes MM, Gomes AC, et al. Keratins and lipids in ethnic hair. Int J Cosmet Sci. 2013;35(3):244-9.", url: "https://doi.org/10.1111/ics.12035" },
  { id: "loussouarn2007", tipo: 'artigo', citacao: "Loussouarn G, Garcel AL, Lozano I, Collaudin C, Porter C, Panhard S, et al. Worldwide diversity of hair curliness: a new method of assessment. Int J Dermatol. 2007;46 Suppl 1:2-6." },
  { id: "loussouarn2001", tipo: 'artigo', citacao: "Loussouarn G. African hair growth parameters. Br J Dermatol. 2001;145(2):294-7.", url: "https://doi.org/10.1046/j.1365-2133.2001.04350.x" },
  { id: "loussouarn2005", tipo: 'artigo', citacao: "Loussouarn G, El Rawadi C, Genain G. Diversity of hair growth profiles. Int J Dermatol. 2005;44 Suppl 1:6-9. PMID: 16187948.", url: "https://pubmed.ncbi.nlm.nih.gov/16187948/" },
  { id: "harrison2009", tipo: 'artigo', citacao: "Harrison S, Bergfeld W. Diffuse hair loss: its triggers and management. Cleve Clin J Med. 2009;76(6):361-7. PMID: 19487557.", url: "https://doi.org/10.3949/ccjm.76a.08080" },
  { id: "mounsey2009", tipo: 'artigo', citacao: "Mounsey AL, Reed SW. Diagnosing and treating hair loss. Am Fam Physician. 2009;80(4):356-62. PMID: 19678603.", url: "https://pubmed.ncbi.nlm.nih.gov/19678603/" },
  { id: "natarelli2023", tipo: 'artigo', citacao: "Natarelli N, Gahoonia N, Sivamani RK. Integrative and mechanistic approach to the hair growth cycle and hair loss. J Clin Med. 2023;12(3):893. PMID: 36769541.", url: "https://doi.org/10.3390/jcm12030893" },
  { id: "paus1999", tipo: 'artigo', citacao: "Paus R, Cotsarelis G. The biology of hair follicles. N Engl J Med. 1999;341(7):491-7. PMID: 10441606.", url: "https://doi.org/10.1056/NEJM199908123410706" },
  { id: "buffoli2014", tipo: 'artigo', citacao: "Buffoli B, Rinaldi F, Labanca M, Sorbellini E, Trink A, Guanziroli E, et al. The human hair: from anatomy to physiology. Int J Dermatol. 2014;53(3):331-41. PMID: 24372228.", url: "https://doi.org/10.1111/ijd.12362" },
  { id: "higgins2009", tipo: 'artigo', citacao: "Higgins CA, Westgate GE, Jahoda CAB. From telogen to exogen: mechanisms underlying formation and subsequent loss of the hair club fiber. J Invest Dermatol. 2009;129(9):2100-8.", url: "https://doi.org/10.1038/jid.2009.66" },
  { id: "statpearls-cabelo", tipo: 'artigo', citacao: "Physiology, Hair. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; atualizado em 30 jul 2023. NBK499948.", url: "https://www.ncbi.nlm.nih.gov/books/NBK499948/" },
  { id: "thibaut2005", tipo: 'artigo', citacao: "Thibaut S, Gaillard O, Bouhanna P, Cannell DW, Bernard BA. Human hair shape is programmed from the bulb. Br J Dermatol. 2005;152(4):632-8. PMID: 15840091.", url: "https://doi.org/10.1111/j.1365-2133.2005.06521.x" },
  { id: "westgate2017", tipo: 'artigo', citacao: "Westgate GE, Ginger RS, Green MR. The biology and genetics of curly hair. Exp Dermatol. 2017;26(6):483-90. PMID: 28370528.", url: "https://doi.org/10.1111/exd.13347" },
  { id: "khumalo2000", tipo: 'artigo', citacao: "Khumalo NP, Doe PT, Dawber RP, Ferguson DJ. What is normal black African hair? A light and scanning electron-microscopic study. J Am Acad Dermatol. 2000;43(5):814-20.", url: "https://doi.org/10.1067/mjd.2000.107958" },
  { id: "franbourg2003", tipo: 'artigo', citacao: "Franbourg A, Hallegot P, Baltenneck F, Toutain C, Leroy F. Current research on ethnic hair. J Am Acad Dermatol. 2003;48(6 Suppl):S115-9." },
  { id: "camacho2015", tipo: 'artigo', citacao: "Camacho-Bragado GA, Balooch G, Dixon-Parks F, Porter C, Bryant H. Understanding breakage in curly hair. Br J Dermatol. 2015;173 Suppl 2:10-6.", url: "https://doi.org/10.1111/bjd.13241" },
  { id: "wolfram2003", tipo: 'artigo', citacao: "Wolfram LJ. Human hair: a unique physicochemical composite. J Am Acad Dermatol. 2003;48(6 Suppl):S106-14.", url: "https://doi.org/10.1067/mjd.2003.276" },
  { id: "jones1997", tipo: 'artigo', citacao: "Jones LN, Rivett DE. The role of 18-methyleicosanoic acid in the structure and formation of mammalian hair fibres. Micron. 1997;28(6):469-85.", url: "https://doi.org/10.1016/S0968-4328(97)00039-5" },
  { id: "tanamachi2009", tipo: 'artigo', citacao: "Tanamachi H, et al. Deposition of 18-MEA onto alkaline-color-treated weathered hair to form a persistent hydrophobicity. J Cosmet Sci. 2009;60(1):31-44.", url: "https://library.scconline.org/v060n01/29" },
  { id: "tokunaga2019", tipo: 'artigo', citacao: "Tokunaga S, Tanamachi H, Ishikawa K. Degradation of hair surface: importance of 18-MEA and epicuticle. Cosmetics. 2019;6(2):31.", url: "https://doi.org/10.3390/cosmetics6020031" },
  { id: "malinauskyte2021", tipo: 'artigo', citacao: "Malinauskyte E, et al. Penetration of different molecular weight hydrolysed keratins into hair fibres and their effects on the physical properties of textured hair. Int J Cosmet Sci. 2021;43(1):26-37.", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7820954/" },
  { id: "rigoletto2007", tipo: 'artigo', citacao: "Rigoletto R, Zhou Y, Foltis L. Semi-permanent split end mending with a polyelectrolyte complex. J Cosmet Sci. 2007;58(4):451-76. PMID: 17728946.", url: "https://pubmed.ncbi.nlm.nih.gov/17728946/" },
  { id: "lee2011", tipo: 'artigo', citacao: "Lee Y, Kim YD, et al. Hair shaft damage from heat and drying time of hair dryer. Ann Dermatol. 2011;23(4):455-62. PMID: 22148012.", url: "https://doi.org/10.5021/ad.2011.23.4.455" },
  { id: "zhou2011", tipo: 'artigo', citacao: "Zhou Y, Rigoletto R, et al. The effect of various cosmetic pretreatments on protecting hair from thermal damage by hot flat ironing. J Cosmet Sci. 2011;62(2):265-82.", url: "https://library.scconline.org/v062n02/180" },
  { id: "gummer1994", tipo: 'artigo', citacao: "Gummer CL. Bubble hair: a cosmetic abnormality caused by brief, focal heating of damp hair fibres. Br J Dermatol. 1994;131(6):901-3.", url: "https://doi.org/10.1111/j.1365-2133.1994.tb08599.x" },
  { id: "detwiler1994", tipo: 'artigo', citacao: "Detwiler SP, Carson JL, Woosley JT, Gambling TM, Briggaman RA. Bubble hair. Case caused by an overheating hair dryer and reproducibility in normal hair with heat. J Am Acad Dermatol. 1994;30(1):54-60.", url: "https://doi.org/10.1016/s0190-9622(94)70008-7" },
  { id: "maneli2014", tipo: 'artigo', citacao: "Maneli MH, et al. Elevated formaldehyde concentration in \"Brazilian keratin type\" hair-straightening products: a cross-sectional study. J Am Acad Dermatol. 2014;70(2):276-80." },
  { id: "robert2024", tipo: 'artigo', citacao: "Robert T, Tang E, Kervadec J, Zaworski J, Daudon M, Letavernier E. Kidney injury and hair-straightening products containing glyoxylic acid. N Engl J Med. 2024;390(12):1147-9. PMID: 38507759.", url: "https://doi.org/10.1056/NEJMc2400528" },
  { id: "bnaya2023", tipo: 'artigo', citacao: "Bnaya A, et al. Acute kidney injury and hair-straightening products: a case series. Am J Kidney Dis. 2023;82(1):43-52.e1. PMID: 36610611.", url: "https://doi.org/10.1053/j.ajkd.2022.11.016" },
  { id: "gourion2026", tipo: 'artigo', citacao: "Gourion-Arsiquaud S, et al. Hair curl type and scalp health. Part 2: ATR-FTIR spectroscopy studies and analysis of inflammatory cytokines. Int J Cosmet Sci. 2026;48 Suppl 1:S18-S32.", url: "https://doi.org/10.1111/ics.70113" },
  { id: "anvisa-formol", tipo: 'norma', citacao: "Agência Nacional de Vigilância Sanitária (Brasil). Informe de Segurança GGMON nº 03/2025: riscos associados ao uso de alisantes capilares irregulares. Brasília: Anvisa; 7 jul 2025.", url: "https://www.gov.br/anvisa/pt-br" },
  { id: "anvisa-rdc645-2022", tipo: 'norma', citacao: "Brasil. Anvisa. Resolução RDC nº 645, de 24 de março de 2022. Restrições de uso de acetato de chumbo, formaldeído e paraformaldeído e pirogalol em produtos de higiene pessoal, cosméticos e perfumes. Diário Oficial da União; 2022.", url: "https://www.gov.br/anvisa/pt-br" },
  { id: "anvisa-in124-2022", tipo: 'norma', citacao: "Brasil. Anvisa. Instrução Normativa IN nº 124, de 24 de março de 2022. Lista de ativos permitidos em produtos cosméticos para alisar ou ondular os cabelos e requisitos para seu uso. Diário Oficial da União; 2022.", url: "https://ses.sp.bvs.br/wp-content/uploads/2022/03/U_IN-MS-ANVISA-124_240322.pdf" },
]

export const fontePorId = (id: string) => FONTES.find((f) => f.id === id)
