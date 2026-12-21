# Collaudo del 21 dicembre 2026

Codice funzionale fb32062. [Controlli del rilascio](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50883179358). Il commit successivo contiene i documenti di consegna.

## Produzione

| Prova | Risultato osservato |
|---|---|
| HTTPS, accessi e QR | Risposta 200 del [sito](https://biblioteca-di-famiglia-ai.vercel.app). Entrambi i QR, PDF renderizzato e PNG, decodificati con lo stesso URL privo di parametri e codici. |
| Segreti | Configurazione di produzione sensibile, chiave di firma dedicata e nessun codice in chiaro nella configurazione remota. Verificata sul dispositivo la corrispondenza di entrambi i codici con i rispettivi hash. Scansione dell’indice e degli oggetti Git raggiungibili, nessuna corrispondenza con i codici, hash, chiave locale e passaggi privati controllati. È una verifica circoscritta, non una certificazione indipendente. |
| Ingresso | Sessioni distinte per entrambi i profili. Prova invalida respinta, 401 senza login, stato amministrativo non accessibile al secondo utente, logout e successiva verifica 401. Verificato anche il modulo reale dell’amministratore in Chromium con richieste in uscita limitate al dominio. Il codice non compare nel corpo della richiesta di accesso. |
| Regalo | Il controllo sul secondo utente ha letto soltanto lo stato dopo autenticazione, senza aprire l’interfaccia del regalo. Prima apertura ancora disponibile. Test completo di apertura singola su profili sintetici separati. |
| Blob e isolamento | Un marcatore temporaneo nelle sole ricerche del primo utente è stato ritrovato da una seconda sessione indipendente dello stesso utente e non era visibile nell’altro profilo. Revisione obsoleta respinta con 409. Ripristino della preferenza originale. La revisione 2 del catalogo privato era ancora presente dopo i rilasci successivi. Non sono stati aggiunti libri, file audio o foto di test in produzione. |
| Mobilità e autonomia | Browser a 390 × 844 con le risorse limitate al dominio cloud. GitHub Actions ha raggiunto il sito e verificato i blocchi di accesso da un computer indipendente, con un test di generazione dal worker pubblico senza inviare il brano. Il PC domestico non ospita l’archivio. Non è stato fisicamente spento. Nessuna prova fra due smartphone fisici. |
| Fonti | La ricerca di un ISBN pubblico tramite l’app ha restituito un’opera e una descrizione. Altri libri possono essere assenti o ambigui. |
| Asset del modello | Risposte 200 per worker, libreria, modulo e binario WebAssembly, con tipi MIME corretti. API di inferenza esterne disattivate. |

## Risultati tecnici

- 11 test automatici, compilazione Next.js, TypeScript, lint e audit delle dipendenze operative superati. L’audit non ha segnalato vulnerabilità note al momento del controllo.
- Prove Chromium e WebKit su Linux in CI. Chromium su Windows in versione desktop e mobile emulata. WebKit locale Windows non disponibile. Axe sui soli ingresso e home senza problemi rilevati sui criteri selezionati. Non costituisce verifica di tutta l’accessibilità.
- Verificati isolamento di note e progressi, revoca locale della sessione all’uscita, foto OCR sintetica, cinque immagini aggiunte in una nuova versione, fronte e retro, PDF testuale, anteprima di più titoli JSON, ISBN, duplicati, ricerca tra libri, MP3 separati, codifica, riproduzione, Range 206, pausa e ripresa, ZIP, ripristino su archivio vuoto, importazione senza duplicati e pagina offline. Avviso Tesseract sul dizionario facoltativo ita.special-words. La lettura delle immagini di prova è riuscita.
- Test delle prime e ultime dieci schede nel backup a gruppi. Catalogo simulato con mille titoli, circa 27,50 MB grezzi e 5,29 MB compressi. Prova locale di decodifica, vista privata e trasmissione delle sole modifiche. I volumi grandi non sono stati caricati sul cloud. Consultare COSTS_AND_LIMITS.
- Verifica precedente con [clone separato](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50870621101) e nuova build in directory isolata. Schema alternativo SQL provato in PGlite con ruoli simulati. Nessun servizio Supabase attivato o modificato.

## Generazione reale e prove controllate

1. Chromium su Windows con pesi Qwen3 0.6B già scaricati. Prova completa su un brano inventato, 746 secondi per quattro parti e due MP3 distinti da 14 e 22 secondi. Dopo 808 secondi totali il Bibliotecario ha indicato correttamente dodici nidi. Nessuna POST a un servizio di inferenza. Risultato precedente alle correzioni di formato.
2. La prova ha anche mostrato errori grammaticali, cambiamenti di significato e domande prive di risposte. Dopo la correzione, lo stesso output malformato ha prodotto tre carte con soluzioni riscontrabili nel materiale e una traccia guidata da 43 secondi. Aggiunto un test di regressione. Le istruzioni sono state accorciate, senza misurare nuovamente la durata dell’intero ciclo. Le sintesi restano bozze da controllare.
3. [Prova remota estesa](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50880391640) interrotta al limite di dieci minuti durante la quarta fase. I test precedenti di quel workflow erano passati. La prova completa è disponibile con node tests/local-model.mjs. La CI facoltativa ora usa un controllo breve contro il worker pubblicato. [Prova remota riuscita](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50882410934) su 58b9516 e ripetuta sul rilascio. Risposta numerica corretta dal sito e nessuna POST.
4. Una prova separata con risposte controllate verifica l’interfaccia di studio, salvataggio, audio, quiz, brani citati, due turni e cancellazione della chat. Non misura la qualità del modello. GPU, prestazioni su smartphone, operatori remoti e fedeltà su libri interi non verificati.

## Autovalutazione tecnica

Punteggi orientativi su 100, distinti dalla copertura in PROJECT_STATUS. L’obiettivo di qualità 95 non è raggiunto.

| Area | Punti | Motivo |
|---|---:|---|
| Design e leggibilità | 86 | Layout desktop e mobile, caratteri grandi e temi |
| Esperienza | 78 | Procedura guidata e recupero parziale, attesa lunga |
| Semplicità | 78 | Una spunta avvia lo studio, primo download impegnativo |
| Funzioni | 74 | Risultati e criteri in PROJECT_STATUS |
| AI | 48 | Generazione reale e chat, italiano e fedeltà ancora incostanti |
| Fonti | 70 | Brani visibili, un catalogo esterno, assenza di confronto sistematico tra edizioni |
| Audio | 62 | MP3 e ripresa reali, intonazione sintetica |
| iPhone | 55 | WebKit emulato, nessun dispositivo fisico |
| Sicurezza | 80 | Prove di accesso e isolamento, assenza di audit esterno |
| Prestazioni | 54 | Catalogo compresso, inferenza lenta e memoria significativa |
| Manutenibilità | 77 | Motore modulare e test, interfaccia da suddividere ulteriormente |
| Continuità | 91 | GitHub, istruzioni per nuove postazioni e ripristino |
| Sostenibilità | 78 | Nessun servizio a pagamento attivato, limiti condivisi e consumi nel tempo da controllare |
