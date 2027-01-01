# Caesar IV e PICENUM

## Fonti consultate

- [Caesar IV Prima Official eGuide](https://archive.org/details/Caesar_IV_Prima_Official_eGuide/mode/1up), consultata tramite testo OCR il 31 dicembre 2026. La sezione «Citizens’ Needs» distingue esigenze per la crescita della casa e felicità dei cittadini. Le sezioni «Road Requirements» e «Structures That Produce, Consume, and Store» descrivono campi senza accesso diretto alla strada, fattorie e campi vicini, edifici di raccolta con accesso stradale e lavoratori che trasportano beni.

- [Caesar IV, Wikipedia](https://en.wikipedia.org/wiki/Caesar_IV), consultata il 31 dicembre 2026. Riporta visuale 3D variabile, edifici e strade orientabili anche a 45° rispetto alla griglia. La pagina cita recensioni per apprezzamento della grafica 3D e critiche a interfaccia e prestazioni. Le affermazioni sulla ricerca storica sono senza fonte nella stessa pagina.
- [Caesar IV, MobyGames](https://www.mobygames.com/game/windows/caesar-iv), consultata il 31 dicembre 2026. Classifica prospettiva diagonale dall'alto con camera libera, ritmo in tempo reale, costruzione e gestione urbana. La descrizione del gioco cita pianificazione cittadina, felicità e sicurezza dei cittadini, profitto, consegne a Roma e difesa.

Le sezioni sulla produzione, lo stoccaggio e il commercio e la descrizione del Resource Advisor indicano mercati differenziati e soglie di acquisto e vendita. La descrizione del Timber Camp collega il taglio alla ricrescita. La guida suggerisce anche di liberare terreni alberati, ma non chiarisce se ogni posa rimuova automaticamente gli alberi. In PICENUM la pala e la posa liberano il terreno in modo permanente. La ricrescita riguarda soltanto la filiera del legname.

La guida permette di verificare le relazioni principali tra case, servizi, strade, campi e logistica. Il testo OCR non dà misure affidabili della griglia o degli edifici. Non sono stati utilizzati testi, immagini o asset della guida nel gioco.

## Traduzione nel prototipo

| Aspetto osservato o da studiare | Stato PICENUM | Scelta per il seguito |
|---|---|---|
| Camera diagonale libera e 3D | Camera prospettica ruotabile e zoomabile, terreno con quote. | Mantenere leggibilità e prestazioni su touch. |
| Strade e lotti anche a 45° | Otto orientamenti, lotti ruotati e raccordi per le strade e le mura. | Verificare in partita le intersezioni complesse. |
| Gestione di cittadini ed economia | Lavoro, filiera campo–fattoria–granaio–mercato, percorsi stradali e capienza delle case. | Inventari locali, legname, mobili e distribuzione tramite bottega. |
| Soddisfazione e sicurezza | I servizi, le imposte e i salari influiscono sulle migrazioni. | I presidi mitigano incendi, crolli e razzie. |
| Commercio | L’emporio scambia con la costa secondo prezzi, limiti e riserve per merce. | Verificare il bilanciamento su città estese. |
| Scala e stile visivo | Mappa costruibile 300 × 300 celle, 10 m nominali per cella, con sfondo DEM fino a 6,5 km dal centro, su DEM locale. Modelli originali stilizzati. | Verificare proporzioni tramite fonti con scala nota. Evitare asset e architetture imperiali fuori contesto. |

Le regole di servizi e quartieri sono un design originale di PICENUM. La ricerca geografica e archeologica su Asculum prevale sulle convenzioni del gioco di riferimento.

## Confronto del catalogo

Il capitolo «Building Classes» della guida Prima (pp. 33–53) raggruppa le costruzioni per funzione. Per lo schermo piccolo PICENUM accorpa alcune famiglie in dodici categorie. L’elenco seguente distingue ciò che si può già costruire dalle possibilità ancora da valutare.

| Menu di PICENUM | Disponibile | Possibili sviluppi |
|---|---|---|
| Abitato | Casa, strada, mura, porta, ponte | Giardini |
| Campi e allevamenti | Campo, fattoria, porcile, oliveto, vigneto, ovile | Frutteti |
| Alimenti | Macello, cantina, forno, frantoio | Altri trasformati |
| Opere pubbliche | Curia, foro, piazza, osteria | Altri monumenti |
| Materie prime | Taglialegna, cava, argillaia, miniera | Altre risorse |
| Artigianato | Falegname, vasaio, armaiolo, orafo, scultore, tessitura | Tintoria |
| Sicurezza | Vigili, ingegneri, torre, caserma, forte, ronde e reggimenti | Postazioni di guardia |
| Scambi | Mercato, bottega, magazzino, emporio, granaio | Mercati specializzati e rotte multiple |
| Acqua e salute | Pozzo, terme, ambulatorio | Acquedotti, cisterne, fontane e ospedali |
| Istruzione | Scuola, biblioteca | Distinguere i due livelli di istruzione |
| Culto | Sacello, tempio | Culti locali documentati |
| Spettacoli | Attori, teatro, odeon | Altri luoghi di spettacolo |

Le sezioni «Guilds», «Medical Buildings» e «Culture In-Depth» motivano la dipendenza del teatro dagli attori, la distinzione tra igiene e cure e l’attenzione al servizio meno diffuso. Raggi, costi, capienza della villa e calcolo della copertura sono scelte di PICENUM. La difesa di PICENUM è limitata alla protezione dei quartieri dalle razzie.


## Caserma e forte

La sezione «Forts & Cohorts» della guida Prima di Caesar IV, p. 23, descrive il reclutamento progressivo fino a 20 soldati, con posto di reclutamento, equipaggiamento, mensa e morale. Per Caesar III, il comportamento della caserma che invia reclute a un forte è riscontrabile nella [reimplementazione Julius](https://github.com/bvschaik/julius/blob/master/src/building/barracks.c). PICENUM adotta due edifici, una sola tipologia di soldato e una capienza di 16. I tempi, la protezione delle abitazioni e l’impiego della forza lavoro sono scelte di gioco locali.
