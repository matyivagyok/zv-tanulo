# Napi terv a vizsgáig – terv

Állapot: tervezet, építés előtt jóváhagyásra vár. Látványterv (ebben a mappában): `terv-mobil.png`, `terv-laptop.png`, `terv-mobil-sotet.png` (statikus makett, kitalált példaadatokkal).

## Mit tud

A főoldal tetején a „Most ezt vedd át” helyén egy **Mai terv** blokk jelenik meg. Benne van a mai nap néhány tétele sorrendben, mindegyik mellett egy rövid indoklással. Alatta egy csík mutatja a vizsgáig hátralévő napokat. A terv minden nap magától újraszámolódik abból, amit eddig is rögzítesz: állapot, ismétlések, tételhúzások, nehézség. Új adminisztráció nincs, csak egy beállítás: a napi adag.

## Logika

**1. Mi számít egy tétel „érintésének”?** Ami ma is rögzül: egy új tétel „Olvastam”/„Tudom” lesz, „＋ Átismételtem”, vagy szerepel egy tételhúzásban. A mai tétel ettől lesz pipás a tervben. Külön „kész” gomb nincs.

**2. Mikor esedékes újra egy tétel (ismétlés egyre ritkább időközzel).** Minden érintés után a tétel kap egy következő dátumot:
- Az időközök egymás után: 1 → 3 → 6 → 10 nap. A nehéz tétel egy lépéssel lassabban halad, a saját besorolásod számít, ha felülírtad.
- Ha egy húzáson **nem ment**: holnap újra. Ha **részben ment**: 2 nap múlva. Ha **ment**: lép egyet előre.
- Az időköz soha nem nagyobb a vizsgáig hátralévő napok felénél, így a vizsga előtti utolsó napokban minden tétel még egyszer sorra kerül.

**3. Új tételek üteme.** A még nem olvasott tételeket **december 30-ig** (a vizsga előtt 6 nappal) mind el kell kezdeni. Napi új = a hátralévő új tételek száma osztva a dec. 30-ig hátralévő napok számával, felfelé kerekítve. A sorrend **tételsorrend** marad, ahogy az ajánlásnál döntötted. A félbehagyott tétel mindig az első.

**4. A mai lista összeállítása** (a napi adagig, alapból 4 tétel):
1. a félbehagyott tétel, ha van;
2. a húzáson nem vagy csak részben sikerült tételek;
3. a lejárt ismétlések, a legrégebben lejárttal kezdve;
4. a mai új tételek.

Az új tételek kvótája akkor is bekerül, ha az ismétlések már betöltenék a napi adagot, mert ha az átolvasás csúszik, a végén nem lesz idő. Ha emiatt az aznapi lista hosszabb a napi adagnál, a blokk egy sorban jelzi: „ma 5 tétel jön ki, mert lemaradtál; emeld az adagot, vagy holnapra csúszik 1 ismétlés”.

**5. A nap közben nem változik.** A listát a nap eleji állapotból számolja, és a mai napra eltárolja. Így ha elvégzel egy tételt, nem ugrik be a helyére másik, csak kipipálódik. Ha végeztél: „Mára kész. Holnap 4 tétel jön.” Alatta egy halk „Ha van még kedved:” sor ajánlja a következő esedékes tételt.

**6. Tételhúzás.** A tervben ez külön sor, nem számít bele a napi adagba. Az első átolvasás alatt minden 3. napon jön elő, december 31-től naponta. Ha az adott napon már volt húzás, kipipálódik.

**7. Kihagyott nap.** Nincs büntetés: a lejárt tételek a következő napra tolódnak, és a 4. pont szerinti jelzés megmutatja, mennyi a lemaradás.

**8. Utolsó napok.** Január 3–4-én nincs új tétel és nincs nehéz ismétlés. A terv ekkor csak a leggyengébb tételeket kéri (húzáson rosszul ment, vagy még nem „Tudom”), és a 4-i sorban ez áll: „holnap vizsga, ma csak a tételpontokat fusd át”.

## Kinézet (lásd a képeket)

- **Mai terv** cím, mellette a dátum és hogy hány tétel van kész (pl. „1/4 kész”).
- Számozatlan lista: egy karika (üres / borvörös az aktuálisnál / zöld kitöltött, ha kész), a tételkód és a cím talpas betűvel, alatta egy szürke indoklás („ismétlés · 3 napja olvastad”, „tegnap húztad, és csak részben ment”, „új · nehéz tétel”). A kész sor áthúzott és halvány.
- A Megnyitás (vagy Folytatás) gomb csak az **aktuális** soron van. Telefonon a sor alá kerül, laptopon a sor jobb szélére. A többi sorban maga a cím a link.
- **A vizsgáig** csík: minden napnak egy kis oszlop, a magassága az aznapra tervezett tételek száma. A mai nap borvörös, a pont a tételhúzás napjait jelöli, a végén a fekete „ZV”. Alatta két szakasz: „új tételek + ismétlés · dec. 30-ig mindet elolvasod” és „csak ismétlés, húzás”. A jövőbeli oszlopok becslések: abból számolja őket, mi lesz esedékes, ha a terv szerint haladsz.
- **Napi adag: 4 tétel** (lenyitható): 2–6 közötti választó, egy mondattal arról, mennyi új tétel kell naponta. Szinkronizálva mentődik.
- A „Tételhúzás” belépő blokk, a „0/23 tételt tudsz” összesítő és a lista változatlan marad. A „Hogyan működik?” kap egy új pontot a tervről.

## Megvalósítás röviden

- Csak kliensoldal (`app.js`), nincs szerver vagy AI. A `state.plan = { cap, day, list }` mező szinkronizálva tárolja a napi adagot és a mai, rögzített listát. A `lib/sync.js` sanitize/merge ugyanúgy bővül, mint a `diff` és a `draws` esetén.
- Az esedékességet nem tárolja, mindig az eddigi előzményekből számolja (ismétlések és húzások időpontjai), így régi adatra is azonnal működik.
- A tételoldalon a „＋ Átismételtem” gomb mellett egy halk jelzés: „a mai tervben van”.

## Eldöntendő

1. Jó-e a napi adag alapértéke (4), és a december 30-i határidő az új tételekre?
2. A tételhúzás ritmusa (minden 3. nap, december 31-től naponta) jó így?
3. A „Most ezt vedd át” blokk teljesen helyet adjon a tervnek (javaslom), vagy maradjon meg alatta?

---

# Tételösszegzés – terv

Állapot: tervezet. Minta: `osszegzes-minta-ii-5.md` (II-5, valódi, a jegyzetből), látványterv: `osszegzes-mobil.png`, `osszegzes-laptop.png`.

## Mi ez

Minden tételhez egy rövid összegzés, amiben csak a legfontosabb dolgok vannak: definíciók, felsorolások, képletek, összefüggések. Ránézésre át lehet nézni, és nagyjából ennyi a „váz”, amit a vizsgán le kell tudnod írni. A jegyzet maga nem változik. Az összegzés egy külön réteg mellette, és látszik rajta, hogy ez nem a jegyzet szövege.

## Hogyan készül

- **Én írom meg őket itt, egyszer**, a jegyzet szövegéből. Nincs API-kulcs és nincs élő AI-hívás, az oldal továbbra is statikus.
- Tételenként egy Markdown fájl: `content/osszegzes/<tétel>.md`, a repóba commitolva. A `build_content.py` ugyanúgy pandockal alakítja HTML-lé, mint a jegyzetet, így a képletek is működnek.
- **Szabályok:**
  - Csak az kerülhet bele, ami a jegyzetben benne van. Külső tény nem, javítás nem.
  - A jegyzet jelöléseit és képleteit átveszi.
  - Tételpontok szerint tagolódik.
  - Minden szakasz címe mellett egy „jegyzet →” link a jegyzet megfelelő helyére.
  - A hossza nagyjából a jegyzet ötöde-negyede.
  - Kép nem kerül bele. Ha egy ábra fontos, a link oda mutat.
- **Átnézés:** egy PR-ban jön mind a 23, előnézeti linkkel. Átolvasod, és amit akarsz, kijavítasz vagy kijavíttatsz, mielőtt mergelünk. A fájlok később is szabadon szerkeszthetők.

## Hogyan jelenik meg

- A tételoldalon a fejléc (állapot, ismétlés, nehézség) alatt két fül van: **Jegyzet | Összegzés**. Az oldal azt nyitja meg, amelyiket legutóbb választottad.
- Az összegzés fölött egy halk sor jelzi, hogy ez rövidítés, a teljes szöveg a Jegyzet fülön van.
- A Tartalom-panel összegzés nézetben az összegzés szakaszait mutatja.
- Az összegzés olvasása nem állít magától „Olvastam”-ot. Az továbbra is a jegyzet végigolvasásához kötődik. Az „＋ Átismételtem” gomb viszont mindkét fülön ugyanúgy működik.

## Kapcsolat a napi tervvel és a húzással

- A napi tervben a január 3–4-i, „csak átfutás” tételek eleve az Összegzés fülön nyílnak meg.
- A tételhúzás végén az „Összevetés” gomb az összegzést nyitja meg: ez a gyors ellenőrzőlista arról, mi maradt ki. Onnan egy kattintás a teljes jegyzet.

## Eldöntendő

1. Jó-e a minta hossza és stílusa (II-5)? Legyen rövidebb vagy részletesebb?
2. A húzás utáni összevetés az összegzéssel induljon?
3. Melyik legyen előbb: a napi terv, vagy az összegzések? Javaslom: előbb a napi terv, utána az összegzések, ugyanis az összegzéseket át is kell nézned.
