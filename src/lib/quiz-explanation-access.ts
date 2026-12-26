export function isWrongExplanationLocked({
  isPremiumUser,
  isLoggedIn,
  wrongExpLeft,
  adUnlocked,
}: {
  isPremiumUser: boolean;
  isLoggedIn: boolean;
  wrongExpLeft: number | null;
  adUnlocked: boolean;
}) {
  return (
    !isPremiumUser &&
    isLoggedIn &&
    wrongExpLeft !== null &&
    wrongExpLeft <= 0 &&
    !adUnlocked
  );
}

export function claimWrongExplanationConsumption(
  consumedQuestionIds: Set<string>,
  questionId: string | number
) {
  const key = String(questionId);
  if (consumedQuestionIds.has(key)) return false;
  consumedQuestionIds.add(key);
  return true;
}

/**
 * Upsell Premium mostrati a fine quiz (box assessment, PremiumTeaserBox,
 * "Sblocca spiegazioni Premium"): hanno senso solo per chi non e' Premium E non
 * possiede gia' le spiegazioni illimitate della certificazione (pacchetto
 * Study/Complete).
 *
 * `explanationsUnlimited` arriva dal SERVER (GET /me/explanation-status e
 * POST /answers/check -> `unlimited`): il client non lo deduce da nessun flag e
 * non simula Premium. Finche' il server non ha risposto resta false, cioe' si
 * comporta come prima.
 */
export function shouldShowPremiumUpsell({
  isPremiumUser,
  explanationsUnlimited,
}: {
  isPremiumUser: boolean;
  explanationsUnlimited: boolean;
}) {
  return !isPremiumUser && explanationsUnlimited !== true;
}

/**
 * Hard paywall "explanation gate + N domande extra": blocca l'accesso a una
 * domanda NON ancora risposta quando il server ha già segnalato hardLocked.
 * Scoping esplicito, coerente con l'audit:
 * - solo training (exam/assessment restano fuori in questa prima iterazione:
 *   l'assessment ha il suo flusso, l'exam mode non va deciso arbitrariamente);
 * - premium/admin/package (isPremiumUser=true) sono sempre illimitati;
 * - guest (isLoggedIn=false) non sono toccati da questo gate.
 */
export function isPostGateHardLocked({
  isPremiumUser,
  isLoggedIn,
  mode,
  hardLocked,
}: {
  isPremiumUser: boolean;
  isLoggedIn: boolean;
  mode: string;
  hardLocked: boolean;
}) {
  return !isPremiumUser && isLoggedIn && mode === "training" && hardLocked === true;
}

/**
 * Stato iniziale del blocco da GET /me/explanation-status. Vale solo se la
 * richiesta era per una certificazione precisa: finche' la pagina non la conosce,
 * la risposta e' lo stato generale dell'account e non deve mostrare il paywall su
 * certificazioni con domande sempre gratuite. Decide comunque il server.
 */
export function resolvePostGateLock(
  postGate: { hardLocked?: boolean } | null | undefined,
  certificationId: number | string | null | undefined
) {
  return Boolean(certificationId) && postGate?.hardLocked === true;
}

/**
 * Una risposta post-gate va SEMPRE segnalata al server per un utente FREE
 * loggato: e' il server (POST /me/post-gate-question-seen) a decidere se la
 * domanda conta, rispondendo `applicable:false` finche' il gate delle
 * spiegazioni non e' raggiunto. Il client NON deve filtrare con uno stato
 * letto una sola volta al mount (es. `applicable` da /me/explanation-status):
 * se il gate viene superato nella stessa sessione di pagina, o in un'altra
 * scheda, quello stato resta a false, la risposta non viene mai contata e il
 * limite 10+5 non scatta (regressione osservata in produzione, 2026-09-21).
 */
export function shouldReportPostGateAnswer({
  isPremiumUser,
  isLoggedIn,
}: {
  isPremiumUser: boolean;
  isLoggedIn: boolean;
}) {
  return !isPremiumUser && isLoggedIn;
}

/**
 * Una domanda risposta consuma UNA sola slot post-gate, indipendentemente
 * dal fatto che la risposta sia corretta o sbagliata: la dedup vive qui solo
 * per evitare chiamate di rete ridondanti (doppio click, re-render). La
 * garanzia reale contro il doppio conteggio è server-side
 * (UNIQUE(user_id, question_id) su post_gate_question_log) — questa
 * funzione non va MAI considerata l'unica difesa.
 */
export function claimPostGateQuestionConsumption(
  consumedQuestionIds: Set<string>,
  questionId: string | number
) {
  const key = String(questionId);
  if (consumedQuestionIds.has(key)) return false;
  consumedQuestionIds.add(key);
  return true;
}

/**
 * Riconosce il 403 POST_GATE_QUIZ_LIMIT_REACHED (Fase A, enforcement
 * server-side su GET /questions/:topicId e /questions-mixed/:id) da un
 * errore lanciato da apiClient.ts (vedi toApiError: status + detail sono
 * sempre allegati all'Error). Usata sia da QuizEngine.tsx (per non mostrare
 * un errore generico e riusare invece renderPostGateHardPaywall) sia da
 * QuizTopicClient.tsx (per decidere se rilanciare l'errore invece di
 * ingoiarlo in []). Un'unica definizione: le due copie non devono mai
 * divergere su quale forma di errore riconoscono.
 */
export function isPostGateLimitError(err: unknown): boolean {
  const e = err as { status?: unknown; message?: unknown; detail?: { error?: unknown } } | null | undefined;
  // Il training versionato espone il codice in `message`, apiFetch in `detail`.
  const code = "POST_GATE_QUIZ_LIMIT_REACHED";
  return e?.status === 403 && (e?.detail?.error === code || e?.message === code);
}

/**
 * La segnalazione a /me/post-gate-question-seen serve solo con un backend che
 * non conta dentro /answers/check (nessun `post_gate` nella risposta). Non
 * dipende piu' dalla coorte in localStorage (browser nuovo = nessun conteggio);
 * la coorte serve solo a riconoscere la domanda del gate. Senza coorte, la
 * domanda la cui spiegazione e' appena stata negata e' quella del gate.
 */
export function shouldSendLegacyPostGateReport({
  checked,
  questionId,
  gateQuestionId,
}: {
  checked: { post_gate?: unknown; explanation_access?: { reason?: string; consumed?: boolean } } | null | undefined;
  questionId: number | string;
  gateQuestionId: string | null | undefined;
}) {
  if (!checked || checked.post_gate) return false;
  // La spiegazione appena scalata dalle gratuite (es. la decima errata) non e'
  // una domanda post-gate.
  if (checked.explanation_access?.consumed) return false;
  if (gateQuestionId != null) return String(questionId) !== gateQuestionId;
  return checked.explanation_access?.reason !== "free_limit_reached";
}
