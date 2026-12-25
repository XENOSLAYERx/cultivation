#!/usr/bin/env python3
"""Packs the add-on into dist/PathOfTheImmortal.mcaddon (one file a phone can open) and checks the result.
usage: python3 tools/package.py [--build]     --build regenerates every generated file first."""
import sys, os, json, zipfile, hashlib, subprocess, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PACKS = ('PathOfTheImmortal_BP', 'PathOfTheImmortal_RP'); OUT = f'{ROOT}/dist/PathOfTheImmortal.mcaddon'
SKIP = re.compile(r'(^|/)(\.|Thumbs\.db|__MACOSX)|\.(md|map|bak|orig|ts)$'); STAMP = (2026, 1, 1, 0, 0, 0)  # fixed, so the same input gives the same file
if '--build' in sys.argv: subprocess.run([sys.executable, f'{ROOT}/tools/build.py'], check=True)
subprocess.run(['node', '--no-warnings', f'{ROOT}/tools/validate.mjs'], check=True)
if re.search(r'^\s*debug:\s*true', open(f'{ROOT}/packs/{PACKS[0]}/scripts/core/config.js').read(), re.M): sys.exit('config.js still has debug on')
if os.path.isdir(f'{ROOT}/packs/{PACKS[0]}/scripts/test'): sys.exit('test scripts are inside the pack')
files = sorted((os.path.relpath(os.path.join(d, f), f'{ROOT}/packs').replace(os.sep, '/')) for p in PACKS for d, _, fs in os.walk(f'{ROOT}/packs/{p}') for f in fs); files = [f for f in files if not SKIP.search(f)]
os.makedirs(f'{ROOT}/dist', exist_ok=True)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in files:
        i = zipfile.ZipInfo(f, STAMP); i.compress_type = zipfile.ZIP_STORED if f.endswith(('.png', '.ogg')) else zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; z.writestr(i, open(f'{ROOT}/packs/{f}', 'rb').read())
# ---- read it back the way the game will
with zipfile.ZipFile(OUT) as z:
    assert z.testzip() is None, 'damaged archive'; names = z.namelist(); assert len(names) == len(set(n.lower() for n in names)), 'two files differ only in letter case'
    long = [n for n in names if len(n.split('/', 1)[1]) > 80]; assert not long, f'paths over 80 characters break on consoles: {long[:3]}'
    bp, rp = (json.loads(z.read(f'{p}/manifest.json')) for p in PACKS); assert rp['header']['uuid'] in [d.get('uuid') for d in bp['dependencies']], 'packs are not linked'
    for n in names:
        if n.endswith('.json'): json.loads(z.read(n))
raw = open(OUT, 'rb').read(); print(f"{os.path.relpath(OUT, ROOT)}: {len(raw) / 1e6:.1f} MB, {len(names)} files, version {'.'.join(map(str, bp['header']['version']))}, needs {'.'.join(map(str, bp['header']['min_engine_version']))}+\nsha256 {hashlib.sha256(raw).hexdigest()}")
