## 22 dicembre 2026 · sospensione Blob e candidato audio

Riprendere da [HANDOFF_AI.md](HANDOFF_AI.md) sul ramo sviluppo/cultura. La versione applicativa candidata è Ready e il dominio stabile usa il rilascio precedente. Lo store privato è sospeso per quota. Non promuovere o importare prima della rilettura e di un backup. Il catalogo è ricostruibile alla revisione 15. Le elaborazioni aggiuntive verificate in locale sono salvate fuori da Git.

## 22 dicembre 2026 · punto di ripresa corrente

In Cursor su un altro computer usare un clone pulito del ramo main, Node 24, npm ci e dati sintetici per i test. Seguire AGENTS.md. Il sito è già operativo. Evitare di eseguire il setup sull’archivio di produzione. Il materiale locale escluso e i backup DPAPI rimangono sulla postazione originale. Per la consultazione da un altro dispositivo basta il sito.

1. Controllare il commit remoto e il rapporto finale nella prima sezione di TEST_REPORT.md. Ultimo codice distribuito 14f05dc. Revisione privata 15. La simulazione salta tutte le 50 aggiunte e non modifica nulla.
2. Non ripetere i lotti. L’unico record in sospeso ha titolo illeggibile e metadati insufficienti. Occorre un’identificazione certa prima di qualunque modifica. Nessun recupero automatico o cancellazione.
3. Per eventuali integrazioni editoriali verificare le fonti e il livello di accesso delle singole schede. Lo script attuale protegge le elaborazioni già presenti. Per correzioni preparare una modifica mirata con backup, confronto e rilettura.
4. Restano da verificare Safari su un iPhone fisico e la riproduzione a schermo bloccato. Non consumare il primo accesso del destinatario e non generare tracce in massa. Le regole di Gemini impediscono l’inserimento automatico nel contesto attuale.

Le sezioni seguenti sono storiche.

## Lettura · revisione 13 confermata

Completate e rilette 71 schede, comprese le prime 35 nuove edizioni. Restano i numeri 36–50 e un record storico non identificabile. Verificare sempre la revisione attuale e riprendere da LETTURA.md. I copioni sono testo. Il lotto non crea audio né modifica i profili. Codice in produzione 14f05dc.

## Lettura · verifica della revisione 11

Produzione aggiornata al codice 14f05dc. Prove riuscite su Chromium, WebKit con profilo iPhone simulato e sito pubblico. Nessun test con telefono fisico. Risposta di lettura compressa verificata su due ampiezze. Una prova MP3 su richiesta di 119,80 secondi in produzione. Nessuna traccia permanente.

Lotti completati per le opere identificabili della raccolta iniziale e i primi 15 numeri della nuova lista. Riprendere dal n. 16 verificando prima la presenza delle analisi già scritte. Un record storico privo di identificativi rimane invariato. Usare LETTURA.md. Le indicazioni sui vecchi pannelli e sui modelli locali nelle note storiche sono superate.

## Checkpoint · consultazione privata

Il codice dde3e39 è stato pubblicato. Il caricamento ha riconciliato l’intero gruppo di nuove edizioni. Dati personali esclusi da Git. Seguire LETTURA.md per proseguire le analisi in lotti. La versione sul server mantiene il primo accesso e non include audio statico. Per il collaudo eseguire tests/reader.mjs dopo la build, in aggiunta alle prove unitarie. I test browser.mjs e restore.mjs sono storici e riguardano il flusso dismesso.

## Lettura · versione del 22 dicembre 2026

La specifica corrente sostituisce le precedenti. Consultazione immediata e sola lettura dei dati condivisi, strumenti di studio e diario rimossi dallo schermo, accessi e dati conservati. La voce italiana meSpeak è su richiesta. Nessuna chiamata a Gemini per ragioni contrattuali. Il modulo aggiunta riconosce le opere già disponibili in locale. Non inserisce opere nuove. Il comando scripts/lettura.ts valida edizioni e analisi fuori dal repository. Prima di scrivere il catalogo distribuire lo schema compatibile. Le note successive sono storiche.

# Ripresa del progetto

Il ramo sviluppo/catalogo-iniziale è integrato in main. L’applicazione distribuita corrisponde a 79837e0. Il commit di consegna aggiorna soltanto i documenti. Le copie di sicurezza precedenti e successive all’importazione sono cifrate e sono state rilette sul PC autorizzato.

Per importare altre schede leggere [CATALOGO.md](CATALOGO.md). Conservare il campo facoltativo guide durante modifiche, migrazioni e ripristini. Dopo l’importazione evitare il ritorno a versioni che non lo riconoscono. Una simulazione con lo stesso manifest deve indicare zero nuove schede. Non usare dati di produzione nei test automatici.

Per l’accesso ordinario usare **Codice di famiglia**. Per controllare le funzioni amministrative scegliere **Usa un codice personale**. Non provare l’accesso reale del destinatario. Il test browser crea codici effimeri ed esegue entrambe le modalità. Lo stato comune è distinto da entrambi i profili. Conservare il supporto all’attributo family e agli autori con indice 2 nei rilasci successivi.

Il ramo sviluppo/sessioni-sincronizzazione è integrato in main. I test includono revoca sul server, due contesti indipendenti, conferma della dedica dopo una disconnessione e ripresa AI. Non provare l’apertura con il destinatario reale. Usare il test isolato tests/browser.mjs. Prima di altri rilasci leggere SECURITY e COSTS_AND_LIMITS.

## Come continuare

Per la versione pubblicata controllare HANDOFF. Per la verifica online usare l’accesso comune o quello amministrativo. Per le prove sulla dedica usare esclusivamente i profili sintetici. Il salvataggio con ETag debole richiede la conferma della versione forte. Non rimuovere ifMatch.

Lo storage privato è connesso esclusivamente a Production. Per i test locali usare l’archivio isolato fornito dagli script. Non usare il recupero delle variabili Vercel per preparare una seconda postazione.

1. Per usare l’app basta [aprire la biblioteca](https://biblioteca-di-famiglia-ai.vercel.app). La postazione di sviluppo può restare spenta.
2. Aprire la cartella originale già collegata al [repository pubblico](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai). Seguire AGENTS e SETUP. Il ramo di riferimento è main. Controllare la versione pubblicata in HANDOFF.
3. Controllare gh auth status, git remote -v, git status -sb, git fetch origin, git log -5 --oneline e gh run list --limit 3. Confrontare con origin/main. Usare git pull --ff-only su copia pulita e compatibile. Creare un ramo per il prossimo intervento.
4. Con Node 24, eseguire npm ci, npm test, npm run lint, npm run build e npm run typecheck. Seguire SETUP per Chromium, WebKit e il ripristino. Le verifiche non richiedono credenziali reali. Vietato copiare contenuti personali nei commit.
5. Il prossimo obiettivo è misurare qualità e tempi su telefoni fisici con testi di prova, poi migliorare la fedeltà degli elaborati. Consultare TEST_REPORT e TASKS. Evitare di consumare la prima apertura natalizia. Nessun upgrade o servizio a pagamento. Verificare le condizioni di trattamento prima di inviare documenti a un nuovo fornitore.
