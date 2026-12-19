"""Marble textures for the Play Justin board and pieces.

Writes art/board.webp (8x8 board, every square cut from its own patch of
stone) and art/pieces/{w,b}{role}.webp (cburnett pieces filled with marble).
"""
import io, os
import numpy as np
import cairosvg
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter

ART = '/home/claude/play/art'
rng = np.random.default_rng(1229)


def fbm(size, octaves=6, base=4, persistence=0.55):
    """Fractal noise in [0, 1]."""
    out = np.zeros((size, size))
    amp, total = 1.0, 0.0
    for o in range(octaves):
        cells = base * 2 ** o
        grid = rng.random((cells + 3, cells + 3))
        up = zoom(grid, size / cells, order=3)[:size, :size]
        out += amp * up
        total += amp
        amp *= persistence
    out /= total
    return (out - out.min()) / (out.max() - out.min())


def marble(size, angle, freq, warp, sharp):
    """Vein strength in [0, 1]: 1 on a vein, 0 in the clear stone."""
    y, x = np.mgrid[0:size, 0:size] / size
    t = np.cos(angle) * x + np.sin(angle) * y
    n = fbm(size, octaves=4, base=2, persistence=0.5)   # smooth, flowing warp
    veins = np.abs(np.sin((t * freq + n * warp) * np.pi))
    return gaussian_filter((1 - veins) ** sharp, size / 400)


def tint(v, cloud, base, vein, cloud_color, vein2=None, v2=None):
    """Colour a vein map: base stone, soft clouds, sharp veins."""
    img = np.empty(v.shape + (3,))
    for c in range(3):
        ch = base[c] + (cloud_color[c] - base[c]) * cloud * 0.55
        ch = ch + (vein[c] - ch) * v
        if vein2 is not None:
            ch = ch + (vein2[c] - ch) * v2
        img[..., c] = ch
    return np.clip(img, 0, 255)


def stone(kind, size, angle):
    v = marble(size, angle, freq=rng.uniform(0.9, 1.7), warp=rng.uniform(2.2, 3.4), sharp=rng.uniform(14, 24))
    fine = marble(size, angle + rng.uniform(-0.5, 0.5), freq=rng.uniform(2.2, 3.4), warp=3, sharp=40) * 0.35
    cloud = gaussian_filter(fbm(size, octaves=3, base=2), size / 30)
    if kind == 'white':      # cool white, grey veins
        return tint(v * 0.8, cloud, (244, 245, 244), (128, 135, 139), (222, 226, 228), (176, 182, 185), fine)
    if kind == 'teal':       # Justin's teal, deeper and paler veins
        return tint(v * 0.75, cloud, (126, 198, 201), (232, 246, 246), (92, 166, 170), (70, 136, 141), fine)
    if kind == 'black':      # near-black, pale veins
        return tint(v * 0.7, cloud, (22, 23, 25), (196, 197, 195), (48, 50, 54), (110, 112, 112), fine * 0.6)
    raise ValueError(kind)


def board(sq=112):
    img = np.zeros((8 * sq, 8 * sq, 3))
    for r in range(8):
        for f in range(8):
            light = (r + f) % 2 == 0          # row 0 is rank 8, a8 is light
            kind = 'white' if light else 'teal'
            tile = stone(kind, sq * 2, rng.uniform(0, np.pi))
            oy, ox = rng.integers(0, sq, 2)
            img[r * sq:(r + 1) * sq, f * sq:(f + 1) * sq] = tile[oy:oy + sq, ox:ox + sq]
    # a hairline between tiles, like inlaid stone
    for i in range(1, 8):
        img[i * sq - 1:i * sq + 1, :] *= 0.86
        img[:, i * sq - 1:i * sq + 1] *= 0.86
    Image.fromarray(img.astype(np.uint8)).save(f'{ART}/board.webp', quality=82, method=6)


def piece(name, px=192):
    png = cairosvg.svg2png(url=f'{ART}/svg/{name}.svg', output_width=px, output_height=px)
    im = np.asarray(Image.open(io.BytesIO(png)).convert('RGBA')).astype(float)
    alpha = im[..., 3:4] / 255
    lum = (im[..., :3].mean(axis=2, keepdims=True) / 255)
    white = name[0] == 'w'
    tex = stone('white' if white else 'black', px, rng.uniform(0.3, 1.2))
    # soft light from the upper left
    y, x = np.mgrid[0:px, 0:px] / px
    light = (1.08 - 0.22 * (x + y) / 2)[..., None]
    if white:
        outline = np.array([52, 56, 58])
        rgb = lum * tex * light + (1 - lum) * outline
    else:
        detail = np.array([232, 233, 231])
        rgb = (1 - lum) * tex * light + lum * detail
    out = np.concatenate([np.clip(rgb, 0, 255), alpha * 255], axis=2).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{ART}/pieces/{name}.webp', quality=88, method=6)


if __name__ == '__main__':
    os.makedirs(f'{ART}/pieces', exist_ok=True)
    board()
    for c in 'wb':
        for role in ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king']:
            piece(c + role)
    sizes = {f: os.path.getsize(f'{ART}/pieces/{f}') for f in sorted(os.listdir(f'{ART}/pieces'))}
    print('board', os.path.getsize(f'{ART}/board.webp'), 'bytes; pieces', sum(sizes.values()), 'bytes')
