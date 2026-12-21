# Popolamento del catalogo privato

Lo script opera sul Blob privato già associato al progetto. Usa lo stesso schema Zod, lo stesso formato compresso e le stesse funzioni di persistenza dell’app. Non effettua accessi personali. Richiede il PC Windows autorizzato per il backup DPAPI, Node 24, dipendenze installate e CLI Vercel autenticata sul progetto esistente.

## Preparare la selezione

Conservare il manifest UTF-8 in `private/catalog/manifest.json` e un JPEG per ISBN in `private/catalog/<ISBN-13>.jpg`, entro 950 000 byte. Non includere questi file nei commit o nei pacchetti di rilascio. Il manifest è un array di schede. Vedere [esempio sintetico](tests/guide-fixture.mjs) e [schema](src/lib/schema.ts).

- Ogni scheda contiene title, author, publisher, isbn, pages numerico, topics con 5–10 parole chiave e guide.
- In guide inserire date e checked in formato ISO, language, genre, eventuale price, categories, collections, publisherUrl, coverUrl, eventuale buyUrl e sources HTTPS. Il primo tema diventa la categoria principale. Controllare edizione, anno e diritti delle immagini prima del caricamento.
- Compilare description, deep, why, subjects, bio, difficulty, cinque questions distinte e connections. Ogni collegamento contiene isbn e reason e deve rimandare a una scheda disponibile. Le guide rimangono separate dai materiali del lettore, dalle descrizioni di Open Library e dalle sintesi estrattive. Il tempo è calcolato a 30 pagine l’ora, arrotondato ai 5 minuti superiori.
- La sequenza del manifest stabilisce l’ordine iniziale. I profili non ricevono stati di acquisto o lettura. Il valore predefinito è «Da leggere».

## Simulare e applicare

Distribuire prima una versione dell’app compatibile. Controllare il nome del progetto collegato e l’associazione dello storage alla sola produzione. In PowerShell, dalla radice del progetto, eseguire le operazioni di lettura.

```powershell
$p = Get-Content -Raw -LiteralPath .vercel/project.json | ConvertFrom-Json
if ($p.projectName -ne 'biblioteca-di-famiglia-ai' -or !$p.orgId -or !$p.projectId) { throw 'Progetto non corrispondente' }
$env:VERCEL_ORG_ID = $p.orgId
$env:VERCEL_PROJECT_ID = $p.projectId
vercel env run -e production --project $p.projectId -- node --import tsx scripts/seed.ts --backup
vercel env run -e production --project $p.projectId -- node --import tsx scripts/seed.ts --dry-run
```

Per eseguire l’inserimento autorizzato sostituire solo `--dry-run` con `--apply`. Ripetere infine la simulazione. La CLI inietta le variabili nel processo. Non salvarle su disco né stamparle.

L’importatore scarta una corrispondenza di ISBN anche fra ISBN-10 e ISBN-13 oppure di titolo e autore normalizzati. Controllare a parte le abbreviazioni e gli omonimi. Se non ci sono aggiunte termina senza scrivere. In caso contrario protegge e rilegge una copia del catalogo, degli allegati e delle versioni referenziate. Verifica ciascuna copertina per impronta e pubblica una sola revisione con controllo ETag. Se l’archivio cambia, rieseguire la simulazione prima di riprovare. Le copertine già caricate vengono riutilizzate. Non forzare la sovrascrittura.

## Recupero

I file sotto `private/backups/` sono protetti individualmente da Windows DPAPI con ambito CurrentUser. Per recuperarli usare lo stesso account sul PC autorizzato. La funzione protect in [catalog-backup.ts](scripts/catalog-backup.ts) applica Unprotect durante la verifica di ogni file. Rileggere la copia in un archivio di prova separato con il codec e lo schema della versione corrispondente. Confrontare le revisioni e recuperare i contenuti mancanti senza cancellare quelli più recenti. Le sessioni attive e le chiavi restano fuori dal backup dei libri.

I collaudi locali richiedono `LOCAL_ARCHIVE=1` e un archivio isolato con `TEST_STORAGE` del tipo `qa-...`. Lo script rifiuta l’archivio personale locale. Non distribuire una versione precedente dello schema sopra dati con guide senza una migrazione verificata.