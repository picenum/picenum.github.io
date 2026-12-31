# Caesar IV e PICENUM

## Fonti consultate

- [Caesar IV, Wikipedia](https://en.wikipedia.org/wiki/Caesar_IV), consultata il 31 dicembre 2026. Riporta visuale 3D variabile, edifici e strade orientabili anche a 45° rispetto alla griglia. La pagina cita recensioni per apprezzamento della grafica 3D e critiche a interfaccia e prestazioni. Le affermazioni sulla ricerca storica sono senza fonte nella stessa pagina.
- [Caesar IV, MobyGames](https://www.mobygames.com/game/windows/caesar-iv), consultata il 31 dicembre 2026. Classifica prospettiva diagonale dall'alto con camera libera, ritmo in tempo reale, costruzione e gestione urbana. La descrizione del gioco cita pianificazione cittadina, felicità e sicurezza dei cittadini, profitto, consegne a Roma e difesa.

Queste schede descrittive non danno misure affidabili della griglia, degli edifici o delle condizioni precise di crescita delle case. Non sono stati acquisiti manuale o schermate utilizzabili come riferimento metrico. Valori numerici e logiche dettagliate di Caesar IV restano da verificare.

## Traduzione nel prototipo

| Aspetto osservato o da studiare | Stato PICENUM | Scelta per il seguito |
|---|---|---|
| Camera diagonale libera e 3D | Camera prospettica ruotabile e zoomabile, terreno con quote. | Mantenere leggibilità e prestazioni su touch. |
| Strade e lotti anche a 45° | Griglia ortogonale e rotazione di 90° per gli ingombri. | Studiare intersezioni e collisioni diagonali prima di modificare la griglia. |
| Gestione di cittadini ed economia | Popolazione aggregata, collegamenti stradali, acqua, granai, produzione e cibo. Indicatore di quartiere 0–3. | Aggiungere percorsi e disponibilità dei beni solo dopo bilanciamento e misure. |
| Soddisfazione e sicurezza | Non implementate. | Definire criteri adatti all'insediamento piceno, con ricerca storica distinta. |
| Profitto, consegne e difesa | Fuori scope per la fase city builder iniziale. | Nessuna implementazione militare o di commercio estero ora. |
| Scala e stile visivo | Mappa 64 × 64 celle, 25 m nominali per cella, su DEM locale. Modelli originali stilizzati. | Verificare proporzioni tramite fonti con scala nota. Evitare asset e architetture imperiali fuori contesto. |

Le regole di servizi e quartieri sono un design originale di PICENUM. La ricerca geografica e archeologica su Asculum prevale sulle convenzioni del gioco di riferimento.
