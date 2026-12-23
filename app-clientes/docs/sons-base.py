# Sons do Meu Liso v3: harmonia e calma. Tons médios e redondos, entrada lenta (sem estalo),
# acordes consonantes em dó maior com nona, sala macia, volume baixo, nada brilhante demais.
import numpy as np, wave
SR = 48000
rng = np.random.default_rng(7)
def t_(d): return np.arange(int(SR * d)) / SR
def env(t, ataque, queda):
    a = np.clip(t / ataque, 0, 1); a = (.5 - .5 * np.cos(np.pi * a)) ** 1.5
    return a * np.exp(-np.maximum(t - ataque, 0) / queda)
def tom(f, dur, ataque=.07, queda=1.0):
    """Tom redondo: fundamental, oitava bem baixinha, leve coro (duas vozes muito próximas)."""
    t = t_(dur); s = np.zeros_like(t)
    for r, a, q, dv in [(1, 1.0, 1.0, 0), (1, .55, 1.0, .7), (2, .12, .55, 0), (3, .03, .35, 0)]:
        s += a * np.sin(2 * np.pi * (f * r + dv) * t + rng.uniform(0, 6.28)) * env(t, ataque, queda * q)
    n = int(len(t) * .35); s[-n:] *= .5 * (1 + np.cos(np.linspace(0, np.pi, n)))
    return s
def pb(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); z = 0.0
    for i, v in enumerate(x): z = (1 - a) * v + a * z; y[i] = z
    return y
def sala(x, dur=3.0, queda=.9, mix=.38):
    n = int(SR * dur); t = np.arange(n) / SR; out = []
    for lado in range(2):
        ir = pb(pb(rng.standard_normal(n), 3800), 3800) * np.exp(-t / queda)
        ir -= pb(ir, 180)
        k = int(.06 * SR); ir[:k] *= np.linspace(0, 1, k) ** 2
        ir = np.concatenate([np.zeros(int(.03 * SR) + lado * 300), ir])[:n]; ir /= np.sqrt(np.sum(ir ** 2))
        m = len(x) + n - 1; N = 1 << (m - 1).bit_length()
        mol = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:m]
        out.append((1 - mix) * np.pad(x, (0, n - 1)) + mix * mol)
    return np.stack(out, 1)
def junta(partes, dur):
    s = np.zeros(int(SR * dur))
    for ini, sig in partes:
        i = int(SR * ini); s[i:i + len(sig)] += sig[:len(s) - i]
    return s
def finaliza(st, rms_db, teto_db=-9):
    st = np.stack([pb(st[:, 0], 3200), pb(st[:, 1], 3200)], 1)
    rms = np.sqrt(np.mean(st[: int(SR * 1.0)] ** 2)); st *= 10 ** (rms_db / 20) / rms
    pico = np.max(np.abs(st)); teto = 10 ** (teto_db / 20)
    if pico > teto: st *= teto / pico
    niv = np.max(np.abs(st), 1); ult = np.nonzero(niv > 10 ** (-68 / 20))[0][-1]
    st = st[:ult]; n = min(len(st) // 4, int(.4 * SR)); st[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    return st
def grava(nome, st):
    pcm = (np.clip(st, -1, 1) * 32767).astype('<i2')
    with wave.open(f'v3/{nome}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(nome, round(len(st) / SR, 2), 's  pico', round(20 * np.log10(np.max(np.abs(st))), 1), 'dB')

C5, D5, E5, G5, A5, C6, D6, E6 = 523.25, 587.33, 659.26, 783.99, 880.0, 1046.5, 1174.66, 1318.51

grava('toque', finaliza(sala(tom(G5, .9, .035, .35), 1.6, .45, .3), -32))
grava('alternar', finaliza(sala(junta([(0, .8 * tom(E5, 1.0, .04, .4)), (.09, tom(G5, 1.1, .04, .45))], 1.3), 1.8, .5, .32), -31))
# folha: um acorde que abre devagar, como respirar
d = 1.6; t = t_(d); acorde = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) for f, a in [(C5, .6), (G5, .45), (E6, .2)])
acorde *= np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
grava('folha', finaliza(sala(acorde, 2.2, .7, .35), -33))
grava('sucesso', finaliza(sala(junta([(0, tom(C5, 3.2, .06, 1.2)), (.16, .85 * tom(E5, 3.2, .06, 1.2)), (.32, .75 * tom(G5, 3.0, .06, 1.2))], 3.6), 3.0, 1.0, .4), -27))
notas = [(0, C5), (.22, E5), (.44, G5), (.68, C6), (.95, D6)]
arp = junta([(ini, (1 - .1 * i) * tom(f, 4.0, .07, 1.5)) for i, (ini, f) in enumerate(notas)], 5.0)
tv = t_(5.0); veu = sum(np.sin(2 * np.pi * f * tv) for f in (C5 / 2 * 2, G5)) * .1
veu *= np.clip(tv / 1.4, 0, 1) ** 2 * np.exp(-np.maximum(tv - 1.4, 0) / 1.3)
grava('conquista', finaliza(sala(arp + veu, 3.6, 1.2, .42), -26))
grava('aviso', finaliza(sala(junta([(0, tom(G5, 2.6, .06, 1.0)), (.3, .9 * tom(C6, 2.6, .06, 1.0))], 3.0), 2.8, .9, .38), -29))
grava('erro', finaliza(sala(junta([(0, tom(E5, 2.0, .07, .7)), (.26, .85 * tom(D5, 2.0, .07, .8))], 2.4), 2.4, .8, .36), -31))
