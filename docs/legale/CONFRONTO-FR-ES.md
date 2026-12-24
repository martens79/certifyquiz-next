# Pagine legali francesi e spagnole: confronto e versione canonica

Proposta tecnica ed editoriale, non un parere legale. Il testo finale va fatto verificare a un professionista.

## Il problema

Ogni pagina legale esisteva due volte, con testi diversi, e ciascuna si dichiarava canonica.

| Pagina | Versione completa | Versione breve |
|---|---|---|
| Termini FR | `/fr/terms` | `/fr/conditions` |
| Termini ES | `/es/terms` | `/es/terminos` |
| Privacy FR | `/fr/privacy` | `/fr/confidentialite` |
| Privacy ES | `/es/privacy` | `/es/privacidad` |
| Cookie FR | `/fr/cookie` | `/fr/cookies` |
| Cookie ES | `/es/cookie` | `/es/cookies` |

Il footer portava alla breve. Checkout, email di conferma e sitemap (tranne i cookie) alla completa.

## Incongruenze di contenuto

| Tema | Completa | Breve |
|---|---|---|
| Pagamenti e rinnovi | Descritti | Assenti |
| Sospensione dell'account | Assente | Presente |
| Titolare del trattamento e basi giuridiche | Presenti | Assenti |
| Diritti: portabilità, opposizione, reclamo | Presenti | Solo accesso, rettifica, cancellazione |
| Indirizzo IP | Registrato nei log | "Raccolto in forma aggregata o anonimizzata" |
| Contatto | certifyquiz@gmail.com | privacy@certifyquiz.com |
| Servizi cookie | "Social, video, pubblicità" | Google Analytics, Brevo, LinkedIn Insight |
| Data di aggiornamento | Privacy e cookie: sempre la data di oggi | 17 ottobre 2025 |

Nel codice non c'è LinkedIn Insight, e il pixel di Meta è bloccato. Il banner dice che la scelta non autorizza finalità pubblicitarie.

## Scelta

Vale la **versione completa**, agli indirizzi `/fr/terms`, `/fr/privacy`, `/fr/cookie`, `/es/terms`, `/es/privacy`, `/es/cookie`:

- è il testo a cui rimandano le email di conferma già inviate: quegli indirizzi non possono sparire
- contiene le informazioni che nella breve mancano
- le due pagine dei termini sono le uniche con click da Google negli ultimi tre mesi (9 e 5)

Gli altri sei indirizzi rimandano a questi con un solo salto. L'ancora (`#withdrawal`, `#digital-content`) è conservata dal browser.

## Modifiche al testo

| Dove | Che cosa | Origine |
|---|---|---|
| Termini FR/ES | Sospensione dell'account in caso di abuso | Versione breve, parola per parola |
| Cookie FR/ES | Google Analytics con consenso, Turnstile all'iscrizione, Stripe al pagamento, nessuna finalità pubblicitaria | Codice e banner |
| Cookie, tutte le lingue | Pulsante per cambiare la scelta | Prima il banner non si poteva riaprire, benché le pagine lo promettessero |
| Privacy e cookie, tutte le lingue | Data reale al posto di quella di oggi | Storia del repository |

## Da far verificare

1. **Responsabilità.** In francese e spagnolo l'esclusione è assoluta. La versione italiana breve fa salvi dolo e colpa grave. Verso i consumatori un'esclusione assoluta può non valere.
2. **Modifica dei termini** "in qualsiasi momento" con effetto alla pubblicazione: per i contratti in corso di solito serve un preavviso.
3. **Google Analytics si carica prima della scelta**, con memorizzazione negata (Consent Mode avanzato). I cookie analitici non vengono scritti, ma alcune informazioni partono comunque verso Google. Va deciso se dichiararlo o caricarlo solo dopo il consenso.
4. **Dati di pagamento** "se/quando attivi": i pagamenti sono attivi.
5. **Conservazione** senza durate, e autorità di controllo indicata.
6. **Indirizzo per la privacy:** confermare che `privacy@certifyquiz.com` sia letto, o abbandonarlo.
7. **Italiano:** `/it/termini` è ancora la versione breve, senza la parte su pagamenti e rinnovi. Fuori da questo incarico.

## Dopo il rilascio

I file `conditions.fr.mdx`, `terminos.es.mdx`, `confidentialite.fr.mdx`, `privacidad.es.mdx`, `cookies.fr.mdx`, `cookies.es.mdx` non sono più raggiungibili. Si possono eliminare in seguito.
