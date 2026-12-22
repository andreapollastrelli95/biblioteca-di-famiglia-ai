## 22 dicembre 2026 · verifica della versione di lettura

- Rilascio applicativo 14f05dc. [Esecuzione CI](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50926203753) riuscita su Ubuntu con scansione, lint, 19 test, build, tipi, audit, Chromium e WebKit con profilo iPhone 13 simulato. Controlli su dati sintetici di accesso familiare, limitazioni del profilo amministrativo, cifratura e rimozione della chiave, uscita e mancata scrittura durante la consultazione.
- Produzione, revisione 15. Controlli Playwright dal PC autorizzato con un solo profilo amministrativo. 86 schede aperte a 1280 px e altre 86 a 390 px con Chromium. Controllati intestazione, copertina decodificata, pulsante audio, contenuto breve specifico, nove sezioni centrali, fonti, menu delle cinque viste, larghezza e assenza di chiamate generative. Le 86 immagini sono state rilette dal server e riusate in memoria durante il test. La prova mobile con PNG e PDF sintetici ha riconosciuto il libro già presente, senza POST o richieste esterne durante il riconoscimento. Nessun dato di prova nel catalogo.
- Convalida dell’intera risposta autenticata. 86 copioni distinti da 250 a 288 parole. 199 indirizzi di fonte distinti. Cinque viste diverse per ogni scheda, con massimi rispettivamente di 843, 142, 680, 243 e 1136 parole per Sintesi + guida, Flash, Sintesi, Guida e Completa secondo il contatore dell’app. Si tratta di verifiche di struttura e ampiezza. La profondità varia con le fonti e non è stata simulata una lettura integrale.
- Backup preventivo del codice e dell’archivio. Confronto tra revisioni 4 e 15 comprensivo di profili e diario. Metadati delle 50 nuove edizioni e impronte delle copertine verificati. Simulazione finale con zero aggiunte o aggiornamenti e 50 edizioni riconosciute. Archivio compresso di 187045 byte, immagini escluse. Risposta di lettura amministrativa compressa di 154843 byte. Nessun accesso al regalo iniziale. Risposta HTTP 401 da catalogo, audio e configurazione senza sessione.
- Audio su richiesta con meSpeak e LAME. Prima prova locale di 135,05 s, poi taratura e prova in produzione di 119,80 s e 958380 byte. Riproduzione, pausa, spostamento, selezione velocità e riapertura con riuso in memoria. Zero MP3 di sintesi in build, repository, cronologia Git controllata e Blob. Non misurata la durata dei restanti copioni. Nessuna chiamata Gemini.
- Dimensioni a parità di metodo, in MB decimali. Build Next senza cache da 12,35 a 12,16 MB. Risorse pubbliche della distribuzione pulita da 43,97 a 14,98 MB. Somma da 56,32 a 27,13 MB. Non rappresenta il traffico della pagina iniziale.
- Limiti delle prove. WebKit verificato in CI a causa di un problema di avvio locale su Windows. Telefono fisico, schermo bloccato e spegnimento fisico del PC non provati. Le funzioni e il database sono ospitati su Vercel. Nessuna prova verso Google perché l’uso richiesto è escluso dalle condizioni.

I rapporti che seguono descrivono le versioni storiche.

## Lettura · verifica della revisione 11

Produzione aggiornata al codice 14f05dc. Prove riuscite su Chromium, WebKit con profilo iPhone simulato e sito pubblico. Nessun test con telefono fisico. Risposta di lettura compressa verificata su due ampiezze. Una prova MP3 su richiesta di 119,80 secondi in produzione. Nessuna traccia permanente.

Lotti completati per le opere identificabili della raccolta iniziale e i primi 15 numeri della nuova lista. Riprendere dal n. 16 verificando prima la presenza delle analisi già scritte. Un record storico privo di identificativi rimane invariato. Usare LETTURA.md. Le indicazioni sui vecchi pannelli e sui modelli locali nelle note storiche sono superate.

# Collaudo del 21 dicembre 2026

## Catalogo e guide

Sul dominio di produzione tre sessioni indipendenti in Chromium, desktop e simulazioni iPhone 13 e Pixel 7, hanno ricevuto la stessa revisione. Controllati i metadati di ogni scheda importata, le impronte delle copertine, la decodifica delle immagini, i conteggi delle collezioni e dei filtri, le ricerche per ISBN e autore, l’apertura di una guida e la navigazione a un titolo correlato. La richiesta anonima di una copertina reale riceve 401. Verificato il backup cifrato finale compresi gli allegati. Nessun accesso al destinatario. [Prova WebKit con dati sintetici](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50902432237). Telefoni fisici non verificati.

19 test superati, inclusi ISBN equivalenti, chiave titolo e autore, filtri, idempotenza, date, fonti HTTPS, collegamenti e conservazione dei profili. Lint, TypeScript, build, Chromium e ripristino ZIP superati in locale. Prova di importazione isolata ripetuta senza una seconda scrittura. Il test di interfaccia usa dati sintetici per aprire una collezione, filtrare per categoria secondaria e controllare le cinque domande a 390 × 844.

Il primo salvataggio in produzione ha rilevato un conflitto fra ETag debole in lettura e tag forte richiesto in scrittura. Il catalogo è rimasto intatto. La correzione verifica il valore forte sui metadati e usa la precondizione di Blob. Test di regressione per tag cambiato, debole e assente. Confermati backup cifrato, riuso degli allegati, rilettura identica, profili invariati e aggiornamento della sessione comune senza ricarica.

## Codice di famiglia, versione 394ff20

15 test automatici, build, tipi, lint e prove Chromium con archivio sintetico superati. Il codice di famiglia apre l’area comune. Gli appunti individuali e la dedica non vengono restituiti alla sessione comune. Le note comuni persistono e non sostituiscono quelle individuali. Il profilo comune non può aprire lo stato amministrativo o confermare la prima apertura. Il controllo di rotazione eseguito con dati sintetici invalida la sessione comune lasciando valida quella personale.

Sul dominio pubblico verificati due ingressi comuni separati a 412 e 1366 px e un ingresso amministrativo a 390 px con Chromium. Uscita e successivo rifiuto delle richieste anonime confermati. Nessuna modifica al catalogo e nessun accesso al destinatario. Controllati i corpi delle richieste di accesso, la pagina HTML e i sette script iniziali pubblicati senza rilevare il codice comune o il verificatore. [Workflow di verifica](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50895736560).

## Verifiche sulla versione 28e4358

[Controlli GitHub](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50890757464) superati. [Versione Vercel](https://vercel.com/andrea-a095/biblioteca-di-famiglia-ai/DMAUPKrNDfw6Ly55aCDnbpguBSPz) pronta e promossa sul [dominio del QR](https://biblioteca-di-famiglia-ai.vercel.app). La cartella di rilascio comprendeva 37 file del commit. Credenziali e contenuti privati esclusi.

| Ambito | Verifica e risultato |
|---|---|
| Recupero | Copia originale su main pulita, identica a origin/main al commit 0eaf648. Confronto con fb32062 limitato alle consegne. Prima delle modifiche superati gli 11 test esistenti, build, tipi, lint, test browser Chromium, ripristino, SQL in memoria e controlli pubblici. |
| Codice aggiornato | 14 test superati. Build, TypeScript, lint e audit delle dipendenze operative senza segnalazioni. CI con installazione pulita, Chromium, WebKit a 390 × 844, backup e ripristino. Nessuna violazione sui criteri Axe selezionati per ingresso e Home. Avviso del dizionario facoltativo di Tesseract, OCR riuscito. |
| Sicurezza in ambiente isolato | Due invii contemporanei della stessa prova aprono una sola sessione. Rifiutati origini diverse, salvataggi con profilo errato e accessi amministrativi dal secondo profilo. Revoca verificata su una copia del cookie per catalogo e file. L’altra sessione rimane valida. La cache del service worker non contiene richieste API. |
| Regalo in ambiente isolato | Una scrittura ordinaria non consuma il regalo. Una conferma interrotta lascia l’apertura da confermare. Dopo il nuovo tentativo la dedica non riappare al ricaricamento. Verifiche con un destinatario fittizio. |
| Sincronizzazione e audio | Due contesti Chromium distinti, uno con profilo di emulazione Pixel. Una scheda aggiunta dal primo appare sul secondo al ripristino simulato della rete, senza ricaricare. Nessuna nuova versione da trasferire produce HTTP 204. Verificati intervalli iniziali e finali degli MP3, risposta 416, pausa e ripresa. |
| Online dopo la promozione | Solo amministratore. Due accessi indipendenti, medesima proiezione e revisione del catalogo invariata prima e dopo il rilascio. Una copia della sessione revocata riceve 401, l’altra sessione resta valida. Controllo dell’accesso da modulo e della sincronizzazione con richieste limitate al dominio. Nessun accesso al profilo del destinatario e nessuna modifica al catalogo. Il registro delle sessioni è separato. |
| Ambito del Blob | La verifica iniziale mostrava anche Preview e Development. L’anteprima di Vercel ha confermato un solo store e il solo progetto dedicato, con credenziali mantenute. Dopo l’aggiornamento, una nuova interrogazione ha confermato il solo ambiente Production. Ripetuti lettura del catalogo, controllo dello storage, accesso simultaneo e revoca. Revisione invariata. |
| Protezione online | GET anonime a catalogo, file e stato e POST anonime a catalogo, audio, generazione, copertina, ripristino audio, descrizione e ricerca respinte con 401 e no-store. Confrontati in locale i due codici e gli hash. Nessuna corrispondenza riservata nelle scansioni mirate di 316 oggetti Git raggiungibili al commit applicativo e di 57 file pubblici o compilati locali. |
| QR, PWA e schermi | PDF renderizzato e PNG decodificati di nuovo dopo il rilascio. URL HTTPS corretto, senza parametri. Manifest, dimensioni effettive delle icone, service worker e pagina offline verificati. Nessun errore di installabilità riportato da Chromium. Home online senza eccedenze orizzontali a 320, 375, 390, 412, 768 e 1366 px. |
| AI | Test reale del worker pubblicato durante il collaudo, invariato nel rilascio. Risposta numerica corretta su un esempio inventato senza POST. Prove controllate dei quattro salvataggi, della ripresa dalla terza parte, di cifre non presenti e di rimandi fuori intervallo. Nessun servizio di inferenza esterno attivato. |

**Limiti.** Nessun iPhone o Android fisico, nessuna misura di memoria o durata dell’AI su smartphone. Il PC di sviluppo non è stato spento durante la prova. I controlli pubblici esterni e il backend Vercel non dipendono da un server domestico. I conflitti di revisione di questa versione sono stati provati fuori produzione. Il limite dei tentativi resta per istanza. Verifiche funzionali e controlli mirati non costituiscono una certificazione di sicurezza.

## Cronologia del collaudo precedente

Codice funzionale fb32062. [Controlli del rilascio precedente](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/actions/runs/50883179358). Le prove seguenti si riferiscono a quella versione.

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
