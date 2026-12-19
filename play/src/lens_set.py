"""An original sculptural chess set for justinaversano.com, in marble.

King: a camera iris. Queen: a lens ring. Rook: a film canister.
Knight: an L-shaped block (the knight's move). Bishop: a column with a cut head.
Pawn: a lens cap. Writes art/lens/{w,b}{role}.webp.
"""
import io, math, os
import numpy as np
import cairocffi as cairo
from PIL import Image
import marble  # stone() textures

ART = '/home/claude/play/art/lens'
PX = 192


def rrect(c, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    c.close_path()


def plinth(c):
    """A turned base: a low dome on a thin round plate."""
    rrect(c, 20, 88, 60, 6, 3)
    c.new_sub_path(); c.save(); c.translate(50, 89); c.scale(25, 9)
    c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore(); c.close_path()


def neck(c, top, w_top, w_bottom, bottom=84):
    """A tapered, gently waisted column."""
    c.new_sub_path()
    c.move_to(50 - w_bottom / 2, bottom)
    c.curve_to(50 - w_bottom / 2 + 3, bottom - 14, 50 - w_top / 2 - 1, top + 12, 50 - w_top / 2, top)
    c.line_to(50 + w_top / 2, top)
    c.curve_to(50 + w_top / 2 + 1, top + 12, 50 + w_bottom / 2 - 3, bottom - 14, 50 + w_bottom / 2, bottom)
    c.close_path()


def pawn(c):
    plinth(c); neck(c, 62, 12, 20)
    rrect(c, 33, 52, 34, 11, 5)                      # the lens cap


def rook(c):
    plinth(c); rrect(c, 29, 38, 42, 47, 6)           # film canister
    rrect(c, 32, 31, 36, 8, 3)                       # lid
    rrect(c, 44, 22, 12, 10, 3)                      # spool end


def rook_lines(c):                                 # ribs of the canister
    c.rectangle(29, 47, 42, 2.2); c.rectangle(29, 74, 42, 2.2)


def bishop(c):
    plinth(c); neck(c, 42, 11, 24)
    c.new_sub_path(); c.arc(50, 31, 13.5, 0, 2 * math.pi)


def bishop_cut(c):                                 # slit through the head
    c.move_to(41.5, 22.5); c.line_to(45.5, 19.5); c.line_to(59.5, 37.5); c.line_to(55.5, 40.5); c.close_path()


def knight(c):
    plinth(c)
    c.new_sub_path()                                 # an L, the shape of its move
    c.move_to(35, 84); c.line_to(35, 32)
    c.curve_to(35, 25, 38, 22, 45, 22); c.line_to(68, 22)
    c.curve_to(73, 22, 74, 25, 74, 29); c.line_to(74, 33)
    c.curve_to(74, 37, 72, 39, 67, 39); c.line_to(54, 39)
    c.curve_to(52, 39, 52, 40, 52, 44); c.line_to(54, 84); c.close_path()


def queen(c):
    plinth(c); neck(c, 38, 9, 22)
    c.new_sub_path(); c.arc(50, 24, 16.5, 0, 2 * math.pi)    # lens ring


def queen_hole(c):
    c.new_sub_path(); c.arc(50, 24, 8, 0, 2 * math.pi)


def iris(c, cx, cy, r, n, rot):
    c.new_sub_path()
    for k in range(n):
        a = rot + k * 2 * math.pi / n
        (c.move_to if k == 0 else c.line_to)(cx + r * math.cos(a), cy + r * math.sin(a))
    c.close_path()


def king(c):
    plinth(c); neck(c, 33, 12, 24)
    iris(c, 50, 18, 18, 8, math.pi / 8)             # the iris


def king_hole(c):                                  # its aperture
    iris(c, 50, 18, 7.5, 6, 0.35)


SHAPES = {'pawn': (pawn, None), 'rook': (rook, rook_lines), 'bishop': (bishop, bishop_cut),
          'knight': (knight, None), 'queen': (queen, queen_hole), 'king': (king, king_hole)}


def mask(draw, hole, outline=0.0):
    s = cairo.ImageSurface(cairo.FORMAT_A8, PX, PX)
    c = cairo.Context(s)
    c.scale(PX / 100, PX / 100)
    draw(c)
    if outline:
        c.set_line_width(outline); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke_preserve()
    c.fill()
    if hole:
        c.set_operator(cairo.OPERATOR_CLEAR); hole(c)
        if outline:
            # keep a rim around the hole
            c.fill()
            c.set_operator(cairo.OPERATOR_OVER); hole(c); c.set_line_width(outline); c.stroke()
        else:
            c.fill()
    buf = np.frombuffer(s.get_data(), np.uint8).reshape(PX, s.get_stride())[:, :PX]
    return buf.astype(float) / 255


def render(role, white):
    draw, hole = SHAPES[role]
    inner = mask(draw, hole)
    outer = mask(draw, hole, outline=3.2)
    # turned-stone shading: light from the upper left, darker toward the edges
    y, x = np.mgrid[0:PX, 0:PX] / PX
    turn = 0.80 + 0.30 * np.cos((x - 0.42) * math.pi * 1.6).clip(0, 1)
    light = (turn * (1.06 - 0.16 * y))[..., None]
    tex = marble.stone('white' if white else 'black', PX, marble.rng.uniform(0.3, 1.2))
    body = np.clip(tex * light, 0, 255)
    rim = np.array([44, 48, 50]) if white else np.array([150, 154, 154])
    rgb = inner[..., None] * body + (1 - inner[..., None]) * rim
    out = np.concatenate([rgb, outer[..., None] * 255], axis=2).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{ART}/{"w" if white else "b"}{role}.webp', quality=88, method=6)


if __name__ == '__main__':
    os.makedirs(ART, exist_ok=True)
    for role in SHAPES:
        render(role, True); render(role, False)
    print(sorted(os.listdir(ART)), sum(os.path.getsize(f'{ART}/{f}') for f in os.listdir(ART)), 'bytes')
