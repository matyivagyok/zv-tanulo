## Fogalom, felépítés {j="operációs-rendszerek-fogalma"}
- Közvetít a felhasználó és a hardver között, absztrakciót ad a hardverről; erőforráskezelő. Feladatai: folyamat-, memória-, tárhely-, I/O-, fájlkezelés, biztonság.
- Rétegek: **kernel** (közvetlenül a hardverrel, mindig fut), eszközillesztők, felhasználói felület.
- Architektúrák: egyszerű (DOS) · monolitikus (UNIX) · rétegezett · mikrokernel (macOS) · moduláris · hibrid (Windows).

## Osztályozás {j="operációs-rendszerek-osztályozása"}
- Felhasználók száma, hardverméret, egy- / többfeladatos, cél, felépítés, felület (szöveges / grafikus), jogállás (nyílt / zárt).

## Fájlok, fájlrendszer {j="fájlok"}
- **Fájl:** folytonos logikai címtér; attribútumok (név, hely, méret, ID, típus, jogosultság), műveletek (létrehozás, írás / olvasás, open / close, seek, csonkolás).
- **Fájlrendszer:** a szektorokat fájlokká, katalógusokká szervezi (FAT32, NTFS).

## UNIX speciális fájlok, átirányítás {j="speciális-fájlok-unix-alatt"}
- Link (hard / soft), nevesített csővezeték, socket, eszközfájl, `/dev/null`, `/dev/random`.
- stdin / stdout / stderr; `>`, `>>`, `2>`, `&>`, `2>&1`. Csővezeték: `dir | sort | more`.

## Folyamatok, szignálok {j="folyamatkezelés"}
- **Folyamat:** futó program (kód, utasításszámláló, adat, stack, heap); hierarchia, gyökér az init (PID 1), árva és zombi folyamat. Állapotok: létrejövő, futó, várakozó, kész, terminált; PCB.
- **Szignálok:** a Linux ezekkel vezérli a folyamatokat; `kill` tetszőleges szignált küld PID alapján.

## Ütemezés {j="ütemezett-végrehajtás"}
- Multiprogramozás; preemptív / nem preemptív; a dispatcher végzi a kontextusváltást. Cél: kihasználtság, átbocsátás ↑; körülfordulási, várakozási, válaszidő ↓.
- **FCFS** (konvojeffektus), **SJF**, **prioritásos** (éhezés → aging), **Round-robin** (time quantum), többszintű sorok; többprocesszoros: affinitás, terheléselosztás.
