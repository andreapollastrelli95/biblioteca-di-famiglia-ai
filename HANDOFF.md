# Consegna · 21 dicembre 2026, 19.43 CET
Ramo main dopo integrazione lineare da sviluppo/nucleo. Ultimo codice funzionale e distribuito 1c88d36. Il commit successivo aggiorna le verifiche e la consegna. Fasi 1–8 parziali, circa 55% per i flussi locali verificati. Non dichiarare attiva l’app privata online.

Completati sito, ingresso locale, PWA, scanner, archivio, lettore, ripasso a due tonalità, regalo, QR, ripristino e prove SQL isolate. File principali src/app, src/lib, tests, scripts, db e guide. Test unitari, build Windows, clone separato, Chromium, Actions con WebKit su b0cb3e0 e 1c88d36, PGlite e verifica QR. Altri scenari elencati in TEST_REPORT. Secondo deploy READY, accessi cloud ancora disattivati. Eseguito il ripristino su archivio sintetico vuoto. Il launcher Windows consente la ripresa locale. In attesa della configurazione privata.

Blocco attuale: la revisione automatica ha rifiutato il trasferimento della configurazione personale di produzione. Attendere l’autorizzazione specifica del titolare. Nessun segreto in Git. Supabase senza slot. Gemini incompatibile con le condizioni di distribuzione richieste. Vercel Hobby con archivio Blob privato collegato. Non modificare altri progetti.

Prossimo compito: verificare consenso e stato del progetto. Se autorizzato, configurare solo FAMILY_CONFIG come variabile sensibile di produzione, distribuire nuovamente e collaudare accesso, isolamento e storage senza consumare la prima apertura del regalo. Non inviare codici in chiaro. Controllare che URL e QR coincidano. Provare uno smartphone fisico.

Ripresa: git status -sb, git fetch origin, git log -4 --oneline --all, gh run list --limit 3, npm ci, npm run build, npm test. Leggere SETUP e SECURITY. Non presumere che i file ignorati esistano su altre postazioni.
