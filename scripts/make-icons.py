"""Brand icon: a flat petrol tile with a white inspection stamp (double ring) and a check.
Writes every icon size used by the web app, Chrome extension and VS Code extension.
Usage: python3 scripts/make-icons.py   (needs Pillow)"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PETROL = (14, 74, 85, 255)
WHITE = (255, 255, 255, 255)
S = 1024  # draw large, then downscale


def render(small=False):
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * (0.2 if not small else 0.16)), fill=PETROL)
    c = S / 2
    if small:
        # 16/32 px: one thick ring and a bold check, nothing finer
        r, w = S * 0.36, int(S * 0.075)
        d.ellipse([c - r, c - r, c + r, c + r], outline=WHITE, width=w)
        cw = int(S * 0.095)
    else:
        r1, r2 = S * 0.37, S * 0.305
        d.ellipse([c - r1, c - r1, c + r1, c + r1], outline=WHITE, width=int(S * 0.04))
        d.ellipse([c - r2, c - r2, c + r2, c + r2], outline=WHITE, width=int(S * 0.018))
        cw = int(S * 0.07)
    k = 1.0 if small else 0.8
    p1 = (c - S * 0.15 * k, c + S * 0.005 * k)
    p2 = (c - S * 0.04 * k, c + S * 0.115 * k)
    p3 = (c + S * 0.165 * k, c - S * 0.12 * k)
    d.line([p1, p2, p3], fill=WHITE, width=cw, joint='curve')
    for p in (p1, p3):
        q = cw / 2
        d.ellipse([p[0] - q, p[1] - q, p[0] + q, p[1] + q], fill=WHITE)
    return im


def save(im, size, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.resize((size, size), Image.LANCZOS).save(path)


big, small = render(), render(small=True)
for s in (16, 32):
    save(small, s, f'{ROOT}/chrome-extension/icons/icon{s}.png')
for s in (48, 128):
    save(big, s, f'{ROOT}/chrome-extension/icons/icon{s}.png')
save(big, 128, f'{ROOT}/vscode-extension/images/icon.png')
save(big, 96, f'{ROOT}/web/public/logo.png')
save(small, 32, f'{ROOT}/web/public/favicon.png')
save(big, 180, f'{ROOT}/web/public/apple-touch-icon.png')
save(big, 512, f'{ROOT}/web/public/icon-512.png')
print('icons written')
