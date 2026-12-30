# Handoff: ZV tanuló

Ez a dokumentum egy új Claude Code munkamenetnek szól, hogy folytatni tudja a munkát. Utolsó frissítés: 2026. december 28., a main a PR 16 után. A vizsgáig (2027. január 5.) 8 nap van hátra.

## 0. Hogyan kezdj neki

```sh
git clone https://github.com/matyivagyok/zv-tanulo.git
cd zv-tanulo                    # a main a mostani, élő állapot
git checkout -b <új-ág>         # minden munka saját ágon és PR-ban
```

- A pusht és a PR-t Matyi gépén az ő saját git-fiókja végzi (vagy a `gh` az ő fiókjával).
- Mergelés előtt kell egy előnézeti link. A PR-ágakra a Cloudflare magától preview-buildet készít, ennek a linkje a PR-on jelenik meg.
- Helyi futtatás: `npm install && npx wrangler dev`, utána http://localhost:8787 (a szinkron is működik).
- A kód az igazság: ha ez a dokumentum és a kód eltér, a kód nyer. A PR-ok leírásában (12–16) részletesen benne van, mit miért csináltunk.

## 1. A projekt

- **Mi ez:** Matyi informatikus záróvizsgájához készült tanulóoldal: https://zv.karancsi.eu
- **Repó:** `matyivagyok/zv-tanulo` (publikus), alapág a `main`, a PR-eket Matyi mergeli.
- **A vizsga:**
  - Két lapot húz. Az I. részből egy lapot, rajta egy tétel két fele (pl. I-3.1 és I-3.2), a II. részből (II-1 … II-8) egy tételt.
  - A cetlin a címek és a tételpontok állnak.
  - Kb. 1 óra jut arra, hogy papírra kidolgozza őket.
- **Tételek:** 24 tétel. Az I-6.1 is megvan, Vajda Máté kézírásos jegyzetéből pótolva.
- **Hol tanul:** telefonon és laptopon.
- **Nyelv:** a felület és a Matyival folytatott kommunikáció is magyar, közvetlen, tegező hangnemben.

## 2. Felépítés

| Hely | Mi |
|---|---|
| `content/tetelek/*.docx`, `*.md` | A forrás: tételenkénti Word fájlok, szó szerint kivágva a nagy jegyzetből. Az I-6.1 Markdown (LaTeX, SVG-ábrák). Mellette a `00_Tételjegyzék.md` (címek, tételpontok). |
| `content/osszegzes/<slug>.md` | Tételösszegzések (mind a 24), a jegyzetből írt, magyarázó összegzés, tételpontonként. Ami nincs a jegyzetben, de a tételpont kéri, az `[kiegészítés]{.kieg}` jelet kap. A `##` főcímek szó szerint a tételpontok (a viccekkel együtt), ezt a build ellenőrzi; minden más `###` alcím. Ami felsorolás, az lista: egy pontban egy fogalom vagy lépés legyen, ne folyó szövegben egymás után (Matyi kérése). Az összegzés elején ugyanaz a tételpont-doboz áll, mint a jegyzetén (a build másolja át), kattintható pontokkal; 1380 px-től mindkét fülön a jobb margón, folyamatosan látszik (a jegyzetben nem kattintható). Kiemelés nincs benne: azt, hogy hol jársz, csak a bal oldali Tartalom mutatja (Matyi kérése). A címsorokban lévő `{j=<horgony>}` a jegyzet megfelelő helyére mutat, és a build ellenőrzi, hogy ez a hely létezik. |
| `scripts/build_content.py` | pandoc → `public/`: tételoldalak, `assets/tetelek.json`, nehézségi pontszám, évfolyam-tierlist (`ev`), `POINT_FIXES` (tételpont-javítások, a Word változatlan). Ha a CSS vagy a JS változik, az **`ASSET_VER`** értékét növelni kell (most **25**). |
| `public/` | Generált statikus oldal, commitolva. A Cloudflare-en nincs build. |
| `public/assets/app.js` | Minden kliensoldali logika: főoldal + napi terv, tételoldal + fülek, `/huzas`. |
| `public/assets/style.css` | Papírszerű stílus. A tokenek a `:root`-ban vannak, sötét mód is van. |
| `src/worker.js`, `wrangler.jsonc` | Cloudflare **Worker** + static assets (nem Pages!). KV binding: `ZV_KV`. |
| `lib/sync.js` | Szinkron API. A kulcs a kód sha256-ja, az összefésülés mezőnként történik. **Minden új state-mezőt itt is sanitize-olni és merge-elni kell**, ugyanúgy, mint az `app.js`-ben. |
| `PRODUCT.md` | Termékleírás és elvek. |

**Állapot:** a `zv.state.v1` localStorage-kulcs alatt, szinkronizálva.
- `items{slug:{status new|read|known, reviews, lastReview, t, pos, posAt}}`
- `last`
- `draws[{at, r:[{s, v ok|part|no}]}]`: egy húzás 3 tételt is tartalmazhat.
- `diff{slug:{v,at}}`: saját nehézségi besorolás.
- `plan{cap, capAt, day, madeAt, dr, list:[…]}`: a napi terv.

Csak az eszközön tárolt kulcsok: `zv.sort`, `zv.nezet` (Jegyzet/Összegzés), `zv.huzas.v1` (folyamatban lévő húzás), `zv.sync.code`, `zv.sync.at`.

## 3. Ami kész és élő (PR 1–16)

- **Tétellista:** 3 állapot, ismétlésszámláló (naponta legfeljebb 1), olvasási pozíció, visszaszámláló, szinkronkód, sötét mód, mobilnézet.
- **Tételhúzás** (`/huzas`, PR 10 + 13): úgy, mint a vizsgán. Egy I-es lap két féltétellel és egy II-es tétel, 1 órás órával. Tételenként „ment / részben / nem ment” jelölés.
- **Nehézség** (PR 11 + 15): becslés a jegyzetből, mellette az évfolyam-tierlist (S…F, lapokra), és saját felülírás. Rendezni is lehet szerinte.
- **Napi terv** (PR 12): a főoldal tetején a „Mai terv”.
  - A lista sorrendje: félbehagyott → húzáson rosszul ment → lejárt ismétlés → új tételek.
  - Ismétlési lépcső: 1 → 3 → 6 → 10 nap. A nehéz tétel egy lépéssel lassabban halad. Nehéznek számít, ha a becslés szerint nehéz, vagy ha a lapja E/F, kivéve, ha saját besorolás van.
  - Húzás minden 3. nap, december 31-től naponta. Január 3–4-én csak átfutás, összegzéssel.
  - A lista a nap elején rögzül, napközben csak pipálódik.
  - Napi adag 2–6, alapból 4.
  - „A vizsgáig” csík.
- **Összegzések** (PR 16): Jegyzet | Összegzés fülek a tételoldalon. Összegzés nézetben nincs automatikus „Olvastam”. A húzás utáni összevetés gombjai: Összegzés és Teljes jegyzet.

## 4. Matyi szabályai és preferenciái

- **A jegyzet szent:** a tételek szövege szó szerint marad. A vicces megjegyzések („XDDDD”, „(hehe)”) is maradnak. A tételpontokat csak a `POINT_FIXES` javítja.
- **Döntések előre:** minden kulcsdöntést építés előtt tisztázunk. Új funkciónál előbb terv és látványterv kell, és csak az ő jóváhagyása után jön a kód.
- **Előnézet merge előtt:** mergelés előtt előnézeti linket kér.
- **Funkció a csiszolás előtt.**
- **Nincs Impeccable:** a `.claude/skills/impeccable` skillt **ne használd**, mert túl sok usage-et visz el. A tervezés legyen sovány: elég egy statikus makett a meglévő `style.css`-szel, Playwrighttal lefotózva.
- **Nincs „AI-szagú” design:** se lila gradiens, se emoji-dísz, se árnyékos kártyák. Papírszerű és visszafogott, egy borvörös kiemelőszínnel.
- **Nincs Anthropic API-kulcs:** nem vesz, így élő AI-hívás nincs az oldalon. Ha generált tartalom kell (mint az összegzések), azt a Claude Code munkamenet írja meg a jegyzetből, commitoljuk, és Matyi átnézi.
- **Nyilvános oldal:** évfolyamtársak és későbbi évfolyamok is használhatják, fiók és magyarázat nélkül.

## 5. Mi a következő

### Kártyák (flashcardok): Matyi kérte, még nincs terv, és nincs elkezdve
Az eredeti ötlet:
- Tételenként 10–15 kérdés, tételpontokra bontva, egyszer legenerálva a jegyzetből, nem élőben. A fájl `content/kerdesek/<slug>.json` lenne, commitolva, és Matyi átnézi.
- A kártya hátoldala szó szerinti idézet a jegyzetből, linkkel a jegyzet megfelelő helyére (ugyanaz a horgonyrendszer, mint az összegzéseknél).
- „Ment / nem ment” jelölés `state.q` alatt, szinkronizálva (`lib/sync.js` is). A rosszul ment kártyák gyakrabban jönnek.
- Telefonon is kényelmes legyen.

Építés előtt kell terv és makett, és Matyival egyeztetni kell, hogyan kapcsolódjon a napi tervhez. Mivel már csak 8 nap van a vizsgáig, érdemes kicsiben indítani.

### Félretett ötletek
Személyes jegyzetek és kiemelések, keresés, nyomtatható vázlat. Az élő AI-értékelést („írd le fejből”) kulcs nélkül nem lehet megcsinálni, ezt Matyi elvetette.

### Ismert apróság
A `README.md` még a régi funkciókat írja le („Mit vegyek át most?” gomb, Pages): frissíteni kellene.

## 6. Munkamódszer

- **Ágak:** minden munka saját ágon és PR-ban készül. A PR-t Matyi mergeli, előtte előnézeti linket kap. A Cloudflare a merge után magától deployol.
- **Commitolás előtt:**
  - futtasd le a `python3 scripts/build_content.py`-t, ha a tartalom vagy a build változott (pandoc kell hozzá);
  - növeld az `ASSET_VER` értékét, ha a CSS vagy a JS változott;
  - nézd meg az oldalt telefonos és laptopos méretben, világos és sötét módban is (Playwright).
- **Új state-mező esetén:** sanitize és merge kell az `app.js`-ben **és** a `lib/sync.js`-ben is, különben a szinkron eldobja a mezőt.
