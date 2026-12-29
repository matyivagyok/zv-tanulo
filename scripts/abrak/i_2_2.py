"""I-2.2 Gráfok megadása, aszimptotikus jelölések, hasítótáblák."""
import math

from rajz import Abra

ABRAK = {}
K = "#333"
SZ = "#dcdcde"   # világosszürke (CLRS-ábrák)
SOT, VIL = "#a7a8ab", "#e7e7e7"


def abra(num):
    return lambda f: ABRAK.__setitem__(num, f) or f


def szel(p, q, r):
    """A p középpontú, r sugarú kör széle q irányában."""
    d = math.dist(p, q)
    return p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d


def graf(a, p, r, elek, size, font, fill, nyil=None, sw=1, c="#555"):
    """nyil: a nyílhegy beállításai; az élek 'uv' vagy 'u-v' (mindkét irányba nyíl)."""
    for e in elek:
        u, v = e[0], e[-1]
        s, t = szel(p[u], p[v], r), szel(p[v], p[u], r)
        if nyil:
            a.arrow(*s, *t, both=len(e) == 3, sw=sw, c=c, **nyil)
        else:
            a.line(*s, *t, sw=sw, c=c)
    for k, (x, y) in p.items():
        a.ell(x, y, r, fill=fill, sw=sw, c=c)
        a.mid(x, y, k, size, font)


@abra(12)
def _():
    a = Abra(266, 168, "Irányítatlan gráf 9 csúccsal; élek: 6-4, 4-5, 4-3, 5-1, 5-2, 1-2, 1-9, 9-8, 2-3, 3-7")
    p = {"6": (16.7, 15.5), "4": (74.8, 54.3), "5": (152.3, 35), "1": (210.5, 54.3), "2": (171.7, 93.2), "9": (229.8, 93.2),
         "3": (94, 112.5), "7": (16.7, 151.5), "8": (249.2, 132)}
    graf(a, p, 13.2, ["64", "45", "43", "51", "52", "12", "19", "98", "23", "37"], 13.8, "lms", "#fff")
    return a


@abra(15)
def _():
    a = Abra(262, 165, "Irányított gráf 9 csúccsal; élek: 6→4, 4↔5, 4↔3, 5→1, 5↔2, 1→2, 9→1, 8→9, 2↔3, 7→3")
    p = {"6": (16.3, 15), "4": (73.5, 53), "5": (150, 34), "1": (207.2, 53), "2": (169.2, 91.3), "9": (226.4, 91.3),
         "3": (92.8, 110.5), "7": (16.3, 148.5), "8": (245.5, 129.5)}
    graf(a, p, 13, ["64", "4-5", "4-3", "51", "5-2", "12", "91", "89", "2-3", "73"], 13.6, "lms", "#fff",
         dict(L=3.2, W=4.6, open_=True))
    return a


NY = dict(L=7, W=4.4, notch=.2)


def lista(a, xs, w, h, x1, y0, dy, sorok, size, xl, x0, wt):
    """Szomszédsági lista: tömb balra, sorokban a láncolt elemek. xs: elem bal széle, w: szélesség, h: magasság."""
    for i, s in enumerate(sorok):
        y = y0 + i * dy
        a.rect(x0, y - dy / 2, x0 + wt, y + dy / 2, fill=SZ, c=K, sw=.9)
        a.mid(xl, y, str(i + 1), size, "t")
        for j, v in enumerate(s):
            x = xs[j]
            a.rect(x, y - h / 2, x + w, y + h / 2, fill=SZ, c=K, sw=.9)
            a.line(x + w / 2, y - h / 2, x + w / 2, y + h / 2, c=K, sw=.8)
            a.mid(x + w / 4, y, str(v), size, "t")
            if j == len(s) - 1:
                a.line(x + w * .62, y + h * .28, x + w * .87, y - h * .28, c=K, sw=.8)
        for j in range(len(s)):
            sx = x0 + wt / 2 if j == 0 else xs[j - 1] + w * .75
            a.arrow(sx, y, xs[j], y, c=K, sw=.8, L=5.5, W=3.6, notch=.2)


def matrix(a, sorok, x, y, dx, dy, keret, xl, yf, size):
    a.rect(*keret, sw=.9, c="#555")
    for j in range(len(sorok)):
        a.mid(x + j * dx, yf, str(j + 1), size, "t")
        a.mid(xl, y + j * dy, str(j + 1), size, "t")
        for i, v in enumerate(sorok[j]):
            a.mid(x + i * dx, y + j * dy, v, size, "t")


ELEK5 = ["12", "15", "25", "24", "23", "34", "45"]
ELEK6 = ["12", "14", "42", "25", "54", "35", "36"]


@abra(13)
def _():
    a = Abra(287, 78, "Irányítatlan gráf és szomszédsági listája: 1: 2, 5; 2: 1, 5, 3, 4; 3: 2, 4; 4: 2, 5, 3; 5: 4, 1, 2")
    p = {"1": (11, 13), "2": (61.8, 13), "3": (95.7, 38.3), "5": (11, 63.6), "4": (61.8, 63.6)}
    graf(a, p, 8.5, ELEK5, 11.5, "t", SZ, sw=.9)
    lista(a, [148.7, 184.2, 219.8, 255.2], 28.5, 12.6, 0, 10.7, 14.2, [[2, 5], [1, 5, 3, 4], [2, 4], [2, 5, 3], [4, 1, 2]], 9.6, 120.3, 127.3, 14.4)
    return a


@abra(14)
def _():
    a = Abra(252, 120, "Irányítatlan gráf és szomszédsági mátrixa: 01001, 10111, 01010, 01101, 11010")
    p = {"1": (9.8, 39), "2": (72.5, 39), "3": (114.7, 70.5), "5": (9.8, 102), "4": (72.5, 102)}
    graf(a, p, 10.5, ELEK5, 14, "t", SZ)
    matrix(a, ["01001", "10111", "01010", "01101", "11010"], 161, 28.5, 19.35, 19.2, (151.7, 18.7, 248.5, 114.7), 141.7, 9.3, 13)
    return a


def ir6(a, p, r, size):
    graf(a, p, r, ELEK6, size, "t", SZ, NY, sw=.9)
    x, y = p["6"]
    a.path(f"M{x+r*.75} {y+r*.7}C{x+r*2} {y+r*.95} {x+r*2.5} {y+r*.3} {x+r*2.5} {y}C{x+r*2.5} {y-r*.45} {x+r*2} {y-r*.7} {x+r*1.45} {y-r*.74}", c="#555", sw=.9)
    a.head(x + r * .74, y - r * .74, math.radians(184), 7, 4.4, "#555", notch=.2)


@abra(16)
def _():
    a = Abra(299, 119, "Irányított gráf és szomszédsági listája: 1: 2, 4; 2: 5; 3: 6, 5; 4: 2; 5: 4; 6: 6 (hurokél)")
    p = {"1": (11.7, 46.3), "2": (69.7, 46.3), "3": (127.5, 46.3), "4": (11.7, 104.3), "5": (69.7, 104.3), "6": (127.5, 104.3)}
    ir6(a, p, 9.6, 13)
    lista(a, [210.7, 258.7], 38.5, 16.8, 0, 12, 19.1, [[2, 4], [5], [6, 5], [2], [4], [6]], 13, 172.5, 182.3, 19)
    return a


@abra(17)
def _():
    a = Abra(265, 110, "Irányított gráf és szomszédsági mátrixa: 010100, 000010, 000011, 010000, 000100, 000001")
    p = {"1": (16, 45.5), "2": (68, 45.5), "3": (120, 45.5), "4": (16, 97.5), "5": (68, 97.5), "6": (120, 97.5)}
    ir6(a, p, 8.7, 11.5)
    matrix(a, ["010100", "000010", "000011", "010000", "000100", "000001"], 179, 22.7, 15.4, 15.25, (171.7, 14.4, 263.7, 106.5), 164, 7.3, 11)
    return a


def fn(a, x, y, s, size=13.5, w=None):
    """f(n)-szerű felirat: a betűk dőltek, a zárójel és az = álló; _ után alsó index."""
    r, i, size = [], 0, size + 1.5
    while i < len(s):
        ch = s[i]
        if ch == "_":
            i += 1
            r.append((s[i], "t", .7, .18))
        else:
            r.append((ch, "ti" if ch.isalpha() and ch not in "ΩΘ" else "t"))
        i += 1
    sp = (w - a.width(r, "t", size)) / (len(r) - 1) if w else 0  # ritkítás, nem nyújtás
    a.text(x, y, r, size, "t", sp=sp)


def tengely(a, y0, x1, y1, n0, ny, n0y):
    a.line(8, y0, 8, y1, x1, y1, c="#555", sw=1.1)
    fn(a, x1 + 7, y1 + 4, "n", 14)
    a.line(n0, ny, n0, y1, c="#777", sw=1.1, dash="4 4.6")
    fn(a, n0 - 1, n0y, "n_0", 14)


C = dict(c="#444", sw=1)


@abra(20)
def _():
    a = Abra(222, 239, "f(n) = O(g(n)): n0-tól kezdve f(n) végig cg(n) alatt marad")
    tengely(a, 18, 196, 204.5, 64, 127, 221)
    a.curve([(8, 170), (24, 157.5), (38, 146), (50, 131.5), (64, 118), (78, 109), (100, 100.5), (125, 91), (148, 79.5), (165, 66), (182, 50), (198, 36)], **C)
    a.curve([(8, 153), (17, 158.5), (22, 170), (28, 176.3), (33, 169), (38, 146), (45, 122), (50, 109.5), (54.5, 106.5), (59, 110), (66, 124), (74, 138), (84, 143.8), (94, 139.5), (104, 130.5),
             (120, 119.5), (140, 110.5), (165, 102.5), (199, 93)], **C)
    a.ell(65.5, 118.2, 6.3, 8.6, c="#1b57a0", sw=1)
    fn(a, 198.5, 31.5, "cg(n)", 14, 36)
    fn(a, 203, 89.5, "f(n)", 14, 30)
    fn(a, 142, 233, "f(n) = O(g(n))", 15, 107)
    return a


@abra(21)
def _():
    a = Abra(222, 241, "f(n) = Ω(g(n)): n0-tól kezdve f(n) végig cg(n) fölött marad")
    tengely(a, 14, 199, 206, 65, 145, 223)
    a.curve([(8, 151.5), (24, 147.8), (38, 144.8), (48, 140), (57, 133), (66, 130), (85, 131.2), (100, 129), (115, 124), (140, 118), (170, 113.7), (200, 110)], **C)
    a.curve([(8, 170), (14, 156), (20, 141), (25, 137), (30, 141.5), (37, 157), (45, 165.7), (52, 159), (59, 145), (66, 129), (75, 111), (84, 98), (92, 91.7), (102, 88.7), (125, 84), (160, 75.3), (199, 65.5)], **C)
    a.ell(65, 132.8, 7.2, 9.8, c="#124a90", sw=1.7)
    fn(a, 200, 61, "f(n)", 14, 30)
    fn(a, 201.5, 105.5, "cg(n)", 14, 36)
    fn(a, 143.5, 235, "f(n) = Ω(g(n))", 15, 108.5)
    return a


@abra(22)
def _():
    a = Abra(222, 237, "f(n) = Θ(g(n)): n0-tól kezdve f(n) végig c1g(n) és c2g(n) között marad")
    tengely(a, 14, 199, 204.2, 55, 124, 220.5)
    a.curve([(8, 204), (18, 183), (30, 157), (41, 135), (49, 127), (60, 121.3), (70, 118.4), (82, 118.2), (92, 111), (101, 98), (110, 82.5), (122, 68), (137, 56.8), (150, 51.3), (170, 43.5), (199, 32)], **C)
    a.curve([(8, 168.8), (18, 168.8), (28, 168.4), (35, 171), (40, 176), (45, 178.3), (50, 175.3), (55, 164), (60, 153.5), (72, 141.5), (85, 133.5), (102, 126), (125, 118.3), (150, 109), (168, 100.5), (184, 91), (198, 80)], **C)
    a.curve([(8, 204), (20, 191), (33, 176.5), (43, 167.8), (55, 163.5), (70, 161), (84, 160.3), (95, 155), (105, 147), (115, 139.5), (130, 132.5), (150, 127.8), (170, 123.7), (198, 118)], **C)
    fn(a, 198, 28, "c_2g(n)", 14, 44)
    fn(a, 199.5, 75, "f(n)", 14, 30)
    fn(a, 198, 114, "c_1g(n)", 14, 44)
    fn(a, 144, 232.5, "f(n) = Θ(g(n))", 15, 108)
    return a


def halmaz(a, U, Kk, tU, tK, size, wU):
    a.ell(*U, fill=SOT, c=K, sw=.9)
    a.ell(*Kk, fill=VIL, c=K, sw=.9)
    a.text(*tU[0], "U", size, "ti")
    a.text(*tU[1], "(universe of keys)", size, "t", w=wU)
    a.text(*tK[0], "K", size, "ti")
    a.text(*tK[1], "(actual", size, "t")
    a.text(*tK[2], "keys)", size, "t")


def tabla(a, x0, x1, y0, dy, sotet, perjel=True, hossz=.28):
    for i, s in enumerate(sotet):
        y = y0 + i * dy
        a.rect(x0, y, x1, y + dy, fill=SOT if s else VIL, c=K, sw=.9)
        if s and perjel:
            m = (x0 + x1) / 2
            h = dy * .38
            a.line(m - h, y + dy / 2 + h, m + h, y + dy / 2 - h, c=K, sw=.9)


def kn(s):
    return [("k", "ti"), (s, "t", .72, .2)]


@abra(24)
def _():
    a = Abra(497, 242, "Közvetlen címzésű táblázat: a 2, 3, 5, 8 kulcs a T tömb azonos sorszámú helyére mutat, a többi hely üres")
    halmaz(a, (114.7, 129.2, 113.3, 99.7), (112, 159.5, 88.5, 47), ((112.5, 53.5), (111.5, 70)), ((57, 148), (56, 164), (56.5, 180)), 15.3, 106)
    pont = {"0": (111.5, 79), "6": (172.5, 79), "9": (51, 90), "4": (84.2, 101), "7": (139, 95.7), "1": (28.8, 117.8),
            "2": (111.5, 134.3), "3": (133.7, 151), "5": (106.2, 167.7), "8": (156, 178.7)}
    tabla(a, 288.5, 332.7, 18, 22.15, [1, 1, 0, 0, 1, 0, 1, 1, 0, 1])
    N = dict(L=11, W=7, notch=.22, sw=.9, c=K)
    for k, y in (("2", 74), ("3", 96.3), ("5", 140.5), ("8", 206)):
        a.arrow(*pont[k], 288.5, y, **N)
    for k, (x, y) in pont.items():
        a.ell(x, y, 3.1, fill="#1a1a1a", c=None)
        a.text(x - 11.3, y + 7, k, 15.3, "t")
    a.text(310.5, 12.5, "T", 15.3, "ti")
    for i in range(10):
        a.mid(343.3, 24.5 + i * 22.15, str(i), 13.5, "t")
    for k, y in (("2", 73.8), ("3", 96), ("5", 140.4), ("8", 206.7)):
        a.arrow(310.5, y - .3, 388, y - .3, **N)
        a.rect(388, y - 10.3, 432.3, y + 10.4, fill=VIL, c=K, sw=.9)
        a.line(410, y - 10.3, 410, y + 10.4, c=K, sw=.9)
        a.mid(399, y + 1.7, k, 14.5, "t")
    a.text(388, 42.5, "key", 15, "t")
    a.text(496, 42.5, "satellite data", 15, "t", "e", w=73)
    a.line(388, 46, 399, 63, c=K, sw=.9)
    a.line(432, 46, 421, 63, c=K, sw=.9)
    return a


@abra(25)
def _():
    a = Abra(496, 274, "Hasítótábla ütközéssel: h(k2) = h(k5), két kulcs ugyanarra a helyre képződik")
    halmaz(a, (129.3, 145.3, 126.7, 111.7), (126.3, 163.8, 98.6, 68.3), ((127, 61), (126, 78.5)), ((59, 147), (58, 165), (58.5, 183.5)), 17, 118)
    tabla(a, 323.5, 397.3, 21.3, 24.75, [1, 1, 0, 0, 1, 0, 1, 0, 1, 1], perjel=False)
    N = dict(L=13, W=8, notch=.22, sw=.9, c=K)
    for k, x, y, ty, lx, ly in (("1", 107.7, 114.3, 84, 95, 124.5), ("4", 126.3, 145, 109, 113.5, 155.5), ("5", 181.7, 151.2, 154.5, 169, 162),
                                ("2", 120.3, 188.5, 161.3, 107, 199), ("3", 175.7, 200.8, 207, 163, 211.5)):
        a.arrow(x, y, 323.5, ty, **N)
        a.ell(x, y, 3.5, fill="#1a1a1a", c=None)
        a.text(lx, ly, kn(k), 17, "ti")
    a.text(359.5, 15.3, "T", 17, "ti")
    a.text(410, 39.5, "0", 17, "t", "s")
    h = lambda k: [("h", "ti"), ("(", "t"), *kn(k), (")", "t")]
    a.text(410, 90, h("1"), 17, "t", "s", w=32)
    a.text(410, 114.7, h("4"), 17, "t", "s", w=32)
    a.text(410, 164, [*h("2"), (" = ", "t"), *h("5")], 17, "t", "s", w=82.5)
    a.text(410, 213.7, h("3"), 17, "t", "s", w=32)
    a.text(410, 263, [("m", "ti"), ("–1", "t")], 17, "t", "s")
    a.path("M315.5 144C324 144.5 331.5 150 331 158.5C330.5 170 322 180 313 179.5C300 178.5 285.5 169 286.5 157.5C287 146 298 139.5 308 139.5C315 139.5 320 142 323 145", c="#1b57a0", sw=1.1)
    return a


@abra(26)
def _():
    a = Abra(462, 187, "Hasítótábla láncolással: k1–k4, k5–k2–k7, k3 és k8–k6 kétirányú láncolt listákban")
    halmaz(a, (87.7, 99.7, 87, 76.3), (85.3, 112, 67.6, 46.5), ((86, 41.7), (85.5, 54.3)), ((39, 100.3), (38.7, 113.3), (39, 125.6)), 11.8, 81.5)
    tabla(a, 213, 247, 14.8, 16.95, [1, 0, 1, 1, 1, 0, 1, 0, 0, 1])
    N = dict(L=7.5, W=4.6, notch=.22, sw=.8, c=K)
    for k, x, y, ty, lx, ly in (("1", 72.7, 78.5, 38.7, 64.5, 85), ("4", 85.6, 99.6, 42.7, 77.5, 106.3), ("5", 123.6, 99.6, 103.7, 115.5, 106.3),
                                ("7", 102.4, 112.2, 108, 94.3, 119), ("2", 89.7, 129, 112.3, 81.7, 136), ("3", 136.4, 133.2, 141.7, 128, 136),
                                ("8", 111, 137.5, 155, 103, 144.3), ("6", 72.7, 146, 160.5, 64.5, 153)):
        a.arrow(x, y, 213, ty, **N)
        a.ell(x, y, 2.5, fill="#1a1a1a", c=None)
        a.text(lx, ly, kn(k), 11.8, "ti")
    a.text(229.5, 10.7, "T", 11.8, "ti")
    W = 51
    for y, sor in ((40.3, "14"), (108.2, "527"), (141.7, "3"), (158.8, "86")):
        a.arrow(230, y, 272.3, y, **N)
        for j, k in enumerate(sor):
            x = 272.3 + j * 67.9
            a.rect(x, y - 8.5 + (j == -1), x + W, y + 8.5 - (1.2 if y in (141.7,) else 0), fill=VIL, c=K, sw=.9)
            for i in (1, 2):
                a.line(x + i * W / 3, y - 8.5, x + i * W / 3, y + 8.5 - (1.2 if y in (141.7,) else 0), c=K, sw=.8)
            a.text(x + W / 2, y + 3, kn(k), 11.8, "ti")
            perjel = ([W / 6] if j == 0 else []) + ([5 * W / 6] if j == len(sor) - 1 else [])
            for dx in perjel:
                a.line(x + dx - 4, y + 4, x + dx + 4, y - 4.3, c=K, sw=.8)
        for j in range(len(sor) - 1):
            x = 272.3 + j * 67.9
            a.arrow(x + 42.7, y - 4.2, x + 67.9, y - 4.2, **N)
            a.arrow(x + 76.5, y + 4.2, x + W, y + 4.2, **N)
    return a
