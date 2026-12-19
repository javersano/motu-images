"""Classic chess figures, streamlined: polished marble with a teal light ring.

Writes art/future/{w,b}{role}.webp.
"""
import math, os
import numpy as np
import cairocffi as cairo
from PIL import Image
from scipy.ndimage import gaussian_filter
import marble

ART = '/home/claude/play/art/future'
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
    """A crisp two-step plinth."""
    rrect(c, 21, 86, 58, 7, 3)
    rrect(c, 27, 79, 46, 8, 3)


def spindle(c, top, w_top, w_bot, bottom=82):
    """A smooth, slightly concave spindle."""
    c.new_sub_path()
    c.move_to(50 - w_bot / 2, bottom)
    c.curve_to(50 - w_bot / 2 + 5, bottom - 12, 50 - w_top / 2, top + 10, 50 - w_top / 2, top)
    c.line_to(50 + w_top / 2, top)
    c.curve_to(50 + w_top / 2, top + 10, 50 + w_bot / 2 - 5, bottom - 12, 50 + w_bot / 2, bottom)
    c.close_path()


def collar(c, y, w, h=4):
    rrect(c, 50 - w / 2, y, w, h, h / 2)


# Each piece: (draw, cut, ring y) — ring is the teal light line on the collar.
def pawn(c):
    base(c); spindle(c, 62, 9, 24); collar(c, 58, 26)
    c.new_sub_path(); c.arc(50, 46, 11.5, 0, 2 * math.pi)


def rook(c):
    base(c)
    c.new_sub_path()
    c.move_to(33, 82); c.curve_to(36, 70, 37, 54, 37, 42); c.line_to(63, 42)
    c.curve_to(63, 54, 64, 70, 67, 82); c.close_path()
    collar(c, 38, 34)
    rrect(c, 32, 20, 36, 18, 2.5)


def rook_cut(c):
    c.rectangle(41.5, 19, 5, 8); c.rectangle(53.5, 19, 5, 8)


def bishop(c):
    base(c); spindle(c, 50, 9, 24); collar(c, 46, 28)
    c.new_sub_path()                                     # the mitre: a clean teardrop
    c.move_to(50, 14)
    c.curve_to(60, 22, 63, 32, 60, 40); c.curve_to(58, 45, 54, 47, 50, 47)
    c.curve_to(46, 47, 42, 45, 40, 40); c.curve_to(37, 32, 40, 22, 50, 14)
    c.close_path()
    c.new_sub_path(); c.arc(50, 11.5, 3.6, 0, 2 * math.pi)


def bishop_cut(c):
    c.move_to(49, 22); c.line_to(52, 20.5); c.line_to(60, 33); c.line_to(57, 34.5); c.close_path()


def queen(c):
    base(c); spindle(c, 44, 10, 26); collar(c, 40, 30)
    c.new_sub_path()                                     # crown flaring up
    c.move_to(44, 41); c.line_to(31, 23); c.line_to(69, 23); c.line_to(56, 41); c.close_path()
    for x in (31, 40.5, 50, 59.5, 69):                   # coronet points
        c.new_sub_path(); c.arc(x, 20.5, 3.4, 0, 2 * math.pi)
    c.new_sub_path(); c.arc(50, 12, 4, 0, 2 * math.pi)


def queen_cut(c):
    for x in (35.5, 45, 55, 64.5):                       # notches between the points
        c.new_sub_path(); c.arc(x, 22.5, 2.6, 0, 2 * math.pi)


def king(c):
    base(c); spindle(c, 42, 10, 26); collar(c, 38, 30)
    c.new_sub_path()
    c.move_to(44, 39); c.line_to(36, 25); c.line_to(64, 25); c.line_to(56, 39); c.close_path()
    rrect(c, 37, 20, 26, 6, 3)
    rrect(c, 47.6, 3, 4.8, 18, 1.5)                      # the cross
    rrect(c, 42.5, 8, 15, 4.6, 1.5)


def knight(c):
    base(c)
    spindle(c, 64, 24, 30)                               # the pedestal under the head
    collar(c, 62, 32)
    c.new_sub_path()                                     # a streamlined horse head, facing left
    c.move_to(38, 63)
    c.curve_to(38, 56, 35, 50, 33, 46)                   # throat
    c.line_to(27, 44); c.curve_to(23, 43, 22, 39, 24, 36)  # mouth and muzzle
    c.line_to(39, 15)                                    # nose to brow
    c.line_to(44, 11); c.line_to(45, 4); c.line_to(50, 10)  # ear
    c.curve_to(60, 14, 66, 26, 66, 40)                   # crest of the neck
    c.curve_to(66, 50, 64, 57, 62, 63)
    c.close_path()


def knight_cut(c):
    c.new_sub_path(); c.arc(41, 22, 2.4, 0, 2 * math.pi)                 # eye
    c.move_to(46, 12); c.curve_to(56, 18, 60, 30, 59, 46); c.line_to(61, 46)  # mane line
    c.curve_to(62, 30, 58, 17, 47.5, 10.5); c.close_path()


SHAPES = {
    'pawn': (pawn, None, 58), 'rook': (rook, rook_cut, 38), 'bishop': (bishop, bishop_cut, 46),
    'knight': (knight, knight_cut, 62), 'queen': (queen, queen_cut, 40), 'king': (king, None, 38),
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
    draw, cut, ring_y = SHAPES[role]
    inner = mask(draw, cut)
    outer = np.maximum(mask(draw, cut, stroke=2.4), inner)
    ring = mask(None, only=lambda c: c.rectangle(0, ring_y + 1.2, 100, 1.6)) * inner
    y, x = np.mgrid[0:PX, 0:PX] / PX
    # polished: a soft sheen down the left third, falling off to the edges
    sheen = np.exp(-((x - 0.40) / 0.07) ** 2) * (0.45 if white else 0.55)
    body_light = (0.84 + 0.18 * np.cos((x - 0.45) * math.pi * 1.5).clip(0, 1)) * (1.05 - 0.12 * y)
    tex = marble.stone('white' if white else 'black', PX, marble.rng.uniform(0.3, 1.2))
    body = tex * body_light[..., None] + 255 * sheen[..., None] * (0.35 if white else 0.5)
    rim = np.array([40, 44, 46]) if white else np.array([128, 134, 136])
    rgb = inner[..., None] * body + (1 - inner[..., None]) * rim
    glow = gaussian_filter(ring, 1.6)[..., None]
    rgb = rgb * (1 - ring[..., None]) + TEAL * ring[..., None] + TEAL * glow * (0.25 if white else 0.6)
    out = np.concatenate([np.clip(rgb, 0, 255), outer[..., None] * 255], axis=2).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{ART}/{"w" if white else "b"}{role}.webp', quality=90, method=6)


if __name__ == '__main__':
    os.makedirs(ART, exist_ok=True)
    for role in SHAPES:
        render(role, True); render(role, False)
    print(sum(os.path.getsize(f'{ART}/{f}') for f in os.listdir(ART)), 'bytes')
