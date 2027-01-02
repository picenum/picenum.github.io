# Terreno e fiumi di Asculum

## Dati distribuiti

La mappa usa il DSM Copernicus GLO-30-F, tassello N42 E013, e le geometrie OpenStreetMap del Tronto e del Castellano. Il centro è 13.575° E, 42.854° N. Il rettangolo di gioco copre 3000 × 3000 m, suddiviso in 200 × 200 celle da 15 m. Le coordinate e le quote degli asset mantengono le unità di 10 m del rilievo. Il gioco le converte con un fattore 1,5. X cresce verso est e Z verso sud. Il Tronto percorre il lato nord della mappa, il Castellano entra da sudest. La confluenza è presso il margine orientale. I tracciati sono contemporanei. Nessun paleocorso è stato ricostruito.

Il DEM è un modello di superficie a risoluzione nominale di circa 30 m, con effetti di vegetazione ed edifici. Non equivale a un DTM del terreno nudo. Le quote vengono riproiettate da WGS84 EPSG:4326 a UTM 33N EPSG:32633 e ricampionate su 257 × 257 punti. Il passo di circa 11,7 m serve all'interpolazione della mesh e non aumenta il dettaglio della sorgente. La quota locale usa 100 m come riferimento e la scala verticale 1:1. Gli asset `src/world/dem.json` e `src/world/far_dem.json` conservano sorgente, licenza, datum, CRS, risoluzione, scala e versione.

I campi `src/world/rivers.json` e `src/world/far_rivers.json` derivano dalle way OSM 318749235, 521036914, 904887220 e 904887222 acquisite tramite Overpass il 31 dicembre 2026. Contengono assi fluviali, distanza dalle linee e quote d'acqua campionate sul DSM. Il gioco ricava gli assi da `channels.json` e calcola la distanza dai segmenti. Le semilarghezze di 11,4 e 7,8 m e le incisioni nominali di 15,2 e 8,6 m per Tronto e Castellano sono parametri visivi. La quota segue il DEM filtrato, con vincolo di discesa lungo il corso e raccordo alla confluenza. L'idrografia è georeferenziata, ma le sponde e la profondità non sono misurate. Su alcune zone il DSM può dare quote d'acqua inesatte. Rocce, vegetazione e villaggio sono generati dal gioco.

## Superficie di gioco

All’avvio un filtro gaussiano separabile con deviazione standard di 40 m attenua il rumore del DSM su entrambe le griglie. Le quote restano continue, senza fasce altimetriche. I profili dei fiumi e le incisioni vengono calcolati dopo il filtraggio.

Il profilo `scarps-1` accentua le scarpate dove un rilievo si avvicina al fiume. Per ogni nodo vicino alla riva si misura il dislivello verso monte in dodici direzioni a 60 m, scartando le direzioni che intercettano il fiume a metà percorso o terminano vicino all’acqua. Il contributo cresce sopra i 12,5 m di dislivello e si annulla a 70 m dalla riva. La stessa regola interessa il lato dell’Annunziata sul Castellano e le sponde con morfologia simile. È una modellazione per il gioco su dati moderni. Il profilo antico del colle resta incerto.

La pendenza locale è il modulo del gradiente misurato con differenze centrate a ±3,75 m. Si campiona il lotto ruotato ogni 7,5 m, estremi compresi. La soglia di 0,72 (circa 36°) determina il colore delle scarpate. Si può costruire anche oltre questa soglia. Una pendenza oltre 0,28 o una differenza di quota oltre 5,5 m richiede la costruzione preliminare di una sostruzione per gli edifici ordinari e monumentali, salvo il teatro che può utilizzare il pendio naturale o un lotto pianeggiante. Il gioco rifiuta una nuova sostruzione se sul rettangolo scelto nessuna delle due soglie viene superata. Le sostruzioni possono raggiungere 18 m sopra il punto più basso del lotto, compreso il piano di posa. Il rilievo di origine resta invariato. Le rocce sparse sono decorative. Sulla mappa una maschera delle celle da 15 m usa gli stessi nove campioni di un pezzo singolo e il grigio bruno della roccia fluviale. A ridosso dell’acqua rimangono le sfumature delle sponde. Per ogni lotto l’anteprima verifica anche la distanza minima di 8,5 m dalla riva.

## Licenze

Copernicus GLO-30-F permette riproduzione, distribuzione, comunicazione e adattamento secondo l'articolo 4 della licenza pubblica. L'articolo 6 richiede attribuzione, avviso per modifiche e dichiarazione di responsabilità. I tracciati OSM sono © OpenStreetMap contributors e il database derivato è distribuito sotto ODbL 1.0. Avvisi, URL e responsabilità sono in `public/licenses/terrain.txt`, accessibile anche dall'interfaccia del gioco. Non è stato inserito il GeoTIFF originale da 43 MB nella build.

Il file Copernicus originale proviene da `https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N42_00_E013_00_DEM/Copernicus_DSM_COG_10_N42_00_E013_00_DEM.tif`, ETag `443eb6945ea24f178209bd344ddcd9e8`. La licenza è pubblicata su `https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf`. La sezione applicabile è «Licence for Copernicus DEM instance COP-DEM-GLO-30-F Global 30m Full, Free & Open».

## Rigenerazione offline

In un ambiente Python isolato installare `scripts/terrain/requirements.txt`. Poi eseguire dalla radice del progetto

```sh
python scripts/terrain/import_dem.py copernicus.tif src/world/dem.json \
  --source 'URL del tassello' --license 'Copernicus WorldDEM-30 GLO-30-F, Article 6' \
  --version 'cop30-asculum-3' --lon 13.575 --lat 42.854 --tile 10 --extent-m 3000 --datum 100 --vertical 1
python scripts/terrain/import_dem.py copernicus.tif src/world/far_dem.json \
  --source 'URL del tassello' --license 'Copernicus WorldDEM-30 GLO-30-F, Article 6' \
  --version 'cop30-asculum-far-1' --lon 13.575 --lat 42.854 --tile 10 --extent-m 13000 --datum 100 --vertical 1
python scripts/terrain/import_rivers.py overpass.json src/world/dem.json src/world/rivers.json --extent-cells 150
python scripts/terrain/import_rivers.py overpass.json src/world/far_dem.json src/world/far_rivers.json --extent-cells 650
node scripts/terrain/export_paths.mjs
npm run format
npm run test
npm run build
```

Il JSON Overpass deve includere le geometrie complete con `out geom` per `waterway=river` e `waterway=stream` nel rettangolo 42.82,13.53,42.88,13.62. Il secondo script seleziona i due nomi, conserva gli identificativi delle way e genera griglie di distanze e quote. La mappa lontana usa una campionatura DEM distinta su 13 × 13 km. Le quote dei due raster sono raccordate gradualmente ai bordi dell’area edificabile. Il gioco usa le geometrie complete dei due corsi su tutta la superficie. L’esportazione conserva fonte, licenza e coordinate ed esclude le due griglie di distanze e quote dal pacchetto del browser. La triangolazione presso il pelo dell’acqua raggiunge un passo di circa 5,63 m anche oltre il limite edificabile, in ogni profilo grafico. Il browser carica solo asset statici locali. La versione geografica fa parte dei salvataggi e una variazione richiede migrazione o una nuova partita.

## Limiti e prossime verifiche

Serve verificare il DSM contro un DTM regionale, controllare punti noti sul terrazzo storico e misurare la geometria reale delle sponde. Il gioco non distingue ancora modifiche archeologiche documentate perché non sono state identificate fonti sufficienti. L'orientamento e le posizioni reciproche dei due fiumi derivano dalle geometrie OSM consultate, ma l'andamento antico resta incerto. L'importazione è stata verificata anche su un GeoTIFF sintetico uniforme e gli asset reali hanno superato build e test.

Lungo il margine occidentale di viale Treviri, OSM colloca il tratto vicino a 13.55825° E, 42.8535° N. La stazione di Ascoli Piceno presso Porta Maggiore è intorno a 13.58823° E, 42.85544° N. Nella griglia attuale corrispondono circa a x = −137 e x = +108. L’area costruibile va da −150 a +150. Questi punti sono controlli di estensione, non ricostruzioni storiche.
