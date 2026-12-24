// src/lib/apiClient.ts
// Client HTTP tipizzato con auto-refresh (via cookie HttpOnly /api/backend)
// ⚠️ Usare SOLO lato client. Per SEO (RSC/ISR) usare i fetcher server in src/lib/server/*

export const API_PREFIX = "/api/backend";
import { findScoreToken, rememberScoreToken, type ScorePurpose } from "./score-tokens";
import { decodeApiJson, unavailableApiResponse, validateQuestionPayload } from '@/lib/api-response';

/*─────────────────────────────── AUTH (SINGLE SOURCE OF TRUTH) ───────────────────────────────*/
import { markSessionExpired } from "@/lib/auth-session";
import { getToken, setToken, clearToken, setUser, logout, acceptLoginToken } from "@/lib/auth";
import { authGeneration, assertAuthGeneration, isExplicitlyLoggedOut, beginExplicitLogout, confirmServerLogout } from './auth-session';


/** Compat API: usata in giro nel codice */
export function getAccessToken(): string | null {
  return getToken();
}

/** Compat API: remember controlla localStorage vs sessionStorage */
export function setAccessToken(token: string | null, remember = true) {
  if (token) setToken(token, remember); // ✅ NO ricorsione
  else clearToken();
}

/** Pulisce token + user cache */
export function clearAuth() {
  logout();
}

/*─────────────────────────────── TIPI BASE ───────────────────────────────*/
export type Locale = "it" | "en" | "fr" | "es";

export type Answer = {
  id: number;
  text: string;
  is_correct: 0 | 1 | boolean;
};

export type Question = {
  id: number;
  topic_id?: number | null;
  certification_id?: number | null;
  certification_name?: string | null;
  topic_title?: string | null;
  question: string | null;
  explanation: string | null;
  question_type?: string | null;
  blueprint_domain?: string | null;
  blueprint_objective_id?: string | null;
  skill_type?: string | null;
  exhibit?: {
    title?: string;
    kind?: "cli" | "table" | "topology" | "wlan-gui" | "text";
    content?: string;
  } | null;
  answers: Answer[];
};

export type QuestionsResponse = Question[] | { questions: Question[]; poolToken?: string };

export type SaveExamRequest = {
  organizationStudySessionId?: string;
  /**
   * UUID stabile del risultato concluso. Il backend lo usa per l'idempotenza:
   * un retry (anche dopo una risposta persa) non crea una seconda riga di
   * cronologia ne' un secondo aggiornamento di user_question_stats.
   */
  attemptId?: string;
  topicId?: number | null;
  certification_id: number;
  totalQuestions: number;
  correctAnswers: number;
  isExam: boolean;

  // ✅ NEW: per ripasso errori
  // Forma emessa dal QuizEngine; il backend accetta anche la storica
  // {question_id, selected_answer_id}.
  attempts?: Array<{
    questionId: number;
    chosenAnswerId: number;
    isCorrect?: boolean;
  }>;
};

export type QuestionsCountResponse = {
  certification_id: number;
  lang: Locale;
  total: number;
};

export type SaveExamResponse = {
  success: boolean;
  id?: number;
  percentage?: number;
  passed?: boolean;
  streakBonus?: number;
  awardedBadge?: unknown;
  updatedUser?: unknown;
  deduped?: boolean;
};

export type SaveResultRequest = {
  topic_id?: number | null;
  quiz_id?: number | null;
  certification_id?: number | null;
  category_id?: number | null;

  // score normalizzato 0–1 (come i record storici)
  score: number;

  // 🔽 CAMPI REALI DELLA TABELLA quiz_results
  percentage?: number; // 0–100
  total_questions?: number;
  correct_answers?: number;
  is_exam?: number; // 0 | 1
  passed?: number; // 0 | 1
};

export type Badge = {
  id: number;
  badge_id: number;
  title: string;
  image_url: string | null;
  description: string | null;
  earned: boolean;
  obtained_at?: string | null;
  issued_at?: string | null;
};

export type Certification = {
  id: number;
  slug: string | null;
  category_id: number | null;
  name: string | null;
  name_en: string | null;
  name_fr: string | null;
  name_es: string | null;
  description?: string | null;
  description_en?: string | null;
  description_fr?: string | null;
  description_es?: string | null;
  level?: string | null;
  level_en?: string | null;
  level_fr?: string | null;
  level_es?: string | null;
  image_url?: string | null;
  official_url?: string | null;
};

export type CertificationListItem = Pick<
  Certification,
  "id" | "slug" | "category_id" | "name" | "name_en" | "name_fr" | "name_es"
>;

export type CertificationCreatePayload = {
  slug: string;
  name: string;
  name_en?: string | null;
  name_fr?: string | null;
  name_es?: string | null;
  description?: string | null;
  description_en?: string | null;
  description_fr?: string | null;
  description_es?: string | null;
  level?: string | null;
  level_en?: string | null;
  level_fr?: string | null;
  level_es?: string | null;
  image_url?: string | null;
  official_url?: string | null;
  category_id?: number | null;
};

export type CertificationUpdatePayload = Partial<CertificationCreatePayload> & {
  slug?: string;
};

export type Topic = {
  id: number;
  certification_id: number;
  title_it: string;
  title_en: string;
  title_fr: string;
  title_es: string;
  description_it: string;
  description_en: string;
  description_fr: string;
  description_es: string;
};

export type TopicMeta = {
  topic: {
    id: number;
    certification_id: number;
    title_it: string;
    title_en: string;
    title_fr: string;
    title_es: string;
  };
  certification: {
    id: number;
    name: string;
    name_it: string;
    name_en: string;
    name_fr: string;
    name_es: string;
  };
};

export type QuizResultRow = {
  id: number;
  topic_id: number | null;
  quiz_id: number | null;
  certification_id: number | null;
  category_id?: number | null;
  total_questions: number;
  correct_answers: number;
  percentage: number;
  score?: number | null; // compatibilità exam-history
  passed: 0 | 1 | boolean;
  is_exam?: 0 | 1 | boolean;
  date_taken?: string;
  created_at?: string;
  certification_name?: string | null;
};

export type TranslationAvailabilityItem = {
  certification_id: number;
  slug: string;
  topics_total: number;
  topics_with_translations: number;
};

/*─────────────────────────────── FETCH WRAPPER ───────────────────────────────*/
type FetchOpts = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: any;
  auth?: boolean;
  retry?: boolean;
  signal?: AbortSignal;
  withCredentials?: boolean;
  headers?: Record<string, string>;
};

function joinUrl(prefix: string, path: string) {
  const a = prefix.replace(/\/+$/, "");
  const b = path.startsWith("/") ? path : `/${path}`;
  return `${a}${b}`;
}

import { isTokenRemembered } from "@/lib/auth";

// Evita refresh concorrenti: se più fetch autenticate scadono nello stesso istante,
// condividono la stessa richiesta POST /auth/refresh invece di spararne una a testa.
let refreshInFlight: { generation: string; promise: Promise<{ token: string | null; status: number | null }> } | null = null;

async function refreshAccessToken(): Promise<{ token: string | null; status: number | null }> {
  const generation = authGeneration();
  assertAuthGeneration(generation);
  if (refreshInFlight?.generation === generation) return refreshInFlight.promise;
  const promise = doRefreshAccessToken(generation).finally(() => {
    if (refreshInFlight?.promise === promise) refreshInFlight = null;
  });
  refreshInFlight = { generation, promise };
  return promise;
}

async function doRefreshAccessToken(generation: string): Promise<{ token: string | null; status: number | null }> {
  const attempt = async () => {
    assertAuthGeneration(generation);
    const res = await fetch(joinUrl(API_PREFIX, "/auth/refresh"), {
      method: "POST",
      credentials: "include",
      headers: { accept: "application/json" },
    });
    assertAuthGeneration(generation);

    if (!res.ok) return { ok: false as const, status: res.status };

    const data = (await res.json()) as { ok?: boolean; token?: string };
    assertAuthGeneration(generation);
    return { ok: true as const, status: res.status, token: data?.token ?? null };
  };

  try {
    const r1 = await attempt();

    if (r1.ok && r1.token) {
      setAccessToken(r1.token, isTokenRemembered());
      return { token: r1.token, status: r1.status };
    }

    // retry solo su 5xx
    if (!r1.ok && r1.status >= 500) {
      await new Promise((r) => setTimeout(r, 400));
      const r2 = await attempt();

      if (r2.ok && r2.token) {
        setAccessToken(r2.token, isTokenRemembered());
        return { token: r2.token, status: r2.status };
      }

      // retry fallito: ritorna lo status del secondo tentativo
      return { token: null, status: r2.ok ? r2.status : r2.status };
    }

    // fallimento non-5xx (es: 401/403)
    return { token: null, status: r1.ok ? r1.status : r1.status };
  } catch {
    // rete KO
    return { token: null, status: null };
  }
}

async function apiFetch<T>(path: string, opts: FetchOpts = {}): Promise<T> {
  const generation = authGeneration();
  const {
    method = "GET",
    body,
    auth = false,
    retry = true,
    signal,
    withCredentials = false,
    headers = {},
  } = opts;
  const ensureCurrent = () => assertAuthGeneration(generation, !auth);
  ensureCurrent();
  const parseCurrent = async (response: Response) => {
    const value = await parseJson<T>(response);
    ensureCurrent();
    return value;
  };

  const url = joinUrl(API_PREFIX, path);
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  const h = new Headers(headers);
  h.set("accept", h.get("accept") ?? "application/json");
  if (!isForm && body != null && !h.has("content-type")) {
    h.set("content-type", "application/json");
  }

  // ✅ Attacca SEMPRE il bearer se presente (molti endpoint lo richiedono)
  const token = getAccessToken();
  if (token) h.set("authorization", `Bearer ${token}`);

  const init: RequestInit = { method, headers: h, signal };

// ✅ Se auth=true, includi SEMPRE i cookie (rt) per refresh/rotate/sessione stabile
// Se vuoi forzare include anche su endpoint pubblici, puoi passare withCredentials=true.
if (auth || withCredentials) init.credentials = "include";
  if (isExplicitlyLoggedOut() && !withCredentials) init.credentials = 'omit';
  if (body != null) init.body = isForm ? body : JSON.stringify(body);

  const res = await fetch(url, init);
  ensureCurrent();

  // 401 → tenta refresh una volta (solo se auth=true)
 // 401 → tenta refresh una volta (solo se auth=true)
if (res.status === 401 && (auth || !!token) && retry) {
  // Il token puo' essere cambiato mentre la richiesta era in volo (tipico: ritorno da Google, dove il
  // callback salva il token mentre il bootstrap anonimo ha gia' chiesto /auth/me senza). Quel 401 e'
  // "vecchio": si riprova con il token attuale invece di cancellare la sessione appena creata.
  const currentToken = getAccessToken();
  if (currentToken && currentToken !== token) {
    const hCurrent = new Headers(h);
    hCurrent.set("authorization", `Bearer ${currentToken}`);
    const resCurrent = await fetch(url, { ...init, headers: hCurrent });
    ensureCurrent();
    if (!resCurrent.ok) throw await toApiError(resCurrent);
    return parseCurrent(resCurrent);
  }
  const { token: newTok, status: refreshStatus } = await refreshAccessToken();
  ensureCurrent();

  if (newTok) {
    const h2 = new Headers(h);
    h2.set("authorization", `Bearer ${newTok}`);
    const res2 = await fetch(url, { ...init, headers: h2 });
    ensureCurrent();
    if (!res2.ok) throw await toApiError(res2);
    return parseCurrent(res2);
  }

  // ✅ logout SOLO se refresh è davvero “non autorizzato” (rt scaduto/revocato) e nel frattempo
  // non e' arrivato un token nuovo (non si cancella una sessione appena creata).
  if (refreshStatus === 401 || refreshStatus === 403) {
    if (getAccessToken() === token) {
      if (token) markSessionExpired();
      clearAuth();
    }
    else throw await toApiError(res);
  } else {
    // A failed transport/5xx refresh does not establish that rights expired.
    // Keep the session and distinguish it from a definitive auth rejection.
    throw unavailableApiResponse('Authentication service temporarily unavailable');
  }
}

  if (!res.ok) throw await toApiError(res);
  return parseCurrent(res);
}

async function parseJson<T>(res: Response): Promise<T> {
  return decodeApiJson<T>(res);
}

/** Retry-After (secondi o data HTTP) -> secondi, limitato a 1..300; null se assente/illeggibile. */
export function parseRetryAfterSec(raw: string | null | undefined, now = Date.now()): number | null {
  if (!raw) return null;
  const t = raw.trim();
  const sec = /^\d+$/.test(t) ? Number(t) : Math.ceil((Date.parse(t) - now) / 1000);
  if (!Number.isFinite(sec)) return null;
  return Math.min(300, Math.max(1, sec));
}

async function toApiError(res: Response) {
  let detail: unknown = null;
  try {
    detail = await res.clone().json();
  } catch {
    try {
      detail = await res.text();
    } catch {}
  }
  const err = new Error(`HTTP ${res.status} ${res.statusText}`);
  (err as any).status = res.status;
  (err as any).detail = detail;
  const ra = parseRetryAfterSec(res.headers?.get?.("retry-after"));
  if (ra != null) (err as any).retryAfterSec = ra;
  return err;
}

/*─────────────────────────────── SHORTHAND ───────────────────────────────*/
export const apiGet = <T>(path: string, auth = false, signal?: AbortSignal) =>
  apiFetch<T>(path, { method: "GET", auth, signal });

export const apiPost = <T>(path: string, body?: any, auth = false, withCreds = false) =>
  apiFetch<T>(path, { method: "POST", body, auth, withCredentials: withCreds });

export const apiPut = <T>(path: string, body?: any, auth = false) =>
  apiFetch<T>(path, { method: "PUT", body, auth });

export const apiPatch = <T>(path: string, body?: any, auth = false) =>
  apiFetch<T>(path, { method: "PATCH", body, auth });

export const apiDel = <T>(path: string, auth = false) =>
  apiFetch<T>(path, { method: "DELETE", auth });

/*─────────────────────────────── AUTH ───────────────────────────────*/
export type LoginResponse = {
  ok: boolean;
  token: string;
  user: { id: number; username: string; email: string; premium: boolean; role: string };
};

export async function authLogin(email: string, password: string, remember = false) {
  const generation = authGeneration();
  const data = await apiPost<LoginResponse>(
    "/auth/login",
    { email, password, remember },
    false,
    true
  );

  // ✅ token + user cache (stabile per header)
  if (data?.token) acceptLoginToken(data.token, remember, generation);
  if (data?.user) {
    setUser(
      {
        id: data.user.id,
        email: data.user.email,
        username: data.user.username,
        role: data.user.role,
        premium: data.user.premium,
      },
      remember
    );
  }

  return data;
}

let logoutInFlight: Promise<void> | null = null;
export function authLogout(): Promise<void> {
  if (logoutInFlight) return logoutInFlight;
  // Clear the outgoing user's cache before masking identity; anonymous study survives.
  clearAuth();
  const generation = beginExplicitLogout();
  const promise = (async () => {
    const response = await fetch(`${API_PREFIX}/auth/logout`, {
      method: 'POST', credentials: 'include', cache: 'no-store',
      headers: { 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Server logout failed');
    confirmServerLogout(generation);
  })().finally(() => { if (logoutInFlight === promise) logoutInFlight = null; });
  logoutInFlight = promise;
  return promise;
}

export const authRegister = (payload: { email: string; password: string; username: string; role?: string }) =>
  apiPost<{ success: true }>("/auth/register", payload, false, false);

export const authMe = () =>
  apiFetch<{ user: { id: number; username: string; email: string; role: string; premium: boolean } }>(
    "/auth/me",
    { method: "GET", auth: true, withCredentials: true }
  );

/*─────────────────────────────── CERTIFICATIONS ───────────────────────────────*/
export const listCertifications = () => apiGet<CertificationListItem[]>("/certifications");
export const getCertificationById = (id: number | string) => apiGet<Certification>(`/certifications/${id}`);
export const getCertificationBySlug = (slug: string) =>
  apiGet<Certification>(`/certifications/by-slug/${encodeURIComponent(slug)}`);
export const createCertification = (payload: CertificationCreatePayload) =>
  apiPost<{ ok: true; id: number; slug: string }>(`/certifications`, payload, true);
export const updateCertification = (id: number | string, payload: CertificationUpdatePayload) =>
  apiPut<{ ok: true; slug: string }>(`/certifications/${id}`, payload, true);
export const deleteCertification = (id: number | string) =>
  apiDel<{ ok: true; deleted: number; slug: string }>(`/certifications/${id}`, true);

/*─────────────────────────────── TOPICS ───────────────────────────────*/
export const getTopicsByCertification = (certificationId: number | string) =>
  apiGet<Topic[]>(`/topics/${certificationId}`);
export const listTopicsByQuery = (certificationId: number | string) =>
  apiGet<Topic[]>(`/topics?certificationId=${encodeURIComponent(String(certificationId))}`);
export const getTopicMetaById = (topicId: number | string) =>
  apiGet<TopicMeta>(`/topics/meta/by-topic/${topicId}`);

/*─────────────────────────────── QUESTIONS ───────────────────────────────*/
// Paywall Phase 1 / Opzione A: lo SCOPO del fetch lo decide la ROUTE, non un
// parametro. Ci sono tre percorsi distinti e il backend decide da solo
// conteggio, forma e accesso di ciascuno:
//   - TRAINING    getQuestionsByTopic / getMixedQuestions  (gate 10+5)
//   - ASSESSMENT  getAssessmentQuestions / getTopicAssessmentQuestions (FREE, 10 domande)
//   - MOCK EXAM   getMockExamQuestions (spec/blueprint/conteggio dal server)
// Le route di training non accettano piu' assessment/exam: `mode` qui puo'
// essere solo "training" e i chiamanti lo inviano SEMPRE esplicitamente
// finche' il backend non ignora del tutto il parametro (step C): un training
// senza `mode` non verrebbe bloccato dall'hard lock nello step intermedio.
export type QuestionsRequestMode = "training";

export const getQuestionsByTopic = (
  topicId: number | string,
  lang: Locale = "it",
  opts?: {
    limit?: number; shuffle?: boolean; strict?: boolean; mode?: QuestionsRequestMode;
    /** Pool della sessione: "new" (nuova sessione), "legacy" (sessione nata prima dei token) o il poolToken salvato. */
    pool?: string;
    signal?: AbortSignal;
  }
) => {
  const params = new URLSearchParams({ lang });

  const limit = Math.max(1, Math.min(opts?.limit ?? 30, 500));
  params.set("limit", String(limit));

  params.set("shuffle", (opts?.shuffle ?? true) ? "1" : "0");

 const strict = opts?.strict ?? (lang !== "it");
  if (strict) params.set("strict", "1");

  if (opts?.mode) params.set("mode", opts.mode);
  if (opts?.pool) params.set("pool", opts.pool);

  return apiGet<QuestionsResponse>(`/questions/${topicId}?${params.toString()}`, false, opts?.signal).then(validateQuestionPayload).then(keepPracticeToken);
};

export const getMixedQuestions = (
  id: number | string,
  lang: Locale = "it",
  opts?: { limit?: number; shuffle?: boolean; strict?: boolean; mode?: QuestionsRequestMode }
) => {
  const params = new URLSearchParams({ lang });
  if (opts?.limit != null) params.set("limit", String(opts.limit));
  if (opts?.shuffle != null) params.set("shuffle", opts.shuffle ? "1" : "0");
  if (opts?.strict != null) params.set("strict", opts.strict ? "1" : "0");
  if (opts?.mode) params.set("mode", opts.mode);

  return apiGet<{ poolTotal?: number; questions: Question[] }>(
    `/questions-mixed/${id}?${params.toString()}`,
    false
  ).then(validateQuestionPayload).then(keepPracticeToken);
};

/** La serie di allenamento serve anche alla modalita' Esame, che la corregge a tempo. */
function keepPracticeToken<T>(res: T): T {
  const body = res as { scoreToken?: unknown; questions?: Array<{ id: number | string }> };
  if (!Array.isArray(res)) rememberScoreToken("practice", body.scoreToken, body.questions ?? []);
  return res;
}

export type PurposeQuestionsResponse = {
  poolTotal?: number;
  questions: Question[];
  purpose?: "assessment" | "mock_exam";
  /** Solo mock exam: spec decisa dal server (durationSec in secondi). */
  spec?: {
    questions: number; served: number; durationSec: number;
    /** Solo simulazioni per fase (es. PEKIT). */
    phase?: { key: string; name: string; topicId: number | null; passPct: number; questionTypesNote?: string };
  };
  /** Serie firmata dal server: serve a correggerla (vedi lib/score-tokens). */
  scoreToken?: string;
};

const keepScoreToken = (purpose: ScorePurpose) => <T extends PurposeQuestionsResponse>(res: T): T => {
  rememberScoreToken(purpose, res.scoreToken, res.questions ?? []);
  return res;
};

// ASSESSMENT ("free test"): sempre FREE, il server decide conteggio (10),
// shuffle e strict-per-lingua. Nessun limit/shuffle/strict/mode dal client.
export const getAssessmentQuestions = (certificationId: number | string, lang: Locale = "it") =>
  apiGet<PurposeQuestionsResponse>(`/assessment/questions/${certificationId}?lang=${lang}`, false).then(validateQuestionPayload).then(keepScoreToken("assessment"));

// ASSESSMENT di topic: topic page in modalita' assessment, Review Module
// Assessment e micro-quiz delle Review.
export const getTopicAssessmentQuestions = (topicId: number | string, lang: Locale = "it") =>
  apiGet<PurposeQuestionsResponse>(`/assessment/topics/${topicId}/questions?lang=${lang}`, false).then(validateQuestionPayload).then(keepScoreToken("assessment"));

// MOCK EXAM: spec, conteggio, blueprint e selezione li decide il server.
// `phase` solo per le certificazioni con simulazioni per fase (src/lib/phase-exam-specs.ts).
export const getMockExamQuestions = (certificationId: number | string, lang: Locale = "it", phase?: string) =>
  apiGet<PurposeQuestionsResponse>(`/mock-exam/questions/${certificationId}?lang=${lang}${phase ? `&phase=${encodeURIComponent(phase)}` : ""}`, false).then(validateQuestionPayload).then(keepScoreToken("mock_exam"));

// Solo conteggio (nessun contenuto): sostituisce le "sonde" limit=1 sulle
// route del question bank.
export const getCertificationPoolTotal = async (
  certificationId: number | string,
  lang: Locale = "it",
  strict = false
): Promise<number> => {
  const res = await apiGet<{ poolTotal?: number }>(
    `/question-pool/certifications/${certificationId}?lang=${lang}&strict=${strict ? "1" : "0"}`,
    false
  );
  return Number(res?.poolTotal ?? 0);
};

export const getTopicPoolTotal = async (
  topicId: number | string,
  lang: Locale = "it"
): Promise<number> => {
  const res = await apiGet<{ poolTotal?: number }>(`/question-pool/topics/${topicId}?lang=${lang}`, false);
  return Number(res?.poolTotal ?? 0);
};

/*──────────────────────── ANSWER CHECK (Paywall Phase 2) ────────────────────────*/
// Il payload della domanda non contiene piu' la chiave di risposta ne' la
// spiegazione: le decide il server DOPO la risposta.
export type AnswerCheckResult = {
  question_id: number;
  correct: boolean;
  correct_answer_id: number | null;
  explanation: string | null;
  explanation_access: {
    granted: boolean;
    reason: string;
    unlimited?: boolean;
    remaining?: number | null;
    limit?: number | null;
    consumed?: boolean;
  };
  first_attempt?: { correct: boolean; recorded_now: boolean };
  /** Stato del limite post-gate, deciso dal server dentro /answers/check. */
  post_gate?: { applicable: boolean; used?: number; limit?: number; remaining?: number; hardLocked?: boolean };
  /** Fonti verificabili (solo se il backend ha SOURCES_ENABLED): gia' filtrate lato server. */
  sources?: Array<{
    id: number;
    level: 'A' | 'B';
    kind: 'explanation' | 'background';
    title: string;
    publisher: string;
    language: Locale;
    url: string;
    locator: string;
    version?: string;
    /** Explicit evidence route; absent on legacy servers. Never infer from origin. */
    review?: {
      document: 'human_content_review' | 'ai_content_review';
      association: 'human_content_review' | 'ai_content_review';
      editorialAuthorization?: 'owner_authorized';
    };
  }>;
};

/** Training: correttezza + spiegazione (se l'utente ne ha diritto). */
export const checkAnswer = (
  questionId: number | string,
  answerId: number | string,
  lang: Locale = "it",
  signal?: AbortSignal
) =>
  apiFetch<AnswerCheckResult>("/answers/check", {
    method: "POST",
    body: { question_id: Number(questionId), answer_id: Number(answerId), lang },
    signal,
  });

/** Fine assessment: correttezza in blocco, senza spiegazioni. */
export const evaluateAnswers = (
  answers: Array<{ question_id: number; answer_id: number }>,
  lang: Locale = "it",
  /** Solo a fine assessment: il training non va mai corretto come serie. */
  opts?: { assessment?: boolean }
) =>
  apiPost<{
    results: AnswerCheckResult[];
    summary: { total: number; correct: number };
    /** Utente Free: solo il punteggio della serie, nessun esito per domanda. */
    scoreOnly?: boolean;
  }>(
    "/answers/evaluate",
    {
      answers,
      lang,
      scoreToken: opts?.assessment
        ? findScoreToken("assessment", answers.map((a) => a.question_id))
        : undefined,
    }
  );

export type MockExamEvaluationResult = {
  summary: {
    total: number;
    answered: number;
    correct: number;
    wrong: number;
    percentage: number;
    passed: boolean;
  };
  reviewAvailable: boolean;
  reviewReason: string;
  details: Array<{
    question_id: number;
    selected_answer_id: number | null;
    correct: boolean;
    correct_answer_id: number | null;
  }>;
};

/** Fine mock exam: summary per tutti, review dettagliata solo se autorizzata dal server. */
export const evaluateMockExam = (
  certificationId: number | string,
  answers: Array<{ question_id: number; answer_id: number | null }>,
  lang: Locale = "it"
) =>
  apiPost<MockExamEvaluationResult>(
    `/mock-exam/evaluate/${Number(certificationId)}`,
    {
      answers,
      lang,
      scoreToken:
        findScoreToken("mock_exam", answers.map((a) => a.question_id)) ??
        findScoreToken("practice", answers.map((a) => a.question_id)),
    }
  );

/*─────────────────────────────── RESULTS / STATS ───────────────────────────────*/
export const saveExam = (payload: SaveExamRequest, opts: { signal?: AbortSignal } = {}) =>
  apiFetch<SaveExamResponse>("/save-exam", { method: "POST", body: payload, auth: true, signal: opts.signal });
export const saveResult = (payload: SaveResultRequest) =>
  apiPost<{ success: boolean; streakUpdated?: boolean }>("/save-result", payload, true);

export const getQuizResults = () => apiGet<QuizResultRow[]>("/quiz-results", true);

// ✅ Tipo esplicito per evitare l'errore con Pick<...>
export type ExamHistoryRow = {
  score: number | null;
  created_at?: string;
  topic_id: number | null;
  quiz_id: number | null;
  certification_id: number | null;
  percentage: number;
  passed: boolean | 0 | 1;
  certification_name?: string | null;
};
export const getExamHistory = () => apiGet<ExamHistoryRow[]>("/exam-history", true);

// ⚠️ Percorsi corretti: SENZA il prefisso extra '/api'
export const getUserHistory = () => apiGet<QuizResultRow[]>("/user/user-history", true);

export const getUserCategoriesProgress = (lang: Locale = "it") =>
  apiGet<
    Array<{
      category_id: number;
      category: string;
      total_topics: number;
      quizTaken: number;
      totalQuestions: number;
      quizTotaliEseguiti: number;
    }>
  >(`/user/user-categories-progress?lang=${encodeURIComponent(lang)}`, true);

/*─────────────────────────────── BADGES ───────────────────────────────*/
// ⚠️ Percorsi corretti (niente '/api' duplicato)
export const getBadgesForMe = () => apiGet<Badge[]>("/user/user-badges", true);
export const getBadgesForUser = (userId: number | string) =>
  apiGet<Badge[]>(`/user/user-badges/${userId}`, true);

/*─────────────────────────────── AVAILABILITY ───────────────────────────────*/
export const getQuizTranslationAvailability = (lang: Exclude<Locale, "it">, strict = false) =>
  apiGet<{ items: TranslationAvailabilityItem[] }>(
    `/quiz-translation-availability?lang=${lang}${strict ? "&strict=1" : ""}`
  );
export const getLangAvailabilityForCert = (certId: number | string, lang: Locale) =>
  apiGet<{ topicIds: number[] }>(`/lang-availability?cert=${certId}&lang=${lang}`);

/*─────────────────────────────── UTILITY ───────────────────────────────*/
export function withAuthHeaders(init?: RequestInit): RequestInit {
  const token = getAccessToken();
  return {
    ...init,
    headers: { ...(init?.headers || {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
  };
}
