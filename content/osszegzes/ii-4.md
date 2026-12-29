## Operációs rendszerek fogalma, felépítése, osztályozások

### Az operációs rendszer fogalma {j="operációs-rendszerek-fogalma"}
Szoftver, amely **közvetít a felhasználó (és a programjai) és a hardver között**. Két szemszögből:

- **A programoknak absztrakciót ad:** nem kell tudniuk, hogyan működik a lemez, elég annyi, hogy „nyisd meg a fájlt”.
- **Erőforráskezelő:** elosztja a processzort, a memóriát és az eszközöket a programok között.

**Feladatai:**

- folyamatkezelés
- memóriakezelés
- tárhelykezelés
- I/O-kezelés
- fájlkezelés
- biztonság

### Felépítése {j="operációs-rendszer-felépítése"}
Rétegek, belülről kifelé:

- **Kernel (mag):** közvetlenül a hardverrel beszél, ütemez, memóriát és I/O-t kezel. Induláskor a bootstrap program tölti be, és végig fut.
- **Eszközillesztők (driverek):** egy-egy hardver kezelését ismerő modulok.
- **Felhasználói felület:** parancssor vagy grafikus felület, itt futnak az alkalmazások.

A programok **rendszerhívásokkal** kérnek szolgáltatást a kerneltől.

**Szerkezeti típusok:**

- **Egyszerű** (MS-DOS): nincs elkülönítés, minden közvetlenül eléri a hardvert, egyszerre egy folyamat.
- **Monolitikus** (UNIX, Linux): az egész kernel egy nagy program; gyors, de egy hiba mindent vihet.
- **Rétegezett:** minden réteg csak az alatta lévővel beszél; átlátható.
- **Mikrokernel:** a magban csak a legszükségesebb marad, a többi külön szolgáltatásként fut; könnyen bővíthető, stabilabb, de lassabb.
- **Moduláris:** a kernelhez igény szerint tölthetők be modulok (mai Linux).
- **Hibrid:** ezek keveréke (Windows, macOS; a jegyzet a macOS-t a mikrokernelhez sorolja).

### Osztályozás {j="operációs-rendszerek-osztályozása"}
- **Felhasználók száma:** egy- (DOS) / többfelhasználós (Linux, Windows)
- **Hardver mérete:** mikrogépes, kisgépes, nagygépes (mainframe)
- **Processzorkezelés:** egyfeladatos (DOS) / többfeladatos (UNIX)
- **Cél:** általános / speciális (pl. valós idejű, beágyazott)
- **Felépítés:** monolitikus, rétegezett, mikrokernel, moduláris, hibrid
- **Felület:** szöveges / grafikus
- **Jogállás:** nyílt (Linux) / zárt forráskódú (Windows)

## Fájlok, fájlrendszerek {j="fájlok"}
**Fájl:** névvel ellátott, összetartozó adat a háttértáron; az OS szemében folytonos logikai címtér.

- **Attribútumai:**
    - név, azonosító, típus
    - hely, méret
    - jogosultságok, időpontok
- **Műveletek:**
    - létrehozás, törlés
    - megnyitás, bezárás
    - olvasás, írás
    - pozicionálás (seek)
    - csonkolás (truncate)
- **Típusok:**
    - futtatható (exe)
    - forráskód (c, java)
    - szkript (sh, bat)
    - könyvtár (dll, so)
    - tömörített (zip)
    - multimédia

**Fájlrendszer:** a háttértár csak számozott, fix méretű **blokkokat (szektorokat)** ismer. A fájlrendszer ezekből szervez **fájlokat és könyvtárakat**, és nyilvántartja, melyik blokk melyik fájlé, és melyik szabad. Példák:

- FAT32
- NTFS (Windows)
- ext4 (Linux)

## Speciális fájlok UNIX alatt {j="speciális-fájlok-unix-alatt"}
UNIX-ban „**minden fájl**”: az eszközök és kommunikációs csatornák is fájlként látszanak.

- **Link:** hivatkozás másik fájlra.
    - **Hard link:** újabb név **ugyanarra** a tartalomra, csak fájlrendszeren belül. Az eredeti név törlése után is működik.
    - **Soft (szimbolikus) link:** az **útvonalra** mutat, bárhova. Ha a célt töröljük, elromlik.
- **Nevesített csővezeték (FIFO):** két folyamat kommunikál rajta: az egyik beleír, a másik olvassa.
- **Socket:** hasonló, kliens–szerver kommunikációra, hálózaton is.
- **Eszközfájl:** egy hardvert képvisel, a `/dev` alatt (pl. `/dev/sda`).
- `/dev/null`: mindent elnyel.
- `/dev/random`: véletlen bájtokat ad.

## Átirányítás, csővezeték(behugyozok), folyamatkezelés

### Átirányítás {j="átirányítás"}
Minden folyamat három csatornát kap:

- **stdin** (0): bemenet, alapból a billentyűzet
- **stdout** (1): kimenet, a képernyő
- **stderr** (2): hibaüzenetek, a képernyő

Ezek átirányíthatók:

- `< fájl`: a bemenet fájlból jön
- `> fájl`: a kimenet fájlba megy, **felülírja**
- `>> fájl`: a kimenet a fájl **végére** kerül
- `2> fájl`: csak a hibaüzenetek mennek fájlba
- `&> fájl`: a kimenet és a hiba együtt
- `2>&1`: a stderr oda megy, ahova a stdout

### Csővezeték ( | ) {j="csővezeték-névtelen"}
Az egyik parancs kimenete a következő bemenete. Pl. `ls | sort | more`: listáz, rendez, oldalanként mutat.

### Folyamatkezelés {j="folyamatkezelés"}
**Folyamat:** végrehajtás alatt álló program. A program a lemezen **passzív**, a folyamat **aktív**; egy programból több folyamat is futhat.

- **Részei:**
    - programkód
    - utasításszámláló
    - adatszegmens
    - **stack** (függvényhívások, lokális változók)
    - **heap** (dinamikus memória)
- **PCB (Process Control Block):** itt tárolja róla az OS az adatokat:
    - PID
    - állapot
    - regiszterek
    - memória
- **Állapotok:**
    - **létrejövő:** most indul
    - **futásra kész:** a CPU-ra vár
    - **futó:** épp végrehajtódik
    - **várakozó:** pl. I/O-ra vár, utána újra futásra kész
    - **terminált:** befejeződött
- **Hierarchia:** minden folyamatnak egy szülője van; a gyökér az **init** (PID 1).
- **Árva:** a szülője előbb ért véget, az init örökbe fogadja.
- **Zombi:** már befejeződött, de a szülője még nem olvasta ki a kilépési állapotát, ezért a bejegyzése megmaradt.
- Futhat **előtérben** vagy **háttérben** (`parancs &`).

## Jelzések, szignálok, ütemezett végrehajtás

### Jelzések, szignálok {j="jelzések-szignálok"}
A **szignál** rövid üzenet egy folyamatnak, hogy történt valami. A folyamat háromféleképp reagálhat:

- kezeli
- figyelmen kívül hagyja
- az alapértelmezett művelet hajtódik végre

Küldés és a fontosabb szignálok:

- `kill -szignál PID`: **bármilyen** szignált küld, nem csak leállítót.
- **SIGTERM (15):** kérés a leállásra, ez a `kill` alapértelmezése.
- **SIGKILL (9):** azonnali leállítás, nem hárítható el.
- **SIGINT:** Ctrl+C, megszakítás.
- **SIGTSTP:** Ctrl+Z, felfüggesztés (`fg` / `bg` folytatja).

### Ütemezett végrehajtás {j="ütemezett-végrehajtás"}
Több folyamat verseng a CPU-ért. Amíg az egyik I/O-ra vár, a másik futhat, így a CPU nem áll üresen (**multiprogramozás**).

- **Ütemező:** dönt, ki következik.
- **Dispatcher:** végrehajtja a **kontextusváltást**.
- **Preemptív:** a futó folyamattól elvehető a CPU (minden modern rendszer).
- **Nem preemptív:** addig fut, amíg le nem mond róla.
- **Legyen nagy:**
    - a CPU-kihasználtság
    - az átbocsátás (kész feladat / idő)
- **Legyen kicsi:**
    - a körülfordulási idő (indulástól a végéig)
    - a várakozási idő
    - a válaszidő

**Algoritmusok:**

- **FCFS:** érkezési sorrendben. Egyszerű, de egy hosszú feladat mindenkit feltart (**konvojhatás**).
- **SJF:** a legrövidebb előre. Minimális átlagos várakozás, de a hosszt csak becsülni lehet.
- **Prioritásos:** a legfontosabb előre. Veszélye az **éhezés**; megoldás az **öregítés** (aging): a várakozással nő a prioritás.
- **Round Robin:** mindenki kap egy időszeletet (kb. 10–100 ms), aztán a sor végére áll.
    - Túl nagy szelet: olyan, mint az FCFS
    - Túl kicsi: sok a kontextusváltás
- **Többszintű sorok:** külön sorok más-más szabállyal; a visszacsatolásos változatban a folyamat át is kerülhet.
- **Több processzor:**
    - **affinitás** (maradjon lehetőleg ugyanazon a CPU-n)
    - **terheléselosztás**

**Időzített futtatás UNIX-ban:** [kiegészítés]{.kieg}

- `at`: egyszer, adott időpontban.
- `cron`: ismétlődően, a `crontab`-ban megadva; pl. `0 3 * * * mentes.sh` minden nap 3:00-kor fut.
