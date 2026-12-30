## Az objektumorientált paradigma alapfogalmai {j="programozási-paradigma"}
**Programozási paradigma:** a programok felépítésének szemlélete és eszközkészlete. Az **objektumorientált** szemléletben a program **egymással kommunikáló objektumokból** áll, ahogy a valóságban is dolgok hatnak egymásra.

Négy alappillére:

- **Egységbezárás:** az adat és a hozzá tartozó műveletek együtt, a belső részletek elrejtve.
- **Öröklődés:** új osztály meglévőből.
- **Polimorfizmus:** ugyanaz a hívás, eltérő viselkedés.
- **Absztrakció:** csak a lényeges tulajdonságokat modellezzük.

## Osztály, objektum, példányosítás {j="osztály"}
- **Osztály:** összetett, saját típus, **tervrajz**. Részei:
    - **adattagok:** mit tud magáról
    - **metódusok:** mit tud csinálni
- **Objektum (példány):** a tervrajz alapján készült konkrét dolog. Van:
    - **állapota:** adattagjai értéke
    - **viselkedése:** metódusai
    - önálló **azonossága**
- **Példányosítás:** objektum létrehozása az osztályból, általában **konstruktorral**, amely beállítja a kezdőállapotot.

```
class Kutya {
  private String nev;
  public Kutya(String nev) { this.nev = nev; }
  public void ugat() { System.out.println(nev + ": vau"); }
}
Kutya k = new Kutya("Bodri");
```

A `Kutya` az osztály, a `k` által hivatkozott Bodri az objektum.

## Öröklődés, osztályhierarchia {j="öröklődés-osztályhierarchia"}
Meglévő osztályból származtatunk újat. A **leszármazott** megkapja az **ős** adattagjait és metódusait, és kiegészítheti vagy **felüldefiniálhatja** őket. Példa: `class Kutya extends Allat`.

- **„Az egy” (is-a) kapcsolat:** a kutya *az egy* állat.
- **Osztályhierarchia:** az egymásból származó osztályok fája.
    - **Közvetlen ős:** eggyel feljebb.
    - **Ős:** bárhol feljebb.
    - **Leszármazott:** lejjebb.
- A konstruktor és a destruktor **nem öröklődik**, de az ősé meghívható (`super(...)`).
- Előnye az újrafelhasználás.
- **Lezárt** (`final`):
    - lezárt osztályból nem lehet származtatni
    - lezárt metódust nem lehet felülírni
- **Egyszeres** öröklődés: egy közvetlen ős (Java).
- **Többszörös:** több is lehet (C++).

## Polimorfizmus, metódustúlterhelés

### Polimorfizmus {j="polimorfizmus-többalakúság"}
„**Többalakúság**”: egy objektum több típusként is kezelhető. Egy `Kutya` objektum használható `Allat`-ként is: `Allat a = new Kutya("Bodri");`

- **Metódusfelüldefiniálás (overriding):** a leszármazott **ugyanolyan szignatúrájú** metódust ír, mint az ősé. Az `a.hang()` hívásnál az objektum **valódi típusa** számít, tehát ugat.
- Ez **futásidőben** dől el: **dinamikus (késői) kötés**. [kiegészítés]{.kieg}
- Haszna: az `Allat`-okkal dolgozó kód változtatás nélkül működik egy új `Macska` osztállyal is.

### Metódustúlterhelés {j="metódus-túlterhelés"}
**Overloading:** egy osztályban több metódusnak **azonos a neve, de eltérő a szignatúrája** (paramétereinek száma vagy típusa). Pl. `osszead(int, int)` és `osszead(double, double)`.

- A megadott paraméterek alapján választódik ki a megfelelő.
- Ez **fordítási időben** dől el: **statikus (korai) kötés**. (A jegyzet „futásidőt” ír mellé, de a statikus kötés fordítási idejű.)
- **Ne keverd:**
    - *túlterhelés* = azonos név, más paraméterek
    - *felüldefiniálás* = azonos név, azonos paraméterek, a leszármazottban

## A bezárási eszközrendszer {j="egységbezárás"}
Az adatokat és a rajtuk dolgozó műveleteket egybe zárjuk, és a **belső állapotot elrejtjük**. Kívülről csak a nyilvános metódusokon át érhető el, így az objektum védheti a saját érvényességét.

**Láthatósági szintek:**

- **private:** csak az osztályon belül
- **protected:** az osztály és a leszármazottai (Javában a csomag is)
- **public:** bárhonnan

**Getter / setter:** metódusok az adat olvasására és ellenőrzött módosítására. A `setKor(int k)` például visszautasíthatja a negatív kort. Előny az is, hogy a belső megvalósítás a használók zavarása nélkül cserélhető.

## Absztrakt osztályok és interfészek {j="absztrakt-osztály"}
**Absztrakt osztály:** van benne absztrakt metódus, amelyet csak **deklaráltunk, de nem írtunk meg**.

- **Nem példányosítható**, arra való, hogy származtassanak belőle.
- A leszármazottnak meg kell valósítania az absztrakt metódusokat, különben ő is absztrakt.
- Lehetnek adattagjai és kész metódusai is: a közös részt egyszer írjuk meg.

**Interfész:** csak műveletek deklarációja, egy **szerződés**: aki implementálja, köteles megvalósítani őket.

- Azt írja le, **mit tud** az objektum, nem azt, hogy mi ő. Pl. `Rendezheto`, `Mentheto`.
- Egy osztály **több interfészt** is implementálhat, így pótolható a többszörös öröklődés.

**Mikor melyik?**

- Absztrakt osztály: közeli rokonok, közös kóddal.
- Interfész: egymástól különböző osztályok, közös képességgel.

## Típustagok {j="objektum-példány"}
[Kiegészítés, a jegyzetben nincs kidolgozva.]{.kieg} Az osztály tagjai kétfélék:

- **Példánytag:** minden objektumnak saját van belőle. Pl. a kutya neve.
- **Típustag (osztályszintű, statikus tag):** magához az **osztályhoz (típushoz)** tartozik, egyetlen példány van belőle, és minden objektum ezen osztozik. Javában és C#-ban a `static` kulcsszó jelöli.

Tudnivalók:

- **Objektum nélkül is elérhető**, az osztály nevével: `Math.PI`, `Math.sqrt(2)`.
- **Statikus adattag:** közös adat, pl. számláló, hány objektum készült eddig; konstansok.
- **Statikus metódus:** nem kapcsolódik konkrét objektumhoz, ezért **nincs `this`**, és közvetlenül csak statikus tagokat ér el.

```
class Kutya {
  static int darab = 0;       // típustag, közös
  String nev;                 // példánytag, mindenkinek saját
  Kutya(String n) { nev = n; darab++; }
}
```
