## Hagyományos szoftverfejlesztési módszertanok: Vízesés modell, V-modell, Spirális fejlesztési modell, prototípus alapú fejlesztés

### Mi a módszertan? {j="vízesés-modell"}
A **szoftverfejlesztési módszertan** leírja, milyen lépésekben, milyen szerepekkel és szabályokkal készüljön el a szoftver. Az alaplépések mindenhol hasonlóak:

1. **követelmények**
2. **tervezés**
3. **megvalósítás**
4. **tesztelés**
5. **üzemeltetés**

Az a különbség, milyen sorrendben és hányszor megyünk végig rajtuk.

### Vízesés modell {j="vízesés-modell"}
A legrégebbi, **lineáris** modell: a következő fázis akkor kezdődik, ha az előző lezárult.

- **Előny:**
    - egyszerű
    - jól tervezhető
    - jól dokumentált
- **Hátrány:**
    - mindent előre kell tudni
    - nehezen reagál a változásra
    - az ügyfél csak a végén látja az eredményt
    - a hibák későn derülnek ki
- **Mikor jó?** Ha a követelmények biztosak és nem változnak.

### V-modell {j="v-modell"}
A vízesés továbbfejlesztése: **minden fejlesztési lépéshez tartozik egy tesztelési szint**. A V bal szára a tervezés, a jobb a tesztelés, alul a kódolás.

- Követelmények ↔ elfogadási teszt
- Rendszerterv ↔ rendszerteszt
- Architektúra ↔ integrációs teszt
- Részletes terv ↔ egységteszt

A teszteket már a tervezéskor elő lehet készíteni, így hamarabb derül ki a hiba. A változásra ez is lassan reagál.

### Spirális modell {j="spirális-fejlesztési-modell"}
Az első **iteratív** modell, középpontjában a **kockázatelemzés** áll. Körökben haladunk, minden körben négy lépés:

1. célok meghatározása
2. **kockázatok elemzése**, csökkentése
3. fejlesztés és tesztelés, a kör végén **prototípus**
4. értékelés, a következő kör tervezése

- **Mikor jó?** Nagy, bonyolult, kockázatos rendszerekhez.
- **Hátrány:** drága, és szakértő kell a kockázatelemzéshez.

### Prototípus alapú fejlesztés {j="spirális-fejlesztési-modell-1"}
A végleges termék előtt **egy vagy több prototípust** mutatunk az ügyfélnek, mert akkor tud igazán visszajelzést adni, **ha ki is próbálja**. (A jegyzetben ez a rész tévesen „Spirális” címmel szerepel.)

- **Eldobható prototípus:** csak a követelmények tisztázására való. [kiegészítés]{.kieg}
- **Evolúciós prototípus:** ebből fejlődik ki a termék. [kiegészítés]{.kieg}
- **Előny:** hamar kiderülnek a félreértések.
- **Hátrány:**
    - az ügyfél késznek hiheti a prototípust
    - könnyen elhúzódik a módosítgatás

## Iteratív és inkrementális módszertanok, gyors alkalmazásfejlesztés

### Iteratív és inkrementális fejlesztés {j="inkrementális-iteratív-modell"}
A munkát kis részekre bontjuk, és **rendszeres visszajelzés** alapján haladunk. A két szó nem ugyanaz:

- **Inkrementális:** **darabonként** készül el, minden lépésben új funkció kerül hozzá.
- **Iteratív:** ismétlésekben **finomítjuk**, ami már megvan.
- Példa egy festményre:
    - inkrementálisan a sarkától kezdve kész részeket festesz
    - iteratívan először vázlat, aztán egyre részletesebb

A gyakorlatban együtt használják őket. A vízeséssel keverhető (hibrid).

- **Előny:** hamar van működő változat, könnyű változtatni.
- **Hátrány:** a teljes költség és határidő nehezebben látszik előre.

### Gyors alkalmazásfejlesztés (RAD) {j="gyors-alkalmazásfejlesztés-rapid-app-development-rad"}
Hosszú tervezés helyett **gyors prototípusok**, amelyeket a felhasználóval addig alakítunk, amíg jók nem lesznek. A jó prototípusból **lesz a végtermék**.

- **Lépések:**
    1. követelmények
    2. felhasználói tervezés prototípusokkal (ismétlődik)
    3. megvalósítás
    4. átadás
- **Előny:**
    - gyors, korai visszajelzés
    - kevés integrációs gond
    - újrafelhasználható elemek
- **Hátrány:**
    - jó modellezők kellenek hozzá, ami drága
    - csak **modulokra bontható** rendszernél működik

## Agilis szoftverfejlesztési módszertanok: agilis szoftverfejlesztés alapjai, az agilis kiáltvány, széles körben elterjedt agilis módszertan bemutatása: SCRUM

### Az agilis fejlesztés alapjai {j="agilis-szoftverfejlesztés-alapjai"}
Az agilis **szemlélet**, nem egyetlen módszer: iteratív és inkrementális, a középpontban az **ügyfél és a változás**.

- Rövid ciklusok, mindegyik végén **működő szoftver**.
- Folyamatos kommunikáció az ügyféllel.
- Kevés felesleges adminisztráció.
- Önszerveződő csapat.
- Ilyen módszertan:
    - a **Scrum**
    - a Kanban
    - az XP (extrém programozás)

### Az agilis kiáltvány {j="agile-manifesto"}
2001-ben fogalmazták meg. A **bal oldalt fontosabbnak tartja**, de a jobb oldal is értékes:

- **egyének és interakciók**, szemben a folyamatokkal és eszközökkel
- **működő szoftver**, szemben az átfogó dokumentációval
- **együttműködés az ügyféllel**, szemben a szerződéses egyeztetéssel
- **reagálás a változásra**, szemben a terv követésével

**A 12 alapelv lényege:**

1. korai és folyamatos szállítás
2. a változás késő is jöhet
3. néhány hetente működő szoftver
4. üzleti emberek és fejlesztők napi együttműködése
5. motivált egyének, bizalom
6. személyes beszélgetés
7. a haladás mércéje a működő szoftver
8. fenntartható tempó
9. műszaki kiválóság
10. egyszerűség
11. önszerveződő csapat
12. rendszeres visszatekintés és javítás

### SCRUM {j="scrum"}
A legelterjedtebb agilis keretrendszer. A munka rövid, fix hosszú (1–4 hetes) **sprintekben** folyik, és minden sprint végén van egy használható termékváltozat (**inkrementum**).

**Szerepek:**

- **Product Owner:** az ügyfél érdekeit képviseli, ő **rangsorolja** a feladatokat.
- **Scrum Master:** segíti a csapatot, elhárítja az akadályokat, ügyel a szabályokra. **Nem főnök.**
- **Fejlesztőcsapat:** önszerveződő, ők készítik el a terméket.

**Listák:**

- **Product backlog:** minden kívánság fontossági sorrendben, gyakran **user story** formában: „*Hallgatóként* szeretnék *keresni a tételek közt*, hogy *gyorsabban tanuljak*.”
- **Sprint backlog:** amit ebből az adott sprintre bevállaltak.

**A sprint menete:**

1. **Tervezés (Sprint Planning):** mi kerül a sprintbe.
2. **Daily Scrum:** napi kb. 15 perc, három kérdés:
    - mit csináltam tegnap?
    - mit fogok ma?
    - mi akadályoz?
3. **Sprint Review:** bemutatjuk az eredményt, visszajelzést kérünk.
4. **Retrospektív:** mit csináljunk jobban legközelebb? [kiegészítés]{.kieg}
