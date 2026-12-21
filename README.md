# La Biblioteca di Famiglia AI
*Il sapere di oggi, da condividere domani.*

Dalla Home puoi aprire una collezione, filtrare lo scaffale per argomento e trovare una lettura per titolo, ISBN o parole chiave. Le guide già preparate si consultano senza scaricare il modello AI. [Come funziona il catalogo privato](CATALOGO.md).

Una biblioteca per la famiglia, con un accesso comune e due profili personali. Fotografa una copertina, aggiungi il retro o un passaggio e conserva la scheda su uno scaffale comune. Nell’area di famiglia anche appunti e progressi sono condivisi. Scegli **Usa un codice personale** per mantenere separati appunti, ricerche e ascolti.

[Applicazione](https://biblioteca-di-famiglia-ai.vercel.app) · [Guida per il lettore](GUIDA_LETTORE.md) · [Amministrazione](GUIDA_ADMIN.md) · [Stato](PROJECT_STATUS.md) · [Prove](TEST_REPORT.md)

L’accesso HTTPS è attivo. Fotografie e codici a barre sono letti sul dispositivo. Open Library può fornire metadati e descrizione. Scegli la scheda AI per creare una sintesi, una mappa, approfondimenti, ripasso e dialogo usando Qwen3 nel browser. Il primo download richiede circa 440 MB. I risultati vanno verificati. All’archivio privato e agli audio si accede anche da un secondo dispositivo con il proprio codice.

[Motore di studio](AI_ENGINE.md) · [Confronto fra fornitori](AI_PROVIDERS.md) · [Costi e capienza](COSTS_AND_LIMITS.md) · [Prossimo lavoro](NEXT_SESSION.md)

In Home, Biblioteca e Audioteca puoi usare **Sincronizza** per controllare i cambiamenti salvati da un altro dispositivo. La generazione AI salva ogni parte completata. Per continuare una scheda interrotta seleziona **Riprendi lo studio** con lo stesso motore.

## Avvio locale
Su Node.js 24 con npm eseguire i seguenti comandi nella copia di lavoro. Prima del setup si può inserire una dedica in private/dedica.txt. Usare nomi scelti in locale.

```sh
npm ci
node scripts/setup.mjs Lettore Ospite
npm run build
npm run start -- --hostname 127.0.0.1 --port 39455
```

Aprire [la biblioteca locale](http://127.0.0.1:39455). I codici generati si trovano in private/accessi.txt. Non inserirli in segnalazioni pubbliche. Il setup si arresta se esiste una configurazione. Il catalogo locale è separato dall’archivio online.

Per sviluppare, leggere [SETUP](SETUP.md), [AGENTS](AGENTS.md), [HANDOFF](HANDOFF.md) e [sicurezza](SECURITY.md). Per le risorse esterne consultare [crediti](CREDITS.md).
