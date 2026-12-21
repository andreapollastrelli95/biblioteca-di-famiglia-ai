# Gestione della biblioteca
## Accesso e riservatezza
Il codice di famiglia apre l’area condivisa ed è distinto dai due codici personali. Chi lo possiede può consultare e aggiornare la raccolta comune. Per il tuo spazio privato esci dal profilo comune e scegli **Usa un codice personale**. Il regalo iniziale richiede il codice personale del destinatario. Non condividere il codice amministrativo.

I due codici locali sono in `private/accessi.txt`. Consegna al destinatario soltanto il suo codice, separatamente dal biglietto. Non caricare la cartella privata, i codici o le variabili d’ambiente in GitHub o in chat. L’accesso dura fino a 30 giorni salvo uscita. In caso di perdita, genera una nuova configurazione e ruota la chiave di firma per invalidare tutte le sessioni. Conserva l’ordine dei due profili perché i dati seguono la posizione.

La prima iniziale dà accesso a **Impostazioni**. Il primo profilo vede anche **Stato del sistema**. Il conteggio dello spazio online richiede una lettura dello storage. L’archivio locale e quello online sono distinti.

## Backup e recupero
- Prima di importazioni consistenti apri Impostazioni e **Scarica backup**. Ripeti per ogni profilo se vuoi conservare entrambe le parti private. Il file ZIP non è cifrato. Salvalo in uno spazio personale protetto. L’orario mostrato indica la richiesta di download.
- Lo ZIP contiene catalogo e diario comuni, dati del solo profilo attivo, immagini e MP3. Esclude codici, configurazione, dedica e sorgenti originali. Conserva separatamente gli originali.
- Verifica l’apertura dello ZIP e la presenza di catalogo.json. Da **Ripristina da ZIP** scegli il file dello stesso profilo e conferma l’aggiunta delle schede mancanti. I dati esistenti prevalgono. Le preferenze, le statistiche aggregate e le ricerche del profilo corrente restano invariate. Soglia di ripristino 250 MB non compressi. Oltre dieci libri il menu consente di esportare parti da dieci. Scaricale tutte senza cambiare la biblioteca e ripristina i file uno alla volta. Un backup parziale non aggiorna la data dell’ultimo download completo.
- Per un recupero esatto in locale, con server fermo, conserva una copia protetta dell’intera cartella private e della configurazione locale. Non usare il repository come backup dei contenuti.

## Importazione
Per le analisi precedenti usa Aggiungi, poi Documenti o testo. Non esiste un collegamento attivo ai progetti ChatGPT. L’[esportazione ufficiale](https://help.openai.com/en/articles/7260999-how-do-i-export-my-chatgpt-history-and-data) può contenere conversazioni estranee. Seleziona prima solo le conversazioni bibliografiche. Il lettore JSON segue il ramo attivo delle risposte dell’assistente, una conversazione per scheda. Verifica e scarta quelle estranee prima di salvare.
Il testo delle schede è condiviso. Nessun recupero automatico di URL arbitrari. La ricerca esterna facoltativa comunica titolo o ISBN a Open Library.

## Spazio e AI
Per risparmiare spazio disattiva **Salva anche gli MP3** e crea l’audio solo quando serve. **Misura lo spazio** mostra l’occupazione di questo archivio. Il limite complessivo è condiviso con il team. Controlla [le stime](COSTS_AND_LIMITS.md) prima di importazioni consistenti.

La generazione è facoltativa e usa il dispositivo corrente. Le opzioni di inserimento si ricordano nella scheda del browser. Un telefono con memoria insufficiente può usare le schede preparate da un altro dispositivo. La GPU è sperimentale e si può disabilitare. I connettori esterni sono spenti. Leggi [dati e trattamento](AI_PROVIDERS.md) prima di valutarne l’attivazione.

## Manutenzione
La prima volta dopo l’aggiornamento delle sessioni occorre inserire di nuovo il proprio codice. Uscire da un dispositivo lascia connessi gli altri. Verificare che l’uscita si sia conclusa prima di consegnare un dispositivo condiviso.

Se compare un conflitto fra dispositivi conserva le modifiche testuali non salvate, ricarica e riapplicale. Per un audio mancante apri la scheda e premi **Crea MP3**. Se una foto non è leggibile riprova con luce uniforme o inserisci il titolo. Evita materiali sensibili e usa solo documenti che hai diritto di condividere.
Per distribuzione e cambio computer segui [SETUP](SETUP.md).
