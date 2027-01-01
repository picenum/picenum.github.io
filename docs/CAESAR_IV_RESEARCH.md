# Caesar IV e PICENUM

## Fonti consultate

- [Caesar IV Prima Official eGuide](https://archive.org/details/Caesar_IV_Prima_Official_eGuide/mode/1up), consultata tramite testo OCR il 31 dicembre 2026. La sezione «Citizens’ Needs» distingue esigenze per la crescita della casa e felicità dei cittadini. Le sezioni «Road Requirements» e «Structures That Produce, Consume, and Store» descrivono campi senza accesso diretto alla strada, fattorie e campi vicini, edifici di raccolta con accesso stradale e lavoratori che trasportano beni.

- [Caesar IV, Wikipedia](https://en.wikipedia.org/wiki/Caesar_IV), consultata il 31 dicembre 2026. Riporta visuale 3D variabile, edifici e strade orientabili anche a 45° rispetto alla griglia. La pagina cita recensioni per apprezzamento della grafica 3D e critiche a interfaccia e prestazioni. Le affermazioni sulla ricerca storica sono senza fonte nella stessa pagina.
- [Caesar IV, MobyGames](https://www.mobygames.com/game/windows/caesar-iv), consultata il 31 dicembre 2026. Classifica prospettiva diagonale dall'alto con camera libera, ritmo in tempo reale, costruzione e gestione urbana. La descrizione del gioco cita pianificazione cittadina, felicità e sicurezza dei cittadini, profitto, consegne a Roma e difesa.

La guida permette di verificare le relazioni principali tra case, servizi, strade, campi e logistica. Il testo OCR non dà misure affidabili della griglia o degli edifici. Non sono stati utilizzati testi, immagini o asset della guida nel gioco.

## Traduzione nel prototipo

| Aspetto osservato o da studiare | Stato PICENUM | Scelta per il seguito |
|---|---|---|
| Camera diagonale libera e 3D | Camera prospettica ruotabile e zoomabile, terreno con quote. | Mantenere leggibilità e prestazioni su touch. |
| Strade e lotti anche a 45° | Otto orientamenti, lotti ruotati e raccordi per le strade e le mura. | Verificare in partita le intersezioni complesse. |
| Gestione di cittadini ed economia | Lavoro, filiera campo–fattoria–granaio–mercato, percorsi stradali e capienza delle case. | Le scorte sono aggregate. Valutare inventari locali. |
| Soddisfazione e sicurezza | I servizi e le riserve influiscono sulle migrazioni. | La sicurezza resta fuori ambito. |
| Profitto, consegne e difesa | Fuori scope per la fase city builder iniziale. | Nessuna implementazione militare o di commercio estero ora. |
| Scala e stile visivo | Mappa costruibile 300 × 300 celle, 10 m nominali per cella, con sfondo DEM fino a 6,5 km dal centro, su DEM locale. Modelli originali stilizzati. | Verificare proporzioni tramite fonti con scala nota. Evitare asset e architetture imperiali fuori contesto. |

Le regole di servizi e quartieri sono un design originale di PICENUM. La ricerca geografica e archeologica su Asculum prevale sulle convenzioni del gioco di riferimento.
