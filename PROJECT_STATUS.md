# La Biblioteca di Famiglia AI · 21 dicembre 2026

[Produzione](https://biblioteca-di-famiglia-ai.vercel.app) attiva. Versione applicativa [fb32062](https://github.com/andreapollastrelli95/biblioteca-di-famiglia-ai/commit/fb32062e439f4bf1a6453deb0fba82c5b832542e). Il commit di consegna aggiorna soltanto documenti. Accessi e Blob privati verificati. Il server è indipendente dalla postazione di sviluppo. Nessun servizio a pagamento attivato. Supabase esistente invariato. Gemini disattivato. La generazione usa il dispositivo del lettore.

**Copertura stimata del 74%** rispetto alla richiesta completa. La precedente stima del 55% precedeva l’attivazione privata e il motore generativo. I pesi seguenti sono una valutazione tecnica della copertura funzionale, non una misura del tempo residuo.

| Area | Punti | Risultato e limite principale |
|---|---:|---|
| Accessi, hosting, archiviazione e regalo | 19/20 | Profili, persistenza tra sessioni e rilasci, QR e prima apertura. Restano da verificare due telefoni fisici. |
| Acquisizione, fonti e importazione | 12/15 | OCR, ISBN, PDF, DOCX, testo, JSON, descrizioni pubbliche, duplicati e versioni. Identificazione da sola foto non garantita. |
| Generazione e conversazione | 11/20 | Motore reale sul dispositivo, studio, analisi, domande con fonti, confronto. Modello piccolo e lento, campionamento per documenti lunghi. |
| Audio e ripasso | 9/15 | Sintesi, podcast, MP3, download, timer e ripresa. Timbro sintetico, tracce brevi, assenza di produzioni lunghe a più voci naturali. |
| Studio e strumenti familiari | 10/15 | Mappa a rami, quiz, carte, relazioni, diario, doni, percorsi e preferenze. Mancano grafo semantico completo, evidenziazioni e ripetizione dilazionata. |
| PWA, qualità e continuità | 13/15 | Installazione predisposta, temi, backup, CI, guide e clone separato. Mancano prove fisiche e una coda autonoma affidabile. |

## Cosa aspettarsi

Dalla copertina si può ottenere una scheda con controllo del lettore. L’ISBN facilita l’identificazione. Se esiste una descrizione o si aggiunge testo sufficiente, si può generare una lettura AI. All’inserimento va selezionata esplicitamente per evitare un download inatteso. Schede e audio salvati restano disponibili agli altri dispositivi senza ricalcolo. Durante la generazione occorre mantenere aperta la pagina. La sincronizzazione si verifica ricaricando la biblioteca. Non è in tempo reale fra dispositivi.

[Prove e punteggi](TEST_REPORT.md) · [Attività residue](TASKS.md) · [Privacy e fornitori](AI_PROVIDERS.md) · [Limiti e scenari di capienza](COSTS_AND_LIMITS.md) · [Ripresa](NEXT_SESSION.md)
