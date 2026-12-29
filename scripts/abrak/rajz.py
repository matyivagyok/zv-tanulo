"""Kis SVG-rajzoló a jegyzet újrarajzolt ábráihoz.

A koordináták az eredeti kép pixelei, így az új ábra pontosan a régi helyére illik.
A betűk görbékké alakítva kerülnek az SVG-be, ezért minden eszközön ugyanúgy néznek ki
(az <img>-be tett SVG nem tölthet be betűtípust).
"""
from __future__ import annotations

import html
import math
import subprocess
from functools import lru_cache
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

# rövid név -> fájlnév (fonts-lmodern, fonts-liberation, fonts-crosextra-carlito, fonts-dejavu)
FONTS = {
    "lms": "lmsans10-regular.otf", "lmsi": "lmsans10-oblique.otf", "lmsb": "lmsans10-bold.otf",
    "lmr": "lmroman10-regular.otf", "lmi": "lmroman10-italic.otf", "lmb": "lmroman10-bold.otf",
    "lmm": "lmmono10-regular.otf",
    "t": "LiberationSerif-Regular.ttf", "ti": "LiberationSerif-Italic.ttf", "tb": "LiberationSerif-Bold.ttf",
    "a": "LiberationSans-Regular.ttf", "ab": "LiberationSans-Bold.ttf", "ai": "LiberationSans-Italic.ttf",
    "abi": "LiberationSans-BoldItalic.ttf",
    "c": "Carlito-Regular.ttf", "ci": "Carlito-Italic.ttf", "cb": "Carlito-Bold.ttf",
    "d": "DejaVuSans.ttf", "di": "DejaVuSans-Oblique.ttf",
}


@lru_cache
def _fontfile(name: str) -> TTFont:
    out = subprocess.run(["fc-list", "--format", "%{file}\n"], capture_output=True, text=True, check=True).stdout
    path = next((p for p in out.splitlines() if Path(p).name == FONTS[name]), None)
    if not path:
        raise SystemExit(f"Hiányzó betűtípus: {FONTS[name]}")
    return TTFont(path)


@lru_cache
def _font(name: str):
    f = _fontfile(name)
    return f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm


def n(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".") or "0"


class Abra:
    def __init__(self, w: float, h: float, leiras: str, bg: str = "#fff"):
        self.w, self.h, self.leiras = w, h, leiras
        self.o: list[str] = [f'<rect width="{n(w)}" height="{n(h)}" fill="{bg}"/>'] if bg else []

    def raw(self, s): self.o.append(s)

    def _st(self, stroke, sw, fill, dash=None, extra=""):
        s = f' fill="{fill or "none"}"'
        if stroke and sw:
            s += f' stroke="{stroke}" stroke-width="{n(sw)}"'
        if dash:
            s += f' stroke-dasharray="{dash}"'
        return s + (" " + extra if extra else "")

    def line(self, *p, c="#222", sw=1, dash=None, fill=None, close=False, extra=""):
        pts = list(zip(p[::2], p[1::2]))
        d = "M" + "L".join(f"{n(x)} {n(y)}" for x, y in pts) + ("Z" if close else "")
        self.raw(f'<path d="{d}"{self._st(c, sw, fill, dash, extra)}/>')

    def poly(self, *p, fill="none", c="#222", sw=1, **k):
        self.line(*p, c=c, sw=sw, fill=fill, close=True, **k)

    def path(self, d, c="#222", sw=1, fill=None, dash=None, extra=""):
        self.raw(f'<path d="{d}"{self._st(c, sw, fill, dash, extra)}/>')

    def rect(self, x0, y0, x1, y1, fill=None, c="#222", sw=1, r=0, dash=None):
        rr = f' rx="{n(r)}"' if r else ""
        self.raw(f'<rect x="{n(x0)}" y="{n(y0)}" width="{n(x1 - x0)}" height="{n(y1 - y0)}"{rr}{self._st(c, sw, fill, dash)}/>')

    def ell(self, cx, cy, rx, ry=None, fill=None, c="#222", sw=1, dash=None):
        ry = rx if ry is None else ry
        self.raw(f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="{n(rx)}" ry="{n(ry)}"{self._st(c, sw, fill, dash)}/>')

    def head(self, x, y, ang, L=7, W=5, c="#222", open_=False, sw=1, notch=0):
        """Nyílhegy (x, y) csúccsal, ang irányban (radián)."""
        ca, sa = math.cos(ang), math.sin(ang)
        q = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca)
        a, b = q(-L, W / 2), q(-L, -W / 2)
        if open_:
            self.line(*a, x, y, *b, c=c, sw=sw, extra='stroke-linecap="round" stroke-linejoin="round"')
        else:
            m = q(-L * (1 - notch), 0)
            self.poly(x, y, *a, *m, *b, fill=c, c=None, sw=0)

    def arrow(self, *p, c="#222", sw=1, L=7, W=5, both=False, open_=False, dash=None, notch=0):
        """Törtvonal nyílheggyel a végén (both: az elején is)."""
        p = list(p)
        a1 = math.atan2(p[-1] - p[-3], p[-2] - p[-4])
        a0 = math.atan2(p[1] - p[3], p[0] - p[2])
        q = p[:]
        cut = 0 if open_ else L * (1 - notch) * .8
        q[-2] -= cut * math.cos(a1); q[-1] -= cut * math.sin(a1)
        if both:
            q[0] -= cut * math.cos(a0); q[1] -= cut * math.sin(a0)
        self.line(*q, c=c, sw=sw, dash=dash)
        self.head(p[-2], p[-1], a1, L, W, c, open_, sw, notch)
        if both:
            self.head(p[0], p[1], a0, L, W, c, open_, sw, notch)

    def curve(self, pts, zart=False, **k):
        """Sima görbe a pontokon át (Catmull–Rom); zart: a végpont visszaköt az elsőhöz."""
        p = [pts[-1], *pts, pts[0], pts[1]] if zart else [pts[0], *pts, pts[-1]]
        d = f"M{n(pts[0][0])} {n(pts[0][1])}"
        for i in range(1, len(p) - 2):
            a, b, c, e = p[i - 1:i + 3]
            q = (b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, *c)
            d += "C" + " ".join(n(v) for v in q)
        self.path(d, **k)

    # ---- szöveg ----
    @staticmethod
    def runs(s, font, size):
        """Egy futam vagy [(szöveg, betű, méretarány, alapvonal-eltolás)] lista."""
        if isinstance(s, str):
            return [(s, font, size, 0)]
        return [(r[0], (r[1] if len(r) > 1 and r[1] else font), size * (r[2] if len(r) > 2 else 1), size * (r[3] if len(r) > 3 else 0)) for r in s]

    @staticmethod
    def width(s, font, size):
        tot = 0
        for t, f, sz, _ in Abra.runs(s, font, size):
            gs, cm, upm = _font(f)
            tot += sum(gs[cm[ord(ch)]].width for ch in t) * sz / upm
        return tot

    def text(self, x, y, s, size=12, font="a", anchor="m", c="#111", w=None, rot=0, sp=0, bold=0):
        """y az alapvonal. w: a kívánt szélesség (vízszintesen ehhez igazítjuk), rot: fok (x, y körül)."""
        W = self.width(s, font, size) + sp * (sum(len(r[0]) for r in self.runs(s, font, size)) - 1)
        kx = w / W if w else 1
        W *= kx
        px = {"m": -W / 2, "s": 0, "e": -W}[anchor]
        ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        d = []
        for t, f, sz, dy in self.runs(s, font, size):
            gs, cm, upm = _font(f)
            k = sz / upm
            for ch in t:
                if ord(ch) not in cm:
                    raise SystemExit(f"Nincs „{ch}” jel ebben: {f}")
                g = gs[cm[ord(ch)]]
                pen = SVGPathPen(gs, ntos=n)
                g.draw(TransformPen(pen, (k * kx * ca, k * kx * sa, k * sa, -k * ca,
                                          x + px * ca - dy * sa, y + px * sa + dy * ca)))
                d.append(pen.getCommands())
                px += (g.width * k + sp) * kx
        self.raw(f'<path d="{"".join(d)}"{self._st(c, bold, c)}/>')

    def mid(self, x, y, s, size=12, font="a", **k):
        """Függőlegesen is középre: a nagybetűk/számok magasságához igazítva."""
        cap = {"lms": .69, "lmsi": .69, "lmsb": .69, "lmr": .68, "lmi": .68, "lmb": .68, "t": .66, "ti": .66, "tb": .66, "c": .63, "cb": .63}.get(font, .72)
        self.text(x, y + size * cap / 2, s, size, font, **k)

    def svg(self, sha: str) -> str:
        # data-eredeti: a lecserélt kép SHA-1-e; a build_content.py ez alapján ellenőrzi, hogy jó képet cserél
        # a saját méret kétszeres, hogy a képnagyító kis képernyőn és nagyon is kitöltse a helyet
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(self.w)} {n(self.h)}" width="{n(self.w * 2)}" '
                f'height="{n(self.h * 2)}" data-eredeti="{sha}">\n<title>{html.escape(self.leiras)}</title>\n'
                + "\n".join(self.o) + "\n</svg>\n")
