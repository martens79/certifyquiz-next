# Sprint 1B.5 — scheda amministrativa Business e Scuole

Base #255 `652276280187dc36c4e7b5c3896a30de9f01851e`. Il nuovo componente `BusinessPanel` sostituisce il segnaposto nella pagina Abbonamenti e vendite esistente, usando gli stessi hook, componenti, stile e autenticazione.

Dipende dalla nuova PR backend 1B.5, successiva alla #215. Ordine frontend: #255 → nuova PR 1B.5. Solo commit locali autorizzati; nessun push o deploy eseguito.

Il pannello è in sola lettura. Live è la modalità iniziale, Test e non classificato sono evidenti e separati. Totali per valuta e per filtro, mai uniti ai conteggi dei prodotti personali. Rimborsi parziali segnalati come gestione manuale; il netto dei rimborsi esclude commissioni e movimenti delle contestazioni. Nessun pulsante di rimborso.

La quantità fatturata ai rinnovi è distinta dalla capacità corrente del piano. Le righe di uno stesso abbonamento ripetono la capacità: non sommarle come nuove licenze. Sono visibili assegnazioni, inviti prenotati, capacità non assegnata e posti attualmente disponibili. La disponibilità è zero per un pool sospeso/revocato/scaduto, anche se esistono posti non assegnati.

Ricerca organizzazione, filtri pagamento/contestazione, modalità e paginazione sono autorevoli lato backend. Lo stato `sourceReady:false` mostra la migrazione mancante senza trasformarla in un totale Live pari a zero. La data pagamento verificata è distinta dall'aggiornamento tecnico del ledger.

Le pagine commerciali già approvate non vengono ridisegnate. Il nuovo pannello mantiene le convenzioni italiane dell'admin esistente; i quattro percorsi commerciali restano invariati. Hard gate checkout Production e Vercel invariati.

Verifiche: test React del componente reale con trasporto controllato, selezione modalità/esito, paginazione, sola lettura e schema precedente; regressioni pannello vendite e contratti Business. Risultati finali, build ed eventuali limiti ambientali nel checkpoint 1B.5.
