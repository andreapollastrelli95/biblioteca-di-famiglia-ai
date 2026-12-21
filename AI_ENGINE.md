# Motore di studio

## Uso e riservatezza

Scegli **Genera anche la scheda AI sul dispositivo** durante l’inserimento oppure **Genera la scheda AI** da un titolo esistente. La prima esecuzione richiede una connessione adatta a circa 440 MB di file. Se il browser elimina i dati, il download può ripetersi. I pesi sono pubblici. Il dispositivo elabora i brani con un worker dedicato. L’archivio privato su Vercel contiene gli elaborati salvati e gli MP3. Le conversazioni con l’AI restano in memoria per la sola schermata. La funzione Cerca ha una cronologia separata per profilo.

L’[analisi dei servizi e dei vincoli](AI_PROVIDERS.md) descrive i destinatari dei dati, le condizioni italiane e le alternative. Nessuna chiave cloud di inferenza è configurata. Non inviare in automatico domande o documenti a un altro fornitore in caso di errore.

## Flusso

1. Tesseract legge la foto in italiano. ZXing e il controllo ISBN aiutano a identificare l’edizione. È possibile chiedere al catalogo Open Library titolo, autore, ISBN e descrizione pubblica. Il catalogo è incompleto, anche per titoli italiani. Una ricerca ambigua richiede conferma.
2. Una copertina senza descrizione, indice o testo sufficiente non autorizza una ricostruzione del contenuto. Aggiungere materiale. La descrizione pubblica può riferirsi all’opera nel suo insieme, anche in un’altra lingua.
3. Il modulo src/lib/ai.ts isola il contratto Provider, i prompt, il recupero dei brani e i controlli di formato. Il worker usa Qwen3 0.6B quantizzato Q4 tramite Transformers.js e ONNX Runtime. La revisione dei pesi è fissata in public/ai-worker.js. La GPU è sperimentale, con tentativo su CPU se l’avvio non riesce. Il modello si libera dopo due minuti di inattività.
4. Si elabora un testo fino a 2.600 caratteri o un campione di quattro porzioni dichiarato nella scheda. Lo studio comprende sintesi, analisi, collegamenti tra concetti e applicazioni, domande e risposte. Ogni parte viene salvata separatamente. Con lo stesso motore, **Riprendi lo studio** continua dalla prima parte mancante anche su un altro dispositivo. Durante il calcolo la PWA deve restare aperta. Su CPU possono servire diversi minuti.
5. Le coppie domanda-risposta vengono controllate per formato. Se non ci sono almeno due risposte distinte, il ripasso usa completamenti ricavati dal materiale. In quel caso il podcast integra la sintesi AI con un esercizio guidato. Il controllo non verifica la verità delle risposte. Le due tracce usano meSpeak e una codifica MP3. La seconda è una voce sintetica a due intonazioni. Senza AI il primo MP3 legge gli estratti e l’eventuale secondo usa domande guidate.
6. Il Bibliotecario recupera fino a quattro estratti tra i libri ammessi dalla selezione. Mostra direttamente i riferimenti e i passaggi in ingresso. Usa l’ultimo scambio per interpretare il turno successivo. Il confronto tra autori è una lettura dei brani scelti. Le note private e il diario non sono inseriti nei prompt. Il modello non può invocare strumenti. Verificare sempre le risposte.

## Verifica delle risposte

La scheda e la conversazione evidenziano quantità scritte in cifre assenti dai brani e riferimenti numerici fra parentesi quadre fuori dall’intervallo disponibile. Il confronto è letterale. Dodici scritto in lettere e 12 in cifre possono produrre un avviso. Il controllo non rileva nomi errati, inversioni di significato o un rimando esistente usato nel contesto sbagliato. Aprire sempre i brani per verificare.

## Estensioni

I connettori facoltativi sono in src/lib/cloud-ai.ts. Il server accetta una sola destinazione fra quelle ammesse, dopo autenticazione e conferma esplicita nella schermata. Sono disattivati senza la configurazione lato server, il piano gratuito va verificato nell’account prima di qualsiasi uso. Nessun fallback remoto. Un nuovo motore deve implementare Provider, gestire l’annullamento e superare le prove di isolamento e formato. Nessuna credenziale in bundle, browser o repository.

Per il test completo locale, dopo la build, installare Chromium per Playwright ed eseguire `node tests/local-model.mjs` con porta 39571 libera. Il test usa una frase inventata e una cache di prova in tmp. La CI usa il test breve tests/worker-live.mjs sul dominio pubblico soltanto se il messaggio del commit contiene il marcatore tra parentesi quadre indicato nel workflow. Le altre prove non dipendono dal download dei pesi.
