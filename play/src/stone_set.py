"""Simple, iconic chess figures carved in stone.

The classic silhouettes (from the cburnett set), filled with honed stone:
pale limestone for white, basalt for black, with a soft carved bevel and the
details cut in like engraving. Writes art/stone/{w,b}{role}.webp.
"""
import io, os
import numpy as np
import cairosvg
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom, shift

SVG = '/home/claude/play/art/svg'
ART = '/home/claude/play/art/stone'
PX = 192
rng = np.random.default_rng(31)


def grain(size):
    """Fine stone grain: soft cloud plus tiny speckles, in [-1, 1]."""
    cloud = zoom(rng.random((9, 9)), size / 9, order=3)[:size, :size]
    mid = zoom(rng.random((40, 40)), size / 40, order=3)[:size, :size]
    fine = gaussian_filter(rng.random((size, size)), 0.7)
    g = 0.45 * cloud + 0.3 * mid + 0.25 * fine
    g = (g - g.mean()) / (g.std() + 1e-6)
    speck = (rng.random((size, size)) > 0.985) * rng.uniform(-1, 1, (size, size))
    return np.clip(g / 3 + gaussian_filter(speck, 0.5) * 2.5, -1, 1)


def render(role, white):
    png = cairosvg.svg2png(url=f'{SVG}/b{role}.svg', output_width=PX, output_height=PX)
    im = np.asarray(Image.open(io.BytesIO(png)).convert('RGBA')).astype(float) / 255
    sil = im[..., 3]                                         # the whole figure
    lines = sil * (im[..., :3].mean(axis=2) > 0.5)           # its engraved details
    lines = gaussian_filter(lines, 0.6)

    # carved bevel: light from the upper left over a softened height map
    h = gaussian_filter(sil, 4.0) - 0.5 * gaussian_filter(lines, 1.2)
    gy, gx = np.gradient(h)
    lit = np.clip(0.95 + 6.0 * (-gx - gy) / np.sqrt(2), 0.62, 1.12)

    g = grain(PX)
    if white:
        base = np.array([240, 239, 235]); spread = 18
        groove = np.array([158, 158, 154])
    else:
        base = np.array([50, 52, 55]); spread = 14
        groove = np.array([112, 115, 117])
    stone = base + spread * g[..., None]
    rgb = stone * lit[..., None]
    rgb = rgb * (1 - lines[..., None] * 0.8) + groove * lines[..., None] * 0.8

    # a fine dark edge so pale stone reads on the white squares, and a contact shadow
    edge = np.clip(gaussian_filter(sil, 0.9) - gaussian_filter(sil, 0.9) ** 4, 0, 1) * (0.55 if white else 0.25)
    rgb = rgb * (1 - edge[..., None]) + np.array([40, 42, 44]) * edge[..., None]
    shadow = np.clip(shift(gaussian_filter(sil, 3.5), (3, 2), order=1), 0, 1) * 0.28
    alpha = sil + shadow * (1 - sil)
    rgb = np.where(sil[..., None] > 0.01, rgb, 20)           # shadow colour outside the figure
    out = np.concatenate([np.clip(rgb, 0, 255), alpha[..., None] * 255], axis=2).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{ART}/{"w" if white else "b"}{role}.webp', quality=90, method=6)


if __name__ == '__main__':
    os.makedirs(ART, exist_ok=True)
    for role in ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king']:
        render(role, True); render(role, False)
    print(sum(os.path.getsize(f'{ART}/{f}') for f in os.listdir(ART)), 'bytes')
