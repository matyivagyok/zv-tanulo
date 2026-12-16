# Handoff: ZV tanuló, a következő funkciók

Ez az átadás egy új Claude Code munkamenetnek szól, hogy folytatni tudja a munkát. Utolsó frissítés: 2026. december 16. A vizsgáig (2027. január 5.) 20 nap van hátra.

## 0. Hogyan kezdj neki

Minden, amire szükséged van, ebben a mappában (`docs/handoff/`) van, a `claude/project-thread-7s6fpc` ágon:

- `HANDOFF.md`: ez a fájl.
- `terv.md`: a teljes specifikáció (napi terv + tételösszegzés).
- `terv-*.png`: a napi terv makettjei.
- `osszegzes-*.png`: az összegzés-fül makettjei.
- `osszegzes-minta-ii-5.md`: minta-összegzés.

```sh
git clone https://github.com/matyivagyok/zv-tanulo.git
cd zv-tanulo
git checkout claude/project-thread-7s6fpc    # itt van a docs/handoff/
git checkout -b napi-terv                    # új munkaág a mainről vagy erről az ágról
```

- A pusht Matyi gépén az ő saját git-hitelesítő adatai végzik. A PR-t is ő nyitja, vagy a `gh` parancssori eszköz az ő fiókjával.
- Mergelés előtt kell egy előnézeti link. A Cloudflare a PR-ágakra magától preview-buildet készít, ennek a linkje a PR-on jelenik meg.
- Ha a munkamenet nem a zv-tanulo repóból indul, először klónozd le, ahogy fent látod.

## 1. A projekt

- **Mi ez:** Matyi informatikus záróvizsgájához készült tanulóoldal: https://zv.karancsi.eu
- **Repo:** `matyivagyok/zv-tanulo` (publikus). Az alapág a `main`, a PR-eket Matyi mergeli.
- **Vizsga:**
  - Tételhúzós: egy tétel jön az I. részből (I-1.1 … I-8.2, az I-6.1 hiányzik a jegyzetből), egy a II. részből (II-1 … II-8).
  - A cetlin a tétel címe és a tételpontjai állnak.
  - Kb. 1 óra jut arra, hogy a kettőt papírra kidolgozza.
- **Hol tanul:** telefonon és laptopon.
- **Nyelv:** a felület és a Matyival folytatott kommunikáció is magyar, közvetlen, tegező hangnemben.

## 2. Felépítés

| Hely | Mi |
|---|---|
| `content/tetelek/*.docx` | A forrás: tételenkénti Word fájlok (a nagy jegyzetből szó szerint kivágva) + `00_Tételjegyzék.md` |
| `scripts/build_content.py` | pandoc → `public/` (tételoldalak `public/t/<slug>/`, `public/assets/tetelek.json`, nehézségi pontszám). Ha a CSS vagy a JS változik, az **`ASSET_VER`** értékét növelni kell (most 14). |
| `public/` | Generált statikus oldal, commitolva, Cloudflare-en nincs build |
| `public/assets/app.js` | Minden kliensoldali logika (főoldal, tételoldal, `/huzas`) |
| `public/assets/style.css` | Papírszerű stílus, tokenek a `:root`-ban, sötét mód |
| `src/worker.js`, `wrangler.jsonc` | Cloudflare **Worker** + static assets (nem Pages!). KV binding `ZV_KV` |
| `lib/sync.js` | Szinkron API: kulcs = sha256(kód), tételenkénti összefésülés. **Minden új state-mezőt itt is sanitize/merge-elni kell.** |
| `PRODUCT.md` | Termékleírás és elvek |

**Állapot (localStorage `zv.state.v1`, szinkronizálva):** `items{slug:{status new|read|known, reviews, lastReview, t, pos, posAt}}`, `last`, `draws[{at, r:[{s, v ok|part|no}]}]`, `diff{slug:{v,at}}`. Egyéb kulcsok: `zv.sort`, `zv.huzas.v1`, `zv.sync.code`.

**Ami már kész (PR 1–11, mind élesben):**
- tétellista 3 állapottal, ismétlésszámlálóval (naponta legfeljebb 1), olvasási pozícióval;
- „Most ezt vedd át” ajánlás, visszaszámláló;
- szinkronkód;
- tételhúzás mód (`/huzas`);
- nehézségi becslés + rendezés + saját felülírás;
- sötét mód, mobilnézet.

**Kipróbálás:** `npx wrangler dev` → http://localhost:8787. A PR-ekhez a Cloudflare preview-buildet készít.

## 3. Matyi szabályai és preferenciái

- **A jegyzet szent:** a tételek szövege szó szerint marad. A vicces megjegyzések („XDDDD”, „(hehe)”) is maradnak, nem javítjuk őket.
- **Döntések előre:** minden kulcsdöntést építés előtt tisztázunk. Új funkciónál először terv és látványterv kell, és csak az ő jóváhagyása után jön a kód.
- **Előnézet merge előtt:** mergelés előtt előnézeti linket kér.
- **Funkció a csiszolás előtt.**
- **Nincs Impeccable:** az Impeccable skillt (`.claude/skills/impeccable`) **ne használd**, mert túl sok usage-et visz el. A tervezés legyen sovány: egy statikus makett a meglévő `style.css`-szel, Playwrighttal lefotózva, elég.
- **Nincs „AI-szagú” design:** se lila gradiens, se emoji-dísz, se árnyékos kártyák. Papírszerű és visszafogott, egy borvörös kiemelőszínnel.
- **Nincs Anthropic API-kulcs:** nem vesz, így élő AI-hívás nincs az oldalon. Ha generált tartalom kell, azt a Claude Code munkamenet írja meg, és commitoljuk.
- **Nyilvános oldal:** évfolyamtársak és későbbi évfolyamok is használhatják, ezért fiók és magyarázat nélkül is érthetőnek kell lennie.

## 4. Mi a következő (sorrendben)

### A) Napi terv – **JÓVÁHAGYVA, építhető**
Matyi mind a négy kérdésre igent mondott: alapból napi 4 tétel, az új tételek december 30-ig, a húzás ritmusa, és a „Most ezt vedd át” blokk megszűnik.
- Teljes specifikáció: `docs/handoff/terv.md`, az első rész („Napi terv a vizsgáig”).
- Makettek: `docs/handoff/terv-mobil.png`, `terv-laptop.png`, `terv-mobil-sotet.png`.
- Röviden:
  - A főoldal tetején egy **Mai terv** lista. Sorrend: félbehagyott → húzáson rosszul ment → lejárt ismétlés → mai új tételek. Az új tételek kvótája mindig bekerül.
  - Ismétlési lépcső: 1 → 3 → 6 → 10 nap. A nehéz tétel egy lépéssel lassabban halad. Az időköz legfeljebb a vizsgáig hátralévő napok fele.
  - Húzás után: ha nem ment, holnap jön újra; ha részben ment, 2 nap múlva.
  - Az új tételek tételsorrendben jönnek, és december 30-ig mind sorra kerül.
  - Tételhúzás minden 3. nap, december 31-től naponta.
  - Január 3–4-én csak átfutás.
  - A lista a nap elején rögzül, napközben csak pipálódik. Pipát ad: olvasottra vagy tudomra állítás, „＋ Átismételtem”, vagy egy húzás.
  - A „A vizsgáig” csík napi oszlopokkal, a húzásnapok ponttal jelölve.
  - Napi adag 2–6 között állítható.
  - Állapot: `state.plan = { cap, day, list }`, szinkronizálva (a `lib/sync.js`-be is). Az esedékességet mindig az előzményekből számolja.
- Építés: egy PR, `ASSET_VER` 15, a „Hogyan működik?” részbe új pont, majd az előnézeti link Matyinak.

### B) Tételösszegzések – **tervezet, Matyi válaszára vár**
- Specifikáció: `docs/handoff/terv.md`, a második rész („Tételösszegzés – terv”).
- Minta: `docs/handoff/osszegzes-minta-ii-5.md`. Makettek: `docs/handoff/osszegzes-mobil.png`, `osszegzes-laptop.png`.
- Röviden:
  - Minden tételhez rövid összegzés `content/osszegzes/<slug>.md` fájlban. A Claude Code munkamenet írja meg a jegyzetből, csak a jegyzet tartalmából, tételpontonként, „jegyzet →” linkekkel a jegyzet megfelelő helyére. A hossza nagyjából a jegyzet ötöde-negyede.
  - A tételoldalon **Jegyzet | Összegzés** fülek, a választás megmarad.
  - Ezek a nézetek az összegzéssel nyílnak: a január 3–4-i tervtételek és a húzás utáni összevetés.
  - Mind a 23 egy PR-ban jön, Matyi átnézi.
- **Nyitott kérdések** (ezeket Matyinak még meg kell válaszolnia):
  1. Jó-e a minta hossza és stílusa?
  2. A húzás utáni összevetés induljon-e az összegzéssel?
  3. Mi legyen a sorrend? Javaslat: előbb a napi terv.

### C) Kártyák (flashcardok) – **Matyi kérte, még nincs terv**
Az eredeti ötlet: tételenként 10–15 kérdés, tételpontokra bontva, egyszer legenerálva (`content/kerdesek/<slug>.json`, commitolva, Matyi átnézi). A válasz szó szerinti idézet a jegyzetből, a jegyzet helyére mutató linkkel. A „ment / nem ment” jelölést `state.q` alatt szinkronizálja, a rosszul ment kártyák gyakrabban jönnek. Építés előtt ehhez is terv és makett kell.

### Félretett ötletek (Matyi később visszatérhet rájuk)
Személyes jegyzetek és kiemelések, keresés, nyomtatható vázlat. Az élő AI-értékelés („írd le fejből”) kulcs nélkül nem lehetséges, ezt elvetette.

## 5. Munkamódszer

- **Ágak:** minden munka saját ágon és PR-ban készül. A PR-t Matyi mergeli, előtte előnézeti linket kap. A Cloudflare a merge után magától deployol.
- **Commitolás előtt:**
  - futtasd le a `python3 scripts/build_content.py`-t, ha a tartalom vagy a build változott;
  - növeld az `ASSET_VER` értékét, ha a CSS vagy a JS változott;
  - nézd meg az oldalt telefonos és laptopos méretben, világos és sötét módban is (Playwright).
- Ennek az átadásnak minden anyaga a `docs/handoff/` mappában van; más helyre nem hivatkozik.
