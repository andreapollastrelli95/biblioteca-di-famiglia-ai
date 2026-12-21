# La Biblioteca di Famiglia AI
*Il sapere di oggi, da condividere domani.*

Una biblioteca personale per due lettori. Fotografa una copertina, aggiungi il retro o un passaggio e conserva la scheda su uno scaffale comune. Appunti, cronologia delle ricerche, ascolto e progressi sono personali.

[Applicazione](https://biblioteca-di-famiglia-ai.vercel.app) · [Guida per il lettore](GUIDA_LETTORE.md) · [Amministrazione](GUIDA_ADMIN.md) · [Stato](PROJECT_STATUS.md) · [Prove](TEST_REPORT.md)

La versione corrente riconosce testi italiani e codici a barre sul dispositivo, consulta Open Library su richiesta e legge estratti reali tramite una voce sintetica. Il Bibliotecario esegue ricerca lessicale. Gemini e le funzioni generative sono disattivati per i [vincoli di utilizzo](AI_ENGINE.md). Nessun dato dimostrativo nel catalogo iniziale.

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
