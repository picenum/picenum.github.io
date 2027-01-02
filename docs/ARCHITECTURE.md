# Architettura

Vite distribuisce una pagina statica. Il gioco è un'applicazione TypeScript strict con due cicli indipendenti.

| Percorso | Responsabilità |
|---|---|
| src/data/game.ts | Tipi, parametri di bilanciamento, ingombri, rotazione e costi. |
| src/world | DEM filtrato, distanze dai tracciati OSM, pendenze e distribuzione della vegetazione. |
| src/simulation | Stato del mondo, passo fisso, costruzioni, popolazione, connettività ed economia. Nessun import di React o Three.js. |
| src/rendering | Mesh di terreno e acqua, istanze delle forme, modelli e miniature, illuminazione, anteprime e selezione. |
| src/input | Proiezione e limiti della camera, tastiera, rotella, Pointer Events e pinch. |
| src/ui | React per HUD e pannelli, Zustand per interazioni e collegamento al mondo, it.ts per la lingua. |
| src/persistence | IndexedDB con database picenum, archivio city e chiavi manual e automatic. |
| scripts | Prova di produzione Playwright e conversione DEM in Python. |

## Flussi

Ogni 100 ms il controller trasferisce il tempo monotono trascorso alla simulazione. L’accumulatore esegue cicli interi di 8 secondi e conserva il resto in millisecondi. L’interfaccia riceve un nuovo stato a fine ciclo o su input. Il menu e le schede nascoste sospendono l’avanzamento ordinario. La simulazione riceve dati e durate esplicite nei test.

La funzione economy elabora un ciclo su una copia delle scorte. Le previsioni di Amministrazione, i percorsi dei carri e la simulazione usano la stessa funzione. La barra mostra solo denari e abitanti e apre rispettivamente Bilancio e Città. La vista condivide il risultato fra pannelli e scena per ciascuna istantanea della città. Le chiavi delle scorte e degli alberi sono ricavate dalle coordinate delle celle. La rimozione permanente vale zero, il taglio produttivo conserva il numero di cicli fino alla ricrescita.

La camera prospettica e il rendering usano requestAnimationFrame. Un fotogramma viene disegnato solo se cambia vista o scena. Il puntatore sul terreno segue un raggio con raffinamento dell'intersezione sul campo di altezze. Per l'ispezione viene prima interrogata la geometria costruita. Uno spostamento di almeno 6 pixel CSS o un secondo puntatore escludono la selezione. L'anteprima non applica costi. La conferma rivalida le celle prima della modifica.

Il formato 11 include le salme in attesa, il percorso e l’istante di partenza dei cortei in corso e le sepolture per necropoli. La validazione controlla capienza, esistenza del sito, unicità delle identità e corrispondenza con i decessi dell’anagrafe. Registra le sostruzioni, le quote del piano, il prestigio e la criminalità per casa, la marcia dei Senoni, l’anagrafe, gli arrivi in corso e gli interventi dei vigili. Viene accettato soltanto il formato corrente, con la stessa versione geografica. Gli ID delle persone sono persistenti e separati dall’indice di rendering. I percorsi di ingresso e di soccorso sono ricalcolati sulla rete e confrontati con la sequenza di celle salvata. La vista, la selezione degli strumenti e le preferenze grafiche sono locali alla sessione. La copia automatica si aggiorna a ogni modifica confermata e a ogni ciclo di simulazione. Continua la ripristina prima di avviare la simulazione. Nuova partita aggiorna la copia automatica e conserva il salvataggio manuale.

L’attributo opzionale `paused` indica la sospensione di un’attività con addetti. L’assenza del campo equivale all’apertura dell’attività. Il livello abitativo e lo stato delle terme si ricalcolano dai servizi. La sequenza `amenities` in `src/data/game.ts` guida simulazione e scheda delle case.

## Grafica e prestazioni

Su tutti i profili, la mesh è divisa in settori da 24 celle attorno alla città e da 96 celle nel paesaggio esterno e si infittisce in prossimità dei fiumi. I settori condividono la suddivisione dei bordi. Acqua, suolo e regole di costruzione usano le stesse linee OSM. La vegetazione è raggruppata in settori da 22 celle attorno al villaggio e da 65 celle nel resto del paesaggio. Alto usa densità piena, DPR massimo 1,5 e ombre opzionali a 2048. Gli alberi interattivi restano identici per posizione e disponibilità. Medio e Basso riducono i dettagli decorativi al 30%, con DPR massimo 1 e 0,75. Medio consente ombre a 1024, Basso le esclude.

Il materiale del terreno usa una texture periodica procedurale sia per il colore sia come bump map. La vegetazione usa un piano per albero con due viste interpolate in funzione dell’inclinazione della camera. La pala verifica l’opacità della chioma nel punto toccato. L’atlante `src/rendering/foliage.png` (v1, RGBA 768 × 384, quattro varianti su due righe) è generato interamente dal progetto, senza asset o licenze di terzi. Per rigenerarlo eseguire `node scripts/foliage.mjs` con Chromium di Playwright o impostare la variabile `CHROMIUM` al percorso del browser.

I modelli di `architecture.ts` usano geometrie condivise. `masonry.ts` genera localmente nove texture procedurali da 256 × 256 per laterizi, intonaco, cereali, legno, pietra, tessuto, terra, roccia e foglie. Le quattro falde del tetto condividono sei triangoli con coordinate UV orientate secondo la pendenza. Le texture originali sono definite nei sorgenti, senza asset esterni. Per il confronto con il commit b055e1f in Chromium con SwiftShader a 390 × 844, il conteggio della vista iniziale comprende i triangoli indicizzati e quelli disegnati con drawArrays, incluse le istanze. Si passa da 35.030 a 30.578 triangoli e da 40 a 42 chiamate di disegno di triangoli. Questo confronto misura la geometria inviata a WebGL, senza quantificare il costo degli shader.

Il grafo dei raccordi guida rendering e trasporti. La ricerca A* crea il percorso richiesto dal giocatore. Le visite in ampiezza dagli ingressi delle attività individuano i depositi raggiungibili e le case servite. Ogni ricerca viene riutilizzata per le destinazioni della stessa attività nel ciclo corrente. I carri in movimento aggiornano la scena a ogni passo di 100 ms. La geometria della città si rigenera quando cambiano edifici, percorsi o livelli.

### Prova locale

Prova con build statica in Chromium headless, SwiftShader e Playwright. Desktop 1440×900, tablet 768×1024, telefono 320×640, 390×844 e 844×390. Controllati ingombri dei comandi principali e immagini. Lo script verifica tra l'altro rifiuto di un lotto occupato, costo di una strada, demolizione, salvataggio e ripristino in IndexedDB, cambi di qualità, pinch, trascinamento, rotazione dell'anteprima, annullamento, ripristino degli ordini commerciali, riepilogo dei servizi, abbattimento di un albero e selezione di vigili e vasaio, scelta della bottega dalla scheda di una casa, posa e sospensione delle terme. Il test sospende l’intervallo della simulazione per isolare gli addebiti delle costruzioni.

La rotazione con E per circa 1,8 s misura la frequenza dei callback requestAnimationFrame in emulazione software con DPR 1. La fluidità su GPU fisica e il comportamento con touch e DPR nativi restano da misurare. Vite segnala dimensione del chunk e direttive use client di Lucide.

## Aggiornamento mobile

I gesti a due dita ora applicano zoom, rotazione e traslazione del centro. Il profilo medio usa DPR massimo 1 e il basso 0,75. In automatico sugli schermi sotto 700 pixel CSS il DPR massimo è 0,8, le ombre sono disattivate e la densità della vegetazione è ridotta. La camera aggiorna la proiezione al ridimensionamento, mentre durante il movimento aggiorna solo posizione e orientamento. Il pannello città legge la copertura dei servizi con calcoli separati dalla scena 3D.

## Estensione geografica

La griglia logica copre 200 × 200 celle da 15 m. Il rendering usa due livelli DEM, uno di 3 km e uno di 13 km, interpolati presso il margine. La vegetazione è più concentrata intorno al villaggio, decresce nella fascia esterna e usa istanze raggruppate. Il colore delle scarpate viene applicato attraverso una maschera delle pendenze filtrata in base alla distanza.


I pedoni condividono una mesh istanziata. Il tempo della simulazione determina il passo e la posizione lungo il percorso stradale. Il nome deriva dall’identificatore del residente, la casa e la destinazione dalla rete disponibile. Il tocco seleziona il pedone più vicino al raggio a meno che un edificio lo nasconda. Le opinioni leggono lo stesso rapporto economico della scheda Città. Ogni figura occupa un rettangolo orientato verso la camera e una piccola ombra di contatto. Gli accessori 3D visibili vengono compattati in una terza chiamata di disegno. Solo a distanza ravvicinata e oltre il profilo basso si interpolano i movimenti fino a 30 volte al secondo.


I nodi stradali con `gate` accettano solo raccordi assiali. I nodi con `span` condividono identificativo, quota dell’impalcato e lunghezza. Il primo disegna l’intero ponte. Le spalle conservano l’informazione sulle strade da ripristinare. Gli itinerari dei cittadini concatenano percorsi stradali fra soste successive. Le ronde visualizzano le case nel raggio del servizio, con priorità ai rischi più alti. La copertura dei servizi si calcola a ogni ciclo.

Ogni forte conserva il numero di effettivi. La simulazione sottrae i soldati dalla forza lavoro prima di assegnare gli impieghi civili. La previsione delle reclute prenota un’arma e un posto per ciascuna caserma operativa. Gli ordini di movimento appartengono al forte. L’ordine contiene il percorso A* e il tempo di partenza. La posizione interpolata determina il centro di difesa al momento dell’incursione. Un’interruzione del percorso richiama il reparto alla base.


I nove nodi stradali di una piazza sono figli della costruzione nel salvataggio. La rete li tratta come celle indipendenti. La rimozione conserva soltanto le strade precedenti. Una torre partecipa al grafo dei muri. La ronda percorre l’albero di visita dei segmenti contigui e torna al punto di partenza.

Il rapporto economico proietta la popolazione, gli empori con transazioni effettive e le destinazioni delle reclute. `arrivals.ts` usa questi dati per creare i percorsi prima del saldo. Il ciclo di otto secondi determina i tempi delle consegne. Le visite individuali ai servizi illustrano la copertura calcolata per abitazione. `interaction.ts` trasforma i punti di lavoro, di acquisto e di sosta dalle coordinate locali dell’edificio a quelle della scena.


## Proporzioni e lavoro visibile

I lotti conservano la scala della mappa. Il modulo `rendering/scale.ts` regola le proporzioni visive. Un adulto è alto circa 0,23 celle e l’apertura di una porta domestica circa 0,35. Case e botteghe sono più basse rispetto agli edifici pubblici. I punti di interazione sulle gradinate usano la stessa scala verticale dell’edificio. La distanza percorribile e il terreno restano invariati.

Per ogni tragitto di almeno due nodi il trasporto viene assegnato a un addetto dell’attività. Una consegna senza personale dedicato, come una statua destinata alla piazza, usa un trasportatore di passaggio. La posizione del carretto dipende dalla distanza lungo il tragitto. La stessa trasformazione orienta ruote, stanghe e addetto, anche durante l’inversione. I componenti si raggruppano per geometria fra tutti i carretti. Quattro animali aggiungono sedici triangoli per recinto, comprese le ombre. Le miniature usano modelli statici.

L’atlante WebP `src/rendering/figures.webp` (v3, RGBA 2048 × 2560) è un’opera originale di PICENUM, soggetta agli stessi diritti del codice del progetto, senza modelli o immagini di terzi. Per rigenerarlo usare `CHROMIUM=/usr/bin/chromium node scripts/figures.mjs`. Il generatore esegue il rendering dei modelli procedurali con Three.js. Ogni blocco di 8 × 10 fotogrammi comprende le otto direzioni e le pose di una figura. Lo shader sceglie la direzione relativa alla camera e colora le tuniche degli adulti. L’identificatore determina sesso e nome. Il modello cambia con età e attività.

La sostruzione è un oggetto autonomo con estensione rettangolare e quota `deck`. La griglia di occupazione della rete stradale include i moduli anche nelle celle libere. La ricerca del percorso evita anche gli spigoli in diagonale. Le mura possono salire sul piano. Il controllo dei lotti ruotati verifica la copertura di ogni cella intersecata. Quando si affianca un rettangolo più alto, il gioco controlla il dislivello su tutti i moduli da rialzare prima di aggiornare gli edifici soprastanti. Il DEM resta invariato.

Il modello di `statue.ts` è originale di PICENUM e usa sezioni ellittiche per il panneggio e l’anatomia. La stessa geometria procedurale viene istanziata nella piazza, nel centro città e nella bottega dello scultore. Nei raccordi stradali il taglio dei cordoli dipende dall’angolo col ramo più vicino. La pavimentazione condivide il materiale lapideo sul rettilineo e sulla parte circolare.

`neighborhood.ts` raggruppa le case in settori da sei celle, confronta i servizi e calcola il rischio di furti. `raid.ts` unisce l’avvicinamento fuori città al percorso di ingresso. Le figure condividono il percorso persistente, interpolato in base all’orologio di simulazione. La verifica della difesa considera tutte le celle percorse nel ciclo.

## Avvio, grafica e accessi

La schermata iniziale usa un modulo leggero e l’illustrazione vettoriale originale `public/valley.svg` (v1, disegnata per PICENUM). Il modulo `play.tsx` carica React, WebGL e i dati geografici su richiesta. Il profilo Basso esclude la sfocatura selettiva. A distanza ravvicinata e media il filtro di `miniature.ts` usa un singolo passaggio sul colore della scena e lascia nitidi il centro e i controlli. Fumo e fuoco sono piani trasparenti istanziati.

Nella vista iniziale 390 × 844, DPR 1 con Chromium e SwiftShader, con il filtro attivo si è passati da 33.563 triangoli in 49 chiamate (dc926ef) a 34.521 triangoli in 51 chiamate. Il numero di accessori varia con le attività. Il conteggio esclude i costi per pixel e non misura le prestazioni di un telefono fisico.

Per i lotti obliqui le strade ordinarie usano il raggio visibile dei raccordi. I segmenti rettilinei vengono controllati anche fra i nodi per impedire tagli sugli spigoli. Le collisioni tra edifici rimangono rettangoli orientati. La rete di percorsi esterna usa le strade. Le visite nel lotto seguono punti locali ruotati e quote di soglie, scale, postazioni, gradinate e palco. Non viene simulata la disposizione interna di tutte le stanze. Le visite ordinarie si ricalcolano in caso di modifiche all’impiego, alla rete o ai servizi.

I gesti di bordo sul terreno usano eventi touch annullabili e il documento disattiva lo scorrimento oltre i limiti. I gesti riservati dal sistema operativo possono avere la precedenza.

## Riti e materiali rurali

Il censimento consegna a `simulation/funerals.ts` solo i decessi del ciclo. Il piano dei riti usa la ricerca dei percorsi fra gli accessi stradali e riserva un posto per corteo. Un cambio di tragitto riavvia la marcia. Gli accompagnatori usano la stessa sequenza di tappe dei portatori. Questi ultimi sono figure cerimoniali e non aumentano la popolazione. La scena ricostruisce le stele quando cambia il numero di sepolture.

Le texture procedurali di terra, roccia stratificata e foglie (v1, RGBA 256 × 256) condividono la mappa di colore e rilievo per ogni materiale. Una mappa con trasparenza per le spighe (v1, RGBA 512 × 128) riveste otto piani per tratto di solco. Sono opere originali di PICENUM generate da `rendering/masonry.ts` con gli stessi diritti del codice del progetto. Non richiedono download di immagini aggiuntive. Le geometrie ripetute vengono raggruppate per materiale e forma.
