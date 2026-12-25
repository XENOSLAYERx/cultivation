"""Procedural audio: every sound and all music in the add-on is synthesised here (no samples)."""
import numpy as np, subprocess, sys, os, zlib
SR = 32000
R = lambda s: np.random.default_rng(zlib.crc32(s.encode()))
t_ = lambda d: np.arange(int(SR * d)) / SR
def env(n, a=.005, d=.3, curve=4): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * np.maximum(0, t - a) / d)
def filt(x, lo=0, hi=1e9, soft=.25):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6; g = 1 / (1 + np.exp(-(np.log2(f / max(lo, 1e-3))) / soft)) if lo else 1; g = g * (1 / (1 + np.exp((np.log2(f / hi)) / soft)) if hi < 1e8 else 1); return np.fft.irfft(X * g, len(x))
def sweep(x, f0, f1, q=.35, steps=24):  # moving band-pass
    n = len(x); out = np.zeros(n); w = n // steps * 2; h = w // 2; win = np.hanning(w)
    for i in range(0, n - w, h): fr = f0 * (f1 / f0) ** (i / n); out[i:i + w] += filt(x[i:i + w] * win, fr * 2 ** -q, fr * 2 ** q, .15)
    return out
def noise(d, r): return r.standard_normal(int(SR * d))
def tone(f, d, harm=(1,), vib=0, vr=5): t = t_(d); f = np.broadcast_to(f, t.shape) * (1 + vib * np.sin(2 * np.pi * vr * t)); p = 2 * np.pi * np.cumsum(f) / SR; return sum(a * np.sin(p * (i + 1)) for i, a in enumerate(harm))
def bell(f, d, parts=((1, 1, 1), (2.0, .6, .7), (2.76, .5, .55), (3.98, .3, .4), (5.4, .22, .28), (8.2, .12, .15)), a=.002): t = t_(d); return sum(g * np.sin(2 * np.pi * f * k * t + k) * np.exp(-5 * t / (d * dd)) for k, g, dd in parts) * np.minimum(1, t / a)
def pluck(f, d, r, bright=.5, damp=.996):  # Karplus-Strong string
    n = int(SR * d); N = max(2, int(round(SR / f - .5))); b = r.uniform(-1, 1, N); b = b * (1 - bright) + bright * np.sign(b) * np.abs(b) ** .5; b -= b.mean(); reps = n // N + 2; out = np.zeros(reps * N); cur = b
    for i in range(reps): out[i * N:(i + 1) * N] = cur; cur = damp * .5 * (cur + np.roll(cur, 1))
    out = out[:n]; body = filt(out, 90, 5200, .5) + .35 * filt(out, 180, 420, .2); return body * np.minimum(1, t_(d)[:n] / .001) * np.minimum(1, (d - t_(d)[:n]) / .05)
def reverb(x, d=1.6, mix=.28, r=None, lo=200, hi=5000): r = r or R('rv'); n = int(SR * d); ir = filt(r.standard_normal(n) * np.exp(-6 * np.arange(n) / n), lo, hi); L = len(x) + n; y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L); return np.concatenate([x, np.zeros(n)]) * (1 - mix) + y / (np.abs(y).max() + 1e-9) * np.abs(x).max() * mix * 1.6
def mix(*xs): n = max(len(x) for x in xs); o = np.zeros(n); [o.__setitem__(slice(0, len(x)), o[:len(x)] + x) for x in xs]; return o
def at(x, d): return np.concatenate([np.zeros(int(SR * d)), x])
def norm(x, p=.89): return x / (np.abs(x).max() + 1e-9) * p
sat = lambda x, g=2: np.tanh(x * g) / np.tanh(g)
S = {}
def snd(name, vol=1.0, pitch=(.95, 1.05), rng=None, cat='player'):
    def d(fn): S[name] = (fn, vol, pitch, rng, cat); return fn
    return d
def boom(d=1., f0=110, f1=34, g=2.2): t = t_(d); f = f1 + (f0 - f1) * np.exp(-t * 14); return sat(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-4.4 * t / d), g)
def crackle(d, r, dens=90, lo=1500): x = np.zeros(int(SR * d)); i = r.integers(0, len(x), int(dens * d)); x[i] = r.uniform(-1, 1, len(i)); return filt(np.convolve(x, np.exp(-np.arange(200) / 30))[:len(x)], lo)

@snd('sword_swing', .8, (.9, 1.15))
def _(): r = R('ss'); x = sweep(noise(.32, r), 900, 5200) * np.sin(np.pi * np.clip(t_(.32) / .3, 0, 1)) ** 2; return mix(x * 2, at(bell(2900, .3) * .05, .05))
@snd('sword_qi', .9)
def _(): r = R('sq'); x = sweep(noise(.7, r), 5200, 700) * env(int(SR * .7), .01, .5); return reverb(mix(norm(x) * .8, bell(1760, .7) * .12, tone(np.linspace(900, 300, int(SR * .7)), .7, (1, .4)) * env(int(SR * .7), .01, .35) * .25), .8, .25)
@snd('sword_draw', .8)
def _(): r = R('sd'); return reverb(mix(norm(sweep(noise(.5, r), 1800, 9000)) * .35 * np.linspace(.2, 1, int(SR * .5)), at(bell(2637, 1.4, ((1, 1, 1), (1.51, .6, .8), (2.32, .5, .6), (3.7, .3, .4))) * .35, .3)), 1.2, .3)
@snd('sword_rain', .9)
def _(): r = R('sr'); return reverb(mix(*[at(mix(norm(sweep(noise(.25, r), 6000, 1500)) * .5, bell(r.uniform(1800, 3600), .4) * .16), r.uniform(0, 1.3)) for _ in range(16)]), 1., .25)
@snd('fist_hit', .9, (.85, 1.1))
def _(): r = R('fh'); return mix(boom(.28, 190, 60), norm(filt(noise(.08, r), 400, 3000)) * env(int(SR * .08), .001, .04) * .7)
@snd('palm_boom', 1.0)
def _(): r = R('pb'); return reverb(mix(boom(1.1, 140, 32, 3), norm(filt(noise(.6, r), 80, 900)) * env(int(SR * .6), .004, .3) * .6), 1.2, .3)
@snd('ground_slam', 1.0)
def _(): r = R('gs'); return reverb(mix(boom(1.4, 90, 26, 3.4), norm(filt(noise(1.2, r), 60, 600)) * env(int(SR * 1.2), .01, .6) * .7, at(norm(crackle(1., r, 160, 500)) * env(int(SR * 1.), .01, .6) * .35, .05)), 1.2, .25)
@snd('dash', .7, (.95, 1.15))
def _(): r = R('ds'); return norm(sweep(noise(.38, r), 500, 3400)) * np.sin(np.pi * np.clip(t_(.38) / .37, 0, 1)) ** 1.5
@snd('fire_burst', .9)
def _(): r = R('fb'); n = noise(1.2, r); return mix(norm(filt(n, 90, 1100)) * env(len(n), .03, .7) * (1 + .3 * np.sin(2 * np.pi * 11 * t_(1.2))), norm(crackle(1.2, r, 70)) * .3 * env(len(n), .01, 1), boom(.5, 120, 45) * .5)
@snd('ice_shatter', .85)
def _(): r = R('is'); return reverb(mix(*[at(bell(r.uniform(2200, 5400), r.uniform(.2, .6)) * r.uniform(.1, .3), r.uniform(0, .28) ** 1.4) for _ in range(18)], norm(filt(noise(.3, r), 3000)) * env(int(SR * .3), .001, .1) * .35), 1., .3)
@snd('water_wave', .85)
def _(): r = R('ww'); n = noise(1.5, r); t = t_(1.5); return norm(filt(n, 200, 2400)) * np.sin(np.pi * np.clip(t / 1.45, 0, 1)) ** 1.3 * (.8 + .2 * np.sin(2 * np.pi * 3 * t))
@snd('wind_gust', .75)
def _(): r = R('wg'); n = noise(1.6, r); return norm(sweep(n, 300, 1100, .6, 40)) * np.sin(np.pi * np.clip(t_(1.6) / 1.58, 0, 1))
@snd('wood_grow', .8)
def _(): r = R('wd'); return mix(*[at(norm(filt(noise(.09, r), 300, 1800)) * env(int(SR * .09), .002, .03) * r.uniform(.3, .8), k * .055 + r.uniform(0, .03)) for k in range(12)], norm(filt(noise(.8, r), 80, 400)) * .3 * env(int(SR * .8), .1, .5))
@snd('void_implode', .95)
def _(): r = R('vi'); t = t_(1.1); up = norm(sweep(noise(1.1, r), 200, 3500)) * (t / 1.1) ** 2.4; return reverb(mix(up * .7, tone(60 + 200 * (t / 1.1) ** 2, 1.1, (1, .5, .3)) * (t / 1.1) ** 2 * .5, at(boom(1.3, 80, 24, 3.4), 1.05)), 1.4, .3)
@snd('soul_wail', .7)
def _(): t = t_(1.5); f = 520 + 160 * np.sin(2 * np.pi * 1.1 * t) - 180 * t; x = tone(f, 1.5, (1, .5, .35, .2), .02, 6) * np.sin(np.pi * t / 1.5) ** .8; return reverb(mix(filt(x, 300, 2400) * .5, filt(tone(f * 1.06, 1.5, (1, .4)), 300, 2400) * .3 * np.sin(np.pi * t / 1.5)), 1.8, .5)
@snd('light_chime', .8)
def _(): return reverb(mix(*[at(bell(f, 1.2) * .22, i * .06) for i, f in enumerate((1046, 1318, 1568, 2093))]), 1.6, .4)
@snd('dark_pulse', .85)
def _(): r = R('dp'); t = t_(1.1); return reverb(mix(tone(70 - 20 * t, 1.1, (1, .7, .5, .3)) * env(len(t), .02, .6), norm(filt(noise(1.1, r), 100, 500)) * env(len(t), .05, .5) * .4), 1.4, .35)
@snd('shield_on', .8)
def _(): t = t_(.8); return reverb(mix(bell(392, 1.6) * .5, bell(587, 1.4) * .3, tone(np.linspace(300, 620, len(t)), .8, (1, .3)) * env(len(t), .05, .4) * .2), 1.4, .3)
@snd('shield_break', .9)
def _(): r = R('sb'); return reverb(mix(bell(330, .8) * .5, *[at(bell(r.uniform(900, 2600), .4) * .2, r.uniform(0, .2)) for _ in range(9)], boom(.4, 160, 60) * .4), 1., .3)
@snd('heal', .7)
def _(): return reverb(mix(*[at(bell(f, 1.1, ((1, 1, 1), (2, .3, .6), (3, .1, .4)), .03) * .3, i * .1) for i, f in enumerate((523, 659, 784, 1046))]), 1.6, .4)
@snd('thunder', 1.0, (.85, 1.1), 64, 'weather')
def _(): r = R('th'); d = 2.8; n = noise(d, r); t = t_(d); rum = norm(filt(n, 30, 240)) * np.exp(-1.5 * t) * (1 + .6 * np.sin(2 * np.pi * (3 + 2 * np.sin(t * 2)) * t)); ck = norm(filt(noise(.35, r), 700, 7000)) * env(int(SR * .35), .001, .12); return sat(mix(rum * .9, ck * .9, at(ck * .5, .09), boom(1.2, 130, 28, 3) * .8), 1.6)
@snd('thunder_charge', .8, (1, 1), 48)
def _(): r = R('tc'); t = t_(1.6); return mix(norm(crackle(1.6, r, 240, 2200)) * (t / 1.6) ** 1.6 * .7, tone(90 + 260 * (t / 1.6) ** 2, 1.6, (1, .6, .5, .3, .2)) * (t / 1.6) ** 2 * .3)
@snd('pulse', .8, (1, 1))
def _(): return reverb(bell(784, 1.2, ((1, 1, 1), (2, .4, .6), (3.01, .15, .3)), .004) * .7, 1.4, .35)
@snd('pulse_perfect', .85, (1, 1))
def _(): return reverb(mix(bell(1046, 1.4, ((1, 1, 1), (2, .4, .6), (3.01, .2, .3)), .004) * .5, at(bell(1568, 1.4) * .32, .08)), 1.8, .4)
@snd('pulse_miss', .6, (1, 1))
def _(): return bell(196, .6, ((1, 1, 1), (1.42, .6, .6)), .004) * .7
@snd('meditate_loop', .5, (1, 1), None, 'ambient')
def _():
    d = 9.6; t = t_(d); x = sum(a * np.sin(2 * np.pi * round(f * d) / d * t + p) * (.65 + .35 * np.sin(2 * np.pi * k / d * t + p * 2)) for f, a, k, p in ((65.4, 1, 1, 0), (98, .7, 2, 1), (130.8, .5, 1, 2), (196, .3, 3, 3), (261.6, .18, 2, 4), (392, .10, 1, 5), (523.2, .05, 3, 1))); return norm(x, .6)
@snd('break_start', .95, (1, 1), 48)
def _(): r = R('bs'); t = t_(3); k = t / 3; return reverb(mix(tone(80 * 2 ** (k * 2), 3, (1, .5, .3, .2)) * k ** 1.5 * .5, norm(sweep(noise(3, r), 200, 4000)) * k ** 2 * .4, *[at(bell(523 * 2 ** (i / 6), .7) * .2 * (i / 9), 3 * (1 - .8 ** i) * .9) for i in range(1, 9)]), 1.5, .35)
@snd('break_success', 1.0, (1, 1), 64)
def _(): r = R('bk'); return reverb(mix(boom(2, 110, 30, 3) * .8, bell(98, 4, ((1, 1, 1), (1.52, .7, .9), (2.1, .6, .8), (2.93, .5, .6), (4.1, .3, .4))) * .7, *[at(bell(f, 2) * .2, .15 + i * .11) for i, f in enumerate((523, 659, 784, 1046, 1318, 1568))]), 2.4, .4)
@snd('break_fail', .95, (1, 1), 48)
def _(): r = R('bf'); t = t_(1.8); return reverb(mix(tone(300 * 2 ** (-t * 2), 1.8, (1, .6, .5, .3)) * env(len(t), .01, .9) * .5, boom(1.2, 100, 30, 3) * .7, norm(crackle(1., r, 200, 800)) * .3), 1.4, .3)
@snd('gong', 1.0, (1, 1), 64)
def _(): return reverb(bell(82, 5, ((1, 1, 1), (1.48, .8, .9), (1.94, .7, .8), (2.55, .6, .7), (3.3, .45, .5), (4.7, .35, .35), (6.9, .2, .2)), .01), 2.4, .35)
@snd('temple_bell', .9, (1, 1), 48)
def _(): return reverb(bell(196, 4.5, ((1, 1, 1), (2.0, .5, .8), (2.4, .5, .7), (3.0, .3, .5), (4.5, .2, .3)), .003), 2.4, .3)
@snd('quest_new', .8, (1, 1))
def _(): r = R('qn'); return reverb(mix(*[at(pluck(f, 1.4, r) * .5, i * .13) for i, f in enumerate((440, 587, 659))]), 1.4, .3)
@snd('quest_done', .9, (1, 1))
def _(): r = R('qd'); return reverb(mix(*[at(pluck(f, 1.8, r) * .5, i * .11) for i, f in enumerate((440, 523, 659, 784, 880))], at(bell(1760, 1.8) * .12, .5), at(bell(880, 1.8) * .15, .5)), 1.8, .35)
@snd('page', .6, (.95, 1.1))
def _(): r = R('pg'); return norm(filt(noise(.22, r), 1200, 6000)) * np.sin(np.pi * np.clip(t_(.22) / .21, 0, 1)) ** 2 * .7
@snd('coin', .7, (.95, 1.1))
def _(): return mix(bell(2093, .5) * .4, at(bell(2637, .6) * .4, .07))
@snd('hammer', .8, (.92, 1.08))
def _(): r = R('hm'); return reverb(mix(bell(620, .7, ((1, 1, 1), (2.7, .7, .5), (4.3, .5, .3), (6.8, .3, .2))) * .6, norm(filt(noise(.05, r), 1500)) * .5, boom(.2, 200, 90) * .5), .7, .2)
@snd('furnace', .7, (.95, 1.05))
def _(): r = R('fu'); t = t_(1.6); return mix(norm(filt(noise(1.6, r), 60, 500)) * .6 * np.sin(np.pi * t / 1.6), *[at(tone(np.linspace(180, r.uniform(300, 600), int(SR * .09)), .09) * env(int(SR * .09), .01, .05) * .3, r.uniform(0, 1.4)) for _ in range(12)])
@snd('pill_done', .9, (1, 1))
def _(): return reverb(mix(bell(659, 1.6) * .4, at(bell(988, 1.6) * .35, .1), at(bell(1318, 2) * .3, .2), boom(.4, 160, 60) * .3), 1.6, .35)
@snd('pill_fail', .9, (.9, 1))
def _(): r = R('pf'); return mix(boom(.9, 130, 40, 3), norm(filt(noise(.8, r), 200, 2600)) * env(int(SR * .8), .002, .3) * .5)
@snd('stone_grind', .8, (.9, 1.05), 32)
def _(): r = R('sg'); t = t_(1.8); return norm(filt(noise(1.8, r), 80, 700) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 17 * t + 4 * np.sin(t * 9))))) * np.sin(np.pi * t / 1.8) ** .5
def growl(name, f0, d, rough, hi, seed):
    r = R(seed); t = t_(d); f = f0 * (1 + .35 * np.sin(np.pi * t / d) + .05 * filt(noise(d, r), 0, 12) / .05 * .02); p = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(p * k + r.uniform(0, 6)) / k ** .7 for k in range(1, 14)); am = 1 + rough * np.sign(np.sin(2 * np.pi * (24 + 8 * np.sin(t * 5)) * t)) * .5; return reverb(sat(norm(filt(x * am + filt(noise(d, r), 200, hi) * 3, 60, hi)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6, 2.2), 1.3, .25)
@snd('roar_big', 1.0, (.85, 1), 56, 'hostile')
def _(): return growl('b', 62, 2.2, .9, 1500, 'rb')
@snd('roar_ape', 1.0, (.9, 1.05), 48, 'hostile')
def _(): return growl('a', 105, 1.6, .8, 1900, 'ra')
@snd('roar_maw', 1.0, (.8, .95), 56, 'hostile')
def _(): x = growl('m', 44, 2.6, 1, 900, 'rm'); return mix(x, at(x * .4, .2))
@snd('beast_growl', .8, (.9, 1.2), 24, 'hostile')
def _(): return growl('g', 95, .8, .7, 1700, 'bg')
@snd('wolf_howl', .8, (.9, 1.1), 48, 'neutral')
def _(): t = t_(2.2); f = 300 + 260 * np.clip(t / .5, 0, 1) - 130 * np.clip((t - 1.4) / .8, 0, 1); return reverb(filt(tone(f, 2.2, (1, .45, .25, .12), .008, 5), 200, 2600) * np.sin(np.pi * t / 2.2) ** .6 * .7, 1.8, .45)
@snd('screech', .9, (.9, 1.1), 56, 'hostile')
def _(): r = R('sc'); t = t_(1.1); f = 1500 - 500 * t + 300 * np.sin(np.pi * t / 1.1); return reverb(mix(filt(tone(f, 1.1, (1, .7, .6, .4, .3), .03, 34), 700, 7000) * np.sin(np.pi * t / 1.1) ** .5 * .4, norm(filt(noise(1.1, r), 1500, 6000)) * .15 * np.sin(np.pi * t / 1.1)), 1.6, .4)
@snd('hiss', .7, (.9, 1.1), 24, 'hostile')
def _(): r = R('hs'); t = t_(.9); return norm(filt(noise(.9, r), 2500, 9000)) * np.sin(np.pi * t / .9) ** .7 * (1 + .3 * np.sin(2 * np.pi * 30 * t))
@snd('chitter', .7, (.9, 1.2), 24, 'hostile')
def _(): r = R('ct'); return mix(*[at(norm(filt(noise(.03, r), 1200, 5000)) * env(int(SR * .03), .001, .012) * r.uniform(.4, 1), k * .035 + r.uniform(0, .012)) for k in range(16)])
@snd('fox_cry', .7, (.95, 1.15), 32, 'neutral')
def _(): t = t_(.7); return reverb(filt(tone(900 + 500 * np.sin(np.pi * t / .7), .7, (1, .5, .2), .01, 9), 500, 4000) * np.sin(np.pi * t / .7) * .6, 1.2, .35)
@snd('war_drum', 1.0, (1, 1), 64)
def _(): r = R('wdm'); return reverb(mix(*[at(mix(boom(.7, 130, 52, 2.6), norm(filt(noise(.05, r), 300, 2000)) * .25) * v, k) for k, v in ((0, 1), (.42, .6), (.63, .6), (.84, 1))]), 1.2, .25)
@snd('ascend', 1.0, (1, 1), 64)
def _(): return reverb(mix(*[at(bell(f, 3) * .22, i * .16) for i, f in enumerate((261, 392, 523, 659, 784, 1046, 1318, 1568, 2093))], bell(65, 5, ((1, 1, 1), (2, .5, .8), (3, .4, .6))) * .6), 2.8, .5)
@snd('time_stop', .9, (1, 1), 48)
def _(): t = t_(1.3); x = mix(bell(1400, 1.3) * .3, tone(800 * 2 ** (-t * 3), 1.3, (1, .5)) * env(len(t), .01, .8) * .5); return reverb(mix(x[::-1] * .5, at(x, 1.1)), 1.6, .4)

# ------------------------------------------------------------------ music: pentatonic guzheng, flute, drums, pads
PENTA = [0, 2, 4, 7, 9]
def note(root, k): return root * 2 ** ((PENTA[k % 5] + 12 * (k // 5)) / 12)
def flute(f, d, r): t = t_(d); x = tone(f, d, (1, .35, .16, .05), .006 * np.clip(t / .5, 0, 1), 5.2) + .10 * norm(filt(noise(d, r), f, f * 3)); return x * np.minimum(1, t / .09) * np.minimum(1, (d - t) / .16) * .55
def pad(f, d): t = t_(d); return sum(np.sin(2 * np.pi * f * k * (1 + dt) * t) / k ** 1.4 for k in (1, 2, 3) for dt in (-.002, .0025)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .7 * .075
def song(seed, root, bpm, bars, dens, drums=0, fl=.6, padv=1., minor=False, low=False):
    r = R(seed); b = 60 / bpm; L = bars * 4 * b; out = np.zeros(int(SR * (L + 6))); scale = [0, 3, 5, 7, 10] if minor else PENTA
    def nt(k): return root * 2 ** ((scale[k % 5] + 12 * (k // 5)) / 12)
    def put(x, tm, v=1.): i = int(SR * tm); e = min(len(out), i + len(x)); out[i:e] += x[:e - i] * v
    prog = r.choice([0, 3, 2, 4, 1], (bars + 3) // 4); motif = [int(q) for q in np.clip(np.cumsum(r.integers(-2, 3, 8)) + 6, 3, 11)]
    for bar in range(bars):
        t0 = bar * 4 * b; ch = int(prog[bar // 4]) if bar % 4 < 3 else 0
        if bar % 2 == 0: put(pad(nt(ch) / 2, 8 * b), t0, padv); put(pad(nt(ch + 2) / 2, 8 * b), t0, padv * .8); put(pluck(nt(ch) / 2, 3.2, r, .3, .998), t0, .5)
        else: put(pluck(nt(ch + 2) / 2, 2.6, r, .3, .998), t0, .35)
        ph = bar % 8
        for i in range(8):  # guzheng line: motif, answered and varied
            if r.random() < dens * (1 if ph < 6 else .6):
                k = motif[(i + (ph // 2) * 2) % 8] + (ch if ph % 4 == 2 else 0) + (r.integers(-1, 2) if ph >= 4 else 0); v = .42 + .16 * (i % 4 == 0); put(pluck(nt(int(max(0, k))), 2.2, r, .55), t0 + i * b / 2 + r.uniform(0, .012), v)
                if r.random() < .10: [put(pluck(nt(int(max(0, k)) + j), 1.4, r, .5), t0 + i * b / 2 - .05 * (3 - j), .2) for j in range(1, 4)]
        if fl and 2 <= ph and r.random() < fl:
            tt = t0 + (0 if r.random() < .6 else b)
            for dur in ((2, 1), (1, 1, 1), (3,), (1.5, 1.5))[r.integers(4)]: put(flute(nt(int(motif[r.integers(8)]) + (0 if low else 0)), dur * b * .96, r), tt, .30); tt += dur * b
        if drums:
            for i in range(8):
                if i in (0, 3, 4) or (drums > 1 and r.random() < .5): put(mix(boom(.45, 120, 50, 2.4), norm(filt(noise(.03, r), 400, 2600)) * .2), t0 + i * b / 2, (.55 if i in (0, 4) else .32) * min(1, drums))
                if drums > 1 and i % 2: put(norm(filt(noise(.05, r), 3500)) * env(int(SR * .05), .001, .02), t0 + i * b / 2, .10)
        if bar % 16 == 0: put(bell(nt(0) / 2, 4) * .25, t0, .5)
    out = reverb(out, 2.4, .26, r); n = int(SR * (L + 4)); out = out[:n]; f = int(SR * 3.); out[-f:] *= np.linspace(1, 0, f) ** 1.4; return norm(out, .8)
MUSIC = dict(village=lambda: song('village-river', 220, 76, 24, .62, 0, .5), sect=lambda: song('cloud-sect', 196, 68, 22, .5, 0, .7, 1.3), wild=lambda: song('long-road', 174.6, 72, 22, .42, 0, .55, 1.4), dread=lambda: song('no-floor', 146.8, 58, 18, .3, .5, .35, 2.2, True, True), heaven=lambda: song('ninth-gate', 261.6, 66, 20, .55, 0, .8, 1.6), battle=lambda: song('hundred-birds', 196, 132, 40, .85, 1.4, .35, .8, True))

def write(name, x, q, out):
    x = np.clip(x, -1, 1); p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', str(q), '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', out], input=(x * 32767).astype('<i2').tobytes()); assert p.returncode == 0, name
def main(root):
    os.makedirs(root + '/sounds/poti', exist_ok=True); os.makedirs(root + '/sounds/music/poti', exist_ok=True); from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor() as ex: list(ex.map(_one, [(k, root) for k in list(S) + ['music.' + m for m in MUSIC]]))
def _one(a):
    k, root = a
    if k.startswith('music.'): write(k, MUSIC[k[6:]](), 1, f'{root}/sounds/music/poti/{k[6:]}.ogg')
    else: write(k, norm(S[k][0]()), 2, f'{root}/sounds/poti/{k}.ogg')
def definitions():
    d = {}
    for k, (_, vol, pitch, rng, cat) in S.items():
        e = {'category': cat, 'sounds': [{'name': f'sounds/poti/{k}', 'volume': vol, 'pitch': round(sum(pitch) / 2, 3), 'load_on_low_memory': True}]}
        if rng: e['max_distance'] = float(rng); e['min_distance'] = 8.0
        d['poti.' + k] = e
    for m in MUSIC: d['poti.music.' + m] = {'category': 'music', 'sounds': [{'name': f'sounds/music/poti/{m}', 'stream': True, 'volume': .32, 'load_on_low_memory': False}]}
    return d
def variation():
    """How far each sound may drift from its pitch. The file format takes one number, so core/fx.js adds the drift."""
    return {k: round((p[1] - p[0]) / (p[1] + p[0]), 3) for k, (_, _, p, _, _) in S.items() if p[0] != p[1]}
if __name__ == '__main__': main(sys.argv[1])
