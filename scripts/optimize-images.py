"""Rebuild delivery assets; keep the factory photos and generated masters untouched.

Requires the standard cwebp/dwebp command-line encoders. The website uses the
manifest, so originals remain available for later editing and comparison.
"""
import hashlib
import json
import math
from pathlib import Path
import struct
import subprocess
import tempfile
import zlib

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
OUT = PUBLIC / 'optimized'
OUT.mkdir(exist_ok=True)


def run(*args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def png_size(path):
    data = path.read_bytes()
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', data[16:24])
    # sips also reads the older factory JPEGs without a third-party Python package.
    result = subprocess.check_output(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', str(path)], text=True)
    values = [int(line.split(':')[-1]) for line in result.splitlines() if 'pixel' in line]
    return tuple(values)


def paths_in(value):
    if isinstance(value, str) and value.startswith(('/content/', '/images/', '/experience/')):
        yield value
    elif isinstance(value, dict):
        for child in value.values():
            yield from paths_in(child)
    elif isinstance(value, list):
        for child in value:
            yield from paths_in(child)


masters = [
    '/experience/tanker.png',
    '/experience/equipment-v3/loader-bcm-73-becema.png',
    '/experience/equipment-v3/conveyor-smc-611b-becema.png',
    '/experience/equipment-v3/proppant-bcm-125-1-becema.png',
]
intro = [f'/experience/intro/{name}-rim.png' for name in ['truck', 'tanker', 'loader']]
cards = [f'/experience/equipment-v2/{name}-becema.png' for name in ['tipper', 'loader-bcm-73', 'conveyor-smc-611b', 'proppant-bcm-125-1']]
paths = set(paths_in(json.loads((ROOT / 'src/siteContent.json').read_text())))
paths.update(masters + intro + cards + ['/images/factory.jpg'])
manifest = {}
before = after = 0
for source in sorted(paths):
    path = PUBLIC / source.lstrip('/')
    if path.suffix.lower() not in {'.png', '.jpg', '.jpeg'} or not path.exists():
        continue
    width, height = png_size(path)
    if not width or not height:
        continue
    key = hashlib.sha1(source.encode()).hexdigest()[:12]
    featured = source in masters or source in intro
    limit = width if featured else min(width, 1600)
    sizes = sorted({min(width, 720), limit})
    variants = []
    for size in sizes:
        target = OUT / f'{key}-{size}.webp'
        if not target.exists() or target.stat().st_mtime < path.stat().st_mtime:
            run('cwebp', '-quiet', '-q', '90' if featured else '84', '-m', '6',
                '-alpha_q', '100', '-resize', str(size), '0', str(path), '-o', str(target))
        variants.append({'src': '/optimized/' + target.name, 'width': size, 'bytes': target.stat().st_size})
    manifest[source] = {'width': width, 'height': height, 'variants': variants}
    before += path.stat().st_size
    after += variants[-1]['bytes']


def write_png(path, width, height, pixels):
    def chunk(kind, value):
        return struct.pack('>I', len(value)) + kind + value + struct.pack('>I', zlib.crc32(kind + value))
    rows = b''.join(b'\0' + pixels[y * width * 4:(y + 1) * width * 4] for y in range(height))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))


# Cache the exact master-derived engineering overlays at preparation time.
# The browser no longer scans and PNG-encodes four large canvases on startup.
for source in masters:
    asset = manifest[source]
    key = hashlib.sha1(source.encode()).hexdigest()[:12]
    metadata = OUT / f'{key}-drawing.json'
    with tempfile.TemporaryDirectory() as folder:
        pam = Path(folder) / 'master.pam'
        run('dwebp', str(PUBLIC / asset['variants'][-1]['src'].lstrip('/')), '-resize', '1400', '0', '-pam', '-o', str(pam))
        header, pixels = pam.read_bytes().split(b'ENDHDR\n', 1)
        fields = dict(line.split() for line in header.decode().splitlines()[1:] if len(line.split()) == 2)
        width, height, depth = int(fields['WIDTH']), int(fields['HEIGHT']), int(fields['DEPTH'])
        if depth == 3:
            pixels = b''.join(pixels[i:i+3] + b'\xff' for i in range(0, len(pixels), 3))
        luminance = [.2126 * pixels[i] + .7152 * pixels[i+1] + .0722 * pixels[i+2] for i in range(0, len(pixels), 4)]
        top, bottom = [], []
        for x in range(0, width, 2):
            column = [y for y in range(height) if pixels[(y * width + x) * 4 + 3] > 180]
            if column:
                top.append((x, column[0]))
                bottom.append((x, column[-1]))
        edge = bytearray(width * height * 4)
        for y in range(1, height - 1):
            for x in range(1, width - 1):
                i = y * width + x
                if pixels[i*4+3] < 100:
                    continue
                outer = any(pixels[j*4+3] < 100 for j in [i-1, i+1, i-width, i+width])
                gradient = math.hypot(luminance[i+1] - luminance[i-1], luminance[i+width] - luminance[i-width])
                alpha = 230 if outer else min(150, int(gradient)) if gradient > 37 else 0
                edge[i*4:i*4+4] = bytes((162, 197, 221, alpha))
        edge_png = Path(folder) / 'edges.png'
        edge_webp = OUT / f'{key}-edges.webp'
        write_png(edge_png, width, height, edge)
        run('cwebp', '-quiet', '-lossless', '-m', '6', str(edge_png), '-o', str(edge_webp))
        outline = ' '.join(f'{"M" if i == 0 else "L"}{x},{y}' for i, (x,y) in enumerate(top + bottom[::-1])) + ' Z'
        metadata.write_text(json.dumps({'edge': '/optimized/' + edge_webp.name, 'outline': outline, 'width': width, 'height': height}, separators=(',', ':')))
        asset['drawing'] = '/optimized/' + metadata.name

(ROOT / 'src/imageManifest.json').write_text(json.dumps(manifest, separators=(',', ':')) + '\n')
report = {'images': len(manifest), 'originalBytes': before, 'deliveryBytes': after,
          'savedPercent': round((1 - after / before) * 100, 1),
          'heroAndIntro': {p: {'before': (PUBLIC / p.lstrip('/')).stat().st_size,
                              'after': manifest[p]['variants'][-1]['bytes']} for p in masters + intro}}
(ROOT / 'previews/image-optimization.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
