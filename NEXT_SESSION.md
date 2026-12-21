# Ripresa del progetto

Verificare il ramo sviluppo/sessioni-sincronizzazione rispetto a main. I test ora includono revoca sul server, due browser indipendenti, conferma della dedica dopo una disconnessione e ripresa AI. Non provare l’apertura con il destinatario reale. Usare il test isolato tests/browser.mjs. Prima del rilascio leggere le note su sessioni e quote in SECURITY e COSTS_AND_LIMITS.

## Riferimento precedente

1. Per usare l’app basta [aprire la biblioteca](https://biblioteca-di-famiglia-ai.vercel.app). La postazione di sviluppo può restare spenta.
2. Per il codice aprire in Cursor la cartella clonata dal [repository pubblico](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai). Seguire AGENTS e SETUP. Il ramo di riferimento è main. Il codice pubblicato su Vercel corrisponde a fb32062, seguito da documentazione.
3. Controllare gh auth status, git remote -v, git status -sb, git fetch origin, git log -5 --oneline e gh run list --limit 3. Confrontare con origin/main. Usare git pull --ff-only su copia pulita e compatibile. Creare un ramo per il prossimo intervento.
4. Con Node 24, eseguire npm ci, npm test, npm run lint, npm run build e npm run typecheck. Seguire SETUP per Chromium, WebKit e il ripristino. Le verifiche non richiedono credenziali reali. Vietato copiare contenuti personali nei commit.
5. Il prossimo obiettivo è misurare qualità e tempi su telefoni fisici con testi di prova, poi migliorare la fedeltà degli elaborati. Consultare TEST_REPORT e TASKS. Evitare di consumare la prima apertura natalizia. Nessun upgrade o servizio a pagamento. Verificare le condizioni di trattamento prima di inviare documenti a un nuovo fornitore.
