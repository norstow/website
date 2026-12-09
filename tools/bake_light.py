"""Bake the backlit look into still images, so phones don't have to draw it with live blur effects.

Usage: python3 tools/bake_light.py <tee-cut-1400.webp> <hoodie-cut-1400.webp> <out dir>

The hoodie is not revealed yet: its output is built from the outline (alpha) only, so no
design detail can leak through a long-press or a download. Keep the hoodie source out of this repo.
"""
import sys, numpy as np
from PIL import Image, ImageFilter

tee_src, hoodie_src, out = sys.argv[1], sys.argv[2], sys.argv[3]

def arr(im): return np.asarray(im, dtype=np.float32) / 255.0
def img(a, mode): return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), mode)

def rim(alpha, width_px, strength):
    """thin light along the inside of the outline (the old 1px white drop-shadow)"""
    a = img(alpha, 'L')
    eroded = arr(a.filter(ImageFilter.MinFilter(width_px * 2 + 1)))
    edge = np.clip(alpha - eroded, 0, 1)
    edge = arr(img(edge, 'L').filter(ImageFilter.GaussianBlur(width_px * 0.6)))
    return np.clip(edge * strength, 0, 1)

def lit(src, brightness, contrast, rim_px, rim_strength, silhouette_only=False):
    im = Image.open(src).convert('RGBA'); a = arr(im)
    rgb, alpha = a[..., :3], a[..., 3]
    if silhouette_only:
        rgb = np.full_like(rgb, 0.02)            # nothing of the design survives
    else:
        rgb = (rgb * brightness - 0.5) * contrast + 0.5
    r = rim(alpha, rim_px, rim_strength)[..., None]
    rgb = rgb * (1 - r) + 1.0 * r
    return img(np.dstack([np.clip(rgb, 0, 1), alpha]), 'RGBA')

def glow(src, ref_w, sigma, pad, opacity, small_sigma=0, small_opacity=0):
    """soft white halo behind the garment (the old blurred, masked layer), on a padded canvas"""
    alpha = Image.open(src).getchannel('A')
    w = ref_w; h = round(ref_w * alpha.height / alpha.width)
    W, H = w + 2 * pad, h + 2 * pad
    canvas = Image.new('L', (W, H), 0)
    hw, hh = round(w * 1.12), round(h * 1.11)                # old inset: -7% top, -6% sides, -4% bottom
    canvas.paste(alpha.resize((hw, hh), Image.LANCZOS), (pad - round(w * .06), pad - round(h * .07)))
    halo = arr(canvas.filter(ImageFilter.GaussianBlur(sigma))) * opacity
    if small_sigma:
        near = Image.new('L', (W, H), 0); near.paste(alpha.resize((w, h), Image.LANCZOS), (pad, pad))
        halo = np.clip(halo + arr(near.filter(ImageFilter.GaussianBlur(small_sigma))) * small_opacity, 0, 1)
    white = np.ones((H, W, 3), np.float32)
    return img(np.dstack([white, halo]), 'RGBA'), W / w

def save(im, name, widths=(1400, 800), q=82):
    for wd in widths:
        im.resize((wd, round(im.height * wd / im.width)), Image.LANCZOS).save(f'{out}/{name}-{wd}.webp', quality=q, method=6)

save(lit(tee_src, .9, 1.06, 3, .36), 'tee-lit')                     # listing frames, tee page
save(lit(tee_src, .66, 1.1, 3, .45), 'tee-hero')                    # hero, fully lit
save(lit(tee_src, .08, 1.1, 3, 0), 'tee-dark', widths=(800,), q=70)  # hero, before the light comes up
save(lit(hoodie_src, 1, 1, 4, .62, silhouette_only=True), 'hoodie-shadow')
g, r1 = glow(tee_src, 360, 46, 170, .18, 5, .08); g.save(f'{out}/tee-glow.webp', quality=80, method=6)
g, r2 = glow(tee_src, 500, 64, 230, .20, 5, .08); g.save(f'{out}/tee-glow-hero.webp', quality=80, method=6)
g, r3 = glow(hoodie_src, 360, 46, 170, .34, 8, .16); g.save(f'{out}/hoodie-glow.webp', quality=80, method=6)
print(f'glow widths vs garment: tee {r1*100:.2f}%  tee-hero {r2*100:.2f}%  hoodie {r3*100:.2f}%')
