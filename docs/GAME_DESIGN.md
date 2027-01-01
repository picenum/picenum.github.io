# Il villaggio

La partita inizia con 16 abitanti, quattro case, un pozzo, un campo, una fattoria e strade. Le dotazioni iniziali sono 1200 monete, 160 legni, 100 pietre e 240 cereali. Il primo obiettivo richiede almeno 40 abitanti, tutte le case servite dal mercato e un saldo di cereali non negativo per cinque giorni consecutivi. Un'interruzione azzera la serie. Il risultato raggiunto rimane nel salvataggio e la partita prosegue.

## Costruzione

Scegli un pezzo, indica il punto, ruota con R o con la freccia curva e conferma. La posa resta attiva per il pezzo successivo. Gli otto orientamenti ruotano lo stesso modello. Le collisioni dei lotti usano rettangoli orientati. Il terreno viene campionato sotto il rettangolo e la fondazione raggiunge il punto più alto. Solo la cava ammette suolo roccioso.

Un secondo punto per strada o muro traccia un percorso fino a 80 celle, estremi inclusi. A* cerca nelle otto direzioni, penalizza i cambi di direzione e controlla suolo e ostacoli ai lati delle diagonali. Le sezioni esistenti dello stesso tipo vengono riutilizzate gratuitamente. La conferma rivalida e addebita l'intero percorso in una sola operazione. Ogni segmento occupa una cella. Raccordi automatici uniscono segmenti dello stesso tipo sui lati e sulle diagonali con entrambi i fianchi liberi. Le mura delimitano il territorio, senza funzioni militari. Lasciare un varco per la strada.

Rimuovi o Canc attiva la demolizione ripetuta. Toccare il pezzo da evidenziare in rosso e confermare la rimozione senza rimborso. X o Esc chiude lo strumento.

## Un giorno

A velocità 1× un giorno dura 8 secondi. Il giocatore può fermarsi, raddoppiare o quadruplicare la velocità. Bilancio e impostazioni sospendono il tempo.

1. Le strade accessibili dalle case alimentano la rete. Il 60% della popolazione lavora, arrotondato per difetto. Si assegnano prima le squadre complete delle fattorie, poi quelle dei campi e infine le altre attività in ordine di costruzione.
2. Una fattoria con tre addetti serve i campi entro sei celle. Ogni campo con un addetto produce dieci cereali al giorno. Due addetti producono cinque legni al campo di taglio o quattro pietre in cava.
3. Il granaio con scorte richiede un percorso fino a una fattoria produttiva per rifornire i mercati. Il mercato con due addetti usa il percorso stradale più breve fino a un granaio rifornito. Il carretto visualizza un viaggio di andata e ritorno al giorno. Il mercato serve fino a quattro case ancora scoperte, dando precedenza alle più vicine entro 14 passi stradali. Selezionarlo mostra il tragitto in giallo e le case in verde. La città conserva scorte aggregate. Il movimento del carretto rappresenta il servizio, senza inventario individuale.
4. Una casa collegata ospita quattro persone, otto se un pozzo dista al massimo sei celle tra i centri e dodici se riceve anche il servizio del mercato. Perdita di accesso, acqua o rifornimento riduce la capienza.
5. Le imposte rendono una moneta ogni quattro abitanti. I salari costano una moneta ogni due addetti, arrotondando in alto per attività. Si consuma un cereale ogni quattro persone arrotondando per eccesso. Il pannello mostra i saldi prima dei limiti di stoccaggio.
6. La soddisfazione combina copertura stradale, acqua, mercato e riserve, rispettivamente fino a 25, 30, 25 e 20 punti. Con disponibilità di alloggi e scorte entra un abitante ogni due giorni, ogni giorno da 90 punti. Sotto 35 punti, senza riserve o con alloggi insufficienti si perde un abitante al giorno.

Il limite iniziale è 300 cereali, 200 legni e 150 pietre. Il granaio collegato aggiunge 160 cereali di capacità, il magazzino 120 per ciascun materiale. La perdita di un deposito blocca nuovi incrementi oltre il limite senza distruggere le eccedenze. Il tesoro non ha limite superiore. I valori sono parametri ludici.
