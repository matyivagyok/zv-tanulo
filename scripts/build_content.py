#!/usr/bin/env python3
"""Word tételek -> statikus weboldal.

A content/tetelek/*.docx fájlokból pandoc-kal HTML-t készít (képletek MathML-ként,
képek változatlanul), és legenerálja a public/ mappába:
  - public/index.html            tétellista
  - public/t/<slug>/index.html   egy-egy tétel oldala
  - public/t/<slug>/media/...    a tétel képei
  - public/huzas/index.html      tételhúzás (vizsgagyakorlás)
  - public/assets/tetelek.json   tétellista adatai a JS-nek

A szöveg nem változik: csak a pandoc kimenetét csomagoljuk oldalsablonba.
Futtatás:  python3 scripts/build_content.py   (kell hozzá: pandoc)
"""
from __future__ import annotations

import html
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content" / "tetelek"
OUT = ROOT / "public"
INDEX_MD = SRC / "00_Tételjegyzék.md"

ASSET_VER = "13"  # növeld, ha a CSS/JS változik (cache-törés)

PARTS = {"I": "I. rész", "II": "II. rész"}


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


def convert(docx: Path, outdir: Path) -> str:
    if outdir.exists():
        shutil.rmtree(outdir)
    outdir.mkdir(parents=True)
    res = subprocess.run(
        ["pandoc", str(docx), "-f", "docx", "-t", "html5", "--mathml",
         "--extract-media=.", "--wrap=none"],
        cwd=outdir, check=True, capture_output=True, text=True,
    )
    body = res.stdout
    # képek: nem lusta betöltés, hogy az olvasási pozíció visszaállításakor ne ugráljon az oldal;
    # alt szöveg nélkül is legyen alt attribútum
    body = re.sub(r"<img (?![^>]*decoding=)", '<img decoding="async" ', body)
    body = re.sub(r"<img((?:(?!alt=)[^>])*?)\s*/?>", r'<img\1 alt="">', body)
    # táblázatok vízszintesen görgethetők legyenek mobilon
    body = body.replace("<table", '<div class="table-wrap"><table').replace("</table>", "</table></div>")
    return wrap_points(body)


def wrap_points(body: str) -> str:
    """A tétel elején álló tételpontokat (a sorszám h1 és az utána jövő bekezdések az első
    címsorig) keretbe tesszük, hogy kiemelve látszódjanak. A szöveg nem változik; a h1 helyére
    egy címke kerül, így az oldalon egy h1 marad, és a blokkok száma sem változik
    (az olvasási pozíció blokkindex alapján mentődik)."""
    m = re.match(r'\s*<h1 id="[^"]*">(.*?)</h1>\s*((?:<p>.*?</p>\s*)+)(?=<h[2-6])', body, re.S)
    if not m:
        return body
    num, paras = m.group(1).strip(), m.group(2).strip()
    block = (f'<section class="pontok" aria-label="Tételpontok">'
             f'<p class="pontok-head">Tételpontok <span>{num}</span></p>\n{paras}\n</section>\n')
    return block + body[m.end():]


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
    docs = sorted(SRC.glob("*.docx"), key=lambda p: sort_key(p.stem.split(" ", 1)[0]))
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

    for i, t in enumerate(tetelek):
        outdir = tdir / t["slug"]
        body = convert(t["src"], outdir)
        toc = build_toc(body)
        prev_t = tetelek[i - 1] if i > 0 else None
        next_t = tetelek[i + 1] if i + 1 < len(tetelek) else None

        toc_html = "".join(
            f'<li class="lvl{lvl}"><a href="#{hid}">{html.escape(text)}</a></li>' for lvl, hid, text in toc
        )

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
    <ul>{toc_html}</ul>
  </nav>
  <main class="tetel">
    <div class="tetel-head">
      <p class="part">{PARTS[t["part"]]}</p>
      <h1 class="tetel-title">{html.escape(t["code"])} {html.escape(t["name"])}</h1>
      <div class="tetel-panel" data-tetel-panel></div>
      <div class="resume" id="resume" hidden>
        <span>Legutóbb itt tartottál.</span>
        <button type="button" id="resume-btn" class="btn">Folytatás</button>
        <button type="button" id="resume-x" class="btn ghost" aria-label="Bezár">✕</button>
      </div>
    </div>
    <article class="content" id="content">
{body}
    </article>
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
                 body_attrs=f' data-page="tetel" data-slug="{t["slug"]}"'),
            encoding="utf-8",
        )
        print(f"  {t['code']:8} -> t/{t['slug']}/  ({len(toc)} fejezet)")

    data = [{k: t[k] for k in ("code", "name", "slug", "part", "points")} for t in tetelek]
    (OUT / "assets").mkdir(parents=True, exist_ok=True)
    (OUT / "assets" / "tetelek.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    # tétellista: JS nélkül is használható alap lista, a JS kiegészíti állapottal
    sections = []
    for part, label in PARTS.items():
        items = []
        for t in (x for x in tetelek if x["part"] == part):
            pts = "".join(f"<li>{html.escape(p)}</li>" for p in t["points"])
            items.append(f"""<li class="item" data-slug="{t["slug"]}">
  <div class="item-top">
    <a class="item-link" href="t/{t["slug"]}/"><span class="code">{html.escape(t["code"])}</span> <span class="name">{html.escape(t["name"])}</span></a>
    <span class="lvl-pill" data-pill></span>
  </div>
  <div class="item-meta" data-meta></div>
  <div class="item-prog" aria-hidden="true"><i data-prog></i></div>
  <details class="points"><summary>Tételpontok</summary><ul>{pts}</ul></details>
</li>""")
            if part == "I" and t["code"] == "I-5.2":
                items.append('<li class="item missing"><span class="code">I-6.1</span> <span class="name">Nincs a jegyzetben</span></li>')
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
    <div class="next" id="next" hidden>
      <p class="next-line">Most ezt vedd át: <a id="next-link" href="#"></a></p>
      <p class="next-why" id="next-why"></p>
      <div class="actions">
        <a class="btn primary" id="next-go" href="#">Megnyitás</a>
        <a class="btn" id="continue" hidden href="#">Folytatás</a>
      </div>
    </div>
    <div class="drill-entry" id="drill">
      <p class="drill-entry-line">Gyakorold a vizsgát</p>
      <p class="next-why" id="drill-note">Egy tétel az I. részből, egy a II. részből. Egy órád van papírra leírni őket, aztán összeveted a jegyzettel.</p>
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
        <li>Az ajánlás sorrendje: a félbehagyott tétel, aztán ami a legutóbbi húzáson nem ment jól, aztán az olvasott, de még nem ismételt, aztán a még nem olvasottak tételsorrendben, végül a legrégebben ismételt.</li>
        <li>A <b>Tételhúzás</b> a vizsgát gyakoroltatja: húz egy tételt az I. és egyet a II. részből, egy órád van papírra leírni őket, aztán a jegyzettel összeveted. Ha jól ment, „Tudom” lesz, ha nem, „Olvastam”, és az ajánlás előreveszi.</li>
        <li>A tétel oldalán az olvasási helyed is mentődik, innen a „Folytatás” gombbal ott folytathatod.</li>
        <li>A haladás ebben a böngészőben mentődik. Több eszközhöz kapcsold be lent a szinkront.</li>
      </ul>
    </details>
  </section>
  <div class="filters" role="group" aria-label="Szűrés">
    <button type="button" class="chip active" data-filter="all" aria-pressed="true">Mind <b>{len(tetelek)}</b></button>
    <button type="button" class="chip" data-filter="new" data-level="0" aria-pressed="false"><span class="dot"></span>Nem olvastam <b></b></button>
    <button type="button" class="chip" data-filter="read" data-level="2" aria-pressed="false"><span class="dot"></span>Olvastam <b></b></button>
    <button type="button" class="chip" data-filter="known" data-level="4" aria-pressed="false"><span class="dot"></span>Tudom <b></b></button>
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
    <p>Húzol egy tételt az I. részből és egyet a II. részből, mint a vizsgán. Egy órád van, hogy papírra leírd őket fejből. Utána megnézed a jegyzetet, és megjelölöd, hogyan ment.</p>
    <button type="button" class="btn primary" id="d-draw">Húzz két tételt</button>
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
      <span class="drill-hint" id="d-save-hint">Jelöld meg mindkét tételt.</span>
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
