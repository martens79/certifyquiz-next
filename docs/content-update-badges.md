# Badge "certificazione aggiornata di recente"

Configurazione unica: `src/lib/content-update-badges.ts` (`CONTENT_UPDATES`).

| Campo | Significato |
|---|---|
| `slug` | slug canonico della certificazione |
| `type` | `new_question_bank`, `new_questions`, `updated_content`, `new_guides_maps` |
| `publishedAt` | data di pubblicazione effettiva (UTC); `null` = non pubblicato |
| `expiresAt` | facoltativa; senza, 30 giorni da `publishedAt` |
| `verifiedQuestionCount` | facoltativo; il testo diventa "Ora con N domande!" |
| `languages` | facoltativo; solo le lingue in cui il contenuto esiste |
| `enabled` | `false` spegne subito il badge |
| `evidence` | prova della pubblicazione |

Un badge si attiva **dopo** la pubblicazione, mai in anticipo: non programmare date future.

## Badge attivi (17/12/2026)

| Certificazione | Badge | Dal | Lingue |
|---|---|---|---|
| Network+ | Contenuti aggiornati | 17/12 | tutte |
| PL-300 | guide e mappe | 7/12 | tutte |
| EIPASS 7 Moduli User, EIPASS Standard | guide e mappe | 4/12 | IT |
| AWS Cloud Practitioner | mappe | 28/11 | tutte |
| ICDL | guide aggiornate | 26/11 | EN, FR, ES |

AZ-802 è registrato ma spento: manca la data di attivazione.

## Pubblicazioni automatiche

Le procedure di rilascio di DP-900 e AI-103 scrivono in `content_publications` nella stessa
transazione che pubblica il contenuto. Il frontend legge `GET /content-updates`
(`src/lib/server/content-updates.ts`, revalidate 1 ora): nessun deploy il giorno del rilascio.
Se il backend non risponde resta il registro statico.

## Dove compare

- homepage e home quiz: striscia "Aggiornati di recente" (massimo 3); in home quiz anche il puntino sul chip;
- catalogo certificazioni, pagina categoria, pagina certificazione;
- cataloghi guide e mappe (solo aggiornamenti che riguardano quella risorsa);
- elenco dei pacchetti a pagamento unico nella pagina prezzi.

## Risorse

`resources` (`quiz`, `guides`, `maps`) è implicito nel tipo; va indicato per `updated_content`.

## Etichette NEW di funzionalità

`FEATURE_LAUNCHES` + `isFeatureNew()` nello stesso file: 30 giorni dalla data di pubblicazione. Per una
nuova funzionalità si aggiunge la data; nessuna etichetta va scritta come valore fisso.

La lettura delle pubblicazioni dal backend è attiva solo con `CONTENT_UPDATES_REMOTE=1` (variabile Vercel, lato server): impostarla dopo il deploy backend che espone `/content-updates`.
