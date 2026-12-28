## Alapfogalmak, osztályozás {j="hálózati-alapfogalmak"}
- Autonóm gépek összekapcsolt rendszere; cél a kommunikáció és erőforrás-megosztás. Csomópont: végpont vagy köztes; vonal-, üzenet-, csomagkapcsolás.
- Terület szerint: BAN, PAN, SOHO, **LAN** (egy intézmény), **MAN** (város), **WAN** (nagy terület); továbbá sebesség, tulajdonjog, mobilitás.

## Rétegmodellek {j="hálózati-rétegmodellek"}
- Rétegenként saját protokoll; enkapszuláció / dekapszuláció.
- **OSI:** fizikai, adatkapcsolati (MAC, keret), hálózati (routing, csomag), szállítási (szegmens), viszony, megjelenítési, alkalmazási. **TCP/IP:** alkalmazási, transzport, hálózati, gép-hálózat.

## IP {j="ip-technológia"}
- Összeköttetés-mentes, datagram alapú hálózati protokoll; a router darabolhat. **IP-cím:** interfészt azonosít, hálózati + hoszt rész (/n, A/B/C osztály).
- **ICMP:** az IP hibáinak jelzése (pl. destination unreachable).

## Forgalomirányítás {j="forgalomirányítás"}
- Routing tábla alapján dönt a továbbításról. Statikus / dinamikus; belső (RIP, EIGRP, OSPF, IS-IS) és külső (BGP).
- **Távolságvektor:** Bellman–Ford, szomszédok vektoraiból; gond a végtelenig számlálás. **Link-állapot:** elárasztással mindenki ismeri a topológiát, Dijkstra.

## TCP és UDP {j="transzport-protokollok-ip-felett"}
- **UDP:** összeköttetés nélküli, nem megbízható, 8 B fejléc; DNS, DHCP, VoIP.
- **TCP:** összeköttetés alapú, megbízható, nyugtázott, sorszámozott; 20–60 B; **háromutas kézfogás** SYN → SYN/ACK → ACK; HTTP, FTP, SSH.
- Ellenőrző összeg álfejrésszel (IP-címek, protokoll ID, hossz).
