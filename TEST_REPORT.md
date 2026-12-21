# Rapporto del 21 dicembre 2026
## Risultati
- Installazione con lock, build Next.js 16.5.3, TypeScript, lint e cinque test unitari riusciti. npm audit --omit=dev ha rilevato zero vulnerabilità note nelle dipendenze operative al controllo. Scanner in indice e hook attivi. Nessun segreto rilevato tra i file selezionati.
- [GitHub Actions](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50870621101) riuscita su b0cb3e0, incluso WebKit 390 × 844 sotto Linux. Clone separato di questo commit in Windows, npm ci offline, test e build riusciti senza file riservati. Non è stato usato un secondo computer fisico.
- Su Windows WebKit non parte. Chromium desktop e mobile simulato passano. Axe WCAG A/AA e 2.1 su login e home senza violazioni rilevate. Non certifica l’accessibilità dell’intero prodotto.
- Prove E2E con profili sintetici. Verificati blocco anonimo e origine errata, assegnazione delle note, logout e successivo rifiuto del file, regalo mostrato una sola volta, inserimento testuale, sintesi estrattiva, codifica e riproduzione MP3, Range, pausa e ripresa, ricerca singola e tra più opere, copertina OCR sintetica, cinque immagini aggiunte in una nuova versione, indice in PDF testuale, duplicato, ZIP e ripristino sul catalogo esistente, pagina senza rete. Avviso Tesseract sul file facoltativo ita.special-words, riconoscimento del titolo riuscito. La prova estesa controlla anche che la traccia a due tonalità sia distinta.
- Test di Open Library su titolo di pubblico dominio riuscito. Disponibilità di ogni edizione NON VERIFICATA.
- Schema SQL alternativo verificato in PGlite con ruoli simulati, tre utenti e due famiglie. RLS su schede, profili e oggetti, rifiuto dell’accesso anonimo e delle scritture tra famiglie. Integrazione Supabase reale NON VERIFICATA.
- Indirizzo di produzione e risorse pubbliche raggiungibili. API file e stato rifiutano visitatori anonimi. Login cloud e persistenza Blob NON VERIFICATI finché manca la configurazione privata. QR letto dal rendering del PDF A5 e dal PNG, confronto esatto con URL HTTPS. Nessun token o codice nel QR.

## Ultime verifiche sul codice 1c88d36
- [Seconda esecuzione GitHub Actions](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50871798348) riuscita su questo commit, inclusi Chromium e WebKit.
- Secondo deploy READY. Browser anonimo su URL stabile, HTTP 200 sulla pagina, manifest, icona e worker. Risposte private no-store, 401 su file e stato e 503 sul catalogo per configurazione assente. QR ricontrollato. Nessun login di produzione dichiarato.
- Avvio Windows su loopback. Provati accesso e logout sui due profili locali senza scrivere dati né consumare la dedica.
- Ripristino su archivio locale vuoto da ZIP sintetico, confronto delle schede, dei progressi e delle impronte di entrambe le tracce superato. Confermati errore 409 su revisione obsoleta, riconoscimento del fronte e del retro sintetici, livello 2, anteprima di due analisi JSON prima del salvataggio. Codifica e riproduzione della traccia breve provate. Qualità del dialogo NON VERIFICATA.

## Prove mancanti
NON VERIFICATI iPhone fisico, Android reale, installazione, modalità automobile, Bluetooth, schermo bloccato, HEIC reale, barcode fisico, scansioni PDF multipagina, anteprima ambigua reale, audio prolungato, prestazioni sotto carico e conflitti tra scritture in produzione. Nessuna prova API Gemini, esaurimento quote o ripartenza di un worker autonomo. La voce non ha ricevuto una valutazione umana.

## Autovalutazione tecnica
Stime di copertura e qualità della versione provata, non misure dei fornitori. Lo zero AI indica funzione non disponibile. L’obiettivo 95 non è raggiunto.

| Area | /100 | Evidenza e limite |
|---|---:|---|
| Design | 86 | Identità e impaginazione verificate su due dimensioni |
| Esperienza | 77 | Flussi principali collaudati, verifiche manuali dei dati |
| Semplicità | 80 | Scanner diretto, accesso con codice lungo |
| Funzioni | 57 | Catalogo e ripasso operativi in locale, cloud sospeso |
| AI | 0 | Disattivata, qualità del modello NON VERIFICATA |
| Fonti | 69 | Estratti tracciabili, OCR e catalogo da controllare |
| Audio | 57 | MP3 e ripresa reali, timbro sintetico |
| iPhone | 55 | WebKit simulato, dispositivo NON VERIFICATO |
| Sicurezza | 73 | Isolamento locale provato, nessun audit indipendente |
| Prestazioni | 64 | Immagini compresse, OCR locale, catalogo monolitico |
| Manutenibilità | 72 | Moduli tipizzati e CI, componenti UI ancora estesi |
| Continuità | 89 | Clone e build indipendenti, deploy manuale |
| Sostenibilità | 81 | Piani gratuiti e risorse limitate, niente prove di durata |
