## Verziókezelés, verziókezelő rendszerek {j="verziókezelés-verziókezelő-rendszerek"}
Egy adathalmaz (jellemzően forráskód) **változatainak nyilvántartása**. Azért kell, mert többen, párhuzamosan dolgoznak rajta.

A **verziókezelő rendszer** (pl. Git, SVN) segítségével

- minden korábbi változat visszakereshető
- két változat összehasonlítható
- látszik, ki mikor mit módosított

Alapfogalmak:

- **Repository:** a tároló az összes változattal.
- **Commit:** egy elmentett változtatás.
- **Branch:** külön fejlesztési ág, hogy ne zavarjuk egymást.
- **Merge:** ágak összefésülése.
- **Konfliktus:** ketten ugyanazt a részt módosították, kézzel kell dönteni.
- **Központosított** (SVN): egy szerveren van a történet. [kiegészítés]{.kieg}
- **Elosztott** (Git): mindenkinél teljes másolat van. [kiegészítés]{.kieg}

## Szoftvertesztelési alapfogalmak, tesztszintek, teszttípusok, teszttervezés

### Tesztelési alapfogalmak {j="szoftvertesztelési-alapfogalmak"}
**Szoftvertesztelés (ISTQB):** a szoftver minőségének megállapítása és a működés közbeni meghibásodás kockázatának csökkentése.

- **Verifikáció:** jól építjük-e? Megfelel-e a **követelményeknek**?
- **Validáció:** a jót építjük-e? Megfelel-e az **ügyfél elvárásainak**?
- **Error → bug → failure:**
    - **error:** az ember **téved**
    - **bug:** ettől **hiba** kerül a kódba
    - **failure:** a hiba futáskor **meghibásodást** okozhat

**A tesztelés 7 alapelve:**

1. A hibák jelenlétét mutatja meg, a hiányukat nem.
2. Nem lehet mindent kitesztelni.
3. A korai tesztelés időt és pénzt spórol.
4. A hibák csoportosulnak.
5. Kártevőirtó-paradoxon: ugyanazok a tesztek egy idő után nem találnak új hibát.
6. A tesztelés környezetfüggő (más kell egy játékhoz, mint egy repülőgéphez).
7. A hibamentesség tévhit: a hibátlan, de használhatatlan szoftver sem jó.

### Tesztszintek {j="szoftvertesztelési-szintek"}
A legkisebb egységtől a kész rendszerig:

- **Egységteszt:** egy osztály vagy metódus önállóan; a fejlesztő írja, általában automatikus.
- **Komponensintegrációs:** a komponensek együttműködése, interfészei; a fejlesztők végzik.
- **Rendszerteszt:** a teljes rendszer viselkedése; független tesztelők, a specifikáció alapján.
- **Rendszerintegrációs:** kapcsolat más rendszerekkel, külső szolgáltatásokkal.
- **Elfogadási:** kész-e a használatra; az ügyfél végzi.
    - **Alfa:** a fejlesztő cégnél
    - **Béta:** a felhasználóknál, saját környezetben

### Teszttípusok {j="teszttípusok"}
- **Funkcionális:** **mit** csinál a rendszer, jól működnek-e a funkciók.
- **Nem funkcionális:** **mennyire jól**:
    - teljesítmény
    - használhatóság
    - biztonság
- **Fehér dobozos:** ismerjük a belső felépítést, a kódot (pl. minden ág lefutott-e).
- **Fekete dobozos:** csak a bemenetet és kimenetet nézzük.
- **Változással kapcsolatos:**
    - **megerősítő** (tényleg kijavult-e a hiba)
    - **regressziós** (nem romlott-e el más)

### Teszttervezés {j="teszteset-istqb"}
A **tesztfolyamat** lépései:

1. tervezés (planning)
2. felügyelet
3. elemzés
4. **teszttervezés (design)**
5. megvalósítás
6. végrehajtás
7. lezárás

A teszttervezés fogalmai:

- **Tesztfeltétel:** amit tesztelni akarunk (pl. a bejelentkezés).
- **Teszteset** részei:
    - **előfeltételek**
    - **bemenetek**
    - **tevékenységek**
    - **elvárt eredmény**
    - **utófeltételek**
- **A teszteset szintje** lehet:
    - **magas szintű:** absztrakt, pl. „hibás jelszó”
    - **alacsony szintű:** konkrét, pl. „alma123”
- A tesztadat előállítása és a végrehajtás automatizálható.
- Az elvárt eredményt meg kell határozni.
- **Technikák:** [kiegészítés]{.kieg}
    - **Ekvivalenciaosztályok** (az egyformán kezelt bemenetekből egyet próbálunk)
    - **Határérték-elemzés** (a határokon és mellettük, pl. 17, 18, 19 év).

## Objektum orientált tervezési alapelvek: GoF, SOLID

### OO tervezési alapelvek, GoF {j="objektum-orientált-tervezési-alapelvek"}
A cél: könnyen módosítható, bővíthető, újrafelhasználható kód.

- **DRY:** ne ismételd magad.
- **KISS:** tartsd egyszerűen.
- **YAGNI:** csak azt írd meg, ami most kell.
- **Laza csatoltság:** a modulok minél kevésbé függjenek egymástól.
- **Demeter-törvény:** „ne beszélj idegenekkel”. Egy metódus csak ezeket használja:
    - a saját objektumát és annak adattagjait
    - a paramétereit
    - az általa létrehozott objektumokat

**GoF (Gang of Four) két alapelve:**

- **Interfészre programozz, ne implementációra.** Így a megvalósítás cserélhető.
- **Objektum-összetétel az öröklődés helyett**, ha lehet.
    - **Öröklődés:** egyszerű, de fordítási időben rögzül, és a leszármazott erősen függ az ős belsejétől.
    - **Összetétel:** az objektum más objektumokra hivatkozik.
        - futásidőben is cserélhető
        - nem sérti a bezárást
        - cserébe több objektum van

### SOLID {j="solid"}
- **S, egyszeres felelősség:** egy osztálynak **egy feladata** legyen, egyetlen oka a változásra. (A számla kiszámítása és kinyomtatása két osztály.)
- **O, nyitva–zárt:** **bővítésre nyitott, módosításra zárt**. Új funkciót új osztállyal adjunk hozzá, ne a régi átírásával.
- **L, Liskov-helyettesítés:** az ős helyére bármikor betehető a leszármazott, és a program továbbra is **helyesen működik**.
- **I, interfész-szétválasztás:** több kicsi, célzott interfész jobb, mint egy **vastag**. Senki ne függjön olyan metódustól, amit nem használ.
- **D, függőségmegfordítás:** a magas szintű modul ne az alacsony szintűtől függjön, hanem **mindkettő absztrakciótól**.

## Függőség befecskendezés {j="függőség-befecskendezés"}
Az objektum nem maga hozza létre, amire szüksége van, hanem **kívülről kapja meg**. Az Inversion of Control speciális esete.

```
class Rendeles {
  private Fizetes f;
  Rendeles(Fizetes f) { this.f = f; }  // nem new BankkartyaFizetes()
}
```

- **Fogalmak:**
    - *függőség:* a szolgáltatás
    - *függő / kliens:* aki használja
    - *DI-konténer:* könyvtár, amely összerakja, pl. Spring
- **Módjai:**
    - konstruktorral
    - setterrel
    - interfésszel
- **Előnyei:**
    - laza csatolás
    - könnyű csere és karbantartás
    - **tesztelhetőség** (tesztben ál-objektumot adunk be)

## Architektúrális minták {j="architektúrális-minták"}
Az **egész rendszer** alapszerkezetét írják le: milyen részekből áll, melyiknek mi a felelőssége.

**MVC:** a logika és a megjelenítés szétválasztása, hogy a felület a logika módosítása nélkül cserélhető legyen.

- **Model:** adatok és üzleti logika; nem tud a megjelenítésről.
- **View:** megjeleníti a modellt.
- **Controller:** fogadja a felhasználó bemenetét, és ez alapján utasítja a modellt.

Más példák: [kiegészítés]{.kieg}

- rétegelt architektúra
- kliens–szerver
- mikroszolgáltatások

## Tervezési minták {j="tervezési-minták-1"}
Gyakori tervezési problémák bevált megoldásai, osztályok és objektumok szintjén. **Kisebb léptékűek**, mint az architekturális minták. A GoF három csoportja (a példák kiegészítések):

- **Létrehozási:** hogyan keletkeznek az objektumok.
    - *Singleton* (egyetlen példány)
    - *Gyártó metódus*
    - *Építő*
- **Szerkezeti:** hogyan állnak össze nagyobb egésszé.
    - *Illesztő* (Adapter)
    - *Díszítő* (Decorator)
    - *Helyettes* (Proxy)
- **Viselkedési:** hogyan működnek együtt.
    - *Megfigyelő* (Observer: értesít a változásról)
    - *Stratégia* (cserélhető algoritmus)
    - *Sablonfüggvény*

## Szabad és nem szabad szoftverek {j="szabad-és-nem-szabad-szoftverek-licenszek-chatgpt"}
**Szabad szoftver:** itt a szabadság számít, nem az ár. Pl. Linux, LibreOffice, GIMP. Négy szabadság:

- bármilyen célra **futtatható**
- a forráskódja **tanulmányozható és módosítható**
- **terjeszthető**
- a **módosított változat is közzétehető**

**Nem szabad (tulajdonosi) szoftver**, pl. Microsoft Office, Photoshop:

- általában zárt forráskód
- korlátozott használat
- tilos terjeszteni

A **nyílt forráskód** (open source) nagyrészt ugyanazokat a szoftvereket jelenti, mint a szabad szoftver, de a hangsúly a fejlesztési modell gyakorlati előnyein van, nem az etikai elveken. [kiegészítés]{.kieg}

## Szoftverlicenszek, szabad és nyílt licenszek {j="licenszek"}
A **szoftverlicenc** jogi feltételrendszer: mire és hogyan használható a program.

**Szabad és nyílt licencek**, két fajtájuk van: [kiegészítés]{.kieg}

- **Copyleft** (GPL): a módosított, továbbadott változatnak is ugyanilyen licencűnek kell lennie.
- **Megengedő** (MIT, Apache): zárt termékben is felhasználható, a szerző feltüntetésével.

**Nem szabad szoftvernél** a feltételeket az **EULA** (végfelhasználói szerződés) rögzíti.

**SaaS:** előfizetéses szolgáltatás, a program a szolgáltatónál fut, mi csak használjuk.
