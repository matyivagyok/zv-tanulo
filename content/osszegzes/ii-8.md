## Számítógép hálózatok osztályozási szempontjai

### Alapfogalmak {j="hálózati-alapfogalmak"}
**Számítógép-hálózat:** önálló gépek összekapcsolt rendszere.

- **Célja:**
    - kommunikáció
    - erőforrások megosztása
    - takarékosság
    - bővíthetőség
- **Csomópont:** saját hálózati címmel rendelkező eszköz. Két fajtája:
    - **végpont** (laptop, szerver)
    - **köztes** (switch, router)
- **Kapcsolási módok:**
    - **vonalkapcsolt:** végig lefoglalt vonal (régi telefon)
    - **üzenetkapcsolt:** az egész üzenet egyben halad csomópontról csomópontra
    - **csomagkapcsolt:** az üzenet kis csomagokban, akár külön úton (internet)

### Osztályozási szempontok {j="hálózatok-osztályozási-szempontjai"}
**Lefedett terület szerint** (növekvő sorrend):

- **BAN:** az emberi testen (okosóra).
- **PAN:** személyes, pár méter (Bluetooth).
- **SOHO:** otthoni, kisirodai.
- **LAN:** helyi, egy épület vagy intézmény; gyors, saját kezelésű.
- **MAN:** városi; több LAN összekapcsolása, gyakran bérelt vonalon.
- **WAN:** országok, kontinensek; a legnagyobb az internet.

**Más szempontok:**

- **átviteli sebesség:**
    - klasszikus: kbps–Mbps
    - nagysebességű: Gbps–Tbps
- **tulajdonjog:** magán / nyilvános
- **mobilitás:** rögzített / mobil

## Hálózati rétegmodellek {j="hálózati-rétegmodellek"}
A hálózati kommunikáció bonyolult, ezért **rétegekre** bontjuk. Minden réteg egy feladatot old meg saját **protokollal**, és az alatta lévő szolgáltatásaira épít. Így egy réteg a többi módosítása nélkül cserélhető.

- **Enkapszuláció:** küldéskor lefelé haladva minden réteg hozzáteszi a saját **fejlécét** (mint a levél a borítékban).
- **Dekapszuláció:** fogadáskor felfelé haladva mindegyik leveszi a magáét.

**OSI-modell, 7 réteg:**

| # | Réteg | Feladata | Adategység, példa |
|---|---|---|---|
| 7 | Alkalmazási | szolgáltatás a programoknak | HTTP, DNS |
| 6 | Megjelenítési | adatformátum, kódolás, titkosítás | |
| 5 | Viszony | párbeszéd felépítése, lezárása | |
| 4 | Szállítási | végponttól végpontig, hibakezelés | szegmens; TCP, UDP |
| 3 | Hálózati | címzés, útvonalválasztás | csomag; IP, router |
| 2 | Adatkapcsolati | átvitel két szomszéd között, MAC-cím | keret; switch |
| 1 | Fizikai | bitek továbbítása | bit; kábel |

**TCP/IP-modell, 4 réteg:** ez van a gyakorlatban (zárójelben az OSI-rétegek).

- **Alkalmazási** (5–7)
- **Szállítási** (4)
- **Hálózati** (3)
- **Gép a hálózathoz** (1–2)

A tanuláshoz gyakran 5 rétegű **hibrid** modellt használnak, amelyben a két alsó réteg külön van.

## IP technológia címzési rendszere és vezérelve

### IP: a protokoll és a csomag {j="ip-technológia"}
Az **IP** a hálózati réteg protokollja: csomagokat juttat el a forrástól a célig, hálózatokon át.

- **Összeköttetés-mentes:** előzetes kapcsolat nélkül küld, minden csomag (**datagram**) önálló.
- **Nem megbízható („best effort”):** a csomag elveszhet, sorrendet cserélhet; ezt a felsőbb réteg (TCP) javítja.
- **Fejléc** (20–60 bájt) fontosabb mezői:
    - verzió
    - teljes hossz
    - **TTL**
    - a szállítási protokoll azonosítója
    - ellenőrző összeg
    - **forrás- és cél-IP**
- **TTL:** minden router eggyel csökkenti, 0-nál eldobja, hogy ne keringjen örökké.
- **Darabolás:** ha a csomag nagyobb, mint amit a következő szakasz elbír, a router feldarabolja; a cél rakja össze.

### IP-címzés {j="ip-címzés"}
Az **IP-cím** egy hálózati **interfészt** azonosít. Az IPv4-cím 32 bites, pl. `192.168.1.10`.

- **Két része:**
    - **hálózat** (melyik utca)
    - **hoszt** (melyik ház)
- **Hálózati maszk:** megmondja, hol a határ. `/24` = `255.255.255.0`: az első 24 bit a hálózat.
- **Osztályok:**
    - **A** (`/8`, kezdő bit 0)
    - **B** (`/16`, kezdő bitek 10)
    - **C** (`/24`, kezdő bitek 110)
- Ma helyette osztály nélküli címzés (**CIDR**, tetszőleges `/n`) van.
- **Példa:** `192.168.1.10/24`:
    - a hálózat `192.168.1.0`
    - a broadcast `192.168.1.255`
    - kiosztható $2^8 - 2 = 254$ cím
- A címeket az **IANA** osztja ki.
- **IPv6:** 128 bites cím, mert az IPv4-címek elfogytak. [kiegészítés]{.kieg}

### Az IP vezérlése: ICMP {j="ip-vezérlő-mechanizmusok-icmp"}
Az IP maga nem jelzi a hibákat, erre való az **ICMP**: hiba- és vezérlőüzeneteket küld, de a hibát nem javítja ki. IP-csomagban utazik, mégis a hálózati réteghez soroljuk.

- **Felépítése:**
    - típus
    - kód (a típus pontosítása)
    - ellenőrző összeg
    - típusfüggő adat
- **Példák:**
    - *destination unreachable* (a cél nem elérhető)
    - *redirect* (van jobb út)
    - *time exceeded* (lejárt a TTL)
    - *echo request / reply* (ezt használja a **ping**)

## Forgalomirányítás elve és az útválasztási kategóriák jellemzése

### A forgalomirányítás elve {j="forgalomirányítás"}
**Routing:** annak eldöntése, merre menjen tovább a csomag. Minden router csak a **következő ugrást** (next hop) határozza meg.

**Routing tábla** oszlopai:

- célhálózat
- maszk
- kimenő interfész
- következő csomópont
- **metrika** (az út költsége)

Ha több sor is illik, a **leghosszabb egyező előtag** (a legpontosabb) nyer. Ha egyik sem, az **alapértelmezett útvonal**.

**Kategóriák:**

- **Minimális:** elszigetelt hálózat, nincs router.
- **Statikus:** a rendszergazda kézzel tölti ki; egyszerű, de nem alkalmazkodik.
- **Dinamikus:** a routerek protokollal tartják frissen.
    - **Belső:** egy autonóm rendszeren (egy szervezet hálózatán) belül: RIP, EIGRP, OSPF, IS-IS.
    - **Külső:** autonóm rendszerek között: **BGP**, útvonalvektor alapú; ez köti össze az internetet.

### Távolságvektor és link-állapot {j="távolságvektor-alapú-forgalomirányítás"}
**Távolságvektor alapú (RIP, EIGRP):** a router csak a **szomszédaitól** hallja, milyen messze vannak a célok. Algoritmusa a **Bellman–Ford**:

1. Megkapja a szomszédok távolságtábláját.
2. Kiszámolja: távolság a szomszédig + a szomszéd távolsága a célig.
3. Ha ez kisebb, mint az eddigi, frissíti a tábláját.
4. Vár, majd ismétli.

Egyszerű, de lassan követi a változásokat; hibája a **végtelenig számlálás** (két router egymásra mutogat egy megszűnt célnál).

**Link-állapot alapú (OSPF, IS-IS):** minden router ismeri a **teljes térképet**.

1. Felfedezi a szomszédait.
2. Megméri a hozzájuk vezető kapcsolatok költségét.
3. Ezt csomagba teszi, és **elárasztással** mindenkinek elküldi.
4. Mindenki **Dijkstra-algoritmussal** számolja a legrövidebb utakat.

Gyorsan reagál, nagy hálózatra jó, de több memória és számítás kell hozzá.

## TCP és UDP mechanizmusok

### A szállítási réteg {j="transzport-protokollok-ip-felett"}
Az IP a **gépig** viszi az adatot, a szállítási réteg a gépen belül a megfelelő **programig**.

- **Portszám:** a programot azonosítja (HTTP: 80, HTTPS: 443).
- **Socket:** IP-cím + port.

Feladatai:

- címzés portokkal
- kapcsolat kezelése
- adatfolyam szabályozása
- multiplexelés (sok program egy hálózaton)

### UDP {j="udp-user-datagram-protocol"}
**Összeköttetés nélküli, nem megbízható, de gyors.** Csak elküldi az adatot.

- **Nincs benne:**
    - kapcsolatfelépítés
    - nyugta
    - sorrend
    - újraküldés
- **Fejléc 8 bájt:**
    - forrásport
    - célport
    - hossz
    - ellenőrző összeg
- **Mikor jó?** Pl. **DNS, DHCP, VoIP, élő videó, játékok**:
    - ha a gyorsaság fontosabb, mint egy-egy elveszett csomag
    - rövid kérdés–válasznál

### TCP {j="tcp-transmission-control-protocol"}
**Összeköttetés-alapú, megbízható:** minden adat hibátlanul és sorrendben érkezik meg. Használja: HTTP, FTP, SMTP, SSH.

**Kapcsolat felépítése, háromutas kézfogás:**

1. Kliens → szerver: **SYN** („beszélhetünk?”, SEQ = 200)
2. Szerver → kliens: **SYN + ACK** („igen”, SEQ = 1450, ACK = 201)
3. Kliens → szerver: **ACK** („rendben”, ACK = 1451)

A nyugta mindig a következő várt sorszám.

**Bontás:** négyutas, mindkét fél FIN-t küld, és a másik nyugtázza.

**Mechanizmusok:**

- **Sorszámozás:** minden bájtnak sorszáma van, így helyreállítható a sorrend.
- **Nyugtázás és újraküldés:** ha nem jön időben ACK, újra elküldi.
- **Áramlásszabályozás:** az **ablakméret** megmondja, mennyit küldhet nyugta nélkül, hogy a vevőt ne árassza el.
- **Torlódáskezelés:** ha a hálózat túlterhelt, lassít.

**Fejléc 20–60 bájt:**

- portok
- SEQ, ACK
- jelzőbitek (SYN, ACK, FIN, RST, PSH, URG)
- ablakméret
- ellenőrző összeg

### TCP és UDP összehasonlítása {j="protokollok-összehasonlítása"}
| | TCP | UDP |
|---|---|---|
| Kapcsolat | összeköttetés-alapú | összeköttetés-mentes |
| Megbízható | igen, nyugtáz | nem |
| Sorrendtartás | igen | nem |
| Áramlásszabályozás | igen | nem |
| Fejléc | 20–60 bájt | 8 bájt |
| Sebesség | lassabb | gyorsabb |
| Adat | bájtfolyam | különálló üzenetek |
| Példák | HTTP, SSH, FTP | DNS, VoIP, DHCP |

**Ellenőrző összeg:** mindkettő **álfejrésszel** számolja. Ebben van:

- a forrás- és cél-IP
- a protokollazonosító
- a szegmens hossza

Így az is kiderül, ha a szegmens rossz géphez érkezett. Az álfejrészt nem küldik el, csak a számításhoz kell.
