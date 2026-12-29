## Adatbázis, adatbázisrendszerek, adatbázis kezelő rendszer (Dragon Ball Movement Speed)(DBMS) fogalma és jellemzői

### Adatbázis, DBMS, adatbázisrendszer {j="fogalmak"}
- **Adat:** ismert tény, amely rögzíthető és jelentése van.
- **Kisvilág:** a valóság azon szelete, amelyről az adatokat tároljuk (pl. egy egyetem).
- **Adatbázis:** logikailag összefüggő, jelentéssel bíró adatok összessége.
- **Adatbázis-kezelő rendszer (DBMS):** a **szoftver**, amellyel adatbázist létrehozunk, karbantartunk és lekérdezünk (pl. Oracle, MySQL).
- **Adatbázisrendszer:** a DBMS és az adatok **együtt**.
- **Adatmodell:** fogalmak, amelyekkel leírjuk az adatok szerkezetét, műveleteit és megszorításait. Szintjei:
    - **koncepcionális** (ahogy a felhasználó gondolkodik)
    - **implementációs** (pl. relációs)
    - **fizikai** (hogyan tároljuk)

### A DBMS jellemzői {j="dbms-jellemzői"}
**Feladatai:**

- az adatbázis definiálása és feltöltése
- lekérdezés és módosítás
- a konzisztencia fenntartása
- többfelhasználós hozzáférés kezelése

**Háromséma-architektúra:** ugyanazt az adatbázist három szinten írjuk le.

- **Belső séma:** hogyan tároljuk fizikailag.
- **Koncepcionális séma:** a teljes adatbázis szerkezete és megszorításai.
- **Külső sémák (nézetek):** egy-egy felhasználói csoport csak a neki szükséges részt látja.

**Adatfüggetlenség:** az egyik szint módosítása nem rontja el a felette lévőt.

- **Logikai:** a koncepcionális séma változhat a külső sémák változtatása nélkül.
- **Fizikai:** a belső séma változhat a koncepcionális változtatása nélkül.

**Architektúrák:**

- **centralizált:** minden egy gépen
- **kétrétegű:** kliens–szerver
- **háromrétegű:** kliens, alkalmazásszerver, adatbázisszerver

**Mikor kell DBMS?** Ha

- az adat összetett és változó
- egyszerre többen használják

## Egyed, tulajdonság, kapcsolat fogalma / tulajdonságai {j="egyed-tulajdonság-kapcsolat-fogalma-tulajdonságai"}
- **Egyed:** amit modellezünk, pl. egy hallgató.
- **Tulajdonság (attribútum):** az egyed számunkra fontos jellemzője, pl. a neve.
- **Kapcsolat:** egyedek közti viszony, pl. hallgató *felvesz* kurzust.
- **Típus és előfordulás** (Bachman): a *Hallgató* egyedtípus, *Kiss Anna* egyed-előfordulás. Ugyanígy a tulajdonságnál és a kapcsolatnál.

**Tulajdonságok fajtái:**

- **atomi:** nem bontható tovább, pl. születési hely
- **összetett:** több részből áll, pl. lakcím (irányítószám, város, utca)
- **egyértékű:** egy értéke van, pl. születési év
- **többértékű:** több is lehet, pl. telefonszámok
- **tárolt:** ezt mentjük el, pl. születési dátum
- **származtatott:** a tároltból kiszámolható, pl. életkor
- **NULL érték:** nem értelmezhető vagy nem ismert

**Kapcsolatok jellemzői:**

- **fok:** hány egyedtípus vesz részt (bináris: 2, ternáris: 3)
- **számosság:**
    - **1:1** (ország–főváros)
    - **1:N** (osztály–dolgozó)
    - **M:N** (hallgató–kurzus)
- **szorosság:** kötelező, félig kötelező vagy opcionális a részvétel

## Relációs, objektum-relációs és NoSQL adatbázisok jellemzése

### Relációs adatbázisok {j="relációs-adatbázisok-jellemzése"}
Az adatokat **táblákban (relációkban)** tároljuk.

- Egy **sor (rekord)** egy előfordulás
- Egy **oszlop** egy attribútum
- Matematikailag a reláció a tartományok Descartes-szorzatának részhalmaza: $r(R) \subseteq dom(A_1) \times \dots \times dom(A_n)$.
- A **relációséma** állandó, a reláció a pillanatnyi tartalom.
- **Szuperkulcs:** olyan attribútumhalmaz, amely egyértelműen azonosít minden sort.
- **Kulcs:** ebből a minimális, amelyből már semmi sem hagyható el.
- **Külső kulcs:** egy másik tábla kulcsára hivatkozik; így kapcsoljuk össze a táblákat.

**Megszorítások:**

- **tartomány:** az érték a megadott típusból, tartományból legyen
- **kulcs:** nincs két sor azonos kulccsal
- **NOT NULL:** kötelező kitölteni
- **egyedintegritás:** az elsődleges kulcs nem lehet NULL
- **hivatkozási integritás:** a külső kulcs létező sorra mutasson (vagy NULL legyen)
- **üzleti szabályok:** pl. a beosztott fizetése nem lehet nagyobb a főnökénél

### Objektum-relációs adatbázisok {j="objektum-relációs-objektum-orientált-adatbázisrendszerek"}
A relációs modell **objektumorientált** elemekkel bővítve, összetett adatokhoz. Az SQL-szabvány része (Oracle, MS SQL Server).

- **Objektum** = állapot + viselkedés, saját azonosítóval (**OID**).
- Perzisztens, azaz a program leállása után is megmarad.
- **Felhasználói típus (UDT):** `CREATE TYPE cim AS (...)`, saját műveletekkel, egységbezárással.
- **Kollekciók:** ARRAY, MULTISET, LIST, SET.
- **Öröklődés** az `UNDER` kulcsszóval.

### NoSQL adatbázisok {j="nosql-adatbázisok-jellemzői"}
Nagy mennyiségű, gyorsan változó adathoz, **sok gépre elosztva**. Rugalmas a séma, jól skálázható.

**CAP-tétel:** egy elosztott rendszer a három közül egyszerre **legfeljebb kettőt** garantálhat:

- **Konzisztencia:** minden csomópont ugyanazt látja.
- **Rendelkezésre állás:** minden kérésre jön válasz.
- **Partíciótűrés:** hálózati hiba esetén is működik.

A NoSQL gyakran a konzisztenciából enged: rövid ideig régi adatot is láthatunk (**gyenge / esetleges konzisztencia**).

**Típusai:**

- **Kulcs–érték:** mint egy óriási hash tábla; egyszerű, gyors.
- **Oszlopcsalád:** a sorokhoz összetartozó oszlopcsoportok tartoznak, időbélyeggel.
- **Dokumentum:** JSON- vagy XML-dokumentumok (pl. MongoDB).
- **Gráf:** csomópontok és élek; kapcsolatokhoz kiváló, de nehezen skálázható.

**Modellezés:** a relációs az **adatok** szerkezetéből indul ki, a NoSQL a **lekérdezésekből** („milyen kérdéseim vannak?”). Ezért gyakori a többszörözés és a denormalizáció.

## Funkcionális függés fogalma {j="funkcionális-függés"}
$X \to Y$ („$X$ meghatározza $Y$-t”): ha két sor $X$-ben megegyezik, akkor $Y$-ban is **kötelezően** megegyezik. Példa: személyi szám → név. Fordítva nem igaz, mert lehet két azonos nevű ember.

**Következtetési szabályok:**

- **Reflexivitás:** ha $Y \subseteq X$, akkor $X \to Y$
- **Augmentivitás (bővítés):** $X \to Y$-ból $XZ \to YZ$
- **Tranzitivitás:** $X \to Y$ és $Y \to Z$, akkor $X \to Z$

Ez a három (Armstrong-axiómák) **helyes és teljes**: minden más levezethető belőlük, például:

- **Dekompozíció:** $X \to YZ$-ből $X \to Y$
- **Additivitás:** $X \to Y$ és $X \to Z$, akkor $X \to YZ$
- **Pszeudotranzitivitás:** $X \to Y$ és $WY \to Z$, akkor $WX \to Z$

Mire jó? Kulcsok megkeresésére és a redundancia csökkentésére (normalizálás).

## Koncepcionális adatbázis-tervezés, ER modell leképezése relációs modellre

### Koncepcionális tervezés, ER-modell {j="koncepcionális-adatbázis-tervezés"}
**A tervezés lépései:**

1. kisvilág és igények felmérése
2. **koncepcionális modell** (ER-diagram)
3. **logikai séma** (táblák)
4. **fizikai séma**

Az **ER-diagram** jelei:

- téglalap = egyedtípus
- rombusz = kapcsolat
- ellipszis = attribútum
- aláhúzott = kulcs
- dupla ellipszis = többértékű
- szaggatott ellipszis = származtatott

**Gyenge egyedtípus** (dupla téglalap): nincs saját kulcsa, csak **részleges kulcsa**; egy másik egyeddel együtt azonosítható. Pl. egy épület szobája: a „12-es szoba” csak az épülettel együtt egyértelmű.

### ER-modell leképezése relációsra {j="er-modell-leképezése"}
1. **Erős egyedtípus:** saját tábla, a kulcsa lesz az elsődleges kulcs.
2. **Gyenge egyedtípus:** saját tábla; kulcsa a tulajdonos kulcsa + a részleges kulcs.
3. **1:1 kapcsolat:** külső kulcs az egyik oldalon (vagy összevonás, vagy kapcsolótábla).
4. **1:N kapcsolat:** külső kulcs az **N oldalon**. (A dolgozónál tároljuk az osztályát.)
5. **M:N kapcsolat:** **külön kapcsolótábla** a két kulccsal. (*Felvétel*: hallgató, kurzus.)
6. **Többértékű attribútum:** külön tábla.
7. **N-ed fokú kapcsolat:** külön tábla minden résztvevő kulcsával.

## SQL elemei: DDL, DML, DCL, egyszerű lekérdezés, táblák összekapcsolása

### SQL: DDL, DML, DCL {j="ddl-dml-dcl"}
- **DDL (Data Definition):** a szerkezet: `CREATE`, `ALTER`, `DROP`.
- **DML (Data Manipulation):** az adatok: `SELECT`, `INSERT`, `UPDATE`, `DELETE`.
- **DCL (Data Control):** a jogosultságok:
    - `GRANT`: ad
    - `REVOKE`: visszavon

### Egyszerű lekérdezés {j="egyszerű-lekérdezések"}
- `SELECT`: melyik oszlopok
- `FROM`: melyik tábla
- `WHERE`: milyen feltétellel

```
SELECT Vnev, Knev FROM DOLGOZO
WHERE Osz = 4 AND Fizetes > 325000;
```

### Táblák összekapcsolása {j="több-összekapcsolás"}
A közös értékek (általában külső kulcs) alapján illesztjük össze a sorokat:

- `R NATURAL JOIN S`: az azonos nevű oszlopok szerint, automatikusan
- `R INNER JOIN S USING (ID)`: a megadott közös oszlop szerint
- `R INNER JOIN S ON R.a = S.b`: tetszőleges feltétellel
- `FROM R, S WHERE R.a = S.b`: ugyanez régi írásmóddal
- **Külső összekapcsolás** (`LEFT / RIGHT / FULL OUTER JOIN`): a pár nélküli sorok is megmaradnak, NULL-lal kiegészítve. [kiegészítés]{.kieg}
