"""Pack icon: a cultivator's sword before the moon, above a sea of clouds."""
import numpy as np
from PIL import Image
from model import render, vnoise, rng_of
from pix import RAMPS
from fx_art import fx
def icon(n=256):
    y, x = np.mgrid[0:n, 0:n] / n; top, bot = np.array([18, 26, 66.]), np.array([96, 170, 214.]); im = top + (bot - top) * (y[..., None] ** 1.1)
    d = np.hypot(x - .5, y - .43); im += np.exp(-(d / .30) ** 2)[..., None] * np.array([70, 90, 90.]); m = d < .27; im[m] = np.array([250, 240, 205.]) - (vnoise(rng_of('moon'), n, n, 26)[m][:, None] * np.array([26, 30, 44.])); im[(d >= .27) & (d < .282)] = [255, 214, 120]
    r = rng_of('stars'); [im.__setitem__((int(b * n * .5), int(a * n)), [255, 255, 255]) for a, b in r.random((60, 2)) if np.hypot(a - .5, b * .5 - .43) > .3]
    for k, (h, c) in enumerate(((.66, (52, 84, 128)), (.74, (34, 60, 102)), (.84, (18, 36, 72)))):
        xs = np.arange(n) / n; ridge = h - .10 * np.abs(np.sin(xs * (7 + k * 3) + k * 2.1)) - .05 * vnoise(rng_of(f'r{k}'), 1, n, 9)[0]; im[y > ridge[None, :]] = c
    cl = vnoise(rng_of('cl'), n, n, 30); a = np.clip((y - .80) * 6 + cl - .5, 0, 1)[..., None]; im = im * (1 - a) + np.array([236, 246, 255.]) * a
    f = fx('sword'); g = f.geo(); t, _ = f.paint(); s = 250; k = np.array(render(g, t, s, 18, 4, bg=(0, 0, 0), tint=(.62, .95, 1.))).astype(float); k = np.rot90(k, 2); o = (n - s) // 2; b = im[o:o + s, o:o + s]; l = np.clip(k.max(-1, keepdims=True) / 235, 0, 1); im[o:o + s, o:o + s] = b * (1 - l) + np.clip(k * 1.25, 0, 255) * l
    e = np.maximum(np.abs(x - .5), np.abs(y - .5)); im[e > .478] = [214, 172, 84]; im[(e > .468) & (e <= .478)] = [70, 44, 18]; im = np.clip(im, 0, 255).astype(np.uint8); im = np.array(Image.fromarray(im).resize((128, 128), Image.BOX)); return Image.fromarray(im).resize((256, 256), 0)
