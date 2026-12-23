# Sons novos do Meu Liso, no mesmo padrão da v4 (aprovada): acordes calmos em Dó maior add9 + texturas de salão.
import numpy as np
src = open('sons-gerar.py').read().split('C5, D5, E5, G5, C6, D6 =')[0]
exec(src)
C5, D5, E5, G5, A5, C6, D6, E6 = 523.25, 587.33, 659.26, 783.99, 880.0, 1046.5, 1174.66, 1318.51
n = lambda x: x / np.max(np.abs(x))

def borrifador(dur=.16, nivel=1.0):
    """Borrifador de água: um 'pff' curto e macio, ar com gotinhas, sem chiado agudo."""
    t = t_(dur); r = rng.standard_normal(len(t))
    s = svf(r, 1500 + 500 * np.exp(-t / .05), .8) * suave(t, .015, .05)
    s = pb(s, 4200)
    return nivel * s / np.max(np.abs(s))

# notificação (com o app aberto): borrifador + duas notas que sobem
grava('notificacao', finaliza(sala(junta([(0, .45 * borrifador()), (.05, n(tom(G5, 2.4, .05, .9))), (.22, .85 * n(tom(D6, 2.4, .05, 1.0)))], 2.8), 2.6, .9, .36), -30))
# lembrete (dia de cuidado): dois borrifos + Dó e Sol
grava('lembrete', finaliza(sala(junta([(0, .4 * borrifador(.14)), (.2, .35 * borrifador(.14)), (.3, n(tom(C5, 2.6, .06, 1.0))), (.52, .85 * n(tom(G5, 2.6, .06, 1.0)))], 3.2), 2.8, .9, .38), -30))
# mensagem (resposta da assistente chegou): creme macio + Mi e Sol bem leves
grava('mensagem', finaliza(sala(junta([(0, .6 * creme(.18)), (.04, n(tom(E5, 1.8, .05, .7))), (.16, .8 * n(tom(G5, 1.8, .05, .8)))], 2.2), 2.0, .6, .32), -33))
# enviar (pergunta enviada): escova curtinha que sobe
grava('enviar', finaliza(sala(junta([(0, pb(pb(prancha(.28, 800, 1700), 2400), 2400))], .5), 1.2, .3, .22), -39))
# página (cartões do "Entenda o seu fio"): só um roçar de escova, quase nada
grava('pagina', finaliza(sala(junta([(0, pb(pb(escova(.2, 1400), 2200), 2200))], .4), 1.0, .3, .2), -41))
# alinhar (fios alinhados no primeiro acesso): prancha longa e o acorde que resolve
grava('alinhar', finaliza(sala(junta([(0, .6 * prancha(1.0, 600, 1800)), (.55, n(tom(C5, 3.0, .07, 1.2))), (.62, .8 * n(tom(G5, 3.0, .07, 1.2))), (.7, .7 * n(tom(E6, 2.8, .07, 1.2)))], 4.0), 3.0, 1.0, .4), -29))
# presente (mês grátis): escova + arpejo que abre, um degrau acima da conquista
notas = [(0, G5), (.18, C6), (.36, D6), (.56, E6)]
arp = junta([(ini, (1 - .1 * i) * n(tom(f, 3.6, .06, 1.4))) for i, (ini, f) in enumerate(notas)], 4.6)
grava('presente', finaliza(sala(junta([(0, .45 * escova(.7, 1800)), (.25, arp)], 5.0), 3.4, 1.1, .42), -29))
