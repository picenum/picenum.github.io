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

- Sposta la vista trascinando, con WASD o con le frecce. Usa pinch o rotella per lo zoom, Q/E o i pulsanti per ruotare. La bussola orienta a nord, il mirino ripristina la vista. Il pulsante mappa apre una minimappa toccabile per raggiungere altre zone della città.
- Scorri la barra in basso per scegliere uno dei nove strumenti, oppure usa 1–9. Indica una cella, ruota con R o con la freccia curva e conferma con ✓ o Invio. Con lo strumento strada indica inizio e fine per tracciare un percorso, anche diagonale. Rosso indica una posizione non valida. Esci con X o Esc. Lo strumento strada resta attivo dopo la posa.
- Prolunga la rete, affianca una casa e un pozzo. Costruisci un campo di taglio e una cava per reintegrare i materiali. Tocca gli edifici per verificarne lo stato o demolirli. Tocca le risorse per aprire il bilancio.
- Usa spazio per pausa e ripresa. Il dischetto salva, l'ingranaggio gestisce caricamento, nuova partita e grafica. Un solo salvataggio manuale per origine e profilo browser. Cambiare dominio, porta o dispositivo non trasferisce il salvataggio.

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

Il sito di destinazione è [picenum.github.io](https://picenum.github.io/). La build statica in `dist/` usa la radice del dominio. In **Settings → Pages → Build and deployment → Source** scegliere **GitHub Actions**. Verificare che Actions sia abilitato e che l'ambiente github-pages consenta main. Il workflow in `.github/workflows/pages.yml` controlla push e pull request con Node 24, cache npm, installazione da lockfile, lint, test e build con typecheck. Solo un push a main con controlli superati pubblica l'artefatto con i permessi Pages e OIDC. Lo smoke test WebGL è locale. Non è stato eseguito alcun deploy durante lo sviluppo del prototipo.

## Documentazione

- [Gioco e regole](docs/GAME_DESIGN.md)
- [Architettura e prove](docs/ARCHITECTURE.md)
- [Dati e pipeline DEM](docs/TERRAIN_PIPELINE.md)
- [Ricerca storica](docs/HISTORICAL_RESEARCH.md)
- [Confronto con Caesar IV](docs/CAESAR_IV_RESEARCH.md)
- [Roadmap](docs/ROADMAP.md)
- [Istruzioni Codex](AGENTS.md)

Modelli, terreno, stemma e illustrazioni delle risorse sono generati dal codice del progetto. Le icone dei comandi sono di Lucide. Cinzel e Lato sono distribuiti localmente tramite Fontsource. Avvisi e licenze dei componenti distribuiti in [public/licenses](public/licenses/).

L’area edificabile copre circa 3 × 3 km con celle da 10 m. Un DEM a bassa densità estende il paesaggio fino a 6,5 km dal centro in ogni direzione. La versione geografica dei salvataggi precedenti non è compatibile con questa scala.
