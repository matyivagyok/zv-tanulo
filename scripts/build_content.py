#!/usr/bin/env python3
"""Word tételek -> statikus weboldal.

A content/tetelek/*.docx fájlokból pandoc-kal HTML-t készít (képletek MathML-ként,
képek változatlanul), és legenerálja a public/ mappába:
  - public/index.html            tétellista
  - public/t/<slug>/index.html   egy-egy tétel oldala
  - public/t/<slug>/media/...    a tétel képei; amihez van content/abrak/<slug>/<kép>.svg, ott az újrarajzolt ábra
  - public/huzas/index.html      tételhúzás (vizsgagyakorlás)
  - public/assets/tetelek.json   tétellista adatai a JS-nek

A szöveg nem változik: csak a pandoc kimenetét csomagoljuk oldalsablonba.
Futtatás:  python3 scripts/build_content.py   (kell hozzá: pandoc)
"""
from __future__ import annotations

import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "abrak"))
from grafok import beilleszt  # noqa: E402  (az I-6.1 gráfábrái)

SRC = ROOT / "content" / "tetelek"
OUT = ROOT / "public"
INDEX_MD = SRC / "00_Tételjegyzék.md"

ASSET_VER = "25"  # növeld, ha a CSS/JS változik (cache-törés)

PARTS = {"I": "I. rész", "II": "II. rész"}

# ---------- nehézségi becslés ----------
# A jegyzet szövegéből számolt becslés, nem a tényleges nehézség. Négy mérőszám, mindegyik a
# 23 tétel átlagához viszonyítva (z-pontszám), súlyozva összeadva. A sávok a rangsorból jönnek.
DIFF_WEIGHTS = {"vol": .40, "form": .25, "conc": .20, "pts": .15}
WORDS_PER_SQIN = 7   # a beillesztett diaképek többnyire szöveges diák: kb. 7 szó négyzethüvelykenként
FORMULAS_PER_IMG = 3  # a matek tételeknél (I-x.1) a képletek nagy része diaképeken van
DIFF_TIERS = [("hard", 8), ("mid", 17), ("easy", 10**9)]  # rangsorhely-határok: 1–8, 9–17, 18–


def diff_metrics(code: str, body: str, npoints: int) -> dict:
    nomath = re.sub(r'<div class="graphs">.*?</div>|<math.*?</math>|<svg.*?</svg>', " ", body, flags=re.S)
    text = html.unescape(re.sub(r"<[^>]+>", " ", nomath))
    words = len(re.findall(r"\w+", text))
    img_area = sum(float(w) * float(h) for w, h in re.findall(r"width:([\d.]+)in;height:([\d.]+)in", body))
    imgs = len(re.findall(r"<img", body))
    maths = len(re.findall(r"<math", body)) + len(re.findall(r'<math[^>]*display="block"', body))
    if re.fullmatch(r"I-\d\.1", code):
        maths += FORMULAS_PER_IMG * imgs
    heads = len(re.findall(r"<h[2-6]", body))
    strong = len(re.findall(r"<strong", body))
    return {"vol": words + WORDS_PER_SQIN * img_area, "form": maths, "conc": heads + strong / 2, "pts": npoints}


def rank_difficulty(metrics: dict[str, dict]) -> dict[str, dict]:
    import statistics as st
    codes = list(metrics)
    score = dict.fromkeys(codes, 0.0)
    for k, w in DIFF_WEIGHTS.items():
        vals = [metrics[c][k] for c in codes]
        m, sd = st.mean(vals), st.pstdev(vals) or 1
        for c in codes:
            score[c] += w * (metrics[c][k] - m) / sd
    order = sorted(codes, key=lambda c: -score[c])
    out = {}
    for i, c in enumerate(order, 1):
        tier = next(t for t, lim in DIFF_TIERS if i <= lim)
        out[c] = {"rank": i, "tier": tier, "score": round(score[c], 3)}
    return out


DIFF_LABEL = {"hard": "nehéz", "mid": "közepes", "easy": "könnyebb"}


# Évfolyam-tierlist (Máté mappájából, „Tier list ZV tetelek par21.png”): lapokra szól (az I. részben a tétel
# két fele egy lap). S a legkönnyebb/legkedvezőbb, F a legnehezebb. A napi tervben az E és F nehéznek számít.
TIERLIST = {
    "I-1": "C", "I-2": "D", "I-3": "F", "I-4": "D", "I-5": "F", "I-6": "D", "I-7": "E", "I-8": "C",
    "II-1": "D", "II-2": "B", "II-3": "A", "II-4": "C", "II-5": "C", "II-6": "E", "II-7": "D", "II-8": "E",
}


def card_of(code: str) -> str:
    return re.sub(r"\.\d+$", "", code) if code.startswith("I-") else code


def tol(n: int) -> str:
    """-ból/-ből a szám kiejtése szerint (23-ból, 24-ből)."""
    return f"{n}-{'ból' if n % 10 in (3, 6, 8) or n % 100 in (20, 30, 60, 80) else 'ből'}"


def slugify(code: str) -> str:
    s = unicodedata.normalize("NFKD", code).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def parse_index_md() -> dict[str, list[str]]:
    """Tételkód -> tételpontok listája a 00_Tételjegyzék.md-ből."""
    points: dict[str, list[str]] = {}
    cur = None
    for line in INDEX_MD.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^### (\S+) ", line)
        if m:
            cur = m.group(1)
            points[cur] = []
            continue
        if line.startswith("## "):
            cur = None
            continue
        if cur and line.startswith("- "):
            points[cur].append(line[2:].strip())
    return points


def sort_key(code: str):
    part, num = code.split("-", 1)
    return (len(part), [int(x) for x in num.split(".")])


# Tartalmi javítások a jegyzet szövegében, Matyi kérésére (a Word fájl változatlan). A „javítva” jel mutatja őket az oldalon.
BODY_FIXES = [
    ("I-2.2", "<p>Minden csúcsának fokszáma – Páros számú él csatlakozik hozzá</p>",
     """<p><span class="kieg">javítva</span> Csúcsai két diszjunkt halmazra (<em>A</em> és <em>B</em>) oszthatók úgy, hogy minden él egy <em>A</em>-beli és egy <em>B</em>-beli csúcsot köt össze – Egy halmazon belül nincs él</p>
<ul>
<li><strong>Ellenőrzés:</strong> Pontosan akkor páros, ha nincs benne páratlan hosszú kör, vagyis két színnel színezhető úgy, hogy a szomszédos csúcsok különböző színűek</li>
<li><strong>Nem ugyanaz</strong>, mint amikor minden csúcs fokszáma páros: utóbbi az Euler-körhöz kell</li>
</ul>
<!-- gráf: paros nem-paros -->"""),
]


def fix_body(code: str, body: str) -> str:
    for c, old, new in BODY_FIXES:
        if c == code:
            assert body.count(old) == 1, f"BODY_FIXES: nem található ({code}): {old}"
            body = body.replace(old, new)
    return body


ABRAK = SRC.parent / "abrak"


def swap_figures(outdir: Path, body: str) -> str:
    """Az elmosódott képek helyére az újrarajzolt SVG kerül (content/abrak/<slug>/imageN.svg, rajzolja: scripts/abrak/).
    Az SVG data-eredeti attribútuma a lecserélt kép SHA-1-e: ha a jegyzet változik, és a képek átszámozódnak, itt megállunk."""
    for svg in sorted((ABRAK / outdir.name).glob("*.svg")):
        text = svg.read_text(encoding="utf-8")
        old = next(outdir.glob(f"media/{svg.stem}.*"), None)
        assert old, f"{svg}: nincs ilyen kép a jegyzetben"
        assert f'data-eredeti="{hashlib.sha1(old.read_bytes()).hexdigest()}"' in text, f"{svg}: a jegyzetben már más kép van ezen a néven"
        alt = re.search(r"<title>(.*?)</title>", text, re.S).group(1).replace('"', "&quot;")
        body, n = re.subn(rf'<img src="\./media/{re.escape(old.name)}"((?:(?! alt=)[^>])*?)(?: alt="[^"]*")?((?:(?! alt=)[^>])*?)\s*/>',
                          lambda m: f'<img src="./media/{svg.name}"{m.group(1)}{m.group(2)} alt="{alt}" />', body)
        assert n, f"{svg}: a kép nem szerepel a szövegben"
        old.unlink()
        shutil.copyfile(svg, old.with_suffix(".svg"))
    return body


def convert(docx: Path, outdir: Path) -> str:
    """A forrás Word (.docx) vagy Markdown (.md; pl. a kézírásos jegyzetből pótolt I-6.1, LaTeX-képletekkel, SVG-ábrákkal)."""
    if outdir.exists():
        shutil.rmtree(outdir)
    outdir.mkdir(parents=True)
    res = subprocess.run(
        ["pandoc", str(docx), "-f", "markdown" if docx.suffix == ".md" else "docx", "-t", "html5", "--mathml",
         "--extract-media=.", "--wrap=none"],
        cwd=outdir, check=True, capture_output=True, text=True,
    )
    body = beilleszt(fix_body(docx.stem.split(" ", 1)[0], swap_figures(outdir, res.stdout)))
    # képek: nem lusta betöltés, hogy az olvasási pozíció visszaállításakor ne ugráljon az oldal;
    # alt szöveg nélkül is legyen alt attribútum
    body = re.sub(r"<img (?![^>]*decoding=)", '<img decoding="async" ', body)
    body = re.sub(r"<img((?:(?!alt=)[^>])*?)\s*/?>", r'<img\1 alt="">', body)
    # táblázatok vízszintesen görgethetők legyenek mobilon
    body = body.replace("<table", '<div class="table-wrap"><table').replace("</table>", "</table></div>")
    return wrap_points(body)


# A tételpontok szövege Vajda Máté kézírásos jegyzetének piros keretei szerint (a gépelt jegyzetben elírások,
# kimaradt szavak voltak). Csak a tételpont-keretre hat; a tételjegyzékben (00_Tételjegyzék.md) is így szerepel.
POINT_FIXES = [
    ("I-3.2", "Nyelv implementációja, változó kiértékelés", "Nyelv interpretációja, változó kiértékelés"),
    ("II-2", "Programegységek, paraméterátadás, blokk", "Programegységek, paraméterkiértékelés, paraméterátadás, blokk"),
    ("II-3", "Az objektumorientált praradigma alapfogalmai", "Az objektumorientált paradigma alapfogalmai"),
    ("II-3", "Polimorfizmus, metódusterhelés.", "Polimorfizmus, metódustúlterhelés."),
    ("II-6", "Agilis szoftverfejlesztési módszertanok, SCRUM", "Agilis szoftverfejlesztési módszertanok: agilis szoftverfejlesztés alapjai, az agilis kiáltvány, széles körben elterjedt agilis módszertan bemutatása: SCRUM"),
    ("I-2.2", "Keresések lineáris és log lépésszámal.", "Keresések lineáris és log lépésszámmal."),
]


def fix_points(code: str, body: str) -> str:
    m = re.search(r'<section class="pontok".*?</section>', body, re.S)
    if not m:
        return body
    block = m.group(0)
    for c, old, new in POINT_FIXES:
        if c == code:
            assert old in block, f"POINT_FIXES: nem található ({code}): {old}"
            block = block.replace(old, new)
    return body[:m.start()] + block + body[m.end():]


def wrap_points(body: str) -> str:
    """A tétel elején álló tételpontokat (a sorszám h1 és az utána jövő bekezdések az első
    címsorig) keretbe tesszük, hogy kiemelve látszódjanak. A szöveg nem változik; a h1 helyére
    egy címke kerül, így az oldalon egy h1 marad, és a blokkok száma sem változik
    (az olvasási pozíció blokkindex alapján mentődik)."""
    m = re.match(r'\s*<h1 id="[^"]*">(.*?)</h1>\s*((?:<p>.*?</p>\s*)+)(?=<h[2-6]|<div class="source-note")', body, re.S)
    if not m:
        return body
    num, paras = m.group(1).strip(), m.group(2).strip()
    block = (f'<section class="pontok" aria-label="Tételpontok">'
             f'<p class="pontok-head">Tételpontok <span>{num}</span></p>\n{paras}\n</section>\n')
    return block + body[m.end():]


OSSZ = SRC.parent / "osszegzes"


def point_title(point: str) -> str:
    """A tételpont neve címsorként, a viccekkel együtt, csak a záró pont nélkül."""
    return point.strip().rstrip(".")


def convert_summary(slug: str, jegyzet: str, points: list[str]) -> str | None:
    """Tételösszegzés: content/osszegzes/<slug>.md (a jegyzetből írt magyarázó összegzés). A címsorok `{j=<jegyzet-horgony>}`
    attribútuma a jegyzet megfelelő helyére mutat: ellenőrizzük, hogy létezik, és „jegyzet →” linket teszünk mellé.
     A `[kiegészítés]{.kieg}` jel azt mutatja, ami nincs a jegyzetben.
    Az összegzés címsorai „o-” előtagot kapnak, hogy ne ütközzenek a jegyzet azonosítóival."""
    src = OSSZ / f"{slug}.md"
    if not src.exists():
        return None
    # a főcímek pontosan a tétel tételpontjai, ugyanabban a sorrendben; a kisebb egységek alcímek (###)
    heads = [re.sub(r"\s*\{j=.*\}$", "", ln[3:]).strip() for ln in src.read_text(encoding="utf-8").splitlines() if ln.startswith("## ")]
    want = [point_title(p) for p in points]
    assert heads == want, f"összegzés {slug}: a főcímek nem egyeznek a tételpontokkal: {heads} != {want}"
    res = subprocess.run(["pandoc", str(src), "-f", "markdown", "-t", "html5", "--mathml", "--wrap=none"],
                         check=True, capture_output=True, text=True)
    out = beilleszt(res.stdout)

    def head(m):
        lvl, attrs, inner = m.group(1), m.group(2), m.group(3)
        hid = re.search(r'id="([^"]*)"', attrs).group(1)
        j = re.search(r'data-j="([^"]+)"', attrs)
        link = ""
        if j:
            anchor = j.group(1)
            assert f'id="{anchor}"' in jegyzet, f"összegzés {slug}: nincs ilyen jegyzet-horgony: {anchor}"
            link = f' <a class="j-link" href="#{anchor}" data-to-jegyzet>jegyzet →</a>'
        return f'<h{lvl} id="o-{hid}">{inner}{link}</h{lvl}>'
    out = re.sub(r"<colgroup>.*?</colgroup>", "", out, flags=re.S)  # az oszlopszélességet a tartalom adja
    out = out.replace("<table", '<div class="table-wrap"><table').replace("</table>", "</table></div>")
    return re.sub(r'<h([2-4])(\s[^>]*)>(.*?)</h\1>', head, out, flags=re.S)


def build_toc(body: str) -> list[tuple[int, str, str]]:
    toc = []
    for m in re.finditer(r'<h([23]) id="([^"]+)"[^>]*>(.*?)</h\1>', body, re.S):
        text = re.sub(r"<[^>]+>", "", m.group(3)).strip()
        if not html.unescape(text).strip():
            continue  # üres címsor (pandoc néha ilyet ad) ne kerüljön a tartalomjegyzékbe
        toc.append((int(m.group(1)), m.group(2), html.unescape(text)))
    return toc


def page(title: str, body: str, *, root: str, extra_head: str = "", body_attrs: str = "") -> str:
    return f"""<!doctype html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='10' fill='%238a3324'/><text x='32' y='45' font-family='Georgia,serif' font-size='40' text-anchor='middle' fill='%23faf8f3'>Z</text></svg>">
<link rel="stylesheet" href="{root}assets/style.css?v={ASSET_VER}">
{extra_head}</head>
<body{body_attrs}>
{body}
<script src="{root}assets/app.js?v={ASSET_VER}"></script>
</body>
</html>
"""


def main() -> int:
    if not shutil.which("pandoc"):
        print("Hiba: a pandoc nincs telepítve.", file=sys.stderr)
        return 1
    points = parse_index_md()
    srcs = [*SRC.glob("*.docx"), *(p for p in SRC.glob("*.md") if not p.name.startswith("00_"))]
    docs = sorted(srcs, key=lambda p: sort_key(p.stem.split(" ", 1)[0]))
    tetelek = []
    for docx in docs:
        code, name = docx.stem.split(" ", 1)
        part = code.split("-", 1)[0]
        tetelek.append({
            "code": code, "name": name, "slug": slugify(code), "part": part,
            "points": points.get(code, []), "src": docx,
        })

    tdir = OUT / "t"
    if tdir.exists():
        shutil.rmtree(tdir)

    bodies = {t["code"]: fix_points(t["code"], convert(t["src"], tdir / t["slug"])) for t in tetelek}
    diffs = rank_difficulty({t["code"]: diff_metrics(t["code"], bodies[t["code"]], len(t["points"])) for t in tetelek})
    for t in tetelek:
        t["diff"] = diffs[t["code"]]
        t["ev"] = TIERLIST[card_of(t["code"])]

    for i, t in enumerate(tetelek):
        outdir = tdir / t["slug"]
        body = bodies[t["code"]]
        d = t["diff"]
        toc = build_toc(body)
        prev_t = tetelek[i - 1] if i > 0 else None
        next_t = tetelek[i + 1] if i + 1 < len(tetelek) else None

        toc_html = "".join(
            f'<li class="lvl{lvl}"><a href="#{hid}">{html.escape(text)}</a></li>' for lvl, hid, text in toc
        )
        summary = convert_summary(t["slug"], body, t["points"])
        if summary:
            stoc = [(lvl, hid, re.sub(r"\s*jegyzet →$", "", text)) for lvl, hid, text in build_toc(summary)]
            stoc_html = "".join(f'<li class="lvl{lvl}"><a href="#{hid}">{html.escape(text)}</a></li>' for lvl, hid, text in stoc)
            toc_block = f'<ul data-toc="jegyzet">{toc_html}</ul><ul data-toc="osszegzes" hidden>{stoc_html}</ul>'
            tabs = ('<div class="view-tabs" role="tablist" aria-label="Nézet">'
                    '<button type="button" role="tab" id="tab-jegyzet" aria-controls="content" aria-selected="true" data-view="jegyzet">Jegyzet</button>'
                    '<button type="button" role="tab" id="tab-osszegzes" aria-controls="summary" aria-selected="false" data-view="osszegzes">Összegzés</button></div>')
            # a tételpontok doboza ugyanaz, mint a jegyzet elején, de itt minden pont a saját főcímére visz
            pontok = re.search(r'<section class="pontok".*?</section>', body, re.S)
            assert pontok, f"{t['slug']}: nincs tételpont-doboz a jegyzetben"
            h2_ids = iter([hid for lvl, hid, _ in stoc if lvl == 2])
            pont_links, n = re.subn(r"<p>(.*?)</p>", lambda m: f'<p><a href="#{next(h2_ids)}">{m.group(1)}</a></p>', pontok.group(0), flags=re.S)
            assert n == len(t["points"]), f"{t['slug']}: a doboz és a tételpontok száma eltér"
            summary_block = (f'<article class="content summary" id="summary" role="tabpanel" aria-labelledby="tab-osszegzes" hidden>\n{pont_links}\n'
                             f'<p class="summary-note">Összegzés tételpontonként, érthetően. A <span class="kieg">kiegészítés</span> jelű részek nincsenek a jegyzetben, de a tételhez kellenek; a példák egy része is saját. A teljes szöveg a <a href="#" data-to-jegyzet>Jegyzet</a> fülön van; a „jegyzet →” linkek a megfelelő részhez visznek.</p>\n'
                             f'{summary}\n    </article>')
        else:
            toc_block, tabs, summary_block = f"<ul>{toc_html}</ul>", "", ""

        def nav_link(x, label, cls):
            if not x:
                return f'<span class="{cls}"></span>'
            return (f'<a class="{cls}" href="../{x["slug"]}/">{label}<br>'
                    f'<small>{html.escape(x["code"])} {html.escape(x["name"])}</small></a>')

        content = f"""
<header class="topbar">
  <a class="home" href="../../">← Tételek</a>
  <span class="topbar-title"><span class="topbar-code">{html.escape(t["code"])}</span><span class="topbar-sec" id="topbar-sec"></span><span class="cd-mini" id="cd-mini"></span></span>
  <button class="toc-toggle" type="button" aria-expanded="false" aria-controls="toc">Tartalom</button>
  <div class="progress-line" aria-hidden="true"><div class="progress-line-fill" id="readbar"></div></div>
</header>
<div class="layout">
  <nav id="toc" class="toc" aria-label="Tartalomjegyzék">
    <p class="toc-head">Tartalom</p>
    {toc_block}
  </nav>
  <main class="tetel">
    <div class="tetel-head">
      <p class="part">{PARTS[t["part"]]}</p>
      <h1 class="tetel-title">{html.escape(t["code"])} {html.escape(t["name"])}</h1>
      <div class="tetel-panel" data-tetel-panel></div>
      <div class="diff-line" data-diff-line><span class="diff-est">Nehézség: <b>{DIFF_LABEL[d["tier"]]}</b> · becslés, a {tol(len(tetelek))} {d["rank"]}.</span></div>
      <div class="resume" id="resume" hidden>
        <span>Legutóbb itt tartottál.</span>
        <button type="button" id="resume-btn" class="btn">Folytatás</button>
        <button type="button" id="resume-x" class="btn ghost" aria-label="Bezár">✕</button>
      </div>
    </div>
    {tabs}
    <article class="content" id="content"{' role="tabpanel" aria-labelledby="tab-jegyzet"' if summary else ""}>
{body}
    </article>
    {summary_block}
    <div class="tetel-end">
      <p>A tétel végére értél.</p>
      <div class="tetel-panel" data-tetel-panel></div>
    </div>
    <nav class="pager">{nav_link(prev_t, "← Előző", "prev")}{nav_link(next_t, "Következő →", "next")}</nav>
  </main>
</div>
"""
        (outdir / "index.html").write_text(
            page(f'{t["code"]} {t["name"]} – ZV tanuló', content, root="../../",
                 body_attrs=(f' data-page="tetel" data-slug="{t["slug"]}"'
                            f' data-diff-tier="{d["tier"]}" data-diff-rank="{d["rank"]}" data-diff-of="{len(tetelek)}" data-ev="{t["ev"]}"')),
            encoding="utf-8",
        )
        print(f"  {t['code']:8} -> t/{t['slug']}/  ({len(toc)} fejezet)")

    data = [{**{k: t[k] for k in ("code", "name", "slug", "part", "points", "diff", "ev")},
             "summary": (OSSZ / f'{t["slug"]}.md').exists()} for t in tetelek]
    (OUT / "assets").mkdir(parents=True, exist_ok=True)
    (OUT / "assets" / "tetelek.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    # tétellista: JS nélkül is használható alap lista, a JS kiegészíti állapottal
    sections = []
    for part, label in PARTS.items():
        items = []
        for t in (x for x in tetelek if x["part"] == part):
            pts = "".join(f"<li>{html.escape(p)}</li>" for p in t["points"])
            d = t["diff"]
            items.append(f"""<li class="item" data-slug="{t["slug"]}" data-rank="{d["rank"]}" data-tier="{d["tier"]}" data-ev="{t["ev"]}">
  <div class="item-top">
    <a class="item-link" href="t/{t["slug"]}/"><span class="code">{html.escape(t["code"])}</span> <span class="name">{html.escape(t["name"])}</span></a>
    <span class="item-side"><span class="lvl-pill" data-pill></span><span class="diff" data-diff>{DIFF_LABEL[d["tier"]]} · évf. {t["ev"]}</span></span>
  </div>
  <div class="item-meta" data-meta></div>
  <div class="item-prog" aria-hidden="true"><i data-prog></i></div>
  <details class="points"><summary>Tételpontok</summary><ul>{pts}</ul></details>
</li>""")
        sections.append(f'<section class="part-sec"><h2>{label}</h2><ul class="list">{"".join(items)}</ul></section>')

    index_body = f"""
<header class="masthead">
  <div class="mast-inner">
    <div class="mast-title">
      <h1>Záróvizsga-tételek</h1>
      <p class="sub">{len(tetelek)} tétel. <span id="save-where">A haladásod ebben a böngészőben mentődik.</span></p>
    </div>
    <div class="countdown" id="countdown" hidden>
      <b id="cd-days"></b>
      <span id="cd-label"></span>
      <small id="cd-detail"></small>
    </div>
  </div>
</header>
<main class="home-main">
  <section class="dash" id="dash">
    <div class="plan" id="plan" hidden>
      <div class="plan-head"><h2>Mai terv</h2><p class="plan-meta" id="plan-meta"></p></div>
      <ol class="plan-list" id="plan-list"></ol>
      <p class="plan-warn" id="plan-warn" hidden></p>
      <p class="plan-done" id="plan-done" hidden></p>
      <p class="plan-drill" id="plan-drill" hidden></p>
      <div class="plan-chart" id="plan-chart"></div>
      <details class="plan-cap">
        <summary id="plan-cap-sum">Napi adag: 4 tétel</summary>
        <p id="plan-cap-note"></p>
        <div class="cap-btns" id="plan-cap-btns" role="group" aria-label="Napi adag">{"".join(f'<button type="button" class="btn" data-cap="{n}" aria-pressed="{str(n == 4).lower()}">{n}</button>' for n in range(2, 7))}</div>
      </details>
    </div>
    <div class="drill-entry" id="drill">
      <p class="drill-entry-line">Gyakorold a vizsgát</p>
      <p class="next-why" id="drill-note">Egy lap az I. részből (rajta két tétel, pl. I-3.1 és I-3.2), egy tétel a II. részből. Egy órád van papírra leírni őket, aztán összeveted a jegyzettel.</p>
      <div class="actions"><a class="btn" id="drill-go" href="huzas/">Tételhúzás</a></div>
    </div>
    <div class="dash-top">
      <div class="ready" id="ring">
        <b id="ring-val">0/{len(tetelek)}</b>
        <span>tételt tudsz</span>
      </div>
      <div class="dash-side">
        <div class="levelbar" id="levelbar" aria-hidden="true"></div>
      </div>
    </div>
    <p class="dash-note" id="dash-note"></p>
    <details class="howto">
      <summary>Hogyan működik?</summary>
      <ul>
        <li>Egy tételnek három állapota van: <b>Nem olvastam</b>, <b>Olvastam</b>, <b>Tudom</b>. Ezt te állítod a tétel oldalán. Ha legalább egy percig olvasol és a végére érsz, magától „Olvastam” lesz.</li>
        <li>Az ismétléseket („＋ Átismételtem”) külön számolja, naponta legfeljebb egyet, és a tétel mellett látod, hányszor és mikor ismételted. Ha belekezdtél (legalább 10%-ig olvastad), de még nem a végéig, azt is látod, hány százaléknál tartasz.</li>
        <li>A <b>Mai terv</b> minden nap elején összeállítja a napi adagnyi tételt (alapból 4, a terv alján 2 és 6 között állíthatod). Sorrend: a félbehagyott tétel, aztán ami a húzáson nem ment jól, aztán a lejárt ismétlések, végül az új tételek tételsorrendben, úgy, hogy december 30-ig mindet elolvasd. Az ismétlések egyre ritkábban jönnek (1, 3, 6, majd 10 nap múlva, a nehéz tétel egy lépéssel lassabban), de a vizsga közeledtével megint sűrűsödnek. Ha egy húzáson nem ment, másnap jön újra, ha részben, két nap múlva. Egy tétel akkor pipálódik ki, ha olvasottra vagy „Tudom”-ra állítod, átismétled, vagy szerepel egy húzásban; a lista napközben nem változik. Tételhúzás minden harmadik nap van, december 31-től naponta, január 3–4-én pedig már csak a leggyengébb tételek jönnek, átfutásra.</li>
        <li>A <b>Tételhúzás</b> a vizsgát gyakoroltatja: ahogy a vizsgán, húz egy lapot az I. részből (rajta a tétel két fele, pl. I-3.1 és I-3.2) és egy tételt a II. részből. Egy órád van papírra leírni őket, aztán a jegyzettel összeveted, és tételenként jelölöd, hogyan ment. Ha jól ment, „Tudom” lesz, ha nem, „Olvastam”, és a napi terv előreveszi.</li>
        <li>A <b>nehézség</b> (nehéz, közepes, könnyebb) becslés a jegyzet alapján: mennyi a szöveg (a beillesztett diákkal együtt), hány képlet van benne, milyen sűrűn jönnek a fogalmak, és hány tételpontot kell lefedni. A rangsor első 8 tétele nehéz, az utolsó 6 könnyebb. A képek tartalmát és a bizonyítások nehézségét nem érzékeli, ezért a tétel oldalán felülírhatod a saját érzésed szerint. Mellette az <b>évfolyam tierlistje</b> is látszik („évf. A” … „évf. F”: S a legkönnyebb, F a legnehezebb lap). A napi tervben a nehéz tétel az ismétlésnél egy lépéssel lassabban halad; nehéznek számít, ha a becslés szerint nehéz, vagy ha a lapja a tierlistben E vagy F, kivéve, ha te másképp sorolod be.</li>
        <li>A tétel oldalán az olvasási helyed is mentődik, innen a „Folytatás” gombbal ott folytathatod.</li>
        <li>Minden tételnek van <b>Összegzés</b> füle is: rövid váz a jegyzetből (definíciók, felsorolások, képletek), tételpontonként, „jegyzet →” linkekkel a teljes szöveg megfelelő helyére. A jegyzet nem változik; az összegzés csak a jegyzetben szereplő dolgokat tartalmazza. Átnézni, ismételni jó, de olvasottnak a jegyzet végigolvasása számít. A húzás utáni összevetés és az utolsó napok átfutása az összegzéssel nyílik.</li>
        <li>A haladás ebben a böngészőben mentődik. Több eszközhöz kapcsold be lent a szinkront.</li>
      </ul>
    </details>
  </section>
  <div class="listbar">
  <div class="filters" role="group" aria-label="Szűrés">
    <button type="button" class="chip active" data-filter="all" aria-pressed="true">Mind <b>{len(tetelek)}</b></button>
    <button type="button" class="chip" data-filter="new" data-level="0" aria-pressed="false"><span class="dot"></span>Nem olvastam <b></b></button>
    <button type="button" class="chip" data-filter="read" data-level="2" aria-pressed="false"><span class="dot"></span>Olvastam <b></b></button>
    <button type="button" class="chip" data-filter="known" data-level="4" aria-pressed="false"><span class="dot"></span>Tudom <b></b></button>
  </div>
  <div class="sorter" role="group" aria-label="Sorrend">
    <span>Sorrend:</span>
    <button type="button" class="sort-btn" data-sort="code" aria-pressed="true">tételszám</button>
    <button type="button" class="sort-btn" data-sort="diff" aria-pressed="false">nehézség</button>
  </div>
  </div>
  {"".join(sections)}
  <p class="filter-empty" id="filter-empty" hidden>Ebben az állapotban most nincs tétel.</p>
  <section class="sync" id="sync">
    <h2>Szinkron több eszköz között</h2>
    <p>Válassz egy saját kódot (legalább 8 karakter, pl. <code>matyi-zv-2026</code>), és add meg ugyanazt minden eszközön. A haladásod a kód alatt mentődik a szerverre. Aki tudja a kódot, látja és módosíthatja a haladásodat, ezért ne legyen könnyen kitalálható.</p>
    <form id="sync-form" class="sync-form">
      <input id="sync-code" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" minlength="8" maxlength="100" placeholder="szinkronkód">
      <button class="btn primary" type="submit" id="sync-save">Bekapcsolás</button>
      <button class="btn ghost" type="button" id="sync-off" hidden>Kikapcsolás</button>
    </form>
    <p class="sync-status" id="sync-status"></p>
  </section>
</main>
<footer class="foot">
  <div class="foot-io">
    <button type="button" class="linkbtn" id="export">Haladás mentése fájlba</button>
    <label class="linkbtn">Visszatöltés fájlból<input type="file" id="import" accept="application/json" hidden></label>
  </div>
  <button type="button" class="linkbtn danger" id="reset">Haladás törlése</button>
</footer>
"""
    (OUT / "index.html").write_text(
        page("ZV tanuló – Záróvizsga tételek", index_body, root="", body_attrs=' data-page="home"'),
        encoding="utf-8",
    )
    huzas_body = """
<header class="topbar">
  <a class="home" href="../">← Tételek</a>
  <span class="topbar-title">Tételhúzás</span>
</header>
<main class="drill">
  <section class="drill-intro" id="d-intro">
    <h1>Tételhúzás</h1>
    <p>Húzol egy lapot az I. részből és egyet a II. részből, mint a vizsgán. Az I-es lapon a tétel két fele áll (pl. I-3.1 és I-3.2), a II-esen egy tétel. Egy órád van, hogy papírra leírd őket fejből. Utána megnézed a jegyzetet, és tételenként megjelölöd, hogyan ment.</p>
    <button type="button" class="btn primary" id="d-draw">Húzz két lapot</button>
  </section>
  <section id="d-run" hidden>
    <div class="drill-bar">
      <p class="clock" id="d-clock" role="timer"><b id="d-time">60:00</b> <span id="d-time-note">van hátra</span></p>
      <div class="drill-acts" id="d-acts-slip">
        <button type="button" class="btn" id="d-pause">Szünet</button>
        <button type="button" class="btn primary" id="d-reveal">Kész, jöhet a jegyzet</button>
      </div>
    </div>
    <div class="slips" id="d-slips"></div>
    <div class="drill-foot" id="d-foot-slip">
      <button type="button" class="linkbtn" id="d-cancel">Húzás elvetése</button>
    </div>
    <div class="drill-foot" id="d-foot-check" hidden>
      <button type="button" class="btn primary" id="d-save" aria-disabled="true">Eredmény mentése</button>
      <span class="drill-hint" id="d-save-hint">Jelöld meg mindegyik tételt.</span>
    </div>
  </section>
  <section class="drill-done" id="d-done" hidden>
    <h1>Kész a húzás</h1>
    <ul class="done-list" id="d-done-list"></ul>
    <div class="actions">
      <button type="button" class="btn primary" id="d-again">Új húzás</button>
      <a class="btn" href="../">Vissza a tételekhez</a>
    </div>
  </section>
  <section class="drill-hist" id="d-hist" hidden>
    <h2>Korábbi húzások</h2>
    <ul id="d-hist-list"></ul>
  </section>
</main>
"""
    (OUT / "huzas").mkdir(parents=True, exist_ok=True)
    (OUT / "huzas" / "index.html").write_text(
        page("Tételhúzás – ZV tanuló", huzas_body, root="../", body_attrs=' data-page="huzas"'),
        encoding="utf-8",
    )
    print(f"Kész: {len(tetelek)} tétel.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
