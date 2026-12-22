# Punto di ripresa · 22 dicembre 2026

## Migrazione storage · candidato D1

Ramo sviluppo/storage-d1 derivato da sviluppo/cultura. Consultare [MIGRAZIONE_STORAGE](MIGRAZIONE_STORAGE.md). L’account Cloudflare mostra quattro database D1. R2 non è attivo. Nessuna risorsa remota creata. Implementato adattatore D1 con cifratura, batch atomici, checksum in migrazione, avviso di spazio e lettura delle copertine con cache per impronta. Conservati formato di archivio, protezione delle sessioni e chiavi vocali. Inserimento e modifica bibliografica sono riservati all’amministratore.

Il backup DPAPI r15 è stato riletto e trasferito in SQLite isolato, con cinque integrazioni. Rubrica libraria confermata a 87 record e 86 copertine, analisi e copioni. Export BFA cifrato verificato. Il Blob pubblico continua a rifiutare la lettura del catalogo. Il contenuto remoto è di 187.045 byte e il backup ricostruito di 187.034. I checksum dei nomi delle 86 copertine coincidono. La revisione più recente non è verificabile. Nessun ripristino di produzione effettuato.

La [build candidata](https://vercel.com/andrea-a095/biblioteca-di-famiglia-ai/12aQqNTBKVTEadJ7abrUtaFG9Tdf) è Ready per il codice 180ae4c. Il [workflow GitHub](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50943007535) è superato. Confermati 200 per home e manifest e 401 per catalogo, stato dello storage e configurazione vocale anonimi. Il dominio stabile serve ancora il deployment precedente.

La copia SQLite ottimizzata contiene 87 oggetti, 10.060.746 byte cifrati e un file fisico di 13.651.968 byte. Copertine 86 con 18 varianti accettate e 130.838 byte risparmiati. La seconda importazione ha aggiunto zero oggetti e riletto tutti gli 87. Export BFA privato di 13.598.070 byte riletto con checksum. La verifica con passphrase errata fallisce prima di estrarre dati. Il browser desktop e l’emulazione iPhone hanno verificato catalogo, accessi, rifiuto delle modifiche per la famiglia, scritture amministrative e persistenza dopo il riavvio.

24 test unitari, lint, tipi, build, Chromium e WebKit in CI. In Chromium con profilo iPhone, Nicola ha generato e riprodotto il copione di riferimento di 110,59 secondi usando la copia SQLite ottimizzata. Un primo copione ha superato il timeout nel test locale. I tempi su Vercel con D1 remoto e il comportamento su iPhone fisico restano da misurare. Nessuna traccia è stata scritta nello storage.

Prossima azione. Confermare il piano D1 Free e ottenere approvazione per configurare il database dedicato in UE e le credenziali server. La scrittura cloud dipende dalla verifica dell’origine live. Applicare la procedura di MIGRAZIONE_STORAGE, quindi collaudare con D1 remoto e chiedere l’approvazione per spostare il dominio. Non consumare il primo accesso reale del destinatario.

## Consegna più recente

- Codice applicativo fc492e9 sul ramo [sviluppo/cultura](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/tree/sviluppo/cultura). Candidato [Ready su Vercel](https://vercel.com/andrea-a095/biblioteca-di-famiglia-ai/Di7dnhnNcryf84jgDrBtoUvN84RL), pubblicato senza spostare il dominio di famiglia. Risposte del candidato 200 per home e manifest, 401 per catalogo e impostazioni audio senza accesso.
- [CI applicativa superata](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50939815982). 21 test, lint, tipi, build, audit dipendenze, Chromium e WebKit iPhone emulato. Prova di ascolto reale via Chromium con Nicola, 110,59 secondi. Riapertura della scheda e riuso della traccia senza nuova richiesta. Seconda prova decodificata con FFmpeg, 111,72 secondi.
- Archivio QA r17 con cinque schede integrate. Desktop e iPhone emulato confermano copertine, indice, selettore, testo e assenza di invii a terzi. Simulazione ripetuta con zero nuove scritture. Manifest e inventario nei file ignorati private/cultura.json e private/cultura-stato.json. Restano 81 analisi da integrare e un record senza identificazione. Le 86 analisi originali restano disponibili nella copia cifrata.
- Produzione precedente ancora collegata al dominio stabile. L’accesso fallisce con 503 a causa del Blob sospeso. I metadati mostrano 88 oggetti per circa 10,18 MB. Non è stato possibile rilasciare o applicare il nuovo manifest senza una lettura verificabile dell’archivio. Nessun costo attivato. Nessuna prova su iPhone fisico o con credenziali ElevenLabs reali.

### Riprendere dopo lo sblocco

1. Controllare lo stato del solo store della Biblioteca mediante Vercel CLI. Se ancora sospeso, lasciare il candidato separato e preservare la copia DPAPI della revisione 15. Non creare uno store per aggirare il limite.
2. Quando è nuovamente leggibile, verificare la revisione reale e completare un backup preventivo con scripts/seed.ts --backup sul progetto di produzione. Conservare eventuali scritture successive alla revisione 15.
3. Eseguire il collaudo con amministratore o accesso comune. Mai usare il profilo del destinatario. Pubblicare prima lo schema compatibile, poi simulare e applicare scripts/cultura.ts sullo stesso progetto. Conservare l’ETag. Rileggere e verificare idempotenza, MP3 e accesso dal dominio stabile.
4. Proseguire la revisione editoriale con il manifest privato, dando priorità ai casi con fonti limitate. Rivedere i contatori Blob e ripetere una prova Safari su un iPhone fisico. Usare [le indicazioni Vercel sui limiti Hobby](https://vercel.com/docs/vercel-blob/usage-and-pricing#hobby) per pianificare il collaudo, senza prove massive in produzione.

Il ramo sviluppo/cultura parte da 815f745. Rilascio online precedente 14f05dc. Backup Git verificato e file di lavoro non committati copiati sotto private/backups/subentro-*. Prima di intervenire è stata verificata la revisione 15 ricostruibile dal backup DPAPI della revisione 14 e dalle cinque schede aggiunte in seguito. Risultato 87 libri, 86 copertine, 86 analisi e copioni. Nessuna generazione attiva. Una scheda storica resta priva di identificazione certa.

## Blocco di produzione

Il deployment risulta Ready. La richiesta di accesso amministrativo risponde 503. Il Blob dedicato riporta limits-exceeded-suspended e la lettura restituisce 403. La CLI conferma che i metadati restano raggiungibili. Il nuovo backup cloud non è quindi leggibile. Conservare il backup precedente e la ricostruzione verificabile. Nessun acquisto e nessuna modifica a store, ruoli o domini. Un semplice redeploy non ripristina lo storage.

## Lavoro verificato in locale

Backup r15 ricostruito e verificato in DPAPI con 87 record e 86 allegati. I file originali r14 e i 5 supplementi r15 restano separati. Test reale Nicola su un copione esistente, MP3 decodificato a 111,72 secondi, 782.040 byte. Caricamento e inferenza circa 123 secondi sul PC di sviluppo. Le risorse pubbliche versionate corrispondono per dimensioni ai file di AUDIO STUDIO AI. I digest sono verificati prima del caricamento. La traccia resta temporanea in memoria, recuperabile nella stessa sessione. Le prove non hanno generato tutto il catalogo.

Il renderer opzionale consente sette integrazioni. Tre schede curate nel manifest privato, senza modifica ai testi esistenti. Lo script scripts/cultura.ts legge private/cultura.json con --dry-run o --apply, aggiorna per ISBN con backup e precondizione e salta i contenuti identici. Non includere manifest o catalogo in Git. Le integrazioni degli altri libri richiedono riscontri editoriali.

Impostazioni ElevenLabs separate da Gemini. Il server accetta una chiave solo dopo verifica del piano Free e del blocco dell’estensione. Verifica di nuovo quota e piano prima di generare. La voce è alternativa esplicita con comunicazione della trasmissione del copione. Nessun account o piano creato. Da convalidare l’integrazione con una chiave Free autorizzata. I test usano risposte simulate del fornitore.

## Decisioni

Motore Nicola sul server della biblioteca, caricato al primo ascolto. meSpeak disponibile quale riserva selezionabile. Nessun collegamento a Neon e nessun cambio di backend. Il modello non è parte del frontend. Il precedente requisito «nessun MP3 permanente» è conservato. L’archiviazione riguarda i copioni e le impostazioni, con riuso dell’audio nella sessione.

## Ripresa

Eseguire git status -sb e rileggere il blocco più recente di questo documento. Ripartire dai file del ramo corrente. Verificare che il Blob sia tornato disponibile prima di una scrittura o pubblicazione che dipenda da esso. Non usare il profilo del destinatario per le prove.
