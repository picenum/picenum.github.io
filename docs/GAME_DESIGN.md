# Il villaggio

Una nuova partita parte dal giorno 1 con 16 abitanti, quattro case, un pozzo, un campo, una fattoria e strade. Le dotazioni gratuite sono 1200 di tesoro, 160 di legname, 100 di pietra e 240 di cereali. L'obiettivo libero è ampliare l'insediamento mantenendo disponibilità di case, cibo e lavoratori.

## Un giorno

A velocità 1× un giorno dura 8 secondi. Il giocatore può fermarsi, raddoppiare o quadruplicare la velocità. Aprire il bilancio o le impostazioni sospende il tempo.

1. Le strade adiacenti per lato alle case alimentano la rete. La connessione si propaga per lati e, tra strade diagonali orientate allo stesso modo, per angoli. Le attività richiedono un contatto diretto con una strada, salvo i campi serviti da fattorie vicine. Una casa collegata ospita quattro persone, otto se un pozzo dista al massimo sei celle tra i centri, dodici al livello superiore con un granaio vicino e almeno due case nei dintorni. Il pozzo opera per prossimità.
2. Il 60% degli abitanti, arrotondato per difetto, lavora. L'assegnazione tra le attività connesse segue l'ordine di costruzione e richiede la squadra completa.
3. Una fattoria con tre addetti serve i campi entro sei celle. Un campo con un addetto produce dieci cereali se una fattoria vicina è attiva. Il campo non deve toccare la strada direttamente. Due addetti producono cinque legni al campo di taglio o quattro pietre in cava. Le risorse naturali sono inesauribili in questa versione.
4. Si ricevono una moneta ogni quattro abitanti e si consuma un cereale ogni quattro persone arrotondando il consumo per eccesso. Il bilancio mostra il saldo teorico prima dei limiti di stoccaggio.
5. Con scorte residue e posti disponibili entra una persona nei giorni pari. Senza riserve o con abitazioni insufficienti si perde una persona al giorno.

Il limite iniziale è 300 cereali, 200 legni e 150 pietre. Il granaio aggiunge 160 cereali di capacità, il magazzino 120 per ciascun materiale. La perdita di un deposito blocca nuovi incrementi oltre il limite senza distruggere le eccedenze. Il tesoro non ha limite.

## Costruzione

Costi, ingombri, capacità e produzione sono definiti in `src/data/game.ts`. L'angolo nordovest della cella indicata è l'origine dell'ingombro. La rotazione scambia larghezza e profondità. La conferma rivalida il sito e scala tutti i costi insieme. Per le strade si possono indicare inizio e fine di un tracciato fino a 80 celle, con posa atomica e costo totale in anteprima. La demolizione richiede conferma e non rimborsa. Le fondazioni arrivano alla quota più alta del lotto. Solo la cava può stare su roccia. Non occorre roccia per produrre pietra.

Il modello aggregato non comprende percorsi individuali, trasporto merci, commercio o politiche. I valori sono parametri ludici.
