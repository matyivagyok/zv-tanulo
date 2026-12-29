"""I-1.2 Adatszerkezetek: mátrixtárolás, fák, AVL-fa."""
from rajz import Abra

ABRAK = {}


def abra(num):
    return lambda f: ABRAK.__setitem__(num, f) or f


M = [[6, 11, 8, 5, 22], [12, 9, 2, 21, 6], [1, 5, 24, 2, 9]]


def kapocs(a, x0, x1, y):
    """Vízszintes kapcsos zárójel, közepén felfelé álló csúccsal; y a szárak alja."""
    m = (x0 + x1) / 2
    a.path(f"M{x0} {y}C{x0+2} {y-3.4} {x0+5} {y-4} {x0+8} {y-4}H{m-6}C{m-3} {y-4} {m-1} {y-5} {m} {y-7}"
           f"C{m+1} {y-5} {m+3} {y-4} {m+6} {y-4}H{x1-8}C{x1-5} {y-4} {x1-2} {y-3.4} {x1} {y}"
           f"C{x1-3} {y-2} {x1-5} {y-2.2} {x1-8} {y-2.2}H{m+5}C{m+3} {y-2.2} {m+1} {y-3.5} {m} {y-5}"
           f"C{m-1} {y-3.5} {m-3} {y-2.2} {m-5} {y-2.2}H{x0+8}C{x0+5} {y-2.2} {x0+3} {y-2} {x0} {y}Z", c=None, sw=0, fill="#111")


def matrix(a, x0, dx, y0, dy, xl, yh):
    for i in range(4):
        a.line(x0, y0 + i * dy, x0 + 5 * dx, y0 + i * dy, sw=.8)
    for j in range(6):
        a.line(x0 + j * dx, y0, x0 + j * dx, y0 + 3 * dy, sw=.8)
    for j in range(5):
        a.mid(x0 + (j + .5) * dx, yh, str(j + 1), 12, "lms")
    for i, r in enumerate(M):
        a.mid(xl, y0 + (i + .45) * dy, str(i + 1), 12, "lms")
        for j, v in enumerate(r):
            a.mid(x0 + (j + .5) * dx, y0 + (i + .45) * dy, str(v), 12, "lms")


def sor(a, xs, y0, y1, vals, ysz):
    for y in (y0, y1):
        a.line(xs[0], y, xs[-1], y, sw=.8)
    for x in xs:
        a.line(x, y0, x, y1, sw=.8)
    for k, v in enumerate(vals):
        m = (xs[k] + xs[k + 1]) / 2
        a.mid(m, (y0 + y1) / 2 - .6, str(v), 12, "lms")
        a.mid(m, ysz, str(k + 1), 12, "lms")


@abra(2)
def _():
    a = Abra(446, 252, "Az M mátrix sorfolytonos tárolása: 6 11 8 5 22 | 12 9 2 21 6 | 1 5 24 2 9")
    a.text(12, 18, "Legyen M a következő mátrix:", 15, "lms", "s", w=194)
    matrix(a, 165.2, 30, 54.5, 15.6, 153, 45.8)
    a.text(12, 130.5, "Ekkor az M mátrix sorfolytonos reprezentációja:", 15, "lms", "s", w=307.5)
    xs = [19.5, 43, 73.5, 96.5, 120, 150, 180, 203.5, 227, 257.5, 287, 317, 347, 377, 407, 437]
    sor(a, xs, 175.5, 192, [v for r in M for v in r], 199.3)
    for x0, x1, t in ((30, 139, "1"), (162, 275, "2"), (299, 425, "3")):
        kapocs(a, x0, x1, 169.5)
        a.text((x0 + x1) / 2, 158.5, [(t + ".  ", "lms"), ("sor", "lmsi")], 8.6, "lms", w=23.5)
    a.text(12, 238, "Tárolni kell továbbá a mátrix méretét:", 15, "lms", "s", w=247)
    a.text(266, 238, "(3,5).", 15, "lms", "s", w=35)
    return a


@abra(3)
def _():
    a = Abra(442, 252, "Az M mátrix oszlopfolytonos tárolása: 6 12 1 | 11 9 5 | 8 2 24 | 5 21 2 | 22 6 9")
    a.text(7, 16.7, "Legyen M a következő mátrix:", 15.3, "lms", "s", w=199)
    matrix(a, 164, 30.65, 54.3, 16, 152, 45.8)
    a.text(7, 132, "Ekkor az M mátrix oszlopfolytonos reprezentációja:", 15.3, "lms", "s", w=337)
    xs = [18, 42.3, 72.5, 97.3, 127.5, 152, 176.5, 200.5, 224.5, 255.3, 286, 316.5, 347.3, 378, 409, 439.5]
    sor(a, xs, 179.3, 196, [M[i][j] for j in range(5) for i in range(3)], 203.7)
    for j, (x0, x1) in enumerate(((26, 89), (105, 168), (184.5, 247), (266, 337), (358, 429))):
        kapocs(a, x0, x1, 173)
        a.text((x0 + x1) / 2, 161.5, [(f"{j+1}.  ", "lms"), ("oszlop", "lmsi")], 8.8, "lms", w=36.5)
    a.text(7, 243, "Tárolni kell továbbá a mátrix méretét:", 15.3, "lms", "s", w=252)
    a.text(267, 243, "(3,5).", 15.3, "lms", "s", w=36)
    return a


def fa(a, csucs, elek, size, font="lms", sw=1, c="#444", fill="#fff"):
    for u, v in elek:
        a.line(*csucs[u][:2], *csucs[v][:2], sw=sw, c=c)
    for k, (x, y, r) in csucs.items():
        a.ell(x, y, r, fill=fill, sw=sw, c=c)
        a.mid(x, y, k, size, font)


@abra(4)
def _():
    a = Abra(174, 159, "Gyökeres fa: 1 gyerekei 2, 9, 10; 2 gyerekei 3, 4; 10 gyereke 11; 4 gyerekei 5, 6, 7, 8")
    r = 12.8
    p = {"1": (107.3, 14.7, r), "2": (65.3, 57, r), "9": (107.3, 57, r), "10": (149.8, 57, 15.3), "3": (44.2, 99.5, r),
         "4": (86.3, 99.5, r), "11": (149.8, 99.5, 15.3), "5": (22.8, 142, r), "6": (65.3, 142, r), "7": (107.3, 142, r), "8": (149.8, 142, r)}
    fa(a, p, [("1", "2"), ("1", "9"), ("1", "10"), ("2", "3"), ("2", "4"), ("10", "11"), ("4", "5"), ("4", "6"), ("4", "7"), ("4", "8")], 14, sw=.8)
    return a


@abra(5)
def _():
    a = Abra(158, 326, "Bináris fa: 1 gyerekei 2, 3; 3 gyerekei 4, 9; 4 gyerekei 5, 6; 6 gyerekei 7, 8")
    r = 22.6
    p = {"1": (61, 37, r), "2": (28.5, 102.3, r), "3": (93.5, 102.3, r), "4": (61, 167.5, r), "9": (126, 167.5, r),
         "5": (28.5, 233, r), "6": (93.5, 233, r), "7": (61, 298.3, r), "8": (126, 298.3, r)}
    fa(a, p, [("1", "2"), ("1", "3"), ("3", "4"), ("3", "9"), ("4", "5"), ("4", "6"), ("6", "7"), ("6", "8")], 25, sw=1.2)
    return a


@abra(6)
def _():
    a = Abra(145, 303, "Kifejezésfa: 5 + ((2 * (7 − 4)) / 3)")
    p = {"+": (55.5, 28.3, 24.3), "5": (24, 91.5, 22), "/": (87, 91.5, 25.2), "*": (55.5, 154, 22.8), "3": (118.3, 154, 22),
         "2": (24, 217, 22), "−": (87, 217, 20), "7": (55.5, 280, 22), "4": (118.3, 280, 22)}
    for u, v in (("+", "5"), ("+", "/"), ("/", "*"), ("/", "3"), ("*", "2"), ("*", "−"), ("−", "7"), ("−", "4")):
        a.line(*p[u][:2], *p[v][:2], sw=1.2, c="#444")
    for k, (x, y, r) in p.items():
        a.ell(x, y, r, fill="#fff", sw=1.2, c="#444")
        if k == "+":
            a.line(x - 8, y, x + 8, y); a.line(x, y - 8, x, y + 8)
        elif k == "/":
            a.line(x - 4.5, y + 12, x + 4.5, y - 12)
        elif k == "−":
            a.line(x - 6, y - .7, x + 6.5, y - .7, sw=1.3)
        elif k == "*":
            a.text(x, y + 10.5, "*", 24, "lms")
        else:
            a.mid(x, y, k, 24, "lms")
    return a


@abra(8)
def _():
    a = Abra(490, 316, "AVL-fa a csúcsok egyensúlyi értékeivel")
    # csúcs: x, y, egyensúly, az egyensúly helye
    p = {"J": (192, 19.5, "+1", 206, 53), "F": (105.5, 85.5, "–1", 133.5, 103.5), "P": (307.5, 85.5, "+1", 317, 120.5),
         "D": (56, 151.5, "–1", 79.5, 178), "G": (155, 151.5, "0", 175, 181), "L": (229, 151.5, "+1", 255, 177), "V": (410.5, 151.5, "–1", 438.5, 172.5),
         "C": (23, 217.5, "0", 45.5, 244.5), "N": (262, 217.5, "0", 284, 244), "S": (361, 217.5, "0", 382.5, 247), "X": (460, 217.5, "0", 481.5, 246),
         "Q": (328, 283.5, "0", 351, 309.5), "U": (394, 283.5, "0", 416, 310)}
    for e in ("JF", "JP", "FD", "FG", "DC", "PL", "PV", "LN", "VS", "VX", "SQ", "SU"):
        a.line(*p[e[0]][:2], *p[e[1]][:2], sw=2.1, c="#000")
    for k, (x, y, b, bx, by) in p.items():
        a.ell(x, y, 19.3, fill="#ccc", sw=2.3, c="#000")
        a.mid(x, y, k, 21, "t")
        a.text(bx, by, b, 19.5, "t", c="#118011")
    return a
