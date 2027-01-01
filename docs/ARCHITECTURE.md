# Architettura

Vite distribuisce una pagina statica. Il gioco è un'applicazione TypeScript strict con due cicli indipendenti.

| Percorso | Responsabilità |
|---|---|
| src/data/game.ts | Tipi, parametri di bilanciamento, ingombri, rotazione e costi. |
| src/world/terrain.ts | Coordinate, campionamento, DEM opzionale, distanze dai tracciati OSM, pendii e roccia. |
| src/simulation | Stato del mondo, passo giornaliero, costruzioni, popolazione, connettività ed economia. Nessun import di React o Three.js. |
| src/rendering | Mesh di terreno e acqua, istanze delle forme, modelli e miniature, illuminazione, anteprime e selezione. |
| src/input | Proiezione e limiti della camera, tastiera, rotella, Pointer Events e pinch. |
| src/ui | React per HUD e pannelli, Zustand per interazioni e collegamento al mondo, it.ts per la lingua. |
| src/persistence | IndexedDB con database picenum, archivio city e chiave manual. |
| scripts | Prova di produzione Playwright e conversione DEM in Python. |

## Flussi

Ogni 100 ms il controller trasferisce il tempo monotono trascorso alla simulazione, moltiplicato per la velocità. L'accumulatore esegue giorni interi e conserva il resto in millisecondi. L'interfaccia riceve un nuovo stato al cambio di giorno o su input. Le schede nascoste sospendono l'avanzamento ordinario. La simulazione riceve dati e durate esplicite nei test.

La camera prospettica e il rendering usano requestAnimationFrame. Un fotogramma viene disegnato solo se cambia vista o scena. Il puntatore sul terreno segue un raggio con raffinamento dell'intersezione sul campo di altezze. Per l'ispezione viene prima interrogata la geometria costruita. Uno spostamento di almeno 6 pixel CSS o un secondo puntatore escludono la selezione. L'anteprima non applica costi. La conferma rivalida le celle prima della modifica.

La versione 2 del salvataggio contiene la serie di giorni dell’obiettivo, terreno con id, versione e seed, giorno, accumulatore, abitanti, scorte ed edifici con posizione e orientamento. Il caricamento verifica formato e compatibilità del terreno. La migrazione dal formato 1 raddoppia i quarti di giro dei lotti per convertirli in ottavi di giro e conserva i codici delle strade. Il salvataggio originale resta intatto fino alla prossima scrittura manuale. La vista, la selezione degli strumenti e le preferenze grafiche sono locali alla sessione. Nuova partita non rimuove il salvataggio manuale.

## Grafica e prestazioni


Su tutti i profili, la mesh è divisa in settori da 96 celle e si infittisce in prossimità dei fiumi. I settori condividono la suddivisione dei bordi. Acqua, suolo e regole di costruzione usano le stesse linee OSM. La vegetazione è raggruppata in settori da 65 celle. Alto usa densità piena, DPR massimo 1,5 e ombre opzionali a 2048. Medio e Basso usano densità 30%, con DPR massimo 1 e 0,75. Medio consente ombre a 1024, Basso le esclude.

Il grafo dei raccordi guida rendering e trasporti. La ricerca A* crea il percorso richiesto dal giocatore. La visita in ampiezza dalla rete dei granai ricostruisce i tragitti dei carri. I carri in movimento aggiornano la scena a ogni passo di 100 ms. La geometria della città si rigenera quando cambiano edifici, percorsi o livelli.

### Prova locale

Prova con build statica in Chromium headless, SwiftShader e Playwright. Desktop 1440×900, tablet 768×1024, telefono 390×844 e 844×390. Controllati ingombri dei comandi principali e immagini. Lo script verifica tra l'altro rifiuto di un lotto occupato, costo di una strada, demolizione, salvataggio e ripristino in IndexedDB, cambi di qualità, pinch, trascinamento, rotazione dell'anteprima, annullamento e avanzamento a 4×.

Durante una rotazione con E per circa 1,8 s, ultima prova a 7,1 callback requestAnimationFrame/s a 1440×900 Basso e 9,1 a 390×844 Automatico. Il test misura la frequenza dei callback in emulazione software con DPR 1, non certifica la presentazione dei frame su GPU fisica. La fluidità è limitata in questo ambiente. Da misurare su hardware reale con touch e DPR nativi, in particolare aggiornamenti di vegetazione e costo delle ombre. La build genera un bundle JS di circa 1780 kB prima della compressione, 589 kB gzip. Vite segnala dimensione del chunk e direttive use client di Lucide. Il gioco è interamente client-side.

## Aggiornamento mobile

I gesti a due dita ora applicano zoom, rotazione e traslazione del centro. Il profilo medio usa DPR massimo 1 e il basso 0,75. In automatico sugli schermi sotto 700 pixel CSS il DPR massimo è 0,8, le ombre sono disattivate e la densità della vegetazione è ridotta. La camera aggiorna la proiezione al ridimensionamento, mentre durante il movimento aggiorna solo posizione e orientamento. Il pannello città legge la copertura dei servizi con calcoli separati dalla scena 3D.

## Estensione geografica

La griglia logica copre 300 × 300 celle. Il rendering usa due livelli DEM, uno di 3 km e uno di 13 km, interpolati presso il margine. La vegetazione è più concentrata intorno al villaggio, decresce nella fascia esterna e usa istanze raggruppate. La minimappa campiona la stessa quota e gli stessi fiumi, e consente di spostare la camera.
