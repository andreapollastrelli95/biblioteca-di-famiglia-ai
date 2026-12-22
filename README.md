# La Biblioteca di Famiglia AI

[Apri la biblioteca](https://biblioteca-di-famiglia-ai.vercel.app) · [Guida alla lettura](GUIDA_LETTORE.md) · [Ripresa e gestione](LETTURA.md) · [Test](TEST_REPORT.md)

La raccolta è privata. Dopo l’accesso puoi cercare un titolo, un autore o un ISBN e filtrare per categoria. Apri una copertina per leggere **Sintesi + guida**, con le fonti in fondo. Il menu cambia la lunghezza e lo scopo della lettura. I dati della scheda sono già disponibili dopo il caricamento del catalogo.

L’audio è facoltativo. Il server crea un MP3 temporaneo in italiano su richiesta, partendo dal copione già salvato. Il file rimane in memoria per il riascolto nella pagina. Il catalogo condiviso contiene i testi e le copertine.

**Aggiungi libro** verifica corrispondenze con i libri esistenti. Puoi usare la fotocamera, il testo, i PDF o l’ISBN. Il riconoscimento viene eseguito sul dispositivo. L’inserimento automatico di un’opera nuova con Gemini è disattivato per le [condizioni di utilizzo](https://ai.google.dev/gemini-api/terms). Per i lotti editoriali privati seguire [LETTURA](LETTURA.md).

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
