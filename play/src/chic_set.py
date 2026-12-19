"""Classic chess figures, refined: slim polished marble, fine collars, an
elegant classical knight. No ring. Writes art/chic/{w,b}{role}.webp.
"""
import math, os
import numpy as np
import cairocffi as cairo
from PIL import Image
from scipy.ndimage import gaussian_filter
import marble

ART = '/home/claude/play/art/chic'
PX = 192
TEAL = np.array([133, 206, 209])


def rrect(c, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    c.close_path()


def base(c):
    """Two thin, low steps."""
    rrect(c, 23, 88, 54, 5, 2.5)
    rrect(c, 29, 82.5, 42, 6, 2.5)


def spindle(c, top, w_top, w_bot, bottom=83):
    """A slim, waisted spindle."""
    c.new_sub_path()
    c.move_to(50 - w_bot / 2, bottom)
    c.curve_to(50 - w_bot / 2 + 6, bottom - 10, 50 - w_top / 2, top + 12, 50 - w_top / 2, top)
    c.line_to(50 + w_top / 2, top)
    c.curve_to(50 + w_top / 2, top + 12, 50 + w_bot / 2 - 6, bottom - 10, 50 + w_bot / 2, bottom)
    c.close_path()


def collar(c, y, w, h=3):
    rrect(c, 50 - w / 2, y, w, h, h / 2)


def pawn(c):
    base(c); spindle(c, 63, 7.5, 21); collar(c, 60, 21)
    c.new_sub_path(); c.arc(50, 49.5, 10.5, 0, 2 * math.pi)


def rook(c):
    base(c)
    c.new_sub_path()
    c.move_to(36, 83); c.curve_to(39, 72, 39.5, 56, 39.5, 45); c.line_to(60.5, 45)
    c.curve_to(60.5, 56, 61, 72, 64, 83); c.close_path()
    collar(c, 42, 32)
    rrect(c, 34, 24, 32, 18, 2)


def rook_cut(c):
    c.rectangle(42.5, 23, 4, 7.5); c.rectangle(53.5, 23, 4, 7.5)


def bishop(c):
    base(c); spindle(c, 52, 7.5, 21); collar(c, 49, 24)
    c.new_sub_path()                                     # the mitre
    c.move_to(50, 15)
    c.curve_to(58.5, 22, 61, 32, 58.5, 40); c.curve_to(57, 45, 54, 48, 50, 48)
    c.curve_to(46, 48, 43, 45, 41.5, 40); c.curve_to(39, 32, 41.5, 22, 50, 15)
    c.close_path()
    c.new_sub_path(); c.arc(50, 11.8, 3.2, 0, 2 * math.pi)


def bishop_cut(c):
    c.move_to(49.6, 23.5); c.line_to(51.6, 22.4); c.line_to(58.6, 33.6); c.line_to(56.6, 34.7); c.close_path()


def queen(c):
    base(c); spindle(c, 46, 8, 22); collar(c, 43, 27)
    c.new_sub_path()                                     # crown
    c.move_to(45.5, 44); c.line_to(33.5, 25.5); c.line_to(66.5, 25.5); c.line_to(54.5, 44); c.close_path()
    for x in (33.5, 41.75, 50, 58.25, 66.5):
        c.new_sub_path(); c.arc(x, 23, 2.8, 0, 2 * math.pi)
    c.new_sub_path(); c.arc(50, 14.5, 3.3, 0, 2 * math.pi)
    c.rectangle(49.2, 16, 1.6, 8)


def queen_cut(c):
    for x in (37.6, 45.9, 54.1, 62.4):
        c.new_sub_path(); c.arc(x, 25.2, 2.1, 0, 2 * math.pi)


def king(c):
    base(c); spindle(c, 44, 8, 22); collar(c, 41, 27)
    c.new_sub_path()
    c.move_to(45.5, 42); c.line_to(37.5, 28); c.line_to(62.5, 28); c.line_to(54.5, 42); c.close_path()
    rrect(c, 38.5, 23, 23, 5, 2.5)
    rrect(c, 48.1, 4, 3.8, 20, 1.2)                      # the cross
    rrect(c, 43.5, 9, 13, 3.8, 1.2)


def knight(c):
    base(c)
    spindle(c, 68, 22, 27)
    collar(c, 65.5, 29)
    c.save(); head_space(c)
    c.new_sub_path()                                     # a classical horse head, facing left
    c.move_to(37, 66.5)
    c.curve_to(37, 57, 40, 49, 44, 40)                   # front of the neck, up to the throat
    c.curve_to(45, 37, 45, 35, 44.5, 34)                 # throatlatch, tucked in under the jaw
    c.curve_to(43, 40, 36, 46, 28, 44)                   # round cheek down to the chin
    c.curve_to(24, 42.8, 20.5, 40, 20.5, 36)             # chin and lips
    c.curve_to(20.5, 33.5, 21.5, 32, 23, 31)             # muzzle
    c.line_to(45, 10.5)                                  # long, straight nose and brow
    c.line_to(48.5, 2)                                   # ear
    c.line_to(53.5, 9)
    c.curve_to(61, 13, 67.5, 24, 67.5, 38)               # arched crest
    c.curve_to(67.5, 50, 65.5, 59, 63, 66.5)             # back of the neck
    c.close_path()
    c.restore()


def head_space(c):
    """The knight's head sits lower than the king's cross, as in a classic set."""
    c.translate(50, 66.5); c.scale(0.92, 0.86); c.translate(-50, -66.5)


def knight_cut(c):
    c.save(); head_space(c)
    c.save(); c.translate(37, 20); c.rotate(-0.72); c.scale(2.6, 1.2)   # almond eye
    c.new_sub_path(); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.save(); c.translate(23.6, 35); c.scale(1.3, 0.9)                  # nostril
    c.new_sub_path(); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.new_sub_path()                                     # mane, along the crest
    c.move_to(55, 12); c.curve_to(62, 17, 64.5, 27, 64.5, 42); c.line_to(62.9, 42)
    c.curve_to(62.9, 28, 60.6, 18.5, 54.1, 13.5); c.close_path()
    c.new_sub_path()                                     # the line of the cheek
    c.move_to(41.5, 35.5); c.curve_to(40.5, 40, 36.5, 42.6, 32, 42.6); c.line_to(32, 41.2)
    c.curve_to(35.8, 41.2, 39.2, 39, 40.1, 35.2); c.close_path()
    c.restore()


SHAPES = {
    'pawn': (pawn, None), 'rook': (rook, rook_cut), 'bishop': (bishop, bishop_cut),
    'knight': (knight, knight_cut), 'queen': (queen, queen_cut), 'king': (king, None),
}


def mask(draw, cut=None, stroke=0.0, only=None):
    s = cairo.ImageSurface(cairo.FORMAT_A8, PX, PX)
    c = cairo.Context(s)
    c.scale(PX / 100, PX / 100)
    if only:
        only(c); c.fill()
    else:
        draw(c)
        if stroke:
            c.set_line_width(stroke); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke_preserve()
        c.fill()
        if cut:
            c.set_operator(cairo.OPERATOR_CLEAR); cut(c); c.fill()
    a = np.frombuffer(s.get_data(), np.uint8).reshape(PX, s.get_stride())[:, :PX]
    return a.astype(float) / 255


def render(role, white):
    draw, cut = SHAPES[role]
    inner = mask(draw, cut)
    outer = np.maximum(mask(draw, cut, stroke=1.8), inner)
    y, x = np.mgrid[0:PX, 0:PX] / PX
    # polished stone: rounded light, and a crisp gloss streak on the left
    body_light = (0.86 + 0.16 * np.cos((x - 0.45) * math.pi * 1.5).clip(0, 1)) * (1.04 - 0.10 * y)
    gloss = np.exp(-((x - 0.415) / 0.035) ** 2) * (0.30 if white else 0.42)
    tex = marble.stone('white' if white else 'black', PX, marble.rng.uniform(0.3, 1.2))
    if white:
        tex = 255 - (255 - tex) * 0.75                     # paler, finer veining
    body = tex * body_light[..., None] + 255 * gloss[..., None]
    rim = np.array([46, 49, 52]) if white else np.array([30, 31, 34])
    rgb = inner[..., None] * body + (1 - inner[..., None]) * rim
    out = np.concatenate([np.clip(rgb, 0, 255), outer[..., None] * 255], axis=2).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{ART}/{"w" if white else "b"}{role}.webp', quality=90, method=6)


if __name__ == '__main__':
    os.makedirs(ART, exist_ok=True)
    for role in SHAPES:
        render(role, True); render(role, False)
    print(sum(os.path.getsize(f'{ART}/{f}') for f in os.listdir(ART)), 'bytes')
