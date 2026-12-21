# Consegna del 21 dicembre 2026

## Aggiornamento in collaudo

Dal ramo sviluppo/sessioni-sincronizzazione si introducono registro privato delle sessioni, conferma separata del regalo, sincronizzazione al ritorno e avanzamento AI salvato a ogni fase. I cookie emessi dalla versione precedente richiederanno un nuovo accesso. Nessuna modifica alle credenziali o allo schema del catalogo. Il biglietto e il QR sono già pronti nella cartella locale esclusa da Git. Verificare su Vercel la versione effettivamente distribuita prima di riprendere.

## Rilascio precedente

La versione funzionale [fb32062](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/commit/fb32062e439f4bf1a6453deb0fba82c5b832542e) è distribuita sul progetto Vercel dedicato. Il commit di consegna contiene solo documenti. Usare main come riferimento dopo l’integrazione da sviluppo/online-ai. GitHub non distribuisce automaticamente. Non ricaricare la cartella di lavoro su Vercel.

## Stato verificato
- [Sito](https://biblioteca-di-famiglia-ai.vercel.app) e [deployment di produzione](https://vercel.com/andrea-a095/biblioteca-di-famiglia-ai/5nWxD7nEyFq6birjBCFwsXeeu5vY) pronti. Configurazione sensibile solo in produzione. Codici personali esclusi da Git e dalla rete. Il primo accesso del destinatario è ancora disponibile. Non entrare nella sua interfaccia per effettuare prove.
- Archivio Vercel Blob privato con accesso solo dal server. Apertura con browser e due sessioni indipendenti, isolamento e salvataggio reversibile dell’amministratore confermati. Nessun libro di prova in produzione. File ignorati e dati personali non sono necessari al collaudo.
- In produzione OCR, catalogo, AI facoltativa sul dispositivo, chat, MP3, studio, backup. Connettori remoti non configurati. Nessun servizio a pagamento. Nessuna azione su altri progetti. Per i dettagli leggere PROJECT_STATUS, TEST_REPORT, COSTS_AND_LIMITS e AI_PROVIDERS.
- Motore e interfaccia in src/lib/ai.ts, public/ai-worker.js e src/app/Study.tsx. Archivio in src/lib/storage.ts, codec.ts, patch.ts e nella route API. Una risposta AI non è una fonte. Il controllo delle coppie di domande non previene gli errori fattuali.

## Procedura
Prima di scrivere verificare identità, ramo corrente, ultimo commit remoto, stato e istruzioni in AGENTS e SETUP. Se il ramo remoto è avanzato, integrare senza perdere modifiche locali. Nessun segreto di produzione per la seconda postazione. Non sostituire i file privati. Il modello richiede un download pubblico e può impiegare molti minuti. La ripresa parte da NEXT_SESSION e TASKS.
