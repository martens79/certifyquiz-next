// src/app/[lang]/quiz/[slug]/mock-exam/page.tsx
"use client";

import { AI103_DISPLAY_NAME, AI103_ENGINE_CERT_NAME, AI103_ENGINE_LABELS, AI103_MOCK_COPY, isAi103Slug } from "@/lib/ai103-public-copy";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useParams } from "next/navigation";

import QuizEngine from "@/components/quiz/QuizEngine";
import { QUIZ_LOADING_COPY } from "@/lib/quiz-loading-copy";
import type { Locale, Question as UiQuestion } from "@/lib/quiz-types";
import { withLang } from "@/lib/i18n";
import { getQuizCertId, resolveQuizCertSlug } from "@/lib/cert-ids";

import {
  getMockExamQuestions,
  getCertificationPoolTotal,
  getCertificationBySlug,
  type Question as ApiQuestion,
  getAccessToken,
} from "@/lib/apiClient";
import { recordQuizResult } from "@/lib/quiz-result-save";
import SaveResultBanner from "@/components/quiz/SaveResultBanner";

import { useAuth } from "@/components/auth/AuthProvider";
import { getExamSpecForCert } from "@/lib/exam-specs";
import { rethrowMockExamLoadError } from "@/lib/mock-exam-errors";
import { APPLE_DEVICE_SUPPORT_SLUG, APPLE_DEVICE_SUPPORT_MOCK_NOTICE } from "@/lib/apple-device-support-release";
import { EIPASS_USER_COPY } from "@/lib/eipass-user-release";
import CcnaVersionChooser from "@/components/quiz/CcnaVersionChooser";
import { assertServedBlueprint, CCNA_VERSION_COPY, ccnaV2LoadError, isCcnaSelectorActive, mockStorageScope, parseCcnaBlueprint, type CcnaBlueprint } from "@/lib/ccna-blueprint-version";

/* --------------------------- normalize API → UI -------------------------- */
function normalizeMixedQuestion(q: ApiQuestion): UiQuestion {
  return {
    id: q.id,
    question: q.question ?? "",
    questionType: q.question_type,
    blueprintDomain: q.blueprint_domain,
    blueprintObjectiveId: q.blueprint_objective_id,
    skillType: q.skill_type,
    exhibit: q.exhibit,
    answers: (q.answers ?? []).map((a) => ({
      id: a.id,
      text: (a as any).text ?? "",
    })),
  };
}

export default function MockExamPage() {
  const { lang, slug } = useParams<{ lang: Locale; slug: string }>();

  const currentLang = (lang ?? "it") as Locale;
  const currentSlug = slug ?? "";
  // Alias quiz espliciti (es. network-plus -> comptia-network-plus): vedi
  // src/lib/cert-ids.ts. Gli accessi diretti agli URL alias restano validi.
  const resolvedSlug = resolveQuizCertSlug(currentSlug);
  const staticCertId = getQuizCertId(currentSlug);
  const [certId, setCertId] = useState<number | null>(staticCertId ?? null);
  const [isResolvingCert, setIsResolvingCert] = useState(!staticCertId);

  // CCNA v1.1 / v2.0: con il flag spento resta null e nulla cambia (vedi lib/ccna-blueprint-version).
  const ccnaSelector = isCcnaSelectorActive(certId);
  const [blueprint, setBlueprint] = useState<CcnaBlueprint | null>(null);
  useEffect(() => {
    if (!ccnaSelector) return;
    const read = () => setBlueprint(parseCcnaBlueprint(new URLSearchParams(window.location.search).get("blueprint")));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [ccnaSelector]);
  const chooseBlueprint = useCallback((version: CcnaBlueprint | null) => {
    const url = new URL(window.location.href);
    if (version) url.searchParams.set("blueprint", version);
    else url.searchParams.delete("blueprint");
    window.history.pushState(null, "", url);
    setBlueprint(version);
  }, []);

  const [poolTotal, setPoolTotal] = useState<number | null>(null);
  // true quando la chiamata del conteggio e' conclusa (con esito o errore):
  // `examSpec` dipende da poolTotal, e se cambiasse dopo il mount il motore
  // rifarebbe il fetch del mock (un nuovo esame casuale) a sessione avviata.
  const [poolTotalSettled, setPoolTotalSettled] = useState(false);

  const certName = useMemo(() => currentSlug === "eipass" ? EIPASS_USER_COPY.name[currentLang] : currentSlug.replace(/-/g, " "), [currentSlug, currentLang]);
  const isAuthenticated = !!getAccessToken();
  // Premium reale dall'AuthProvider (come mixed/ e topic/): con `false` fisso un utente Premium vedeva
  // gli inviti all'acquisto nel risultato se /me/explanation-status falliva o non era ancora arrivato.
  // `premiumLocked` resta false: il mock exam e' FREE in Phase 1 (backend: checkMockExamAccess).
  // Il motore parte solo a bootstrap auth concluso: con sessione recuperata dal refresh cookie token e utente
  // arrivano in momenti diversi e ogni cambio ricaricherebbe il mock (un nuovo esame casuale a ogni passaggio).
  const { isPremiumUser, loading: authLoading, user } = useAuth();

  useEffect(() => {
    if (staticCertId) {
      setCertId(staticCertId);
      setIsResolvingCert(false);
      return;
    }

    let cancelled = false;
    setIsResolvingCert(true);
    getCertificationBySlug(resolvedSlug)
      .then((cert) => {
        if (!cancelled) setCertId(Number(cert.id) || null);
      })
      .catch(() => {
        if (!cancelled) setCertId(null);
      })
      .finally(() => {
        if (!cancelled) setIsResolvingCert(false);
      });

    return () => { cancelled = true; };
  }, [currentSlug, staticCertId]);

  const mockCopy = {
    it: {
      unavailable: "Simulazione d'esame non disponibile",
      notMapped: "Questa certificazione non è mappata.",
      badge: "🛡️ Simulazione d'esame",
      rules: "⏱️ Timer attivo · ❌ Nessun feedback immediato · 📄 Revisione finale",
      title: `Simulazione d'esame — ${certName}`,
      desc: "Simulazione d'esame: timer attivo, punteggio finale, nessun feedback immediato.",
      note: "Domande e durata sono impostate da CertifyQuiz per l'allenamento: per il formato aggiornato dell'esame fa fede la pagina ufficiale dell'ente.",
      questions: "domande",
      backLabel: "← Torna alla certificazione",
    },
    en: {
      unavailable: "Mock exam not available",
      notMapped: "This certification is not mapped.",
      badge: "🛡️ Mock Exam",
      rules: "⏱️ Active timer · ❌ No immediate feedback · 📄 Final review",
      title: `Mock Exam — ${certName}`,
      desc: "Mock exam: active timer, final score, no immediate feedback.",
      note: "Questions and duration are set by CertifyQuiz for practice: for the current exam format, refer to the provider's official page.",
      questions: "questions",
      backLabel: "← Back to certification",
    },
    fr: {
      unavailable: "Examen blanc indisponible",
      notMapped: "Cette certification n’est pas mappée.",
      badge: "🛡️ Examen blanc",
      rules: "⏱️ Chronomètre actif · ❌ Aucun retour immédiat · 📄 Révision finale",
      title: `Examen blanc — ${certName}`,
      desc: "Examen blanc : chronomètre actif, score final, aucun retour immédiat.",
      note: "Le nombre de questions et la durée sont définis par CertifyQuiz pour l'entraînement : pour le format actuel de l'examen, la page officielle de l'organisme fait foi.",
      questions: "questions",
      backLabel: "← Retour à la certification",
    },
    es: {
      unavailable: "Simulación de examen no disponible",
      notMapped: "Esta certificación no está mapeada.",
      badge: "🛡️ Simulación de examen",
      rules: "⏱️ Temporizador activo · ❌ Sin retroalimentación inmediata · 📄 Revisión final",
      title: `Simulación de examen — ${certName}`,
      desc: "Simulación de examen: temporizador activo, puntuación final, sin retroalimentación inmediata.",
      note: "CertifyQuiz define el número de preguntas y la duración para practicar: para el formato actual del examen, consulta la página oficial de la entidad.",
      questions: "preguntas",
      backLabel: "← Volver a la certificación",
    },
  } as const;

  const baseCopy = mockCopy[currentLang] ?? mockCopy.en;
  const ai103 = isAi103Slug(currentSlug) ? AI103_MOCK_COPY[currentLang] ?? AI103_MOCK_COPY.en : null;
  const t = ai103 ? { ...baseCopy,
    badge: ai103.badge,
    title: ai103.title(AI103_DISPLAY_NAME),
    desc: ai103.desc,
    note: ai103.note,
  } : currentSlug === "eipass" ? { ...baseCopy,
    badge: EIPASS_USER_COPY.practiceTitle[currentLang],
    title: `${EIPASS_USER_COPY.practiceTitle[currentLang]} — ${certName}`,
    desc: EIPASS_USER_COPY.practiceNotice[currentLang],
    note: EIPASS_USER_COPY.practiceNotice[currentLang],
  } : baseCopy;

  useEffect(() => {
    if (!certId) return;
    let cancelled = false;
    setPoolTotalSettled(false);

    (async () => {
      try {
        // Solo conteggio (nessuna "sonda" sulla route del question bank).
        const total = await getCertificationPoolTotal(certId, currentLang, currentLang !== "it");
        if (!cancelled) setPoolTotal(total);
      } catch {
        if (!cancelled) setPoolTotal(null);
      } finally {
        if (!cancelled) setPoolTotalSettled(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [certId, currentLang]);

  const poolSize = useMemo(() => {
    if (poolTotal == null) return 500;
    return Math.min(poolTotal, 5000);
  }, [poolTotal]);

  const examSpec = useMemo(() => {
    return getExamSpecForCert(certId ?? 0, poolSize);
  }, [certId, poolSize]);

  const fetchExamQuestions = useCallback(async (): Promise<UiQuestion[]> => {
    if (!certId) return [];
    // Route dedicata al mock exam: spec, conteggio, blueprint e selezione li
    // decide il server (Paywall Phase 1, Opzione A). Nessun limit/exam/mode
    // dal client: `examSpec` (tabella locale) resta solo per timer e UI.
    const res = await getMockExamQuestions(certId, currentLang, blueprint === "2.0" ? "2.0" : undefined);
    assertServedBlueprint(blueprint, res, currentLang);

    const raw: ApiQuestion[] = Array.isArray(res)
      ? (res as any)
      : (res as any).questions ?? [];

    return raw.map(normalizeMixedQuestion);
  }, [certId, currentLang, blueprint]);

  // Identita' stabile (vedi mixed/page.tsx): il motore rifa' il fetch ogni
  // volta che cambia, e per il mock ogni fetch e' un esame casuale diverso.
  // Gli errori transitori (429/5xx/timeout/rete) devono propagarsi al
  // QuizEngine: li gestisce mostrando retry senza chiudere il tentativo attivo
  // ne' cancellare risposte/timer/snapshot/progressi. I codici con messaggio
  // localizzato restano espliciti; mai mascherare un errore come pool vuoto.
  const fetchQuestions = useCallback(async (): Promise<UiQuestion[]> => {
    try {
      return await fetchExamQuestions();
    } catch (error) {
      const ccnaError = ccnaV2LoadError(blueprint, error, currentLang);
      if (ccnaError) throw ccnaError;
      rethrowMockExamLoadError(error, currentLang);
    }
  }, [fetchExamQuestions, currentLang, blueprint]);

  if (isResolvingCert) {
    return <div role="status" className="mx-auto max-w-3xl p-6 text-center text-sm text-slate-600">{QUIZ_LOADING_COPY[currentLang] ?? QUIZ_LOADING_COPY.en}</div>;
  }

  if (currentSlug === APPLE_DEVICE_SUPPORT_SLUG) {
    return <div className="mx-auto max-w-3xl p-6"><h1 className="text-lg font-semibold">{t.unavailable}</h1><p className="mt-2">{APPLE_DEVICE_SUPPORT_MOCK_NOTICE[currentLang]}</p><a className="mt-4 inline-block underline" href={withLang(currentLang, `/quiz/${currentSlug}`)}>{t.backLabel}</a></div>;
  }

  if (!certId) {
    return (
      <div className="mx-auto max-w-3xl p-6 text-center">
        <h1 className="text-lg font-semibold text-red-700">{t.unavailable}</h1>
        <p className="mt-2 text-sm text-slate-700">{t.notMapped}</p>
      </div>
    );
  }

  const needsVersion = ccnaSelector && !blueprint;
  const storageScope = mockStorageScope(currentSlug, currentLang, blueprint);

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-5xl px-4 pt-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700">
              {t.badge}
            </span>

            <span className="text-xs text-slate-500">{t.rules}</span>
          </div>

          <h1 className="mt-3 text-xl font-semibold md:text-2xl">
            {t.title}
          </h1>

          <p className="mt-2 text-sm text-slate-700 md:text-base">
            {t.desc}
          </p>

          <p className="mt-2 text-sm text-slate-600">{t.note}</p>

          <div className="mt-3 text-xs uppercase tracking-wide text-slate-500">
            Pool{" "}
            <span className="font-semibold">
              {poolTotal == null ? "…" : poolTotal.toLocaleString()}
            </span>{" "}
            ·{" "}
            <span className="font-semibold">
              {examSpec.questions.toLocaleString()}
            </span>{" "}
            {t.questions} ·{" "}
            <span className="font-semibold">
              {Math.round(examSpec.durationSec / 60)} min
            </span>
          </div>
          {blueprint && (
            <p className="mt-3 text-sm text-slate-700">
              <strong>{CCNA_VERSION_COPY[currentLang].versions[blueprint].label}</strong>{" · "}
              {CCNA_VERSION_COPY[currentLang].versions[blueprint].when}{" · "}
              <button type="button" className="underline" onClick={() => chooseBlueprint(null)}>{CCNA_VERSION_COPY[currentLang].change}</button>
            </p>
          )}
        </div>
      </div>

      {needsVersion ? (
        <CcnaVersionChooser lang={currentLang} onChoose={chooseBlueprint} />
      ) : !poolTotalSettled || authLoading ? (
        <div role="status" className="mx-auto max-w-3xl p-6 text-center text-sm text-slate-600">{QUIZ_LOADING_COPY[currentLang] ?? QUIZ_LOADING_COPY.en}</div>
      ) : (
      <>
      <div className="mx-auto max-w-3xl px-4">
        <SaveResultBanner lang={currentLang} userId={user?.id} leftover />
      </div>
      <QuizEngine
        key={`mock:${currentSlug}:${currentLang}${blueprint === "2.0" ? ":2.0" : ""}`}
        lang={currentLang}
        storageScope={storageScope}
        categoryColor="from-orange-900 to-orange-700"
        initialMode="exam"
        hideModeSwitch
        context={{
          kind: "mock",
          certificationName: isAi103Slug(currentSlug) ? AI103_ENGINE_CERT_NAME.toUpperCase() : certName.toUpperCase(),
          mockLabels: isAi103Slug(currentSlug) ? (AI103_ENGINE_LABELS[currentLang] ?? AI103_ENGINE_LABELS.en) : undefined,
          certificationSlug: resolvedSlug,
          certificationId: certId,
          backHref: withLang(currentLang, `/quiz/${currentSlug}`),
          backLabel: t.backLabel,
          isPremiumUser,
          premiumLocked: false,
          isAuthenticated,
        }}
        durationsByMode={{
          training: undefined,
          exam: examSpec.durationSec,
        }}
        limitsByMode={{
          training: 0,
          exam: examSpec.questions,
        }}
        onModeChange={() => {}}
        fetchQuestions={fetchQuestions}
        onFinish={async (s: any) => {
          // Un fallimento NON e' ingoiato: stato e retry vivono nell'outbox e
          // SaveResultBanner li mostra nella schermata finale.
          await recordQuizResult({
            userId: user?.id,
            scope: storageScope,
            summary: s,
            certificationId: certId,
            isExam: true,
          });
        }}
        backToHref={withLang(currentLang, `/quiz/${currentSlug}`)}
      />
      </>
      )}
    </div>
  );
}
