"""II-4 rétegek, II-6 folyamatmodellek, II-7 HTML és dobozmodell, II-8 OSI és TCP."""
import math

from rajz import Abra

ABRAK = {}


def abra(num):
    return lambda f: ABRAK.__setitem__(num, f) or f


@abra(115)
def _():
    a = Abra(461, 461, "Réteges operációs rendszer: 0. réteg a hardver, 1. réteg, …, N. réteg a felhasználói felület")
    for r, f in ((228.7, "#e5e6e7"), (171.5, "#adc8e9"), (114.5, "#d6e1f2"), (57.3, "#fff")):
        a.ell(230, 230, r, fill=f, c="#555", sw=1.1)
    for y in (73.5, 87.3, 101.3):
        a.ell(230, y, 2.9, fill="#1a1a1a", c=None)
    for y, s, w in ((27, "layer N", 57), (47, "user interface", 107), (150.5, "layer 1", 52), (222.5, "layer 0", 54), (242.5, "hardware", 74)):
        a.text(230, y, s, 18, "a", w=w)
    return a


KEK = "#2b9fd9"


def felho(a, k=1, b=0, m=1, d=0):
    """Szaggatott körvonalú felhő; x -> kx+b, y -> my+d."""
    ivek = ["16 24 14 8 26 6 38 5.5", "38 5.5 44 5.2 50 6.5 55 10", "51 8.5 58 1 72 0 80 6", "79 7 84 -1 97 -2 105 3", "103 5 110 -2 132 -3 136 10",
            "135 8 148 12 152 22 142 28.5", "147 25 158 36 150 47 131 49", "120.5 37 132 41 135 50 128 56", "17 24.5 -3 24 -4 41 18 42.5",
            "10 41 1 48 8 60 26 56", "22 57 33 67 45 69 61 63", "57 61 60 65 64 67 67 68"]
    for iv in ivek:
        v = [float(t) for t in iv.split()]
        p = [f"{v[i] * k + b:.2f} {v[i + 1] * m + d:.2f}" for i in range(0, 8, 2)]
        a.path(f"M{p[0]}C{p[1]} {p[2]} {p[3]}", c=KEK, sw=1.2 * min(1, k * 1.4))


@abra(121)
def _():
    a = Abra(398, 309, "Vízesésmodell: igény, felhasználói követelmények, rendszerkövetelmények, globális terv, részletes terv, megvalósítás, tesztelés")
    felho(a)
    a.text(71.5, 30, "Need, wish,", 15, "c", w=70)
    a.text(71.5, 47.5, "policy, law", 15, "c", w=62)
    for x, y, s, tx, w in ((66.5, 56, "User requirements", 141, 112.5), (101.3, 95.5, "System requirements", 176, 127), (138, 135.3, "Global design", 213, 80),
                           (173, 175.3, "Detailed design", 247.5, 92), (213, 214.7, "Implementation", 288, 96), (248, 254, "Testing", 322.5, 41)):
        a.rect(x, y, x + 150, y + 54.3, fill="#fff", c=KEK, sw=1.3, r=9)
        a.text(tx, y + 23.7, s, 15, "c", w=w)
    return a


@abra(122)
def _():
    a = Abra(397, 171, "V-modell: a követelmények és tervek szintjeihez tartozó tesztszintek, az elfogadási teszttől a komponenstesztig")
    felho(a, .6225, -.25, .633, 1.7)
    a.text(44.3, 20, "Need, wish,", 9.2, "c", w=43.5)
    a.text(44, 31.3, "policy, law", 9.2, "c", w=39)
    B = lambda x, y: a.rect(x, y, x + 93.5, y + 34, fill="#fff", c=KEK, sw=1, r=6)
    for x, y, s, tx, w in ((41.3, 37, "User requirements", 87.5, 70), (63, 61.7, "System requirements", 109, 79), (86, 86.3, "Global design", 132, 50),
                           (107.5, 111.3, "Detailed design", 153.7, 57), (132.5, 136.3, "Implementation", 179, 60)):
        B(x, y)
        a.text(tx, y + 14.5 + (5.8 if s == "Implementation" else 0), s, 9.2, "c", w=w)
    for x, y, s, tx, w in ((210, 111.3, "Component test", 256, 60), (232.5, 86.3, "Integration test", 279, 57), (255.5, 61.7, "System test", 302.5, 42),
                           (279.3, 37, "Acceptance test", 325.7, 59)):
        B(x, y)
        a.text(tx, y + 20.3, s, 9.2, "c", w=w)
        a.text(tx, y + 31.3, "execution", 9.2, "c", w=36)
    a.rect(302.3, 14.5, 395.8, 48.5, fill="#fff", c=KEK, sw=1, r=6)
    a.text(348.5, 34.5, "Operational system", 9.2, "c", w=72)
    for x0, x1, y, h, H in ((171, 243, 52.8, 2.3, 4.3), (180.7, 233.5, 79, 2.9, 5), (188, 222.5, 103.7, 2.4, 4.2), (198, 213, 128, 2.6, 4.7)):
        xh = x1 - H
        a.poly(x0, y - h, xh, y - h, xh, y - H, x1, y, xh, y + H, xh, y + h, x0, y + h, fill="#0a86d2", c=None)
    return a


@abra(123)
def _():
    a = Abra(464, 488, "Spirálmodell: négy negyed (célok kijelölése, alternatívák értékelése, termékfejlesztés, következő fázis tervezése), kifelé haladó spirál")
    B, N, N2 = "#1565c0", "#ef6a0a", "#f4662a"
    a.path("M194 250L341 171.5A153 140 0 0 1 366.6 214Z", c=None, fill="#55a6fb")
    a.path("M194 250L366.6 214A153 140 0 0 1 373 250Z", c=None, fill="#0683cb")
    ny = dict(c=B, sw=2, L=8, W=9, open_=True)
    a.arrow(194, 451, 194, 4, **ny)
    a.arrow(7, 250, 449, 250, both=True, **ny)
    a.path("M194 250A30 25 0 0 1 224 225A36 37 0 0 1 260 262A55 50 0 0 1 205 312A64 65 0 0 1 141 247A83 77 0 0 1 224 170"
           "A92 92 0 0 1 316 262A111 105 0 0 1 205 367A121 117 0 0 1 84 250A136 135 0 0 1 220 115A153 140 0 0 1 373 255A173 173 0 0 1 360 320.8", c=N, sw=8)
    a.path("M360.3 320A173 173 0 0 1 200 427.5", c=N2, sw=8)
    a.line(221, 408, 198, 427.5, 224.5, 441, c=N2, sw=7)
    for p in ((417, 131), (417, 206), (431, 303.5), (416, 352), (384, 399), (340, 443), (279, 475)):
        a.line(194, 250, *p, c="#111", sw=1.6, dash="4.2 4")
    J = "ab"
    for x, y, s, an, w in ((12, 111, "Objective", "s", 69), (12, 129.5, "Identification", "s", 96), (450, 100.7, "Alternate", "e", 67.5), (450, 119, "Evaluation", "e", 77),
                           (11, 426.3, "Next Phase", "s", 84), (11, 445, "Planning", "s", 64), (461, 426.3, "Product", "e", 58.5), (461, 445, "Development", "e", 98),
                           (19, 245.7, "Review", "s", 53.5), (194, 470, "Release", "m", 58.5)):
        a.text(x, y, s, 15.8, J, an, c=B, w=w)
    a.text(189.5, 57, "Cumulative", 15.8, J, c=B, w=83, rot=-90)
    a.text(209.5, 55, "cost", 15.8, J, c=B, w=32, rot=-90)
    a.path("M250.5 34.5C292 33.5 329 47 350 77", c=B, sw=1.7)
    a.head(350.5, 78, math.radians(56), 8, 9, B, True, 1.7)
    a.text(316, 40, "Progress", 15.8, J, c=B, w=64, rot=30)
    for x, y, s, r, w in ((361.5, 180, "Risk Management", -28, 133), (380.5, 229.3, "Prototypes", -10.5, 80), (410.5, 291.7, "Design", 11.5, 50), (403, 339.5, "Code", 25, 36),
                          (359, 372.5, "Integration", 39.5, 80), (331.5, 424.5, "Test", 56, 33), (264, 429, "Implementation", 69.5, 113)):
        a.text(x, y, s, 15.8, J, w=w, rot=r)
    return a


@abra(132)
def _():
    a = Abra(430, 381, "HTML-dokumentum szerkezete: <!DOCTYPE>, majd <html> benne <head> és <body>")

    def keret(x0, y0, x1, y1, r, g0, g1, c, sw, also=True):
        """Lekerekített keret, felül (és alul) g0–g1 között megszakítva a feliratnak."""
        a.path(f"M{g0} {y0}H{x0+r}A{r} {r} 0 0 0 {x0} {y0+r}V{y1-r}A{r} {r} 0 0 0 {x0+r} {y1}"
               + (f"H{g0}M{g1} {y1}" if also else "") + f"H{x1-r}A{r} {r} 0 0 0 {x1} {y1-r}V{y0+r}A{r} {r} 0 0 0 {x1-r} {y0}H{g1}", c=c, sw=sw)
    P, Z, Kk, S = "#b50808", "#0c870c", "#0404b0", "#f6991a"
    keret(4.7, 9.5, 425.3, 64, 8.5, 33, 119.5, P, 3, False)
    a.text(76.3, 14.7, "<!DOCTYPE>", 15.3, "a", c=P, w=86)
    keret(4.7, 79.5, 424.3, 368.3, 21, 30.5, 117.5, Z, 3)
    keret(38.3, 101.3, 384.7, 199.7, 15, 53.7, 141, Kk, 3)
    keret(31.3, 229.3, 396.3, 337.7, 16, 53.7, 141, S, 3)
    for x, y, s, c, w in ((41.5, 86.5, "<html>", Z, 61), (41.5, 374, "</html>", Z, 66), (61, 108.5, "<head>", Kk, 67), (61, 204, "</head>", Kk, 73),
                          (61, 235, "<body>", S, 65.5), (61, 343, "</body>", S, 71)):
        a.text(x, y, s, 19.6, "a", "s", c=c, w=w)
    return a


@abra(133)
def _():
    a = Abra(286, 168, "CSS dobozmodell: a tartalom körül belülről kifelé padding, border, margin")
    a.raw('<defs><pattern id="k" width="15.9" height="15.9" patternUnits="userSpaceOnUse" x="1.2" y="1.2"><path d="M0 0H7.95V7.95H0ZM7.95 7.95H15.9V15.9H7.95Z" fill="#e6e6e6"/></pattern></defs>')
    c = "#666"
    a.rect(.5, .5, 285.5, 167.5, fill="url(#k)", c=c, sw=.9)
    a.rect(23.5, 24.2, 261.7, 143.5, fill="#cde5f3", c=c, sw=1.1)
    a.rect(47.3, 48, 238, 119.7, fill="#ffff66", c=c, sw=1.1)
    a.rect(71.2, 72, 214, 96, fill="#ffff66", c=c, sw=1.1)
    n = dict(both=True, c="#111", sw=.6, L=5, W=3.7)
    for y0, y1 in ((.5, 24.2), (24.2, 48), (48, 72), (96, 119.7), (119.7, 143.5), (143.5, 167.5)):
        a.arrow(142.5, y0, 142.5, y1, **n)
    for x0, x1 in ((.5, 23.5), (23.5, 47.3), (47.3, 71.2), (214, 238), (238, 261.7), (261.7, 285.5)):
        a.arrow(x0, 84, x1, 84, **n)
    a.text(6.3, 16.7, "margin", 9, "d", "s", w=32)
    a.text(34, 40, "border", 9, "d", "s", w=30.5)
    a.text(56.3, 65, "padding", 9, "d", "s", w=37)
    a.text(142.3, 87.2, "<Tartalom>", 8.8, "ai", w=45.5)
    return a


@abra(134)
def _():
    a = Abra(422, 568, "OSI-modell hét rétege az adategységekkel: alkalmazási, megjelenési, viszonylati (adatok), szállítási (szegmensek), hálózati (csomagok), adatkapcsolati (keretek), fizikai (bitek)", bg="#86a146")
    c = "#3f5a24"
    a.rect(3.5, 2, 419.5, 565.5, c=c, sw=1.2, r=16)
    a.text(205.3, 28.3, "OSI MODELL", 23.5, "ab", w=139)
    a.text(123, 59, "ADAT", 18.5, "a", w=44)
    a.text(266, 52.3, "RÉTEG", 18.5, "a", w=58)
    for y0, y1 in ((59, 322), (335.5, 530)):
        a.line(58.3, y0, 58.3, y1, c="#c4c6bd", sw=3.4, extra='stroke-linecap="round"')
    a.text(53.5, 187.5, "Csomóponti rétegek", 12.3, "ab", w=115, rot=-90)
    a.text(55, 431.5, "Média rétegek", 12.3, "ab", w=80, rot=-90)
    V = "#80ff80"
    for i, (f, adat, wa, nev, wn, sorok) in enumerate((
            (V, "ADATOK", 46, "Alkalmazási réteg", 94, [("Alkalmazás szint  hálózati eljárások", 174)]),
            (V, "ADATOK", 46, "Megjelenési réteg", 94, [("Adat megjelenítés és kódolás/dekódolás", 202)]),
            (V, "ADATOK", 46, "Viszonylati réteg", 89, [("Csomópontok közötti kommunikáció", 178)]),
            ("#80ff00", "SZEGMENSEK", 77.5, "Szállítási réteg", 79, [("Végpontok közötti kapcsolat,", 143), ("megbízhatóság", 76)]),
            ("#ffff00", "CSOMAGOK", 67, "Hálózati réteg", 74, [("Útvonalkiválasztás és IP (logikai címzés)", 202)]),
            ("#ff8040", "KERETEK", 51, "Adatkapcsolati réteg", 110, [("MAC és LLC (fizikai címzés)", 141)]),
            ("#ff0000", "BITEK", 32.5, "Fizikai réteg", 65, [("média, jelzések, bináris átvitel", 149)]))):
        d = i * 69.05
        a.rect(80.5, 67.5 + d, 167.5, 108 + d, fill=f, c=c, sw=1, r=14)
        a.rect(167.5, 59 + d, 386, 117 + d, fill=f, c=c, sw=1, r=14)
        a.text(123, 91.5 + d, adat, 12.3, "a", w=wa)
        d -= 7.2 if nev[:3] in ("Szá", "Hál") else 0  # az eredetin is feljebb van ez a két szöveg
        a.text(276, 84.5 + d, nev, 12.3, "ab", w=wn)
        for j, (s, w) in enumerate(sorok):
            a.text(276, 98.7 + d + j * 14.3, s, 12.3, "a", w=w)
    return a


@abra(135)
def _():
    a = Abra(403, 180, "TCP háromutas kézfogás: SYN SEQ=200; SYN, ACK SEQ=1450 ACK=201; ACK SEQ=201 ACK=1451")
    P = lambda f, *p: a.poly(*p, fill=f, c=None)
    # böngésző gépe: monitor, ház, billentyűzet
    P("#bdbdbd", 13.5, 43.5, 21, 37, 56.5, 37, 49.5, 43.5)
    P("#4f4f4f", 49.5, 43.5, 56.5, 37, 56.5, 66, 49.5, 73)
    P("#8c8c8c", 13.5, 43.5, 49.5, 43.5, 49.5, 71.5, 13.5, 71.5)
    P("#c4c4c4", 4.5, 76, 14.5, 67.5, 66, 67.5, 57, 76)
    P("#4a4a4a", 14.5, 73, 19, 69.5, 56, 69.5, 51.5, 73)
    P("#4f4f4f", 57, 76, 66, 67.5, 66, 77.5, 57, 86)
    P("#8c8c8c", 4.5, 76, 57, 76, 57, 86, 4.5, 86)
    a.rect(17, 46, 47, 68, fill="#e6e6e6", c="#777", sw=.6, r=2.5)
    a.line(40.5, 81.5, 54.5, 81.5, c="#333", sw=.9)
    P("#c9c9c9", 11, 86.5, 53, 86.5, 47.5, 92, 5.5, 92)
    P("#7d7d7d", 5.5, 92, 47.5, 92, 53, 86.5, 53, 88.5, 48, 94.5, 5.5, 94.5)
    # szerver
    P("#bdbdbd", 361.5, 41.5, 367.5, 37, 393, 37, 388.5, 41.5)
    P("#4f4f4f", 388.5, 41.5, 393, 37, 393, 84.5, 388.5, 90)
    P("#8c8c8c", 361.5, 41.5, 388.5, 41.5, 388.5, 90, 361.5, 90)
    a.rect(363.5, 45, 376, 50.5, fill="#d6d6d6", c="#666", sw=.5)
    for y in (60, 86.5):
        a.line(361.5, y, 388.5, y, c="#c4c4c4", sw=.7)
    a.text(33, 14.5, "Web", 14.3, "a", w=26)
    a.text(34.7, 31.7, "Browser", 14.3, "a", w=49)
    a.text(379, 14.5, "Web", 14.3, "a", w=27)
    a.text(379, 31.7, "Server", 14.3, "a", w=39)
    f = "ab"
    for y, s, x, w in ((43.3, "SEQ=200", 203.3, 59.5), (62, [("SYN", f), (", DPORT=80, SPORT=1027",)], 210, 200), (97, "SEQ=1450, ACK=201", 201.5, 131.5),
                       (113.7, [("SYN", f), (", ",), ("ACK", f), (", DPORT=1027, SPORT=80",)], 210, 238), (148.7, "SEQ=201, ACK=1451", 198.3, 131.5),
                       (169.7, [("ACK", f), (", DPORT=80, SPORT=1027",)], 210.3, 201.5)):
        a.text(x, y, s, 14.3, "a", w=w)
    N = dict(L=9, W=7, notch=.25, sw=1.1)
    a.arrow(83.5, 67.5, 331, 67.5, **N)
    a.arrow(331, 119.7, 83.5, 119.7, **N)
    a.arrow(84.5, 175.7, 331.5, 175.7, **N)
    return a
