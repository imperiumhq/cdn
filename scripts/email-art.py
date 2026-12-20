import io
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
out = root / "email"
font_src = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Projects/imperium-site/public/fonts/geist-latin-wght-normal.woff2"

W, H = 880, 192
deep = (0x16, 0x47, 0xD6)
accent = (0x25, 0x63, 0xFF)
light = (0x6E, 0x97, 0xFF)

bayer = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
]


def band():
    cell = 4
    img = Image.new("P", (W, H))
    img.putpalette([*deep, *accent, *light] + [0] * (256 - 3) * 3)
    px = img.load()
    for y in range(H):
        for x in range(W):
            t = (x / W) * 0.75 + (1 - y / H) * 0.25
            glow = max(0.0, 1 - (((x - W * 0.82) / (W * 0.45)) ** 2 + ((y - H * 0.15) / (H * 1.1)) ** 2))
            cx, cy = x // cell, y // cell
            th = (bayer[cy % 8][cx % 8] + 0.5) / 64
            level = 1 if t * 1.15 > th else 0
            if level and glow * 0.55 > th:
                level = 2
            px[x, y] = level
    return img


def geist(weight):
    f = TTFont(str(font_src))
    f.flavor = None
    inst = instancer.instantiateVariableFont(f, {"wght": weight})
    buf = io.BytesIO()
    inst.save(buf)
    buf.seek(0)
    return buf


def mark(draw, x, y, s, fill):
    k = s / 16
    def poly(points):
        draw.polygon([(x + px * k, y + py * k) for px, py in points], fill=fill)
    poly([(1, 1), (7, 1), (7, 12), (1, 12), (1, 9), (4, 9), (4, 4), (1, 4)])
    poly([(15, 4), (9, 4), (9, 15), (15, 15), (15, 12), (12, 12), (12, 7), (15, 7)])


def logo():
    scale = 4
    h = 40 * scale
    font = ImageFont.truetype(geist(600), int(26 * scale))
    word = "Imperium"
    gap = 10 * scale
    m = 32 * scale
    tw = font.getbbox(word)[2]
    w = m + gap + tw + 2 * scale
    img = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    d = ImageDraw.Draw(img)
    mark(d, 0, (h - m) / 2, m, (255, 255, 255, 255))
    asc, desc = font.getmetrics()
    top = font.getbbox("I")[1]
    cap = font.getbbox("I")[3] - top
    d.text((m + gap, (h - cap) / 2 - top), word, font=font, fill=(255, 255, 255, 255))
    small = img.resize((w // scale, h // scale), Image.LANCZOS)
    return small


out.mkdir(exist_ok=True)
band().save(out / "header-band.png", optimize=True)
lg = logo()
lg.save(out / "logo-white.png", optimize=True)
print("header-band.png", (out / "header-band.png").stat().st_size, "logo-white.png", lg.size, (out / "logo-white.png").stat().st_size)
