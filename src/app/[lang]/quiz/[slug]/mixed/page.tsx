// src/app/[lang]/quiz/[slug]/mixed/page.tsx
'use client';
import { EIPASS_USER_COPY } from '@/lib/eipass-user-release';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useAuth } from "@/components/auth/AuthProvider";

import QuizEngine from '@/components/quiz/QuizEngine';
import { QUIZ_LOADING_COPY } from '@/lib/quiz-loading-copy';
import type { Locale, Question as UiQuestion } from '@/lib/quiz-types';
import { withLang } from '@/lib/i18n';

// slug → certification_id
import { getQuizCertId, resolveQuizCertSlug } from '@/lib/cert-ids';

import ComingSoonBox from '@/components/ui/ComingSoonBox';

import {
  getMixedQuestions,
  getAssessmentQuestions,
  getMockExamQuestions,
  getCertificationPoolTotal,
  getCertificationBySlug,
  type Question as ApiQuestion,
  getAccessToken,
} from '@/lib/apiClient';
import { recordQuizResult } from '@/lib/quiz-result-save';
import SaveResultBanner from '@/components/quiz/SaveResultBanner';

import { getMockExamSpecForCert } from '@/lib/exam-specs';
import { APPLE_DEVICE_SUPPORT_SLUG, APPLE_DEVICE_SUPPORT_MOCK_NOTICE } from '@/lib/apple-device-support-release';

/* --------------------------- normalize API → UI -------------------------- */
function normalizeMixedQuestion(q: ApiQuestion): UiQuestion {
  return {
    id: q.id,
    question: q.question ?? '',
    questionType: q.question_type,
    blueprintDomain: q.blueprint_domain,
    blueprintObjectiveId: q.blueprint_objective_id,
    skillType: q.skill_type,
    exhibit: q.exhibit,
    answers: (q.answers ?? []).map((a) => ({
      id: a.id,
      text: (a as any).text ?? '',
    })),
  };
}

/* --------------------------- i18n microcopy --------------------------- */
type Copy = {
  title: (certName: string) => string;
  introA: string;
  introB: string;
  bullets: {
    a: string;
    b: string;
    c: string;
    // keywords (bold)
    k_mixed: string;
    k_pool: string;
    k_exam: string;
    k_timer: string;
    k_progress: string;
  };
  stats: {
    pool: string;
    trainingCap: string;
    exam: string;
    questions: string;
  };
};

const COPY: Record<Locale, Copy> = {
  it: {
    title: (certName) => `Quiz misto — ${certName}`,
    introA: 'Allenati con un',
    introB:
      'che combina domande da tutti i topic: perfetto per ripassare “a giro” e testare la preparazione complessiva.',
    bullets: {
      a: 'Allenamento: usa il',
      b: 'Esame: simulazione con',
      c: 'I',
      k_mixed: 'quiz misto',
      k_pool: 'pool completo',
      k_exam: 'numero domande realistico',
      k_timer: 'timer',
      k_progress: 'progressi',
    },
    stats: {
      pool: 'Pool',
      trainingCap: 'Cap allenamento',
      exam: 'Esame',
      questions: 'domande',
    },
  },
  en: {
    title: (certName) => `Mixed quiz — ${certName}`,
    introA: 'Practice with a',
    introB:
      'that combines questions from all topics: great for spaced review and a full readiness check.',
    bullets: {
      a: 'Training: uses the',
      b: 'Exam: simulation with an',
      c: '',
      k_mixed: 'mixed quiz',
      k_pool: 'full pool',
      k_exam: 'official-like question count',
      k_timer: 'timer',
      k_progress: 'progress',
    },
    stats: {
      pool: 'Pool',
      trainingCap: 'Training cap',
      exam: 'Exam',
      questions: 'questions',
    },
  },
  fr: {
    title: (certName) => `Quiz mixte — ${certName}`,
    introA: 'Entraînez-vous avec un',
    introB:
      'qui combine des questions de tous les sujets : idéal pour réviser et vérifier votre niveau global.',
    bullets: {
      a: 'Entraînement : utilise le',
      b: 'Examen : simulation avec un',
      c: 'Vos',
      k_mixed: 'quiz mixte',
      k_pool: 'pool complet',
      k_exam: 'nombre de questions proche de l’officiel',
      k_timer: 'chronomètre',
      k_progress: 'progrès',
    },
    stats: {
      pool: 'Pool',
      trainingCap: 'Plafond entraînement',
      exam: 'Examen',
      questions: 'questions',
    },
  },
  es: {
    title: (certName) => `Quiz mixto — ${certName}`,
    introA: 'Entrena con un',
    introB:
      'que combina preguntas de todos los temas: ideal para repasar y medir tu preparación general.',
    bullets: {
      a: 'Entrenamiento: usa el',
      b: 'Examen: simulación con',
      c: 'El',
      k_mixed: 'quiz mixto',
      k_pool: 'pool completo',
      k_exam: 'número de preguntas similar al oficial',
      k_timer: 'temporizador',
      k_progress: 'progreso',
    },
    stats: {
      pool: 'Pool',
      trainingCap: 'Límite entrenamiento',
      exam: 'Examen',
      questions: 'preguntas',
    },
  },
};

export default function MixedQuizPage() {
const searchParams = useSearchParams();
const isAssessmentMode = searchParams.get("mode") === "assessment";

  const params = useParams<{ lang: string; slug: string }>();

  const currentLang = ((params?.lang as Locale) ?? 'it') as Locale;
  const currentSlug = (params?.slug ?? '') as string;
  // Alias quiz espliciti (es. network-plus -> comptia-network-plus): la rotta
  // resta raggiungibile direttamente senza modificare le mappe canoniche.
  const resolvedSlug = resolveQuizCertSlug(currentSlug);

  const staticCertId = getQuizCertId(currentSlug);
  const [certId, setCertId] = useState<number | null>(staticCertId ?? null);
  const [isResolvingCert, setIsResolvingCert] = useState(!staticCertId);


  const [mode, setMode] = useState<'training' | 'exam' | 'assessment'>(
  isAssessmentMode ? 'assessment' : 'training'
);
  const [poolTotal, setPoolTotal] = useState<number | null>(null);
  const [globalPoolTotal, setGlobalPoolTotal] = useState<number | null>(null);
  // true quando la chiamata dei conteggi e' conclusa (con esito o con errore).
  // Il quiz viene montato solo da quel momento: `trainingCap` ed `examSpec`
  // dipendono da poolTotal e, se cambiassero dopo il mount, il motore
  // rifarebbe il fetch del pool (un nuovo set casuale) a sessione gia' avviata.
  const [poolTotalSettled, setPoolTotalSettled] = useState(false);

  const certName = useMemo(() => currentSlug === "eipass" ? EIPASS_USER_COPY.name[currentLang] : currentSlug.replace(/-/g, " "), [currentSlug, currentLang]);
  const copy = COPY[currentLang] ?? COPY.it;
  const isEipassUser = currentSlug === "eipass";
const { isPremiumUser, premiumLocked, isAdmin, user } = useAuth();
const isAuthenticated = !!getAccessToken(); // ✅ utente loggato (guest check)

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
  }, [currentSlug, resolvedSlug, staticCertId]);

  /* --------------------- poolTotal (light call) --------------------- */
  useEffect(() => {
    if (!certId) return;
    let cancelled = false;
    setPoolTotal(null);
    setGlobalPoolTotal(null);
    setPoolTotalSettled(false);

    (async () => {
      try {
        // Solo conteggi (nessuna "sonda" sulla route del question bank).
        const [total, globalTotal] = await Promise.all([
          getCertificationPoolTotal(certId, currentLang, currentLang !== 'it'),
          currentLang === 'it'
            ? Promise.resolve<number | null>(null)
            : getCertificationPoolTotal(certId, currentLang, false),
        ]);
        if (!cancelled) {
          setPoolTotal(total);
          setGlobalPoolTotal(currentLang === 'it' ? total : globalTotal);
        }
      } catch {
        if (!cancelled) {
          setPoolTotal(null);
          setGlobalPoolTotal(null);
        }
      } finally {
        if (!cancelled) setPoolTotalSettled(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [certId, currentLang]);

  const poolSize = useMemo(() => {
    if (poolTotal == null) return 500; // fallback mentre carica
    return Math.min(poolTotal, 5000); // safety
  }, [poolTotal]);

  const TRAINING_CAP = 40;

  const trainingCap = useMemo(() => {
    return Math.min(TRAINING_CAP, poolSize);
  }, [poolSize]);

  const isComingSoon = poolTotal === 0;
  const comingSoonReason = globalPoolTotal === 0 ? 'content' : 'translation';

  const examSpec = useMemo(() => {
    return getMockExamSpecForCert(certId ?? 0, poolSize);
  }, [certId, poolSize]);

  /* ------------------------- fetch pool for engine ------------------------- */
  const fetchPool = useCallback(async (): Promise<UiQuestion[]> => {
   if (!certId) return [];

    // Lo scopo lo decide la ROUTE (Paywall Phase 1, Opzione A), non un
    // parametro: `mode` qui e' sincronizzato col toggle Training/Exam di
    // QuizEngine via onModeChange (vedi sotto) e ogni cambio rifa' il fetch.
    //  - assessment -> route di assessment (10 domande decise dal server);
    //  - exam       -> route del mock exam (spec/blueprint/conteggio dal server);
    //  - training   -> route di training, soggetta al gate 10+5 (`mode:
    //    "training"` resta esplicito finche' il backend non ignora il
    //    parametro, step C).
    const res = isAssessmentMode
      ? await getAssessmentQuestions(certId, currentLang)
      : mode === 'exam'
      ? await getMockExamQuestions(certId, currentLang)
      : await getMixedQuestions(certId, currentLang, {
          limit: trainingCap,
          shuffle: true,
          strict: currentLang !== 'it',
          mode: 'training',
        });

    const raw: ApiQuestion[] = Array.isArray(res)
      ? (res as any)
      : (res as any).questions ?? [];

    return raw.map(normalizeMixedQuestion);
  }, [certId, currentLang, trainingCap, mode, isAssessmentMode]);

  // Identita' stabile: il motore rifa' il fetch del pool ogni volta che questa
  // funzione cambia. Una arrow inline qui significava "nuovo set casuale di
  // domande a ogni re-render della pagina" (refresh del token, bfcache, ...).
  // Cambia solo quando cambiano davvero i parametri della richiesta (fetchPool).
  const fetchQuestions = useCallback(async (): Promise<UiQuestion[]> => {
    try {
      return await fetchPool();
    } catch (e: any) {
      throw e;
    }
  }, [fetchPool]);

  if (isResolvingCert) {
    return <div role="status" className="mx-auto max-w-3xl p-6 text-center text-sm text-slate-600">{QUIZ_LOADING_COPY[currentLang] ?? QUIZ_LOADING_COPY.en}</div>;
  }

  if (!certId) {
    return (
      <div className="mx-auto max-w-3xl p-6 text-center">
        <h1 className="text-lg font-semibold text-red-700">
          {currentLang === 'it' ? 'Quiz misto non disponibile' : currentLang === 'fr' ? 'Quiz mixte indisponible' : currentLang === 'es' ? 'Quiz mixto no disponible' : 'Mixed quiz not available'}
        </h1>
        <p className="mt-2 text-sm text-slate-700">
          {currentLang === 'it' ? 'Questa certificazione non è mappata.' : currentLang === 'fr' ? "Cette certification n'est pas mappée." : currentLang === 'es' ? 'Esta certificación no está mapeada.' : 'This certification is not mapped.'}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Intro box (SEO + UX) */}
      <div className="mx-auto max-w-5xl px-4 pt-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5 shadow-sm">
          <h1 className="text-xl md:text-2xl font-semibold">
            {copy.title(certName)}
          </h1>

          <p className="mt-2 text-sm md:text-base text-slate-700">
            {isEipassUser ? EIPASS_USER_COPY.mixedDescription[currentLang] : <>{copy.introA} <strong>{copy.bullets.k_mixed}</strong> {copy.introB}</>}
          </p>

          <ul className="mt-4 grid gap-1 text-sm text-slate-700 list-disc pl-5">
            <li>
              {copy.bullets.a} <strong>{copy.bullets.k_pool}</strong>
              {currentLang === 'en' ? '' : '.'}
            </li>
            {!isEipassUser && currentSlug !== APPLE_DEVICE_SUPPORT_SLUG && <li>
              {copy.bullets.b} <strong>{copy.bullets.k_exam}</strong> +{' '}
              <strong>{copy.bullets.k_timer}</strong>.
            </li>}
            <li>
              {copy.bullets.c} <strong>{copy.bullets.k_progress}</strong>{' '}
              {currentLang === 'it'
                ? 'vengono salvati (se sei loggato).'
                : currentLang === 'fr'
                ? 'sont sauvegardés (si vous êtes connecté).'
                : currentLang === 'es'
                ? 'se guardan (si inicias sesión).'
                : 'is saved (when logged in).'}
            </li>
          </ul>

          <div className="mt-3 text-xs text-slate-500">
            {copy.stats.pool}:{' '}
            <span className="font-semibold">
              {poolTotal == null ? '…' : poolTotal.toLocaleString()}
            </span>{' '}
            · {copy.stats.trainingCap}:{' '}
            <span className="font-semibold">{trainingCap.toLocaleString()}</span>{' '}
            · {isEipassUser ? EIPASS_USER_COPY.practiceTitle[currentLang] : copy.stats.exam}:{' '}
            <span className="font-semibold">
              {examSpec.questions.toLocaleString()} {copy.stats.questions}
            </span>
          </div>
        </div>
      </div>

      {currentSlug === APPLE_DEVICE_SUPPORT_SLUG && <p className="mx-auto max-w-5xl px-4 mt-4 text-sm text-slate-600">{APPLE_DEVICE_SUPPORT_MOCK_NOTICE[currentLang]}</p>}
      {/* Coming soon (no pool in this language) */}
      {isComingSoon && (
        <div className="mx-auto max-w-5xl px-4 mt-6">
          <ComingSoonBox
            lang={currentLang}
            reason={comingSoonReason}
            fallbackLang="en"
            fallbackHref={`/en/quiz/${currentSlug}/mixed`}
            browseHref={`/${currentLang}/certificazioni`}
          />
        </div>
      )}

      {/* Quiz (solo se NON coming soon) */}
      {!isComingSoon && !poolTotalSettled && (
        <div className="mx-auto max-w-5xl px-4 mt-6 pb-10 text-center text-sm text-slate-600">
          {QUIZ_LOADING_COPY[currentLang] ?? QUIZ_LOADING_COPY.en}
        </div>
      )}
      {!isComingSoon && poolTotalSettled && (
        <div className="mx-auto max-w-5xl px-4 mt-6 pb-10">
  <SaveResultBanner lang={currentLang} userId={user?.id} leftover />
  <QuizEngine
  key={`${currentSlug}:${currentLang}`}
  lang={currentLang}
  storageScope={`mixed:${currentSlug}:${currentLang}`}
  categoryColor="from-blue-900 to-blue-700"

  // 🔥 MODE (assessment override)
  mode={isAssessmentMode ? "assessment" : currentSlug === APPLE_DEVICE_SUPPORT_SLUG ? "training" : undefined}
  hideModeSwitch={isAssessmentMode || currentSlug === APPLE_DEVICE_SUPPORT_SLUG}
  blockSize={10}

  context={{
  kind: 'mixed',
  certificationName: currentSlug === "eipass" ? EIPASS_USER_COPY.name[currentLang] : currentSlug.toUpperCase(),
  certificationSlug: resolvedSlug,
  certificationId: certId,
  backHref: withLang(currentLang, `/quiz/${currentSlug}`),
  backLabel:
    currentLang === 'it'
      ? '← Torna alla certificazione'
      : currentLang === 'es'
      ? '← Volver a la certificación'
      : currentLang === 'fr'
      ? '← Retour à la certification'
      : '← Back to certification',

  isPremiumUser,
  premiumLocked,
  isAdmin,
  isAuthenticated, // ✅ aggiunto
}}

  initialMode={mode}

  // 🔥 DURATIONS
  durationsByMode={{
    training: null,
    exam: examSpec.durationSec,
    assessment: null,
  }}

  // 🔥 LIMITS
  limitsByMode={{
    training: trainingCap,
    exam: examSpec.questions,
    assessment: 10,
  }}

  onModeChange={(m) => setMode(m)}
  fetchQuestions={fetchQuestions}
  onFeedback={async ({ questionId, type, description }) => {
    const token = getAccessToken();
    try {
      await fetch("/api/backend/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question_id: questionId,
          topic_id: null,
          certification_id: certId,
          type,
          description: description?.trim() || null,
        }),
      });
    } catch (e) {
      console.error("feedback failed", e);
    }
  }}
  onFinish={async (s: any) => {
    const finishedMode =
      s?.mode === 'exam' || s?.mode === 'training' || s?.mode === 'assessment'
        ? s.mode
        : mode;

    if (finishedMode === 'assessment') return;

    // Un fallimento NON e' ingoiato: lo stato (e il retry) vive nell'outbox e
    // SaveResultBanner lo mostra nella schermata finale.
    await recordQuizResult({
      userId: user?.id,
      scope: `mixed:${currentSlug}:${currentLang}`,
      summary: s,
      certificationId: certId,
      isExam: finishedMode === 'exam',
    });
  }}
  backToHref={withLang(currentLang, `/quiz/${currentSlug}`)}
/>
        </div>
      )}
    </div>
  );
}
