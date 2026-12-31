# Terreno e fiumi di Asculum

## Dati distribuiti

La mappa usa il DSM Copernicus GLO-30-F, tassello N42 E013, e le geometrie OpenStreetMap del Tronto e del Castellano. Il centro è 13.575° E, 42.854° N. Il rettangolo di gioco copre 1600 × 1600 m, suddiviso in 64 × 64 celle da 25 m. X cresce verso est e Z verso sud. Il Tronto percorre il lato nord della mappa, il Castellano entra da sudest. La confluenza è presso il margine orientale. I tracciati sono contemporanei. Nessun paleocorso è stato ricostruito.

Il DEM è un modello di superficie a risoluzione nominale di circa 30 m, con effetti di vegetazione ed edifici. Non equivale a un DTM del terreno nudo. Le quote vengono riproiettate da WGS84 EPSG:4326 a UTM 33N EPSG:32633 e ricampionate su 257 × 257 punti. Il passo di 6,25 m serve all'interpolazione della mesh e non aumenta il dettaglio della sorgente. La quota locale usa 100 m come riferimento e la scala verticale 1:1. L'asset `src/world/dem.json` conserva sorgente, licenza, datum, CRS, risoluzione, scala e versione.

Il campo `src/world/rivers.json` deriva dalle way OSM 521036914, 904887220 e 904887222 acquisite tramite Overpass il 31 dicembre 2026. Contiene assi fluviali, distanza dalle linee e quote d'acqua campionate sul DSM. Le larghezze di 0,95 e 0,56 celle, l'incisione del letto e il raccordo delle sponde sono adattamenti visivi. L'idrografia è georeferenziata, ma le sponde e la profondità non sono misurate. Su alcune zone il DSM può dare quote d'acqua inesatte. Rocce, vegetazione e villaggio sono generati dal gioco.

## Licenze

Copernicus GLO-30-F permette riproduzione, distribuzione, comunicazione e adattamento secondo l'articolo 4 della licenza pubblica. L'articolo 6 richiede attribuzione, avviso per modifiche e dichiarazione di responsabilità. I tracciati OSM sono © OpenStreetMap contributors e il database derivato è distribuito sotto ODbL 1.0. Avvisi, URL e responsabilità sono in `public/licenses/terrain.txt`, accessibile anche dall'interfaccia del gioco. Non è stato inserito il GeoTIFF originale da 43 MB nella build.

Il file Copernicus originale proviene da `https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N42_00_E013_00_DEM/Copernicus_DSM_COG_10_N42_00_E013_00_DEM.tif`, ETag `443eb6945ea24f178209bd344ddcd9e8`. La licenza è pubblicata su `https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf`. La sezione applicabile è «Licence for Copernicus DEM instance COP-DEM-GLO-30-F Global 30m Full, Free & Open».

## Rigenerazione offline

In un ambiente Python isolato installare `scripts/terrain/requirements.txt`. Poi eseguire dalla radice del progetto

```sh
python scripts/terrain/import_dem.py copernicus.tif src/world/dem.json \
  --source 'URL del tassello' --license 'Copernicus WorldDEM-30 GLO-30-F, Article 6' \
  --version 'cop30-asculum-2' --lon 13.575 --lat 42.854 --tile 25 --datum 100 --vertical 1
python scripts/terrain/import_rivers.py overpass.json src/world/dem.json src/world/rivers.json
npm run test
npm run build
```

Il JSON Overpass deve includere le geometrie complete con `out geom` per `waterway=river` e `waterway=stream` nel rettangolo 42.82,13.53,42.88,13.62. Il secondo script seleziona i due nomi, conserva gli identificativi delle way e genera una griglia di distanze e quote. Il browser carica solo asset statici locali. La versione geografica fa parte dei salvataggi e una variazione richiede migrazione o una nuova partita.

## Limiti e prossime verifiche

Serve verificare il DSM contro un DTM regionale, controllare punti noti sul terrazzo storico e misurare la geometria reale delle sponde. Il gioco non distingue ancora modifiche archeologiche documentate perché non sono state identificate fonti sufficienti. L'orientamento e le posizioni reciproche dei due fiumi derivano dalle geometrie OSM consultate, ma l'andamento antico resta incerto. L'importazione è stata verificata anche su un GeoTIFF sintetico uniforme e gli asset reali hanno superato build e test.
