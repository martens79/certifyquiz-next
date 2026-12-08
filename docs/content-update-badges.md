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

## Badge attivi

EIPASS 7 Moduli User e EIPASS Standard (guide e mappe, IT, dal 2026-12-04), ICDL (EN/FR/ES, dal 2026-11-26) e PL-300 (guide e mappe, 4 lingue, dal 2026-12-07, attivazione Dolphin PL-300).

## Network+ (da fare dopo il GO e l'importazione)

Solo dopo il postcheck su Production (500 domande attive), nella voce `network-plus`:

```ts
enabled: true,
publishedAt: "AAAA-MM-GG", // data reale dell'importazione
```

Merge e deploy del frontend dopo l'importazione.

## Dove compare

- home quiz: striscia "Aggiornati di recente" (massimo 3) e puntino sul chip della certificazione;
- catalogo certificazioni, pagina categoria e pagina della singola certificazione.
