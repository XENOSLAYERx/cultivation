"""Item icon shapes. Each function draws one 32x32 icon: f(canvas, ramp, option)."""
import numpy as np
from pix import Canvas, RAMPS
S = {}
def shape(f): S[f.__name__.rstrip('_')] = f; return f

@shape
def book(c, r, o=None):
    c.fill(c.poly([(6, 5), (24, 3), (27, 6), (27, 27), (9, 29), (6, 26)]), 'paper', .8)
    c.fill(c.poly([(5, 4), (23, 2), (23, 25), (5, 27)]), r, c.grad(5, 3, 24, 27, .75, .25))
    c.fill(c.poly([(5, 4), (8, 4), (8, 27), (5, 27)]), r, .1, False)
    c.fill(c.ellipse(15, 14, 5.4) & ~c.ellipse(15, 14, 4), 'gold', .7, False); c.fill(c.ellipse(15, 14, 2.4), 'gold', c.ellipse_shade(15, 14, 2.4), False)
    c.dots([(10, 6), (21, 5), (10, 23), (21, 22)], RAMPS['gold'][4]); c.fill(c.line(17, 26, 17, 31, .8), 'red', .6, False)
@shape
def seal(c, r, o=None):
    c.fill(c.poly([(6, 17), (26, 17), (26, 28), (6, 28)]), r, c.grad(6, 17, 26, 28, .8, .2))
    c.fill(c.poly([(9, 13), (23, 13), (25, 17), (7, 17)]), r, .85); c.fill(c.ellipse(16, 9, 5, 5), r, c.ellipse_shade(16, 9, 5))
    c.fill(c.poly([(6, 27), (26, 27), (26, 29), (6, 29)]), 'red', .5); c.fill(c.line(12, 9, 20, 9, .7), r, .1, False)
    g = RAMPS['gold'][4]; c.dots([(11, 20), (12, 20), (13, 20), (11, 22), (13, 22), (11, 24), (12, 24), (13, 24), (17, 20), (18, 21), (19, 22), (18, 23), (17, 24), (20, 20), (20, 24), (21, 22)], g); c.sparkle(13, 7, 1)
@shape
def slip(c, r, n=1):
    c.fill(c.poly([(9, 3), (23, 3), (24, 5), (24, 27), (23, 29), (9, 29), (8, 27), (8, 5)]), r, c.grad(8, 3, 26, 29, .85, .25))
    ink = RAMPS['gold'][5]
    c.fill(c.line(11, 6, 21, 6, .6), 'gold', .7, False); c.fill(c.line(11, 26, 21, 26, .6), 'gold', .7, False)
    pos = {1: [(16, 16)], 2: [(16, 12), (16, 20)], 3: [(16, 11), (12, 20), (20, 20)], 4: [(12, 12), (20, 12), (12, 20), (20, 20)], 5: [(12, 11), (20, 11), (16, 16), (12, 21), (20, 21)], 6: [(12, 10), (20, 10), (12, 16), (20, 16), (12, 22), (20, 22)]}[n]
    for x, y in pos: c.fill(c.ellipse(x, y, 2.3), 'gold', c.ellipse_shade(x, y, 2.6), True); c.dot(x - 1, y - 1, ink)
    c.fill(c.ellipse(16, 1.8, 1.5), 'gold', .6)
@shape
def crystal(c, r, o=None):
    def shard(b, t, w, sh):
        m = c.poly([(b[0] - w, b[1]), (t[0] - w * .8, t[1] + 4), t, (t[0] + w * .8, t[1] + 4), (b[0] + w, b[1])]); mid = (b[0] + t[0]) / 2 + (b[0] - t[0]) * ((c.y - (b[1] + t[1]) / 2) / (b[1] - t[1] + .01))
        c.fill(m, r, np.where(c.x < mid, .85, .35) * sh + c.grad(0, t[1], 0, b[1], .12, -.12))
    shard((9, 27), (6, 13), 3.2, .85); shard((23, 27), (26, 11), 3.2, .85); shard((16, 28), (16, 3), 5, 1)
    c.sparkle(14, 9, 2); c.dots([(8, 17), (24, 16)], RAMPS[r][5])
@shape
def orb(c, r, o=None):
    c.fill(c.ellipse(16, 16, 11.5), r, c.ellipse_shade(16, 16, 11.5))
    a = np.arctan2(c.y - 16, c.x - 16); d = np.hypot(c.x - 16, c.y - 16); sw = np.abs(((a * 1.0 + d * .42) % (np.pi)) - 1.2) < .33
    c.fill(sw & (d < 9.4) & (d > 2.5), r, .92, False); c.fill(c.ellipse(11.5, 11, 2.6, 1.9, -.6), r, .99, False); c.sparkle(11, 10, 1)
@shape
def ingot(c, r, o=None):
    for x, y in ((3, 18), (13, 18), (8, 9)):
        c.fill(c.poly([(x + 3, y), (x + 13, y), (x + 16, y + 9), (x, y + 9)]), r, c.grad(x, y, x + 14, y + 10, .75, .25)); c.fill(c.poly([(x + 4, y + 1), (x + 12, y + 1), (x + 13, y + 3), (x + 3, y + 3)]), r, .95, False)
    c.sparkle(13, 10, 1)
@shape
def gem(c, r, o=None):
    P = [(9, 6), (23, 6), (29, 13), (16, 28), (3, 13)]; c.fill(c.poly(P), r, .5)
    for tri, s in (([(9, 6), (23, 6), (20, 13), (12, 13)], .92), ([(9, 6), (12, 13), (3, 13)], .7), ([(23, 6), (29, 13), (20, 13)], .4), ([(12, 13), (20, 13), (16, 28)], .62), ([(3, 13), (12, 13), (16, 28)], .8), ([(20, 13), (29, 13), (16, 28)], .22)): c.fill(c.poly(tri), r, s, False)
    c.sparkle(11, 9, 2)
@shape
def droplet(c, r, o=None):
    m = c.ellipse(16, 20, 8.6) | c.poly([(16, 2), (23.6, 16), (8.4, 16)]); c.fill(m, r, np.where(c.y > 13, c.ellipse_shade(16, 20, 9), .62)); c.fill(c.ellipse(12, 20, 1.8, 3.2, .4), r, .99, False); c.sparkle(21, 25, 1)
@shape
def shard(c, r, o=None):
    c.fill(c.poly([(20, 2), (26, 12), (18, 30), (8, 22), (11, 9)]), r, .55); c.fill(c.poly([(20, 2), (17, 14), (11, 9)]), r, .95, False); c.fill(c.poly([(11, 9), (17, 14), (18, 30), (8, 22)]), r, .7, False); c.fill(c.poly([(20, 2), (26, 12), (18, 30), (17, 14)]), r, .28, False); c.sparkle(15, 10, 1)
@shape
def cloth(c, r, o=None):
    c.fill(c.poly([(4, 9), (22, 5), (28, 12), (28, 25), (10, 28), (4, 22)]), r, .5 + .35 * np.sin(c.x * .75 + c.y * .35)); c.fill(c.poly([(4, 9), (22, 5), (28, 12), (10, 15)]), r, .85 + .1 * np.sin(c.x)); c.fill(c.line(5, 21, 10, 26, .6), 'gold', .7, False); c.fill(c.line(10, 26, 27, 23, .6), 'gold', .7, False)
@shape
def fang(c, r, o=None):
    c.fill(c.poly([(6, 4), (17, 3), (22, 10), (25, 28), (15, 21), (8, 13)]), r, c.grad(7, 6, 24, 24, .95, .15)); c.fill(c.poly([(5, 3), (18, 2), (19, 7), (6, 9)]), 'wood', .5); c.fill(c.line(10, 11, 21, 23, .5), r, .98, False)
@shape
def antler(c, r, o=None):
    for a in ((16, 29, 13, 16), (13, 16, 6, 6), (13, 16, 18, 8), (18, 8, 16, 2), (10, 11, 3, 12), (14, 20, 24, 14), (24, 14, 28, 6)):
        d, t, s = c.seg(*a); c.fill(d <= 1.7, r, .55 - s * .22 + (29 - c.y) * .012)
    c.dots([(6, 5), (16, 2), (28, 6), (3, 12)], RAMPS['ember'][5])
@shape
def scale(c, r, o=None):
    c.fill(c.poly([(16, 2), (27, 9), (26, 21), (16, 30), (6, 21), (5, 9)]), r, c.grad(8, 4, 24, 28, .85, .2))
    for k in range(3): m = np.abs(np.hypot(c.x - 16, (c.y - 30) * .9) - (8 + k * 6)) < .7; c.fill(m & (c.px[..., 3] > 0) & c.poly([(16, 4), (25, 10), (24, 20), (16, 28), (8, 20), (7, 10)]), r, .95 if k % 2 else .15, False)
    c.sparkle(12, 9, 1)
@shape
def feather(c, r, o=None):
    d, t, s = c.seg(5, 28, 26, 4); w = 6.2 * np.sin(np.clip(t * 1.1 + .08, 0, 1) * np.pi) ** .7; m = (np.abs(s) < w) & (d < 7) & (t > .16)
    c.fill(m, r, .55 - s * .05 + .16 * np.sin(t * 60)); c.fill(c.line(4, 29, 25, 5, .6), 'bone', .85); c.dots([(14, 24), (22, 15), (9, 18)], (0, 0, 0), 0); c.sparkle(23, 6, 1)
@shape
def dust(c, r, o=None):
    c.fill(c.poly([(4, 26), (9, 19), (13, 17), (16, 13), (20, 18), (25, 21), (28, 26)]), r, c.grad(9, 13, 22, 27, .8, .25)); c.noise(3, .5); rng = np.random.default_rng(5)
    for x, y in rng.integers(4, 28, (16, 2)): c.dot(x, y * .6, RAMPS[r][rng.integers(3, 6)])
@shape
def token(c, r, o=None):
    c.fill(c.ellipse(16, 17, 12), r, c.ellipse_shade(16, 17, 14)); c.fill(c.ellipse(16, 17, 9.4) & ~c.ellipse(16, 17, 8.2), r, .15, False); c.fill(c.ellipse(16, 4, 3) & ~c.ellipse(16, 4, 1.4), r, .6)
    c.fill(c.line(11, 22, 21, 12, 1.1), r, .97, False); c.fill(c.line(11, 14, 15, 11, .8), r, .97, False); c.fill(c.line(18, 23, 22, 19, .8), r, .97, False)
@shape
def talisman(c, r, o=None):
    c.fill(c.poly([(9, 2), (23, 2), (23, 28), (20, 30), (16, 28), (12, 30), (9, 28)]), 'paper', c.grad(9, 2, 24, 30, .95, .45)); R = r if r != 'bone' else None
    if R:
        c.fill(c.ellipse(16, 8, 3.4) & ~c.ellipse(16, 8, 2), R, .5, False)
        for a in ((16, 11, 16, 25), (12, 14, 20, 14), (12, 14, 12, 18), (20, 14, 20, 18), (12, 18, 20, 21), (13, 24, 19, 24)): c.fill(c.line(*a, .75), R, .45, False)
        c.sparkle(16, 8, 1, RAMPS[R][4])
    else: c.fill(c.line(11, 5, 21, 5, .5), 'red', .4, False)
@shape
def key(c, r, o=None):
    c.fill(c.ellipse(10, 10, 7) & ~c.ellipse(10, 10, 3.2), r, c.ellipse_shade(10, 10, 8)); d, t, s = c.seg(14, 14, 27, 27); c.fill(d < 1.8, r, .55 - s * .2)
    c.fill(c.line(22, 24, 19, 27, 1.2), r, .5); c.fill(c.line(26, 27, 23, 30, 1.2), r, .5); c.sparkle(7, 7, 1)
def _stem(c, pts, r='leaf', w=1.1):
    for a, b in zip(pts, pts[1:]): d, t, s = c.seg(*a, *b); c.fill(d <= w, r, .45 - s * .2)
def _leaf(c, x0, y0, x1, y1, w, r='leaf'):
    d, t, s = c.seg(x0, y0, x1, y1); m = (np.abs(s) < w * np.sin(np.clip(t, .02, 1) * np.pi)) & (d < w); c.fill(m, r, .6 - np.sign(s) * .18 + .1 * t)
@shape
def flower(c, r, o=None):
    _stem(c, [(16, 31), (15, 22), (16, 14)]); _leaf(c, 15, 26, 5, 20, 2.6); _leaf(c, 15, 24, 26, 19, 2.6)
    for k in range(6):
        a = k * np.pi / 3 + .3; x, y = 16 + 6.2 * np.cos(a), 11 + 5.4 * np.sin(a); c.fill(c.ellipse(x, y, 4.6, 3, a), r, c.ellipse_shade(x - 1, y - 1, 5) + .05)
    for k in range(5):
        a = k * np.pi / 2.5 + .7; x, y = 16 + 3 * np.cos(a), 10.6 + 2.6 * np.sin(a); c.fill(c.ellipse(x, y, 2.8, 2, a), r, .88, False)
    c.fill(c.ellipse(16, 10.6, 2.2), 'gold', c.ellipse_shade(16, 10.6, 2.4), False); c.sparkle(11, 6, 1)
@shape
def leaf(c, r, o=None):
    ram = 'leaf' if r == 'crimson' else r
    for (x, y, w) in ((5, 14, 3.2), (27, 12, 3.2), (9, 5, 3.2), (23, 4, 3.2)): _leaf(c, 16, 24, x, y, w, ram)
    _leaf(c, 16, 28, 16, 2, 3.8, r); _stem(c, [(16, 31), (16, 20)], ram); c.fill(c.line(16, 24, 16, 6, .45), r, .95, False); c.sparkle(20, 8, 1)
@shape
def root(c, r, o=None):
    for k in (-1, 0, 1): _leaf(c, 16, 10, 16 + 8 * k, 1 + 2 * abs(k), 2.4)
    d, t, s = c.seg(16, 10, 16, 27); m = np.abs(c.x - 16) < 5.6 - np.clip((c.y - 11) * .27, 0, 5); m &= (c.y > 9) & (c.y < 29); c.fill(m, 'bone' if r == 'jade' else r, .62 - (c.x - 16) * .07 + .1 * np.sin(c.y * 2.2))
    for a in ((13, 18, 7, 24), (19, 17, 25, 22), (14, 23, 10, 30), (18, 23, 21, 30)): c.fill(c.line(*a, .95), 'bone' if r == 'jade' else r, .5)
    c.dots([(14, 14), (18, 14)], (30, 24, 20)); c.dots([(15, 17), (16, 17), (17, 17)], (120, 70, 50))
@shape
def mushroom(c, r, o=None):
    c.fill(c.poly([(13, 16), (19, 16), (20, 29), (12, 29)]), 'bone', .8 - (c.x - 13) * .06); c.fill(c.ellipse(16, 14, 12, 9) & (c.y < 17), r, c.ellipse_shade(16, 15, 12, 10)); c.fill(c.poly([(6, 16), (26, 16), (22, 19), (10, 19)]), 'bone', .45); c.dots([(10, 11), (11, 11), (17, 8), (18, 8), (17, 9), (22, 13), (14, 14)], RAMPS[r][5]); c.fill(c.ellipse(25, 24, 4, 3) & (c.y < 25), r, .7); c.fill(c.line(25, 25, 25, 29, 1), 'bone', .7)
@shape
def grass(c, r, o=None):
    for x0, x1, y1, w in ((14, 4, 9, 2), (18, 28, 8, 2), (15, 10, 3, 2.1), (17, 22, 2, 2.1), (16, 16, 1, 2.2)): _leaf(c, x0, 30, x1, y1, w, r if x1 in (16, 10, 22) else 'leaf')
    c.sparkle(16, 6, 1); c.sparkle(23, 7, 1, RAMPS['azure'][4])
@shape
def scroll(c, r, o=None):
    c.fill(c.poly([(7, 7), (25, 7), (25, 25), (7, 25)]), 'paper', c.grad(7, 7, 26, 26, .95, .55))
    for y in (7, 25): c.fill(c.line(5, y, 27, y, 2.6), r, .85 - (c.y - y + 2.6) * .15); c.fill(c.line(3, y, 5, y, 1.7), 'gold', .7); c.fill(c.line(27, y, 29, y, 1.7), 'gold', .5)
    for y in (12, 15, 18, 21): c.fill(c.line(10, y, 10 + (11, 9, 12, 7)[y % 4], y, .45), 'ink', .3, False)
    c.fill(c.ellipse(21, 20, 2), 'red', .5, False)
@shape
def pill(c, r, q=0):
    c.fill(c.ellipse(16, 17, 9 + q * .5), r, c.ellipse_shade(16, 17, 9.8 + q * .5)); a = np.arctan2(c.y - 17, c.x - 16); d = np.hypot(c.x - 16, c.y - 17)
    if q >= 1: c.fill((np.abs(((a + d * .5) % (2 * np.pi / 2)) - 1) < .22) & (d < 7.5) & (d > 1.5), r, .97, False)
    if q >= 2: ring = (np.abs(((c.x - 16) / 14) ** 2 + ((c.y - 17) / 5) ** 2 - 1) < .16); c.fill(ring & ((c.y > 17) | (d > 10)), 'ice' if q == 2 else 'gold', .85, False)
    if q >= 3:
        for x, y in ((5, 6), (27, 7), (25, 28)): c.sparkle(x, y, 2, RAMPS['gold'][5])
        c.fill(c.ellipse(16, 17, 2), 'gold', .9, False)
    c.fill(c.ellipse(12.5, 13, 2.2, 1.6, -.6), r, .99, False)
def _blade(c, r, x0, y0, x1, y1, w, taper=.86):
    d, t, s = c.seg(x0, y0, x1, y1); wid = np.where(t > taper, w * (1 - t) / (1 - taper), w); m = (np.abs(s) <= wid) & (d < w + .2); c.fill(m, r, np.where(s < 0, .92, .45) - .15 * (np.abs(s) < .5))
def _hilt(c, x, y, dx=1, g='gold'):
    c.fill(c.line(x - 3.6, y - 3.6, x + 3.6, y + 3.6, 1.35), g, .7); c.fill(c.line(x - 1, y + 1, x - 5.4, y + 5.4, 1.4), 'wood', .5); c.fill(c.ellipse(x - 6.4, y + 6.4, 1.7), g, .8)
@shape
def sword(c, r, o=None): _blade(c, r, 11, 21, 29.5, 2.5, 2.1); _hilt(c, 10.5, 21.5); c.fill(c.line(4, 28, 2.5, 31, .7), 'red', .6, False); c.sparkle(23, 7, 1)
@shape
def saber(c, r, o=None):
    a = c.ellipse(4, 1, 27, 27) & ~c.ellipse(1.5, -1.5, 25.6, 25.6) & (c.x > 11) & (c.y > 2) ; c.fill(a & (c.x - c.y < 27), r, .5 + ((c.x - 4) ** 2 + (c.y - 1) ** 2 > 26 ** 2) * .4); _hilt(c, 10.5, 24, 1)
@shape
def greatsword(c, r, o=None): _blade(c, r, 11, 21, 30, 2, 3.4, .82); _hilt(c, 10.5, 21.5); c.fill(c.ellipse(11.5, 20.5, 1.7), 'crimson', .8); c.fill(c.line(15, 17, 25, 7, .5), 'gold', .9, False); c.sparkle(24, 6, 1)
@shape
def spear(c, r, o=None):
    d, t, s = c.seg(3, 29, 22, 10); c.fill(d <= 1.15, 'wood', .55 - s * .2); _blade(c, r, 20, 12, 30, 2, 2.7, .55); c.fill(c.poly([(18, 9), (23, 14), (19, 19), (15, 17)]), 'red', .55 + .25 * np.sin(c.x * 2)); c.fill(c.line(19, 9, 23, 13, .9), 'gold', .8); c.sparkle(27, 5, 1)
@shape
def gauntlet(c, r, o=None):
    c.fill(c.poly([(8, 17), (21, 17), (23, 29), (9, 29)]), r, c.grad(8, 17, 22, 28, .7, .25)); c.fill(c.poly([(6, 7), (23, 6), (25, 12), (23, 19), (8, 19), (5, 13)]), r, c.grad(6, 6, 24, 19, .88, .35))
    for k in range(4): c.fill(c.ellipse(8 + k * 4.6, 7, 2.3), r, c.ellipse_shade(8 + k * 4.6, 7, 2.6))
    c.fill(c.line(9, 22, 22, 22, .8), 'gold', .7, False); c.fill(c.line(9, 26, 22, 26, .8), 'gold', .7, False); c.fill(c.ellipse(15, 13, 2.4), 'gold', c.ellipse_shade(15, 13, 2.6))
@shape
def staff(c, r, o=None):
    d, t, s = c.seg(4, 30, 20, 11); c.fill(d <= 1.3, 'wood', .55 - s * .2); c.fill((np.abs(np.hypot(c.x - 22, c.y - 9) - 6.4) < 1.3) & ~((c.x > 23) & (c.y < 7)), 'gold', .7); c.fill(c.ellipse(22, 9, 3.6), r, c.ellipse_shade(22, 9, 3.8)); c.sparkle(21, 8, 1); _leaf(c, 14, 18, 8, 13, 1.7, r)
@shape
def fan(c, r, o=None):
    a = np.arctan2(28 - c.y, c.x - 16); d = np.hypot(c.x - 16, c.y - 28); m = (d < 24) & (d > 7) & (a > .55) & (a < 2.6); c.fill(m, r, .55 + .3 * np.sign(np.sin(a * 22)) * .6 + (d > 20) * .2); c.fill((np.abs(d - 21.5) < .8) & m, 'gold', .8, False); c.fill(c.ellipse(16, 15, 3.4), 'gold', .85, False)
    for k in (.62, 1.57, 2.52): c.fill(c.line(16, 28, 16 + 20 * np.cos(k), 28 - 20 * np.sin(k), .55), 'wood', .6, False)
    c.fill(c.ellipse(16, 28, 2), 'gold', .8)
@shape
def crown(c, r, o=None):
    c.fill(c.poly([(5, 25), (3, 9), (10, 16), (16, 4), (22, 16), (29, 9), (27, 25)]), r, c.grad(5, 5, 27, 26, .9, .3)); c.fill(c.poly([(5, 22), (27, 22), (27, 27), (5, 27)]), r, .75); c.fill(c.line(6, 22, 26, 22, .5), r, .12, False)
    for x, y in ((3, 9), (16, 4), (29, 9)): c.fill(c.ellipse(x, y, 1.8), 'gold', .85)
    c.fill(c.ellipse(16, 18, 2.6), 'jade' if r != 'jade' else 'crimson', c.ellipse_shade(16, 18, 3))
@shape
def robe(c, r, o=None):
    c.fill(c.poly([(10, 4), (22, 4), (31, 12), (28, 20), (23, 16), (25, 30), (7, 30), (9, 16), (4, 20), (1, 12)]), r, .62 + .2 * np.sin(c.x * .9) - (c.y - 4) * .008); c.fill(c.poly([(11, 4), (16, 13), (21, 4)]), 'bone', .8, False)
    c.fill(c.line(10.5, 4, 17, 14, .8), 'gold', .75, False); c.fill(c.line(21.5, 4, 15, 14, .8), 'gold', .75, False); c.fill(c.poly([(8, 17), (24, 17), (24, 20), (8, 20)]), 'gold', c.grad(8, 0, 24, 0, .85, .4), False); c.fill(c.line(17, 20, 18, 28, .8), 'gold', .7, False)
@shape
def sash(c, r, o=None):
    c.fill(c.poly([(7, 4), (25, 4), (27, 29), (18, 29), (16, 13), (14, 29), (5, 29)]), r, .62 + .2 * np.sin(c.x * 1.0)); c.fill(c.poly([(7, 4), (25, 4), (25, 8), (7, 8)]), 'gold', .7); c.fill(c.ellipse(16, 6, 2.2), 'jade', .8)
@shape
def boots(c, r, o=None):
    for x in (2, 16): c.fill(c.poly([(x + 3, 6), (x + 11, 6), (x + 11, 18), (x + 14, 22), (x + 14, 26), (x + 2, 26)]), r, c.grad(x + 3, 6, x + 14, 26, .8, .3)); c.fill(c.poly([(x + 2, 25), (x + 14, 25), (x + 14, 28), (x + 2, 28)]), 'bone', .7); c.fill(c.line(x + 3, 9, x + 11, 9, .7), 'gold', .7, False)
@shape
def bell(c, r, o=None):
    c.fill(c.poly([(11, 8), (21, 8), (24, 18), (27, 25), (5, 25), (8, 18)]), r, .85 - (c.x - 6) * .03); c.fill(c.line(5, 25, 27, 25, 1.4), r, .75); c.fill(c.ellipse(16, 5, 3) & ~c.ellipse(16, 5, 1.4), r, .7); c.fill(c.ellipse(16, 28, 2), r, .5)
    c.fill(c.line(9, 18, 23, 18, .6), r, .12, False); c.fill(c.line(10, 14, 22, 14, .6), r, .12, False); c.sparkle(12, 12, 1)
@shape
def gourd(c, r, o=None):
    c.fill(c.ellipse(16, 21, 9, 8.6), r, c.ellipse_shade(16, 21, 9.4)); c.fill(c.ellipse(16, 10, 5.6, 5.4), r, c.ellipse_shade(16, 10, 6)); c.fill(c.poly([(14, 2), (18, 2), (18, 6), (14, 6)]), 'wood', .6); c.fill(c.line(10, 15, 22, 15, 1), 'red', .6); c.fill(c.line(22, 15, 26, 21, .7), 'red', .6, False); c.sparkle(12, 18, 1)
@shape
def drum(c, r, o=None):
    c.fill(c.poly([(4, 9), (28, 9), (26, 26), (6, 26)]), r, .8 - (c.x - 4) * .025); c.fill(c.ellipse(16, 9, 12, 4.6), 'bone', c.grad(4, 5, 28, 13, .95, .6)); c.dots([(6, 14), (10, 15), (14, 16), (18, 16), (22, 15), (26, 14), (8, 24), (12, 25), (16, 25), (20, 25), (24, 24)], RAMPS['gold'][4])
    for a in ((16, 6, 14, 9), (14, 9, 18, 9), (18, 9, 15, 12)): c.fill(c.line(*a, .5), 'azure', .5, False)
@shape
def mirror(c, r, o=None):
    c.fill(c.ellipse(16, 13, 11), 'gold', c.ellipse_shade(16, 13, 13)); c.fill(c.ellipse(16, 13, 8.3), r, c.grad(9, 6, 23, 21, .98, .35), False); c.fill(c.line(16, 24, 16, 30, 1.7), 'wood', .6); c.fill(c.line(12, 14, 18, 8, .8), 'ice', .99, False); c.fill(c.line(14, 17, 21, 10, .6), 'ice', .99, False)
@shape
def hourglass(c, r, o=None):
    c.fill(c.poly([(8, 5), (24, 5), (17, 16), (24, 27), (8, 27), (15, 16)]), 'ice', .75); c.fill(c.poly([(11, 9), (21, 9), (16, 16)]), r, .8, False); c.fill(c.poly([(10, 26), (22, 26), (16, 19)]), r, .7, False); c.fill(c.line(16, 15, 16, 22, .5), r, .9, False)
    for y in (4, 28): c.fill(c.line(6, y, 26, y, 1.6), 'gold', .7)
@shape
def compass(c, r, o=None):
    c.fill(c.ellipse(16, 16, 13), 'gold', c.ellipse_shade(16, 16, 15)); c.fill(c.ellipse(16, 16, 10), r, c.grad(8, 8, 24, 24, .35, .1), False); c.dots([(16, 7), (16, 24), (7, 16), (24, 16), (10, 10), (22, 10), (10, 22), (22, 22), (13, 19), (20, 12)], RAMPS['ice'][5]); c.fill(c.poly([(16, 16), (18, 14), (22, 9), (17, 13)]), 'red', .7, False); c.fill(c.line(16, 16, 21, 10, .9), 'red', .75, False); c.fill(c.line(16, 16, 11, 22, .9), 'bone', .9, False); c.fill(c.ellipse(16, 16, 1.6), 'gold', .9, False)
@shape
def flute(c, r, o=None):
    d, t, s = c.seg(3, 27, 28, 5); c.fill(d <= 2.1, r, .65 - s * .16); 
    for k in (.25, .38, .51, .64, .8): c.dot(3 + 25 * k, 27 - 22 * k, (40, 28, 22))
    for k in (.1, .9): x, y = 3 + 25 * k, 27 - 22 * k; c.fill(c.line(x - 1.4, y - 1.6, x + 1.4, y + 1.6, .8), 'gold', .7, False)
    c.fill(c.line(26, 8, 29, 16, .7), 'red', .6, False)
@shape
def ring(c, r, o=None):
    m = c.ellipse(16, 19, 10) & ~c.ellipse(16, 19, 6.6); c.fill(m, 'gold', c.ellipse_shade(16, 19, 11)); c.fill(c.poly([(11, 8), (16, 2), (21, 8), (16, 13)]), r, np.where(c.x < 16, .9, .4)); c.sparkle(14, 6, 1)
@shape
def case(c, r, o=None):
    c.fill(c.poly([(6, 5), (15, 2), (27, 20), (25, 29), (16, 30), (5, 13)]), 'wood', c.grad(6, 4, 26, 28, .75, .25)); 
    for x in (0, 4, 8): c.fill(c.line(8 + x, 8 - x * .4, 10 + x, 3 - x * .3, .9), r, .9); c.fill(c.ellipse(10 + x, 2.6 - x * .2, 1), 'gold', .8)
    c.fill(c.line(6, 13, 18, 9, .7), 'gold', .75, False); c.fill(c.line(13, 24, 25, 19, .7), 'gold', .75, False)
@shape
def cauldron(c, r, o=None):
    for x in (9, 23): c.fill(c.line(x, 23, x - (16 - x) * .25, 30, 1.6), r, .4)
    c.fill(c.ellipse(16, 18, 11, 8.6), r, c.ellipse_shade(16, 18, 12, 9)); c.fill(c.ellipse(16, 11, 10, 3), 'ink', .2); c.fill((np.abs(((c.x - 16) / 10) ** 2 + ((c.y - 11) / 3) ** 2 - 1) < .25), r, .85, False)
    for x in (5, 27): c.fill(c.ellipse(x, 10, 2.6, 4) & ~c.ellipse(x, 10, 1.1, 2.2), r, .7)
    c.fill(c.poly([(13, 9), (15, 3), (17, 6), (19, 1), (20, 9)]), 'jade', .75, False)

def icon(shape_name, ramp, opt=None):
    c = Canvas(32); S[shape_name](c, ramp, *([opt] if opt is not None else [])); return c.img()
