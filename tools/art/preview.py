import sys, math; sys.path.insert(0, '/home/user/cultivation/tools/art')
from PIL import Image, ImageDraw
from model import render
def contact(models, out, size=230, cols=6, yaw=32, pose=None, pitch=14, tints=None):
    n = len(models); rows = math.ceil(n / cols); S = Image.new('RGB', (cols * size, rows * size)); d = ImageDraw.Draw(S)
    for i, m in enumerate(models):
        g = m.geo(); t, gl = m.paint(); im = render(g, t, size, yaw, pitch, pose=pose, glow=gl, tint=tints[i % len(tints)] if tints else None); S.paste(im, ((i % cols) * size, (i // cols) * size)); d.text(((i % cols) * size + 4, (i // cols) * size + 3), f'{m.name} {m.size[0]}x{m.size[1]} c{len(m.cubes)}', fill=(255, 255, 255))
    S.save(out)
