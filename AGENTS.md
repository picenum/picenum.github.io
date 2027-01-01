# Istruzioni per Codex

- Lavora nel checkout esistente. Prima leggi README, documenti pertinenti, stato Git e modifiche locali. Non creare worktree salvo richiesta esplicita. Preserva i cambiamenti dell'utente.
- Usa Node 24 e npm. Con lockfile invariato usa `npm ci` per installazioni pulite. Per lo sviluppo usa `npm run dev`. Aggiorna package-lock.json insieme alle dipendenze.
- Mantieni TypeScript strict. Codice in inglese e testi visibili in italiano in src/ui/it.ts. Centralizza i dati di gioco. Simulation e world devono poter girare senza React, Three.js, DOM o timer reali. Usa passi temporali deterministici.
- Mantieni il gioco statico per GitHub Pages alla radice. Niente richieste geografiche in partita. Per ogni aggiornamento richiesto, dopo i controlli esegui commit, push su main e verifica della build pubblicata su GitHub Pages. Se il deploy automatico Jekyll sovrascrive la build, attendi che finisca e rilancia PICENUM per lo stesso commit. Non modificare le impostazioni remote senza autorizzazione.
- Conserva metadati, licenze e versioni per ogni nuovo asset. Tieni distinti dati moderni, evidenza storica e adattamenti ludici. Verifica compatibilità o migrazione quando cambia il formato dei salvataggi.
- Per UI, input e rendering verifica smartphone verticale e orizzontale, tablet e desktop. Mantieni conferma esplicita delle costruzioni e distinzione tap/drag. Misura il costo prima di aumentare la densità della scena.
- Aggiungi test mirati. Esegui `npm run format`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`. Per modifiche al gioco prova anche la build con `npm run preview` e `npm run smoke` come da README. Riporta cosa è stato realmente verificato e le eventuali limitazioni.
- La difesa dei quartieri è attiva. Non introdurre sistemi politici, account o backend in questa fase. Aggiorna i documenti interessati quando modifichi regole, pipeline o architettura.
