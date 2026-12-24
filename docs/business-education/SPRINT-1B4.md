# Sprint 1B.4 — Frontend Business & Education

Frontend da main ce3bc22, backend di riferimento #212 → #213 → #214 (7e870e30ac02529d61f434f1c404ec48b4466858), nuove API Draft #215. Ordine prima di un futuro rilascio autorizzato: #212 → #213 → #214 → #215 backend → questa PR frontend. Tutte Draft; nessun merge/deploy o attivazione Production.

## Pagine e design

Percorsi commerciali esistenti /business, /it/aziende, /fr/entreprises, /es/empresas integrati nella navigazione esistente. Nuovi percorsi Scuole: /education, /it/scuole, /fr/ecoles, /es/escuelas. Configuratore, dashboard, risultato, invito e verifica email: /business/{configure,dashboard,result,invite,verify-email}, con equivalenti /it/business, /fr/business, /es/business.

Rettangoli verticali, scelta Business/Education, riepilogo evidente, design responsive, chiaro/scuro con controllo dedicato e preferenza locale, focus visibile, label associate ai campi e stati annunciati. IT/EN/FR/ES. Vantaggi rispetto agli acquisti individuali: un acquisto amministrativo, scaglioni marginali, account e studio indipendenti, inviti/assegnazione differiti, acquisti personali conservati.

Prezzi e scaglioni provengono da catalog e quote del backend; nessuna duplicazione del motore prezzi. Minimo iniziale cinque, una tantum 30/90/365 giorni, abbonamento mensile/annuale. Il prezzo medio è esplicitamente medio; risparmio e totale commerciale sono distinti da un totale fiscale definitivo, che non viene inventato.

Il riepilogo salva una chiave idempotente prima del checkout. Il ritorno Stripe non attiva nulla: la pagina legge lo stato ordine autenticato e mostra elaborazione, fallimento/annullamento o conferma. Gli inviti iniziali partono soltanto dopo paid, con deduplicazione backend e marcatura locale del singolo ordine; è sempre possibile assegnare dopo. Gli acquisti aggiuntivi usano il checkout esistente o l'anteprima di prorata; rinnovo annullabile a fine periodo, fatture aperte recuperabili tramite link Stripe verificato. Non è introdotta una politica di rimborsi o grace.

Dashboard distinta dall'admin globale: piano, posti acquistati/assegnati/prenotati/disponibili, scadenze, inviti paginati, membri, assegnazione/rilascio, ruoli e storico ordini/pagamenti consentito al ruolo. Education conserva il SUPERVISOR obbligatorio. Business può amministrare licenze senza monitoraggio, disattivato di default. Il pannello didattico usa solo dati reali dell'API #215 e mostra stati vuoti quando non ci sono dati o consensi; nessun grafico o progresso dimostrativo inventato.

Inviti: il token viene tolto dal fragment e conservato in sessionStorage per ritrovare il contesto dopo login, registrazione o Google. GET non accetta l'invito. Email corrente letta dal DB; stati distinti per mismatch, scaduto, usato e revocato. Il cambio di account svuota i dati tenant precedenti. Il client riusa il refresh esistente e controlla la generazione della sessione.

## Sandbox locale e isolamento

Solo sviluppo locale: BUSINESS_FRONTEND_SANDBOX=1. NODE_ENV=production, VERCEL o ambiente Production disabilitano comunque il percorso nuovo. A flag spenti rimane la pagina commerciale precedente; nuovi percorsi e BFF sono 404. Nessun checkout incompleto esposto pubblicamente.

Avvio frontend: BUSINESS_BACKEND_ORIGIN=http://127.0.0.1:8084, API_BASE_URL_DEV=http://127.0.0.1:8084/api, NEXT_PUBLIC_BUSINESS_SANDBOX=1, NEXT_PUBLIC_TURNSTILE_SITE_KEY con la chiave pubblica di prova esistente; next dev -H 127.0.0.1 -p 3104. Usare CA di sistema, non disabilitare TLS.

BFF dedicato /api/business/*, cache no-store, path validati, timeout, nessun fallback remoto; accetta esclusivamente HTTP 127.0.0.1 con porta esplicita. Le URL checkout accettano solo checkout.stripe.com HTTPS, recupero solo invoice.stripe.com HTTPS. Backend avviato con MySQL/Stripe Sandbox e outbox locale esistenti. Rate limiter globali invariati, nessun override nel runner di questo sprint.

Google OAuth non è riscritto. Solo la base URL del pulsante di login passa a loopback:8084 nello sviluppo Sandbox esplicito, conservando esattamente il comportamento Production. La Sandbox esistente non contiene client ID/secret/redirect Google: login Google reale non collaudato qui. Le credenziali/redirect del provider devono essere configurati esplicitamente e verificati prima di quel collaudo; non sono inventati o presi da Production. La compatibilità account Google backend già implementata resta intatta.

## Riproduzione e verifiche

Unit: node node_modules/tsx/dist/cli.mjs --tsconfig tsconfig.test.json --test tests/business-sandbox.test.tsx. Typecheck: npm run typecheck. CI dedicata più build/regressioni preesistenti automatiche della PR.

Runner UI: scripts/business-sandbox-e2e.cjs, opt-in BUSINESS_RUN_REAL_UI=1, BUSINESS_SANDBOX_URL loopback, BUSINESS_TEST_BACKEND loopback, directory assolute private BUSINESS_TEST_STATE_DIR (users.json con soli ID >=900000000 ed email example.invalid), BUSINESS_LOCAL_OUTBOX e BUSINESS_SCREENSHOTS_DIR. Nessun segreto Stripe nel frontend. Lo stato di checkout è privato: riprendere la stessa sessione dopo un'interruzione, non moltiplicare gli acquisti. Se il layout del checkout ospitato cambia, completare la medesima sessione nel browser e riprendere la verifica del suo stato, senza dichiarare automatizzato un passaggio non eseguito dal runner.

Collaudo locale di questo sprint: un solo ordine da 24,50 EUR, Stripe Sandbox reale, pagamento ospitato con 4242, evento CLI firmato al backend locale, ordine paid e cinque posti; quindi invito, account errato respinto, accettazione corretta, accesso allo studio e auth/me organizationAccess=true, personalPremium=false. Il modulo ospitato è stato completato nel browser; il runner automatico ha verificato il prima/dopo e i restanti passaggi. Nessun pagamento Live o invio email reale.

Screenshot reali e report finali sono consegnati fuori repository. Identità e organizzazione nei test sono esplicitamente sintetiche; dati e conteggi nelle pagine arrivano dal database locale, non da mock del prodotto.

## Necessario prima del rilascio

Fiscalità e dati venditore; privacy del monitoraggio (base giuridica, informativa definitiva, minori, contesto scuola/lavoro, conservazione); rimborsi parziali; grace period; contestazioni Stripe; rinnovo annuale Test Clock ancora non collaudato. Inoltre configurazione e verifica reale Google della Sandbox, rollout/migrazioni/privilegi autorizzati e collaudo integrato 1B.5. Nessuna dichiarazione di conformità o di prontezza Live. Rimangono separati gli altri punti aperti del checkpoint precedente.
