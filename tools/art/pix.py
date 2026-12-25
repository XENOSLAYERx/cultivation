"""Tiny pixel-art engine: shapes are masks with a shading field, quantised onto colour ramps."""
import numpy as np
from PIL import Image, ImageDraw

def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

# dark outline first, highlight last
RAMPS = {k: [hexrgb(c) for c in v.split()] for k, v in {
    'jade':    '0f2a22 1c5a45 2f8a66 55b98a 93e0b4 dcfbe6',
    'azure':   '10223f 1f4a7d 2f78b8 55a9dc 98d8f2 e6fbff',
    'violet':  '22103f 47248a 6e42c4 9a70e4 c9a8f6 f4e8ff',
    'gold':    '3a2208 7a4d10 b98220 e3b53c f7de7e fffbd6',
    'amber':   '361808 7a3b12 b7661f e09438 f6c876 fff2cc',
    'crimson': '35080f 7a1220 b3232e dc4a43 f58c72 ffe0cc',
    'steel':   '1b2230 3f4b5f 68788f 98a8bc c8d5e2 f8fcff',
    'ice':     '1c3550 3d7396 6fb0cc a4dcea d3f5f8 ffffff',
    'void':    '0b0616 1f1238 3b2263 5f3a92 9464cc d8b0ff',
    'bone':    '3a2e22 73604a a8927380 d2bf9c ece0c2 fffaea'.replace('a8927380', 'a89273'),
    'ember':   '3a0f06 84270c c74d12 ee8424 fcc04e fff3b4',
    'wood':    '24140c 4c2c19 744727 9b6638 c18d58 e4bd88',
    'leaf':    '10280f 245a22 3f8a34 6ab54a a5d96f e0f7b0',
    'cloth':   '2c2438 5a4d6e 8a7ca0 b7aac8 ddd4e8 ffffff',
    'ink':     '0c0c12 1e1e2a 34344a 52526e 7c7c9a b0b0c8',
    'paper':   '4a3816 8a6c30 c8a656 ecd58c faefc0 fffdf0',
    'skin':    '4a2618 8f5338 c98862 e8b48c f8d4b0 ffeedd',
    'snow':    '53627a 8798b0 b4c3d6 d9e3ee f1f6fb ffffff',
    'light':   '4a4a52 80808a b0b0ba d6d6de f0f0f5 ffffff',
    'red':     '2f0808 6e1212 a82020 d43a30 f0705a ffc4b0',
}.items()}

class Canvas:
    def __init__(self, n=32, m=None):
        self.w, self.h = n, m or n
        self.px = np.zeros((self.h, self.w, 4), np.uint8)
        self.y, self.x = np.mgrid[0:self.h, 0:self.w].astype(float)
        self.x += .5; self.y += .5
    # ---- masks
    def ellipse(self, cx, cy, rx, ry=None, rot=0):
        ry = ry or rx; dx, dy = self.x - cx, self.y - cy
        c, s = np.cos(rot), np.sin(rot); u, v = (dx * c + dy * s) / rx, (-dx * s + dy * c) / ry
        return u * u + v * v <= 1
    def ellipse_shade(self, cx, cy, rx, ry=None):
        ry = ry or rx; u, v = (self.x - cx) / rx, (self.y - cy) / ry
        z = np.sqrt(np.clip(1 - u * u - v * v, 0, 1)); return np.clip(.18 + .62 * (-.55 * u - .62 * v + .56 * z) + .25, 0, 1)
    def poly(self, pts):
        im = Image.new('L', (self.w, self.h), 0); ImageDraw.Draw(im).polygon([(float(a), float(b)) for a, b in pts], fill=1); return np.array(im) > 0
    def seg(self, x0, y0, x1, y1):
        dx, dy = x1 - x0, y1 - y0; L = max(1e-6, dx * dx + dy * dy)
        t = np.clip(((self.x - x0) * dx + (self.y - y0) * dy) / L, 0, 1)
        side = ((self.x - x0) * dy - (self.y - y0) * dx) / np.sqrt(L)
        return np.hypot(self.x - x0 - t * dx, self.y - y0 - t * dy), t, side
    def line(self, x0, y0, x1, y1, r):
        return self.seg(x0, y0, x1, y1)[0] <= r
    # ---- painting
    def fill(self, mask, ramp, shade=.55, outline=True, lo=1, alpha=255):
        ramp = RAMPS[ramp] if isinstance(ramp, str) else ramp
        n = len(ramp); sh = np.broadcast_to(np.asarray(shade, float), mask.shape)
        dither = ((self.x + self.y).astype(int) % 2) * .045 - .02
        idx = np.clip(lo + np.floor((sh + dither) * (n - lo)), lo, n - 1).astype(int)
        col = np.array(ramp)[idx]; self.px[mask, :3] = col[mask]; self.px[mask, 3] = alpha
        if outline:
            m = np.pad(mask, 1); near = m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:]
            o = near & ~mask & (self.px[..., 3] == 0); self.px[o, :3] = ramp[0]; self.px[o, 3] = 255
        return self
    def grad(self, x0, y0, x1, y1, a=.9, b=.15):
        t = ((self.x - x0) * (x1 - x0) + (self.y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2); return a + (b - a) * np.clip(t, 0, 1)
    def dot(self, x, y, rgb, a=255):
        if 0 <= x < self.w and 0 <= y < self.h: self.px[int(y), int(x)] = (*rgb, a)
    def dots(self, pts, rgb, a=255):
        for x, y in pts: self.dot(x, y, rgb, a)
    def noise(self, seed, amt=.12, mask=None):
        r = np.random.default_rng(seed).normal(0, amt * 255 / 3, (self.h, self.w, 1)); m = self.px[..., 3] > 0
        if mask is not None: m &= mask
        self.px[m, :3] = np.clip(self.px[m, :3] + r[m], 0, 255).astype(np.uint8); return self
    def sparkle(self, x, y, r=2, rgb=(255, 255, 255)):
        self.dot(x, y, rgb)
        for i in range(1, r + 1):
            for dx, dy in ((i, 0), (-i, 0), (0, i), (0, -i)): self.dot(x + dx, y + dy, rgb, 255 if i < r else 170)
    def img(self): return Image.fromarray(self.px, 'RGBA')

def sheet(images, cols=16, scale=3, bg=(92, 98, 112), pad=4):
    w, h = max(i.width for i in images) * scale + pad, max(i.height for i in images) * scale + pad
    rows = (len(images) + cols - 1) // cols; S = Image.new('RGB', (cols * w + pad, rows * h + pad), bg)
    for k, im in enumerate(images):
        im = im.resize((im.width * scale, im.height * scale), Image.NEAREST); S.paste(im, (pad + (k % cols) * w, pad + (k // cols) * h), im)
    return S
