"""II-1 Adatbázisok: háromszintű architektúra, E/K-diagram jelölései."""
from rajz import Abra

K = "#222"
ABRAK = {}


def abra(num):
    return lambda f: ABRAK.__setitem__(num, f) or f


@abra(91)
def _():
    a = Abra(342, 449, "Háromszintű adatbázis-architektúra: külső nézetek, koncepcionális séma, belső séma, tárolt adatok")
    G = "#ccc"
    for x in (3.5, 244.5):
        a.rect(x, 3.5, x + 91, 66.5, fill=G, sw=1.2)
        a.text(x + 45.5, 27, "Külső", 19.5, "lmr", w=52)
        a.text(x + 45.5, 53, "nézet", 19.5, "lmr", w=47)
    for x in (158.5, 168, 177.5):
        a.ell(x, 34.7, 1.25, fill=K, c=None)
    a.arrow(49, 66.5, 150, 166.5, both=True, L=9, W=7.5)
    a.arrow(290, 66.5, 188, 166.5, both=True, L=9, W=7.5)
    a.rect(55, 166.5, 283.5, 204.5, fill=G, sw=1.2)
    a.text(169, 189.5, "Koncepcionális séma", 19.5, "lmr", w=190)
    a.arrow(169, 204.5, 169, 286.5, both=True, L=9, W=7.5)
    a.rect(99, 286.5, 239, 324.5, fill=G, sw=1.2)
    a.text(169, 310, "Belső séma", 19.5, "lmr", w=101)
    a.line(169, 324.5, 169, 360, sw=1.2)
    a.line(78.5, 360, 78.5, 347.5, 259, 347.5, 259, 360, sw=1.2)
    for x in (78.5, 169, 259):
        l, r = x - 30, x + 30
        a.path(f"M{l} 372Q{x} 347.5 {r} 372V432Q{x} 456 {l} 432Z", fill=G, sw=1.2)
        a.path(f"M{l} 372Q{x} 396 {r} 372", sw=1.2)
    return a


def sym(num, w, h, leiras, f):
    def g():
        a = Abra(w, h, leiras)
        f(a)
        return a
    ABRAK[num] = g


sym(97, 61, 31, "E/K-diagram: egyedtípus jele (téglalap)", lambda a: a.rect(2.5, 1.7, 58.3, 29.3, sw=1.2))
sym(98, 102, 59, "E/K-diagram: gyenge egyedtípus jele (dupla téglalap)",
    lambda a: (a.rect(2.5, 2, 99.3, 56.8, sw=1.5), a.rect(9, 8.5, 92.8, 50, sw=1.5)))
sym(99, 85, 87, "E/K-diagram: kapcsolattípus jele (rombusz)", lambda a: a.poly(42, 3, 82.5, 43.5, 42, 84, 1.5, 43.5, sw=1.3))
sym(100, 84, 84, "E/K-diagram: azonosító kapcsolattípus jele (dupla rombusz)",
    lambda a: (a.poly(42, 1.8, 82.3, 41.8, 42, 82, 1.7, 41.8, sw=1.2), a.poly(42, 9.5, 74.3, 41.8, 42, 74.2, 9.7, 41.8, sw=1.2)))
sym(101, 164, 56, "E/K-diagram: attribútum jele (ellipszis)",
    lambda a: (a.line(0, 27.5, 62, 27.5, sw=1.4), a.ell(112, 27.5, 50, 24.7, sw=1.4)))
sym(102, 157, 56, "E/K-diagram: kulcsattribútum jele (ellipszis aláhúzással)",
    lambda a: (a.line(0, 27.7, 54, 27.7, sw=1.5), a.ell(104.2, 27.7, 50, 25, sw=1.5), a.line(71.5, 41.5, 137, 41.5, sw=1.4)))
sym(103, 174, 71, "E/K-diagram: többértékű attribútum jele (dupla ellipszis)",
    lambda a: (a.line(0, 35.5, 57, 35.5, sw=1.5), a.ell(114.2, 35.5, 57.3, 33.2, sw=1.5), a.ell(114.2, 35.5, 50.2, 25, sw=1.5)))


@abra(104)
def _():
    a = Abra(255, 83, "E/K-diagram: összetett attribútum jele (részattribútumokra bomló ellipszis)")
    for x in (31.3, 103.6, 224.3):
        a.ell(x, 16.8, 29, 14.6)
    for x in (155, 162.6, 170.2):
        a.ell(x, 16.8, .9, fill=K, c=None)
    a.line(52, 27, 107.5, 55.5)
    a.line(110.5, 31, 120.5, 51.5)
    a.line(203.8, 27, 148.5, 55.5)
    a.ell(128, 65.7, 29, 14.6)
    a.line(55, 65.7, 99, 65.7)
    return a


sym(105, 161, 56, "E/K-diagram: származtatott attribútum jele (szaggatott ellipszis)",
    lambda a: (a.line(0, 27.5, 57, 27.5, sw=1.5), a.ell(107, 27.5, 50, 25, sw=1.5, dash="9.9 8.05")))


@abra(106)
def _():
    a = Abra(453, 80, "E/K-diagram: E1 részlegesen, E2 teljesen (dupla vonal) vesz részt az R kapcsolatban")
    a.rect(1.5, 22.3, 76, 59.5, sw=1.2)
    a.rect(375, 22.3, 449.5, 59.5, sw=1.2)
    a.line(76, 41, 151, 41, sw=1.2)
    a.line(221, 37.3, 375, 37.3, sw=1.2)
    a.line(221, 44.7, 375, 44.7, sw=1.2)
    a.poly(188, 4, 225, 41, 188, 78, 151, 41, sw=1.2, fill="#fff")
    a.text(188.5, 48.5, "R", 26.5, "lmi")
    a.text(37.5, 48.5, [("E",), ("1", "lmr", .68, .13)], 26.5, "lmi")
    a.text(411, 48.5, [("E",), ("2", "lmr", .68, .13)], 26.5, "lmi")
    return a


@abra(107)
def _():
    a = Abra(464, 81, "E/K-diagram: 1:N számosságú R kapcsolat E1 és E2 között")
    a.rect(2.3, 21, 78.8, 59.3, sw=1.3)
    a.rect(385, 21, 461.5, 59.3, sw=1.3)
    a.line(78.8, 40.2, 155, 40.2, sw=1.3)
    a.line(231.5, 40.2, 385, 40.2, sw=1.3)
    a.poly(193.3, 2, 231.5, 40.2, 193.3, 78.4, 155, 40.2, sw=1.3)
    a.text(194, 47.3, "R", 27, "lmi")
    a.text(39.7, 47.3, [("E",), ("1", "lmr", .68, .13)], 27, "lmi")
    a.text(422.5, 47.3, [("E",), ("2", "lmr", .68, .13)], 27, "lmi")
    a.text(142.5, 35, "1", 27, "lmr")
    a.text(249, 35, "N", 27, "lmi")
    return a


@abra(108)
def _():
    a = Abra(352, 82, "E/K-diagram: az E egyed részvétele az R kapcsolatban (min, max) korláttal")
    a.line(0, 41, 35, 41, sw=1.3)
    a.line(113, 41, 270, 41, sw=1.3)
    a.poly(73.7, 2.2, 113, 41, 73.7, 80, 35, 41, sw=1.3)
    a.rect(270, 21.5, 348.3, 60.5, sw=1.3)
    a.text(74.5, 51, "R", 27, "lmi")
    a.text(308, 51, "E", 27, "lmi")
    a.text(191, 26.5, "(min, max)", 27, "lmr", w=134)
    return a
