# Lettura in famiglia · 22 dicembre 2026

L’applicazione espone la biblioteca dopo il login. Il contenuto editoriale viaggia con la risposta privata iniziale. La scheda non effettua richieste a un modello. La copertina JPEG richiede una sessione valida. Il server non espone stati di lettura, diario, appunti o versioni. Il gesto di apertura della dedica resta riservato al destinatario. In produzione non provarlo.

## Riprendere un lotto di schede

Lavorare sul PC autorizzato o su una copia privata protetta. Un clone pubblico non include segreti, testi, scelte di lettura o fotografie. Non usare dati veri nei test GitHub. Collegare la CLI al solo progetto esistente indicato in CATALOGO.md. Usare il blocco PowerShell di quel documento per impostare gli identificatori di progetto in memoria. Sostituire il comando seed con quello seguente, dalla radice del progetto.

```powershell
vercel env run -e production --project $p.projectId -- node --import tsx scripts/lettura.ts --dry-run
```

La cartella esclusa dal repository private/lettura contiene edizioni.json, un elenco verificato di edizioni, i JPEG per ISBN, la provenienza delle immagini e un file ISBN.json per ogni analisi. Per riprendere lavorare sulle opere senza analisi. Non inviare materiali personali a terzi. Controllare edizione italiana e anno originale, confrontare titolo, autore e ISBN comprese varianti tradotte. Raccogliere testi consentiti, indici, anteprime, interviste e critica. Distinguere le informazioni dell’opera dalle proprie applicazioni. Indicare il grado di accesso e le lacune in scope. Non inventare casi, citazioni o dettagli. Per i romanzi segnalare eventuali anticipazioni.

Seguire src/lib/essay.ts. La scheda si compone di intestazione e tempo stimato, flash, argomentazione, dieci concetti spiegati, casi, interpretazione pratica, azioni, giudizio critico, tre idee da ricordare, consiglio di lettura e fonti. La versione estesa aggiunge un approfondimento critico originale. Le cinque viste usano combinazioni diverse dei testi memorizzati per evitare copie incoerenti. Il copione discorsivo di 250–300 parole è un campo separato. Non generare MP3 in batch.

Verificare il riepilogo della simulazione e sostituire --dry-run con --apply solo per un lotto controllato. Lo script preserva le schede già presenti, verifica la copia DPAPI, confronta ETag e rilegge l’intero archivio. Un errore dopo la scrittura richiede prima una nuova simulazione. Mai forzare la revisione. Per una verifica indipendente confrontare il contenuto con il backup dello stesso utente Windows. GitHub non è il backup del Blob.

## Servizi esterni

Le [condizioni Gemini](https://ai.google.dev/gemini-api/terms) limitano l'uso ad attività professionali e richiedono servizi a pagamento per i client offerti nello SEE. [L’Italia compare nelle regioni servite](https://ai.google.dev/gemini-api/docs/available-regions). Il [listino](https://ai.google.dev/gemini-api/docs/pricing) indica gratuità per Flash TTS 3.8 e Flash TTS 3.1 Preview, ma non autorizza questo uso familiare. La [guida vocale](https://ai.google.dev/gemini-api/docs/speech-generation) segnala Flash TTS e Flash-Lite TTS 3.8, supporto italiano, WAV o PCM lineare mono a 24 kHz di default. Occorrerebbe la conversione in MP3. Le [quote](https://ai.google.dev/gemini-api/docs/rate-limits) sono legate al progetto. Nessuna chiamata a Google, nessuna fatturazione, nessun modello multimodale autorizzato per questo caso.

Solo il profilo amministrativo può sostituire o rimuovere la chiave. Il server cifra con AES-256-GCM e deriva la chiave di cifratura dal segreto di produzione tramite HKDF. Una rotazione richiede il reinserimento. Verifica connessione controlla il contenitore locale al server e dichiara il blocco della rete. Nessun contenuto inviato a Google. Le foto, i PDF e i risultati OCR restano nella scheda del browser fino alla chiusura del modulo. La ripresa dopo ricarica e l’inserimento automatico di opere sconosciute non sono disponibili.

La funzione protetta di generazione audio usa meSpeak italiano e LAME a 64 kbit/s. Non scrive sullo storage. La mappa dei Blob URL vive nella pagina e viene rilasciata all’uscita. Il limite applicativo è cinque generazioni al minuto per utente per istanza, con durata massima della funzione impostata a 60 secondi, entro i [limiti Vercel](https://vercel.com/docs/functions/limitations). Il browser nativo gestisce lo schermo bloccato ove supportato.
