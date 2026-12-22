# Migrazione dell’archivio privato a Cloudflare D1

## Decisione del 22 dicembre 2026

Il candidato conserva Next.js su Vercel e usa una sola base dati D1 nell’UE per catalogo, copertine, registro delle sessioni e configurazioni vocali. I file sono cifrati dal server con AES-256-GCM, associati al nome e alla versione. Il codice non concede accessi pubblici all’archivio. I riferimenti storici e il formato JSON compresso restano compatibili. Il nuovo backend non ripiega su Vercel Blob quando D1 è indisponibile. Blob rimane disponibile come origine esplicita per l’esportazione.

| Opzione | Verifica e decisione |
| --- | --- |
| Supabase PostgreSQL e Storage | Il connettore vede un’organizzazione e nessun progetto. Il piano Free pubblica 2 progetti attivi, 500 MB di database per progetto, 1 GB di file e possibile pausa dopo una settimana di inattività. Una nuova configurazione richiederebbe entrambe le superfici. [Supabase](https://supabase.com/pricing) |
| Supabase e R2 | Aggiunge un fornitore e due credenziali operative. Non sono stati verificati un progetto Supabase disponibile o un R2 già attivo. |
| R2 diretto | La CLI risponde 10042, R2 richiede attivazione. Storage Standard include 10 GB-mese, 1 milione di operazioni A e 10 milioni B. Il servizio è a consumo oltre tali quote. [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) |
| Neon | Nessuna sessione o configurazione Neon verificabile. Il listino indica 1 GB per progetto, 100 CU-ore mensili e 5 GB di egress. Il compute può essere sospeso per quota. [Neon](https://neon.com/pricing) |
| D1 | L’account Cloudflare già autenticato mostra 4 database con circa 133,87 MB di file. Su Free i limiti pubblicati sono 10 database, 500 MB per database, 5 GB per account, 5 milioni di righe lette e 100.000 scritte al giorno. I consumi giornalieri e il piano effettivo non sono stati rilevati. Il candidato non riutilizza né modifica i quattro database esistenti. [Prezzi D1](https://developers.cloudflare.com/d1/platform/pricing/) · [Limiti D1](https://developers.cloudflare.com/d1/platform/limits/) |
| Google Drive | Connettore attivo. La quota residua Google One non è riportata dal connettore. Usare eventualmente Drive per una copia BFA cifrata, dopo verifica dello spazio e condivisione privata. Non usarlo per servire l’applicazione. |

La copia di prova ha circa 10 MB di dati e 14 MB fisici, compresa la codifica JSON/base64. Le scritture usano batch D1 atomici, frammenti inferiori al limite di riga e aggiornamento condizionale per versione. Il limite interno di 150 MB misura i byte cifrati, prima della codifica base64, con avviso nell’area amministratore all’80%. I contatori giornalieri condivisi restano separati e si controllano in Cloudflare. Le copertine immutabili sono riutilizzate nella memoria dell’istanza per ridurre le letture. Sessioni, chiavi e archivio mutabile non usano quella cache.

Prima di inviare l’archivio a Cloudflare, verificare il [DPA del fornitore](https://www.cloudflare.com/cloudflare-customer-dpa/) e la giurisdizione UE del database. La giurisdizione copre dove D1 esegue le query e conserva i dati. La chiave che decifra i contenuti resta sul server Vercel. Il collaudo descritto usa un database locale e non conferisce contenuti privati a Cloudflare.

## Restore preventivo e copertine

- La copia DPAPI della revisione 15 contiene 87 libri, 86 copertine e copioni per 86 analisi. Conservare il contenuto originale e il manifest privato delle cinque aggiunte.
- I metadati remoti mostrano gli stessi 86 identificatori immagine e nessuna chiave Gemini, ElevenLabs o traccia MP3 persistente. Timestamp e dimensione del catalogo sono compatibili con il collaudo storico della revisione 15 a 187.045 byte. La copia ricostruita misura 187.034 byte e lo script di recupero non replica gli aggiornamenti temporali delle ultime cinque schede. L’origine non è leggibile, quindi il confronto integrale di produzione resta da completare.
- `scripts/ottimizza-copertine.py` accetta originali con nome SHA-256, conserva geometria e metadati colore e prende solo le varianti con perdita misurata minima e risparmio utile. Le alternative restano fuori da Git. In una migrazione reale l’export cifrato conserva tutte le copie originali prima che i riferimenti di copertina vengano aggiornati.
- `scripts/storage-migrate.ts --export <cartella DPAPI> private/backups/<nome>.bfa` richiede la passphrase `BIBLIOTECA_BACKUP_PASSWORD` nel processo. `--verify-portable <file>` rilegge l’export con la stessa passphrase e verifica checksum e schema. Conservare la passphrase separata dall’archivio su un supporto recuperabile. La copia BFA può essere spostata e verificata su un’altra postazione, a differenza dei file DPAPI.

## Collaudo senza accessi reali

Impostare `BIBLIOTECA_STORAGE_KEY` con 32 byte casuali in esadecimale, mantenuti nel processo. Usare `--stage-local <cartella DPAPI> qa-<nome>` e lanciare `tests/d1-browser.mjs` con `D1_QA_ARCHIVE` impostato allo stesso nome. Il collaudo usa SQLite con le stesse istruzioni SQL e transazioni del backend D1. L’import elimina dalla sola copia di test le preferenze, il diario, le sessioni e le chiavi. Le credenziali di test sono sintetiche. Con `NICOLA_ASSETS` si usano i modelli già presenti sul PC per provare realmente l’MP3.

## Pubblicazione dopo autorizzazione

1. Confermare il piano Cloudflare Workers Free, predisporre un database dedicato chiamato `biblioteca-di-famiglia-ai` con [giurisdizione UE](https://developers.cloudflare.com/d1/configuration/data-location/) e limitare il token alla scrittura D1 dell’account dedicato previsto. Il token REST D1 è autorizzato a livello di account. Il codice controlla nome e giurisdizione e usa esclusivamente l’ID configurato.
2. Inserire in un ambiente candidato isolato le variabili server `BIBLIOTECA_D1_ACCOUNT`, `BIBLIOTECA_D1_DATABASE`, `BIBLIOTECA_D1_TOKEN`, `BIBLIOTECA_STORAGE_KEY`. Non usare prefissi pubblici. Conservare `FAMILY_CONFIG` e la configurazione dell’accesso comune già attivi per mantenere profili, codici e cifratura delle chiavi. L’adattatore usa D1 di default. `BIBLIOTECA_STORAGE=blob` è il selettore esplicito per l’origine legacy.
3. Attendere una lettura valida del Blob. Con l’accesso già autorizzato a Vercel, eseguire `scripts/storage-migrate.ts --check-live <cartella DPAPI>` e confrontare la revisione e le preferenze con le copie di sicurezza. Se l’origine non risponde o la revisione differisce, non importare la copia precedente in produzione.
4. Durante il passaggio concordato, evitare scritture sulla vecchia applicazione. Eseguire `scripts/storage-migrate.ts --apply-live --authorized-new-database` con le variabili di origine, destinazione e backup nel solo processo. Lo script legge l’origine viva, esporta prima una copia cifrata, verifica i file prima del catalogo, ricontrolla l’origine e si ferma se la destinazione contiene dati diversi. I cookie precedenti richiedono un nuovo accesso. I codici restano gli stessi e il flag della dedica è preservato.
5. Convalidare il candidato con codice amministrativo e codice di famiglia. Dopo approvazione spostare il dominio esistente sul rilascio verificato. Conservare origine e copia cifrata. In caso di problemi prima dello spostamento, lasciare il dominio dov’è. Dopo eventuali nuove scritture, confrontare le revisioni e fare un backup prima di configurare qualsiasi rollback.
