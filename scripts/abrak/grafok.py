"""Az I-6.1 tétel gráfábrái: beágyazott SVG-k, amelyek az oldal színeit követik (sötét módban is).

A Markdownban egy külön sorba írt `<!-- gráf: név név … -->` helyére a build egy ábrasort tesz, ábránként
felirattal. A jegyzet és az összegzés ugyanazokat az ábrákat használja. Külső csomag nem kell hozzá.
Az éleken a nyílhegy saját alakzat (nem <marker>), így nincsenek ütköző azonosítók az oldalon.
"""
from __future__ import annotations

import html
import math
import re

R = 12          # csúcs sugara
ABRAK: dict[str, tuple[str, str]] = {}   # név -> (svg, felirat html)


def f(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".") or "0"


def hegy(x, y, a, cls="g-tip"):
    """Nyílhegy (x, y) csúccsal, a irányban."""
    q = lambda u, v: f"{f(x + u * math.cos(a) - v * math.sin(a))},{f(y + u * math.sin(a) + v * math.cos(a))}"
    return f'<path class="{cls}" d="M{q(0, 0)}L{q(-8, 3.8)}L{q(-8, -3.8)}z"/>'


def el(p, q, nyil=False, ut=False, iv=0.0):
    """Él p és q között. nyil: irányított él, a hegy a q csúcsnál. ut: a kiemelt bejárás éle, a hegy középen.
    iv: ennyivel hajlik ki oldalra (kétszer érintett vagy többszörös él)."""
    d = math.dist(p, q)
    ux, uy = (q[0] - p[0]) / d, (q[1] - p[1]) / d
    cx, cy = (p[0] + q[0]) / 2 - uy * 2 * iv, (p[1] + q[1]) / 2 + ux * 2 * iv   # másodfokú Bézier vezérlőpontja

    def szel(c, veg):
        t = math.dist(c, veg)
        return veg[0] + (c[0] - veg[0]) * R / t, veg[1] + (c[1] - veg[1]) * R / t
    a, b = szel((cx, cy), p), szel((cx, cy), q)
    irany = math.atan2(b[1] - cy, b[0] - cx)
    e = (b[0] - 6 * math.cos(irany), b[1] - 6 * math.sin(irany)) if nyil else b
    s = f'<path class="{"g-ut" if ut else "g-el"}" d="M{f(a[0])},{f(a[1])}Q{f(cx)},{f(cy)} {f(e[0])},{f(e[1])}"/>'
    if nyil:
        s += hegy(*b, irany)
    if ut:   # a hegy közepe az él közepén
        mx, my = (a[0] + 2 * cx + b[0]) / 4, (a[1] + 2 * cy + b[1]) / 4
        s += hegy(mx + 4 * ux, my + 4 * uy, math.atan2(uy, ux), "g-tip g-tip-ut")
    return s


def abra(nev, leiras, felirat, csucs, elek=(), ut=(), nyil=False, w=184, h=134, cimke=True, extra="", masik=()):
    """csucs: {név: (x, y)}; elek: 'uv' párok; ut: a kiemelt bejárás csúcsai sorban; masik: a másik csoport csúcsai."""
    lepes = list(zip(ut, ut[1:]))
    fedett = {frozenset(l) for l in lepes}
    s = [el(csucs[e[0]], csucs[e[1]], nyil) for e in elek if frozenset(e) not in fedett]
    for u, v in lepes:
        tobb = sum(frozenset(l) == frozenset((u, v)) for l in lepes) > 1
        s.append(el(csucs[u], csucs[v], ut=True, iv=7 if tobb else 0))
    s.append(extra)
    for k, (x, y) in csucs.items():
        cls = "g-node" + (" g-node-ut" if k in ut else "") + (" g-node-b" if k in masik else "")
        s.append(f'<g class="{cls}"><circle cx="{f(x)}" cy="{f(y)}" r="{R}"/>'
                 + (f'<text x="{f(x)}" y="{f(y)}">{k}</text>' if cimke else "") + "</g>")
    assert nev not in ABRAK, nev
    ABRAK[nev] = (f'<svg class="graph" viewBox="0 0 {w} {h}" role="img" aria-label="{html.escape(leiras)}">{"".join(s)}</svg>', felirat)


# a fogalmak ugyanazon a gráfon, hogy össze lehessen hasonlítani őket
P = {"1": (18, 67), "2": (68, 18), "3": (68, 116), "4": (118, 67), "5": (166, 67)}
E = ("12", "13", "23", "24", "34", "45")

abra("iranyitatlan", "Irányítatlan gráf: a csúcsokat nyíl nélküli vonalak kötik össze", "Irányítatlan: (1,2) = (2,1)", P, E)
abra("iranyitott", "Irányított gráf: az élek nyilak", "Irányított: (1,2) ≠ (2,1)", P, ("12", "31", "23", "24", "43", "45"), nyil=True)

abra("fokszam", "Fokszámok: 1-es csúcs 2, 2-es 3, 3-as 3, 4-es 3, 5-ös 1", "<b>Fokszámok</b> a csúcsok mellett: 2 + 3 + 3 + 3 + 1 = 12, a 6 él kétszerese.", P, E,
     extra="".join(f'<text class="g-suly" x="{x}" y="{y}">{v}</text>' for v, x, y in ((2, 16, 44), (3, 91, 14), (3, 91, 121), (3, 124, 44), (1, 166, 44))))

abra("seta", "Nyílt séta: 1, 2, 4, 5, 4; a 4–5 élen kétszer halad át", "<b>Séta</b> (nyílt): 1–2–4–5–4, a 4–5 élen kétszer megy át. Hossza 4.", P, E, "12454")
abra("zart-seta", "Zárt séta: 1, 2, 4, 5, 4, 3, 1", "<b>Zárt séta:</b> 1–2–4–5–4–3–1, visszaér a kezdőpontba. Hossza 6.", P, E, "1245431")
abra("vonal", "Egyszerű séta (vonal): 1, 2, 4, 3, 2; minden él egyszer, a 2-es csúcs kétszer",
     "<b>Egyszerű séta (vonal):</b> 1–2–4–3–2, minden élen egyszer megy át, a 2‑es csúcson kétszer. Hossza 4.", P, E, "12432")
abra("ut", "Út: 1, 2, 4, 5; minden csúcsot legfeljebb egyszer érint", "<b>Út:</b> 1–2–4–5, egyik csúcsot sem érinti kétszer. Hossza 3.", P, E, "1245")
abra("kor", "Kör a gráfban: 1, 2, 4, 3, 1", "<b>Kör</b> (zárt út): 1–2–4–3–1. Hossza 4.", P, E, "12431")


def korben(nevek, r=52, cx=92, cy=67):
    m = len(nevek)
    return {k: (cx + r * math.sin(2 * math.pi * i / m), cy - r * math.cos(2 * math.pi * i / m)) for i, k in enumerate(nevek)}


abra("korgraf", "Körgráf öt csúccsal", "<b>Körgráf</b> (C<sub>5</sub>): minden csúcs foka 2.", korben("12345"), ("12", "23", "34", "45", "51"))

O = {"1": (18, 30), "2": (68, 18), "3": (43, 108), "4": (118, 108), "5": (166, 30)}
abra("osszefuggo", "Összefüggő gráf: bármely két csúcs között van út", "<b>Összefüggő:</b> bárhonnan bárhová vezet út.", O, ("12", "13", "23", "24", "45"))
abra("nem-osszefuggo", "Nem összefüggő gráf két komponenssel: 1, 2, 3 és 4, 5", "<b>Nem összefüggő:</b> két különálló komponens, pl. 3 és 4 között nincs út.",
     O, ("12", "13", "23", "45"))
abra("gyenge", "Gyengén összefüggő irányított gráf: a 3-as csúcsból nem indul él",
     "<b>Gyengén összefüggő:</b> irányok nélkül összefüggő, de a 3‑asból nem vezet út sehova.", O, ("21", "13", "23", "42", "45"), nyil=True)
abra("eros", "Erősen összefüggő irányított gráf: a nyilak mentén bármely csúcsból bármelyikbe el lehet jutni",
     "<b>Erősen összefüggő:</b> a nyilak mentén is bárhonnan bárhova el lehet jutni.", P, ("12", "24", "43", "31"), nyil=True,
     extra=el(P["4"], P["5"], nyil=True, iv=7) + el(P["5"], P["4"], nyil=True, iv=7))

N = {"1": (42, 24), "2": (142, 24), "3": (42, 110), "4": (142, 110)}
abra("egyszeru", "Egyszerű gráf: nincs többszörös él és hurok", "<b>Egyszerű gráf</b>", N, ("12", "13", "24", "34", "14"))
abra("tobbszoros", "Többszörös él: az 1-es és a 2-es csúcsot két él köti össze", "<b>Nem egyszerű:</b> többszörös él 1 és 2 között.", N, ("13", "24", "34"),
     extra=el(N["1"], N["2"], iv=9) + el(N["1"], N["2"], iv=-9))
H = {"1": (42, 40), "2": (142, 40), "3": (42, 114), "4": (142, 114)}
abra("hurok", "Hurok: a 2-es csúcsot önmagával összekötő él", "<b>Nem egyszerű:</b> hurok a 2‑es csúcson.", H, ("12", "13", "24", "34"),
     extra='<path class="g-el" d="M134.4,30.7C112,2 172,2 149.6,30.7"/>')

B = {"A": (30, 20), "B": (30, 67), "C": (30, 114), "1": (154, 20), "2": (154, 67), "3": (154, 114)}
abra("paros", "Páros gráf: az A, B, C és az 1, 2, 3 csúcsok két csoportja, él csak a két csoport között fut",
     "<b>Páros gráf:</b> két csoport, él csak a kettő között fut, csoporton belül nem. (A fokszám párossága nem számít.)", B, ("A1", "A2", "B2", "C2", "C3"), masik="123")

abra("teljes-paros", "Teljes páros gráf két és három csúccsal, hat éllel", "<b>Teljes páros gráf</b> (K<sub>2,3</sub>): 2 · 3 = 6 él.",
     {"A": (30, 40), "B": (30, 94), "1": (154, 20), "2": (154, 67), "3": (154, 114)}, ("A1", "A2", "A3", "B1", "B2", "B3"), masik="123")
abra("nem-paros", "Háromszög: nem páros gráf, mert páratlan hosszú kör", "<b>Nem páros gráf:</b> a háromszög 3 hosszú, azaz páratlan kör.",
     {"1": (92, 22), "2": (147, 112), "3": (37, 112)}, ("12", "23", "13"))

abra("teljes-4", "Teljes gráf négy csúccsal, hat éllel", "<b>Teljes gráf</b> (K<sub>4</sub>): 4 csúcs, 6 él.",
     {"1": (47, 22), "2": (137, 22), "3": (137, 112), "4": (47, 112)}, ("12", "13", "14", "23", "24", "34"))
abra("teljes-5", "Teljes gráf öt csúccsal, tíz éllel", "<b>Teljes gráf</b> (K<sub>5</sub>): 5 csúcs, 10 él.", korben("12345"),
     [a + b for i, a in enumerate("12345") for b in "12345"[i + 1:]])

abra("fa", "Fa hét csúccsal és hat éllel", "<b>Fa:</b> 7 csúcs, 6 él, nincs benne kör.",
     {"1": (92, 18), "2": (50, 66), "3": (134, 66), "4": (22, 116), "5": (72, 116), "6": (112, 116), "7": (162, 116)}, ("12", "13", "24", "25", "36", "37"))

SZ = {"1": (20, 67), "2": (92, 20), "3": (92, 114), "4": (164, 67)}
SULY = (("12", 4, 48, 34), ("13", 2, 48, 101), ("23", 1, 102, 67), ("24", 5, 136, 34), ("34", 3, 136, 101))
abra("sulyozott", "Súlyozott gráf: élek súlya 1–2: 4, 1–3: 2, 2–3: 1, 2–4: 5, 3–4: 3", "<b>Súlyozott gráf:</b> minden élen egy szám, pl. távolság vagy költség.",
     SZ, [s[0] for s in SULY], extra="".join(f'<text class="g-suly" x="{x}" y="{y}">{v}</text>' for _, v, x, y in SULY))


def beilleszt(body: str) -> str:
    """A `<!-- gráf: … -->` jelek helyére az ábrasor."""
    def sor(m):
        figs = []
        for nev in m.group(1).split():
            assert nev in ABRAK, f"nincs ilyen gráfábra: {nev}"
            svg, felirat = ABRAK[nev]
            figs.append(f"<figure>{svg}<figcaption>{felirat}</figcaption></figure>")
        return f'<div class="graphs">{"".join(figs)}</div>'
    return re.sub(r"<!-- gráf: (.*?) -->", sor, body)
