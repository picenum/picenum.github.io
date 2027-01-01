# PICENUM

City builder 3D per browser, in italiano, ispirato ad Asculum Picenum. Prototipo 0.6. Il piccolo villaggio iniziale permette di osservare subito produzione e crescita. Il rilievo deriva dal DSM Copernicus GLO-30 e gli assi del Tronto e del Castellano da OpenStreetMap. Le larghezze fluviali, le sponde e il villaggio sono adattamenti di gioco, non una ricostruzione archeologica.

## Avvio

Servono Node.js 24, npm e un browser con WebGL 2 e IndexedDB. Nella radice del checkout eseguire

```sh
npm install
npm run dev
```

Aprire l'indirizzo indicato da Vite. Per le installazioni da lockfile usare `npm ci`. Il gioco funziona senza backend, account o servizi cartografici. Gli asset sono serviti dalla stessa origine.

## Prima partita

- Sposta la vista trascinando, con WASD o con le frecce. Usa pinch o rotella per lo zoom, Q/E o i pulsanti per ruotare. La bussola orienta a nord, il mirino ripristina la vista.
- Apri Costruzioni, scegli la categoria e tocca la miniatura. Abitato contiene casa, strada, mura, porta romana e ponte. Durante la posa il catalogo si richiude e alla fine ritrovi la categoria scelta. I tasti 1–9 richiamano i nove strumenti originali. Indica una cella, ruota con R o con la freccia curva e conferma con ✓ o Invio. Ogni pressione di R ruota di 45°. Per strade e mura puoi confermare il pezzo singolo o indicare anche la fine di un percorso. Rosso indica una posizione non valida. Esci con X o Esc. Lo strumento resta attivo dopo la posa. Rimuovi o Canc attiva la demolizione ripetuta con conferma.
- Vicino a una strada diagonale, l’edificio si orienta verso la carreggiata. Puoi sempre ruotarlo a mano. Quando compare «Sostruzione», conferma prima la base, poi l’edificio. Puoi anche selezionare la base e completarla in seguito. Questa versione del terreno richiede una nuova partita.
- Le costruzioni costano solo denari. Le scarpate grigio-brune e le sponde troppo vicine all’acqua restano libere. Puoi togliere un albero con la pala oppure costruirci sopra. Solo il taglialegna ricava legname e permette la ricrescita.
- Aggiungi un secondo campo vicino alla fattoria quando i consumi superano il raccolto. Tocca il mercato per vedere il percorso verso il granaio e le case raggiunte. Collega un magazzino, un taglialegna, un falegname e una bottega per distribuire mobili.
- Tocca una casa per vedere i servizi presenti e scegliere la prossima costruzione. Per arrivare a una domus da 20 posti collega anche le terme a un magazzino di legname e scava un pozzo entro sei celle. Con istruzione, cure, culto e spettacoli la domus diventa una villa da 24 posti. Puoi sospendere e riaprire le attività per ridistribuire la manodopera.
- Tocca gli abitanti per controllare i servizi della città. Tocca i denari per regolare salari e imposte e impostare le soglie di acquisto e vendita. Gli scambi richiedono un emporio attivo e depositi collegati.
- Tocca i cittadini sulle strade per leggere la loro opinione e raggiungere la casa. In Sicurezza trovi vigili, ingegneri, torri e caserme. Il pannello Città mostra i rischi dei quartieri e la prossima incursione.
- Per un ponte, tocca il fiume. Controlla l’anteprima fra le rive, ruota se serve e conferma. Collega una strada a ciascuna estremità. Per una porta, tocca la strada fra due tratti di mura.
- Alimenti comprende forno, frantoio, vigneto e cantina. In Opere pubbliche trovi foro, curia, piazza e scultore. Ogni piazza collegata riceve una statua appena disponibile in magazzino.
- Con 16 addetti e due armi in magazzino, seleziona la caserma o un soldato, scegli «Sposta il reggimento», tocca la destinazione e conferma la marcia. La protezione si sposta con il reparto.
- Oliveti e porcili diversificano la dieta. Puoi importare metallo e argilla o estrarli, poi lavorarli negli edifici di Artigiani. L’emporio permette di scambiare tutte le merci.
- Il dischetto salva. L’ingranaggio sospende la simulazione e apre le impostazioni, dove puoi caricare o ricominciare. È disponibile un salvataggio manuale per origine e profilo browser.

## Verifiche

```sh
npm run typecheck
npm run lint
npm run test
npm run build
npm run preview
```

Per la prova del browser, lasciare attiva la preview sulla porta 4173 ed eseguire in un secondo terminale `CHROMIUM=/usr/bin/chromium npm run smoke` con il percorso dell'eseguibile locale. In alternativa installare Chromium con `npx playwright install chromium` e usare `npm run smoke`. La prova usa un profilo isolato e scrive immagini in `screenshots/`, ignorata da Git. Formattare i sorgenti con `npm run format`.

## GitHub Pages

Il sito di destinazione è [picenum.github.io](https://picenum.github.io/). La build statica in `dist/` usa la radice del dominio. In **Settings → Pages → Build and deployment → Source** scegliere **GitHub Actions**. Verificare che Actions sia abilitato e che l'ambiente github-pages consenta main. Il workflow in `.github/workflows/pages.yml` controlla push e pull request con Node 24, cache npm, installazione da lockfile, lint, test e build con typecheck. Solo un push a main con controlli superati pubblica l'artefatto con i permessi Pages e OIDC. Lo smoke test WebGL è locale. Se Pages usa ancora la sorgente da ramo, il processo automatico può pubblicare temporaneamente i sorgenti al posto della build Vite.

## Documentazione

- [Gioco e regole](docs/GAME_DESIGN.md)
- [Architettura e prove](docs/ARCHITECTURE.md)
- [Dati e pipeline DEM](docs/TERRAIN_PIPELINE.md)
- [Ricerca storica](docs/HISTORICAL_RESEARCH.md)
- [Confronto con Caesar IV](docs/CAESAR_IV_RESEARCH.md)
- [Roadmap](docs/ROADMAP.md)
- [Istruzioni Codex](AGENTS.md)

Modelli, terreno, stemma e illustrazioni delle risorse sono generati dal codice del progetto. Le icone dei comandi sono di Lucide. Cinzel e Lato sono distribuiti localmente tramite Fontsource. Avvisi e licenze dei componenti distribuiti in [public/licenses](public/licenses/).

L’area edificabile copre circa 3 × 3 km con celle da 10 m. Un DEM a bassa densità estende il paesaggio fino a 6,5 km dal centro in ogni direzione. Il formato 5 legge anche le partite di formato 4 con la stessa versione geografica.
