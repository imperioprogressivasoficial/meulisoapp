# Sons do Meu Liso v4: a calma da v3 (acordes redondos) + texturas do salão, sempre suaves:
# escova deslizando no fio, prancha passando, vapor leve e creme. Nada estridente, tudo abaixo de ~5 kHz.
import numpy as np, importlib.util, sys

src = open('sons-base.py').read().split('C5, D5, E5')[0]          # só as funções da v3
g = {}; exec(src, g)
SR, t_, tom, pb, sala, junta, finaliza = g['SR'], g['t_'], g['tom'], g['pb'], g['sala'], g['junta'], g['finaliza']
import wave
rng = np.random.default_rng(23)

def svf(x, fc, q=0.7):
    """Filtro passa-banda com frequência que pode variar no tempo (fc escalar ou vetor)."""
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    lp = bp = 0.0; y = np.empty_like(x); d = 1 / q
    for i, v in enumerate(x):
        f = 2 * np.sin(np.pi * min(fc[i], SR / 6) / SR)
        hp = v - lp - d * bp; bp += f * hp; lp += f * bp; y[i] = bp
    return y

def suave(t, sobe, desce):
    a = np.clip(t / sobe, 0, 1); a = .5 - .5 * np.cos(np.pi * a)
    return a * np.exp(-np.maximum(t - sobe, 0) / desce)

def escova(dur=.45, centro=2600, nivel=1.0):
    """Escova passando no fio: chiado sedoso feito de muitos grãos (as cerdas), sobe e desce."""
    t = t_(dur); r = rng.standard_normal(len(t))
    graos = np.zeros(len(t)); idx = rng.choice(len(t), int(dur * 380), replace=False); graos[idx] = rng.uniform(.3, 1, len(idx))
    graos = np.convolve(graos, np.exp(-np.arange(int(.004 * SR)) / (.0012 * SR)), 'same')
    s = svf(r * (.35 + graos), centro * (1 + .25 * np.sin(np.pi * t / dur)), 1.1)
    s = pb(s, 4800) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    return nivel * s / np.max(np.abs(s))

def prancha(dur=.7, de=700, ate=1900, nivel=1.0):
    """Prancha deslizando: sopro liso cuja cor sobe devagar, como a placa correndo pela mecha."""
    t = t_(dur); r = rng.standard_normal(len(t))
    s = svf(r, de + (ate - de) * (t / dur) ** .8, 2.2)
    s = pb(s, 4200) * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return nivel * s / np.max(np.abs(s))

def vapor(dur=1.2, nivel=1.0):
    """Vapor leve da prancha: um suspiro de ar morno que some devagar."""
    t = t_(dur); r = rng.standard_normal(len(t))
    s = svf(r, 2200 - 900 * (t / dur), .6)
    s = pb(s, 4500) * suave(t, .12, dur / 3.2)
    return nivel * s / np.max(np.abs(s))

def creme(dur=.16, nivel=1.0):
    """Creme: um toque macio e úmido, médio, sem estalo (sobe em 25 ms)."""
    t = t_(dur); r = rng.standard_normal(len(t))
    s = svf(r, 520 + 380 * np.exp(-t / .03), 3.0) * suave(t, .025, .045)
    s += .35 * np.sin(2 * np.pi * (300 + 260 * np.exp(-t / .02)) * t) * suave(t, .02, .035)
    s = pb(s, 2600)
    return nivel * s / np.max(np.abs(s))

def grava(nome, st):
    pcm = (np.clip(st, -1, 1) * 32767).astype('<i2')
    with wave.open(f'v4/{nome}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(nome, round(len(st) / SR, 2), 's  pico', round(20 * np.log10(np.max(np.abs(st))), 1), 'dB')

C5, D5, E5, G5, C6, D6 = 523.25, 587.33, 659.26, 783.99, 1046.5, 1174.66
n = lambda x: x / np.max(np.abs(x))

# toque: creme macio + nota bem baixinha
grava('toque', finaliza(sala(junta([(0, .9 * creme()), (.01, .35 * n(tom(G5, .9, .035, .35)))], 1.0), 1.4, .4, .26), -35))
# alternar (trocar de aba): escova curtinha + duas notas
grava('alternar', finaliza(sala(junta([(0, .55 * escova(.32, 1900)), (.08, .5 * n(tom(E5, 1.0, .05, .4))), (.16, .55 * n(tom(G5, 1.1, .05, .45)))], 1.4), 1.8, .5, .3), -31))
# folha (abrir painel): prancha deslizando + acorde que abre
tt = t_(1.4); acorde = sum(a * np.sin(2 * np.pi * f * tt) for f, a in [(C5, .6), (G5, .45)]) * np.sin(np.pi * np.clip(tt / 1.4, 0, 1)) ** 2
grava('folha', finaliza(sala(junta([(0, .7 * prancha(.75)), (.15, .45 * n(acorde))], 1.6), 2.0, .6, .32), -32))
# sucesso (etapa marcada): vapor leve da prancha e o acorde calmo
grava('sucesso', finaliza(sala(junta([(0, .45 * vapor(1.1)), (.22, n(tom(C5, 3.2, .06, 1.2))), (.38, .85 * n(tom(E5, 3.2, .06, 1.2))), (.54, .75 * n(tom(G5, 3.0, .06, 1.2)))], 3.8), 3.0, 1.0, .4), -27))
# conquista: escova longa, depois o arpejo
notas = [(0, C5), (.22, E5), (.44, G5), (.68, C6), (.95, D6)]
arp = junta([(ini, (1 - .1 * i) * n(tom(f, 4.0, .07, 1.5))) for i, (ini, f) in enumerate(notas)], 5.0)
grava('conquista', finaliza(sala(junta([(0, .5 * escova(.9, 1800)), (.35, arp)], 5.4), 3.6, 1.2, .42), -28))
# aviso: creme suave e duas notas que chamam com calma
grava('aviso', finaliza(sala(junta([(0, .6 * creme(.2)), (.06, n(tom(G5, 2.6, .06, 1.0))), (.36, .9 * n(tom(C6, 2.6, .06, 1.0)))], 3.0), 2.8, .9, .38), -29))
# erro: só tom, sem textura (sem susto)
grava('erro', finaliza(sala(junta([(0, n(tom(E5, 2.0, .07, .7))), (.26, .85 * n(tom(D5, 2.0, .07, .8)))], 2.4), 2.4, .8, .36), -31))
