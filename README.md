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

La schermata iniziale offre Nuova partita, Continua per la copia automatica, Carica partita per quella manuale e Crediti. Il motore 3D e il terreno vengono scaricati solo entrando in partita. In Impostazioni si può disattivare l’effetto miniatura. Il profilo Basso lo esclude sempre.


- Sposta la vista trascinando, con WASD o con le frecce. Usa pinch o rotella per lo zoom, Q/E o i pulsanti per ruotare. La bussola orienta a nord, il mirino ripristina la vista.
- Apri Costruzioni, scegli la categoria e tocca la miniatura. Abitato contiene casa, strada, mura, porta, ponte e sostruzione. Durante la posa il catalogo si richiude e alla fine ritrovi la categoria scelta. I tasti 1–9 richiamano i nove strumenti originali. Indica una cella, ruota con R o con la freccia curva e conferma con ✓ o Invio. Ogni pressione di R ruota di 45°. Per strade e mura puoi confermare il pezzo singolo o indicare anche la fine di un percorso. Rosso indica una posizione non valida. Esci con X o Esc. Lo strumento resta attivo dopo la posa. Rimuovi o Canc attiva la demolizione ripetuta con conferma.
- Vicino a una strada diagonale, l’edificio si orienta verso la carreggiata. Puoi sempre ruotarlo a mano. La piazza si centra automaticamente sull’incrocio e la torre sul muro selezionato.
- Le costruzioni costano solo denari. Il grigio bruno segnala le scarpate più ripide. Resta vietato costruire troppo vicino all’acqua. Puoi togliere un albero con la pala oppure costruirci sopra. Solo il taglialegna ricava legname e permette la ricrescita in 16 secondi.
- Aggiungi un secondo campo vicino alla fattoria quando i consumi superano il raccolto. Tocca il mercato per vedere il percorso verso il granaio e le case raggiunte. Collega un magazzino, un taglialegna, un falegname e una bottega per distribuire mobili.
- Tocca una casa per vedere i servizi presenti e scegliere la prossima costruzione. Per arrivare a una casa con cortile da 20 posti costruisci i lavatoi entro sei celle dalla casa e collega anche i bagni pubblici a un magazzino di legname. I bagni dispongono di acqua propria. Con istruzione, cure, culto e spettacoli la casa con cortile diventa una villa da 24 posti. Puoi sospendere e riaprire le attività per ridistribuire la manodopera.
- Tocca gli abitanti per controllare i servizi della città. Tocca i denari per regolare salari e imposte e impostare le soglie di acquisto e vendita. Gli scambi richiedono un emporio attivo e depositi collegati.
- Tocca i cittadini sulle strade per leggere la loro opinione e raggiungere la casa. In Sicurezza trovi vigili, ingegneri, torri, caserme e forti. Il pannello Città mostra i rischi dei quartieri e la prossima incursione.
- Per un ponte a un’arcata, tocca il fiume. Controlla l’anteprima fra le rive, ruota se serve e conferma. Collega una strada a ciascuna estremità. Per una porta, tocca la strada fra due tratti di mura.
- In Campi e allevamenti trovi anche vigneto, porcile e ovile. L’ovile rifornisce di lana la tessitura, disponibile in Artigianato. Magazzino e bottega permettono di distribuire le stoffe. Il macello in Alimenti trasforma i suini del magazzino in carne per il granaio. In Materie prime trovi le attività estrattive, in Artigianato le botteghe di produzione, compreso lo scultore.
- Il catalogo riunisce le costruzioni in nove categorie. In Vita pubblica trovi il Centro città, i luoghi di culto, gli spettacoli e la necropoli. In Servizi trovi acqua, salute e istruzione. Il Centro città e la biblioteca servono tutta la città quando sono attivi. L’osteria è in Scambi.
- Per la piazza apri Servizi. Tocca l’incrocio di due strade lasciando libere le caselle laterali. La piazza di 3 × 3 caselle resta percorribile e riceve una statua appena disponibile in magazzino.
- Per una ronda costruisci le mura e tocca un tratto con lo strumento Torre. Collega alla strada un punto delle mura entro sette passi dalla torre. La guardia percorre il camminamento.
- Collega caserma, forte e magazzino alla stessa rete. Una caserma con due istruttori invia al forte una recluta per ciclo, se c’è un lavoratore libero e puoi fornirgli un’arma. Seleziona un soldato o il forte, scegli «Sposta il reggimento», tocca la destinazione e conferma la marcia. «Rientra al forte» riporta il reparto al cortile per completare i 16 posti.
- Avvicinati per vedere contadini, pastori, minatori e artigiani al lavoro, bambini e anziani. Tocca chi spinge un carretto per vedere l’impiego del trasportatore. Gli immigrati raggiungono le case e i mercanti entrano in città quando l’emporio ha scambi da concludere.
- Tocca un abitante per consultarne famiglia, età e attività. Il pannello Città riporta matrimoni, nascite e decessi. I bambini compaiono sulla mappa al compimento dei quattro anni. Per spegnere un incendio, collega casa, vigili e lavatoi alla stessa rete stradale.
- La necropoli costa 95 denari e ha 24 posti. Collegala alle case con una strada per consentire i funerali. Dal pannello Città puoi seguire un corteo o controllare quante persone sono in attesa di sepoltura. Tocca una necropoli per consultare i nomi e le età dei defunti.
- I campi seguono i pendii. Solo sui pendii ripidi scegli Sostruzione in Abitato, tocca due angoli e conferma. Costa 7 denari a casella. Le aree che condividono un lato formano un piano unico alla quota più alta. L’altezza massima è di 18 metri anche dopo un ampliamento. Gli edifici possono occupare più moduli. Le strade aggirano il piano e servono gli edifici lungo il bordo. Prima di demolire una sostruzione liberane la superficie. Puoi costruire il teatro in piano o su una collina con le gradinate verso monte. Collega una compagnia teatrale.
- Dopo il primo anno le nascite hanno la precedenza sui nuovi arrivi se ci sono posti, viveri e almeno il 60% di soddisfazione. Controlla in Città la composizione sociale, le nascite e la criminalità. Migliorare i servizi delle case vicine fa salire il prestigio dalla Plebe alla Borghesia e alla Nobiltà. I vigili aiutano a prevenire i furti.
- Tocca l’avviso dei Galli Senoni per seguire la colonna. Puoi intercettarla con un reggimento o proteggere il quartiere con le torri. Una razzia riuscita costa al massimo 18 denari.
- Il dischetto salva. L’ingranaggio sospende la simulazione e apre le impostazioni, dove puoi caricare o ricominciare. Il gioco salva automaticamente le modifiche e le rende disponibili in Continua. Il dischetto conserva una copia manuale separata. Entrambe le copie sono locali al browser.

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

L’area edificabile copre circa 3 × 3 km con 200 × 200 celle da 15 m. Un DEM a bassa densità estende il paesaggio fino a 6,5 km dal centro in ogni direzione. Il formato 11 richiede una nuova partita per chi usava versioni precedenti.
