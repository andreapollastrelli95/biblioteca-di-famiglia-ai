# Quanto spazio serve

Stime al 21 dicembre 2026 in MB decimali. I conteggi per singolo archivio non misurano il residuo dell’intero account. Nessun servizio a pagamento attivato. Per la famiglia conviene conservare online la copertina ottimizzata e il testo, generando MP3 solo per i libri che si vogliono ascoltare.

## Ipotesi riproducibili

- Copertina JPEG ridotta a 760 px di lato massimo, stima 150 kB. Limite applicativo 950 kB. Altre foto e PDF originali non vengono archiviati. Conservare separatamente gli originali.
- Circa 27,5 kB di dati testuali per titolo fra OCR, fonti, sintesi e studio. Si ipotizzano 10 kB dopo compressione, senza una lunga cronologia di versioni. Test ripetibile con npm test su 1.000 titoli, 27,50 MB prima e 5,29 MB dopo. Il vocabolario della prova è ripetitivo. Testi specialistici, profili e vecchie versioni possono pesare molto di più.
- MP3 mono a 64 kbit/s, circa 0,48 MB/min. Due minuti di sintesi e uno di dialogo aggiungono 1,44 MB. È uno scenario di pianificazione, la durata effettiva dipende dal testo. Per simulare l’archiviazione integrale si contano invece cinque fotografie da 600 kB ciascuna, un PDF da 3 MB, testo compresso e i medesimi tre minuti di audio.
- Nessun peso del modello conteggiato nel Blob. Il dispositivo scarica circa 440 MB per il motore, inclusi i pesi da Hugging Face e il runtime dell’app. Il browser può liberare la cache.

| Libri | Copertina e studio | Anche 3 minuti MP3 | Foto originali, PDF, studio e MP3, ipotesi | Scritture stimate con AI, foto e audio |
|---:|---:|---:|---:|---:|
| 50 | 8 MB | 80 MB | 372,5 MB | 450 |
| 100 | 16 MB | 160 MB | 745 MB | 900 |
| 250 | 40 MB | 400 MB | 1.862,5 MB | 2.250 |
| 500 | 80 MB | 800 MB | 3.725 MB | 4.500 |
| 1.000 | 160 MB | 1.600 MB | 7.450 MB | 9.000 |

Formule per N libri con le ipotesi indicate. Testo e copertina occupano 0,16 × N MB. Con audio completo si arriva a 1,60 × N MB. Con originali e PDF si passa a 7,45 × N MB. Quindici minuti di audio per libro richiederebbero da soli 7,20 MB per titolo. File sostituiti, tracce pregresse e vecchie versioni non vengono eliminati automaticamente.

## Limiti che arrivano prima dello spazio

Le [quote Blob Hobby](https://vercel.com/docs/vercel-blob/usage-and-pricing) includono 1 GB di archiviazione mensile, 10.000 operazioni semplici, 2.000 avanzate e 10 GB di trasferimento Blob. La misura del piano è condivisa e comprende anche altri utilizzi del team. La somma dei file di questo archivio è consultabile nelle Impostazioni dell’amministratore. Non equivale alla fattura o alle quote del team. Verificare anche la [pagina del piano Hobby](https://vercel.com/docs/plans/hobby) per funzioni, traffico e sospensioni.

- Una nuova scheda con foto, studio completo e due tracce richiede normalmente 9 scritture. Una copertina, il catalogo iniziale, quattro salvataggi AI, due tracce e l’aggiornamento finale. Senza audio ne restano circa 6. La deduplicazione può ridurre il numero. A 250 importazioni complete in un mese si supererebbe la quota di 2.000 operazioni avanzate già con le sole scritture. Distribuire l’inserimento su più mesi.
- Accesso riuscito e uscita richiedono ciascuno una scrittura aggiuntiva. Le richieste autenticate leggono anche il piccolo registro privato delle sessioni. La sincronizzazione controlla il catalogo quando si ritorna alla schermata o si preme il pulsante, senza interrogazioni a intervalli fissi. Se la revisione coincide si risparmia il trasferimento verso il dispositivo, resta la lettura dal Blob. Su Hobby il superamento della quota può interrompere l’accesso per 30 giorni.
- Lettura e riscrittura dell’intero oggetto su Blob a ogni variazione. I dati modificati viaggiano dal client come aggiornamenti parziali, ma il server restituisce la vista completa del solo profilo. Con un catalogo da 10 MB, mille letture senza cache consumano da sole l’ordine di 10 GB. L’audio e i backup aggiungono traffico. Con un’ora al giorno di ascolto il salvataggio ogni 180 secondi può comportare circa 600 salvataggi mensili oltre alle pause.
- I limiti applicativi sono 1.000 schede, 180.000 caratteri e fino a dieci revisioni per scheda, 40 MB di catalogo complessivo grezzo, 16 MB compresso. Vale il primo limite raggiunto. Compressione gzip oltre 96 kB, lettura del vecchio JSON, risposta in [streaming](https://vercel.com/docs/functions/streaming-functions). Aggiornamenti client entro 3,7 MB compressi per rispettare il [limite standard di 4,5 MB](https://vercel.com/docs/functions/limitations). Il test da mille schede è locale e sintetico, non una prova di carico cloud.
- Il ripristino ZIP ha un limite di 250 MB non compressi. Un solo ZIP completo oltre la soglia è insufficiente per il ripristino. Nelle raccolte con più di dieci titoli si può esportare una parte alla volta in gruppi di dieci. Importare ciascuna parte separatamente. Le versioni storiche pesanti possono richiedere ulteriore suddivisione.

## Decisione

Con un margine prudenziale del 20% su 1.000 MB, 500 volumi con tre minuti di audio ciascuno raggiungono già la soglia. Con 1.000 schede leggere da 160 MB totali resterebbero 640 MB entro gli 800 MB, circa 444 coppie di tracce da tre minuti, prima delle versioni storiche. Questi sono massimi teorici di spazio, non una garanzia sulle operazioni. Per grandi raccolte occorrerà dividere l’archivio in segmenti o migrare a un database dedicato. Nessun progetto Supabase esistente è stato modificato.
