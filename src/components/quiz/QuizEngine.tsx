// src/components/quiz/QuizEngine.tsx
'use client';

import { trackEventOnce as trackEventOnceReal, studyEngagementKey } from '@/lib/analytics';
import { observeQuizQuestionMilestone } from '@/lib/quiz-question-milestone';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

import type { Answer, Question, QuizSummary, Locale, QuizContext } from '@/lib/quiz-types';
import {
  loadProgress,
  saveProgress as saveProgressReal,
  clearProgress as clearProgressReal,
  loadSnapshot,
  saveSnapshot as saveSnapshotReal,
  pruneStaleSnapshots as pruneStaleSnapshotsReal,
} from '@/lib/quiz-storage';
import {
  buildSnapshot,
  restoreSnapshot,
  isTransientFetchError,
  examRemainingAfterAway,
  wasDeliveredToPremium,
  SNAPSHOT_TTL_MS,
} from '@/lib/quiz-session';
import { makeSeed, seededShuffle, hashIds } from '@/lib/seeded-shuffle';
import { poolHint, savedPoolTokenOf } from '@/lib/topic-pool';
import {
  readExamAttempt, saveExamAttempt as saveExamAttemptReal, clearExamAttempt as clearExamAttemptReal, createExamAttempt,
  attemptRemaining, checkpointAttempt, closeAttempt, sameAttemptQuestions,
  type ExamAttempt,
} from '@/lib/exam-attempt';
import {
  calculateCompletedBlock,
  getCompletedBlockWrongPositions,
  getNextBlockQuestionCount,
  shouldPauseAtBlockBoundary,
} from '@/lib/quiz-blocks';
import { withLang, getDict } from '@/lib/i18n';
import SessionExpiredNotice, { useSessionExpired } from '@/components/auth/SessionExpiredNotice';
import {
  claimPostGateQuestionConsumption,
  isPostGateHardLocked,
  resolvePostGateLock,
  shouldSendLegacyPostGateReport,
  shouldReportPostGateAnswer,
  isPostGateLimitError,
  shouldShowPremiumUpsell,
} from '@/lib/quiz-explanation-access';
import {
  claimBlockReviewGateOpening,
  explanationPaywallParams,
} from '@/lib/quiz-block-review-tracking';
import { pricingPath } from "@/lib/paths";
import { premiumClickMetadata, withCtaParam } from "@/lib/commercial-origin";
import {
  checkAnswer as checkAnswerReal,
  evaluateAnswers,
  evaluateMockExam,
  type AnswerCheckResult,
} from "@/lib/apiClient";
import VerifiedSources from "./VerifiedSources";
import DelayedSpinner from "./DelayedSpinner";
import { withTimeout } from "@/lib/with-timeout";
import { apiFetch as apiFetchReal } from "@/lib/auth";
import {
  adoptServerRev,
  chunk,
  clearPendingClose as clearPendingCloseReal,
  closeServerProgress as closeServerProgressReal,
  readPendingClose,
  savePendingClose as savePendingCloseReal,
} from "@/lib/quiz-progress-sync";
import {VersionedTrainingError,type VersionedTrainingClient} from '@/lib/ccst-versioned-training';
import { trackMetaPixel as trackMetaPixelReal } from "@/lib/metaPixel";
import {
  getAnonymousSessionId,
  getAnonymousVisitorId,
  trackEvent as trackAnalyticsEventReal,
  trackFunnelEvent as trackFunnelEventReal,
  trackFunnelEventOnce as trackFunnelEventOnceReal,
} from "@/lib/analytics";
import { readConversionContext, withConversionContext } from "@/lib/conversion-context";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  claimContinuedFree,
  getOrCreatePostGateCohort,
  readPostGateCohort,
} from "@/lib/post-gate-tracking";

// ✅ (opzionale) box upsell solo in punti consentiti (fine quiz)
// Se non ce l’hai ancora, commenta import + uso.
import PremiumTeaserBox from '@/components/premium/PremiumTeaserBox';
import ChristmasGateOffer from '@/components/promo/ChristmasGateOffer';


import RegistrationGate from '@/components/quiz/RegistrationGate';
import MockCompleteLink from '@/components/quiz/MockCompleteLink';
import SaveResultBanner from '@/components/quiz/SaveResultBanner';
import { createAttemptId } from '@/lib/save-exam-outbox';
import { useGuestQuizCount } from '@/hooks/useGuestQuizCount';
import { useQuizTutor } from '@/components/quiz/QuizTutorContext';


// ------------------------------------------------------------------
// Local labels (indipendenti da QuizDict)
// ------------------------------------------------------------------
const POST_GATE_LIMIT = 'POST_GATE_QUIZ_LIMIT_REACHED';
// Il server non corregge questa serie: ritentare con le stesse risposte e' inutile.
const SCORE_REJECTED = new Set(['SCORE_ALREADY_SUBMITTED', 'SCORE_TOKEN_INVALID', 'QUESTION_SCOPE_MISMATCH', POST_GATE_LIMIT]);
const scoreRejection = (err: unknown): boolean => {
  const code = (err as { detail?: { error?: string } } | null)?.detail?.error;
  return !!code && SCORE_REJECTED.has(code);
};

// Batch grading supplies verdicts without drawing on the explanation quota.
async function gradeTrainingAnswers(
  pending: { question_id: number; answer_id: number }[],
  lang: Locale,
) {
  const grades: Record<string, AnswerCheckResult> = {};
  // Domande rifiutate dal limite Free: come in choose(), la risposta non esiste.
  const limited: number[] = [];
  for (const batch of chunk(pending, 200)) {
    const response = await evaluateAnswers(batch, lang);
    for (const grade of response.results ?? []) {
      const error = (grade as { error?: string }).error;
      if (error === POST_GATE_LIMIT) limited.push(Number(grade.question_id));
      else if (grade.correct_answer_id != null && !error) {
        grades[String(grade.question_id)] = grade;
      }
    }
    if (batch.some(({ question_id }) => !grades[String(question_id)] && !limited.includes(question_id))) {
      throw new Error('Incomplete training evaluation');
    }
  }
  return { grades, limited };
}

// Errore temporaneo di caricamento (429/5xx/timeout/rete): i progressi sono al sicuro.
const TRANSIENT_LOAD_MESSAGE: Record<string, string> = {
  it: 'Il server è temporaneamente non raggiungibile o sta ricevendo troppe richieste. I tuoi progressi sono al sicuro: riprova tra qualche istante.',
  en: 'The server is temporarily unreachable or receiving too many requests. Your progress is safe: please try again in a moment.',
  fr: 'Le serveur est temporairement injoignable ou reçoit trop de requêtes. Votre progression est conservée : réessayez dans un instant.',
  es: 'El servidor no está disponible temporalmente o recibe demasiadas solicitudes. Tu progreso está a salvo: inténtalo de nuevo en un momento.',
};

const ANSWER_CHECK_TIMEOUT_MS = 10_000;
const CHECK_COPY = {
  pending: { it: 'Verifica in corso', en: 'Checking', fr: 'Vérification en cours', es: 'Comprobando' },
  failed: {
    it: 'Verifica non riuscita. La tua scelta è salvata.',
    en: 'Couldn’t check your answer. Your choice is saved.',
    fr: 'Vérification impossible. Votre choix est enregistré.',
    es: 'No se pudo comprobar. Tu elección está guardada.',
  },
  retry: { it: 'Riprova', en: 'Retry', fr: 'Réessayer', es: 'Reintentar' },
  more: { it: 'Altre azioni', en: 'More actions', fr: 'Plus d’actions', es: 'Más acciones' },
  restartTitle: { it: 'Ricominciare il quiz?', en: 'Restart the quiz?', fr: 'Recommencer le quiz ?', es: '¿Reiniciar el quiz?' },
  restartBody: {
    it: 'Le risposte di questa sessione verranno cancellate.',
    en: 'Your answers in this session will be cleared.',
    fr: 'Les réponses de cette session seront effacées.',
    es: 'Se borrarán las respuestas de esta sesión.',
  },
  cancel: { it: 'Annulla', en: 'Cancel', fr: 'Annuler', es: 'Cancelar' },
} as const;

const L = {
  training: { it: 'Allenamento', en: 'Training', fr: 'Entraînement', es: 'Entrenamiento' },
  exam: { it: 'Esame', en: 'Exam', fr: 'Examen', es: 'Examen' },
  assessment: {
  it: 'Free test',
  en: 'Free test',
  fr: 'Test gratuit',
  es: 'Test gratuito'
},
  question: { it: 'Domanda', en: 'Question', fr: 'Question', es: 'Pregunta' },
  answered: { it: 'Risposte date', en: 'Answered', fr: 'Répondues', es: 'Respondidas' },

  back: { it: 'Indietro', en: 'Back', fr: 'Retour', es: 'Atrás' },
  next: { it: 'Avanti', en: 'Next', fr: 'Suiv.', es: 'Siguiente' },
  restart: { it: 'Ricomincia', en: 'Restart', fr: 'Recommencer', es: 'Reiniciar' },
  finish: { it: 'Termina esame', en: 'Finish exam', fr: 'Terminer', es: 'Terminar' },

  explain: { it: 'Spiegazione:', en: 'Explanation:', fr: 'Explication :', es: 'Explicación:' },
  review: { it: 'Rivedi dopo', en: 'Review later', fr: 'Revoir plus tard', es: 'Revisar después' },
  gotoUn: {
    it: 'Vai alla prima non risolta',
    en: 'Go to first unanswered',
    fr: 'Aller à la première non répondue',
    es: 'Ir a la primera sin responder',
  },
  gotoUnShort: { it: 'Non risolta', en: 'Unanswered', fr: 'Non répondue', es: 'Sin responder' },

  score: { it: 'Punteggio', en: 'Score', fr: 'Score', es: 'Puntuación' },
  gradeLoading: { it: 'Verifica delle risposte...', en: 'Checking answers...', fr: 'Vérification des réponses...', es: 'Comprobando respuestas...' },
  gradeError: { it: 'Impossibile verificare le risposte.', en: 'Could not check answers.', fr: 'Impossible de vérifier les réponses.', es: 'No se pudieron comprobar las respuestas.' },
  gradeRetry: { it: 'Riprova', en: 'Try again', fr: 'Réessayer', es: 'Reintentar' },
  summaryTitle: { it: 'Risultato esame', en: 'Exam summary', fr: 'Résumé de l’examen', es: 'Resumen del examen' },
  questionsLabel: { it: 'domande', en: 'questions', fr: 'questions', es: 'preguntas' },
  correctLabel: { it: 'Corrette', en: 'Correct', fr: 'Correctes', es: 'Correctas' },
  wrongLabel: { it: 'Errate', en: 'Wrong', fr: 'Fausses', es: 'Incorrectas' },
  durationLabel: { it: 'Durata', en: 'Duration', fr: 'Durée', es: 'Duración' },
  backToQuizHome: { it: 'Torna ai quiz', en: 'Back to quizzes', fr: 'Retour aux quiz', es: 'Volver a los cuestionarios' },
  seeProfile: { it: 'Vai al profilo', en: 'Go to profile', fr: 'Aller au profil', es: 'Ir al perfil' },
  seePremium: { it: 'Scopri Premium', en: 'See Premium', fr: 'Découvrir Premium', es: 'Descubrir Premium' },
  wrongSummaryTitle: { it: 'Domande da rivedere', en: 'Questions to review', fr: 'Questions à revoir', es: 'Preguntas para revisar' },
  yourAnswer: { it: 'Tua risposta:', en: 'Your answer:', fr: 'Votre réponse :', es: 'Tu respuesta:' },
  trainingSummaryTitle: { it: 'Risultato allenamento', en: 'Practice summary', fr: 'Résumé de l’entraînement', es: 'Resumen de la práctica' },
  correctAnswer: { it: 'Risposta corretta:', en: 'Correct answer:', fr: 'Bonne réponse :', es: 'Respuesta correcta:' },
} as const;

function label(key: keyof typeof L, lang: Locale) {
  return L[key][lang] ?? L[key].it;
}
type Mode = 'training' | 'exam' | 'assessment';

const BLOCK_COPY = {
  title: {
    it: 'Sessione completata',
    en: 'Session complete',
    fr: 'Session terminée',
    es: 'Sesión completada',
  },
  correct: {
    it: 'corrette',
    en: 'correct',
    fr: 'correctes',
    es: 'correctas',
  },
  covered: {
    it: 'In questo blocco hai affrontato {count} domande su {topic}.',
    en: 'In this block, you covered {count} questions on {topic}.',
    fr: 'Dans ce bloc, vous avez traité {count} questions sur {topic}.',
    es: 'En este bloque has trabajado {count} preguntas sobre {topic}.',
  },
  coveredGeneric: {
    it: 'In questo blocco hai completato {count} domande.',
    en: 'You completed {count} questions in this block.',
    fr: 'Vous avez terminé {count} questions dans ce bloc.',
    es: 'Has completado {count} preguntas en este bloque.',
  },
  mistakes: {
    it: '{count} risposte richiedono ancora attenzione.',
    en: '{count} answers still need attention.',
    fr: '{count} réponses demandent encore votre attention.',
    es: '{count} respuestas todavía requieren atención.',
  },
  noMistakes: {
    it: 'Nessun errore in questo blocco.',
    en: 'No mistakes in this block.',
    fr: 'Aucune erreur dans ce bloc.',
    es: 'Ningún error en este bloque.',
  },
  continue: {
    it: 'Continua con le prossime {count}',
    en: 'Continue with the next {count}',
    fr: 'Continuer avec les {count} suivantes',
    es: 'Continuar con las siguientes {count}',
  },
  reviewErrors: {
    it: 'Rivedi errori',
    en: 'Review mistakes',
    fr: 'Revoir les erreurs',
    es: 'Revisar errores',
  },
} as const;

const BLOCK_MOTIVATION = {
  low: {
    it: ['Questo blocco indica dove concentrare il prossimo ripasso.', 'Una base più solida nasce dal correggere pochi punti alla volta.', 'Usa questi errori per orientare il prossimo tratto di studio.'],
    en: ['This block shows where to focus your next review.', 'A stronger foundation comes from correcting a few points at a time.', 'Use these mistakes to guide the next part of your study.'],
    fr: ['Ce bloc indique où concentrer votre prochaine révision.', 'Une base plus solide se construit en corrigeant quelques points à la fois.', 'Utilisez ces erreurs pour orienter la suite de votre étude.'],
    es: ['Este bloque indica dónde centrar el próximo repaso.', 'Una base más sólida se construye corrigiendo pocos puntos cada vez.', 'Utiliza estos errores para orientar la siguiente parte del estudio.'],
  },
  developing: {
    it: ['La base è presente; ora conviene consolidare i punti meno sicuri.', 'Sei a metà strada: un ripasso mirato può rendere il risultato più stabile.', 'I concetti principali ci sono, ma alcuni dettagli meritano attenzione.'],
    en: ['The foundation is there; now consolidate the less certain points.', 'You are halfway there: focused review can make the result more consistent.', 'The main concepts are in place, but some details need attention.'],
    fr: ['La base est présente ; consolidez maintenant les points moins sûrs.', 'Vous êtes à mi-chemin : une révision ciblée rendra le résultat plus stable.', 'Les notions principales sont acquises, mais certains détails demandent de l’attention.'],
    es: ['La base está presente; ahora conviene consolidar los puntos menos seguros.', 'Estás a mitad de camino: un repaso dirigido puede estabilizar el resultado.', 'Los conceptos principales están, pero algunos detalles requieren atención.'],
  },
  good: {
    it: ['Preparazione buona: mantieni la precisione nel prossimo blocco.', 'Il risultato è solido; continua lavorando sugli errori residui.', 'Buon livello di comprensione, con margine per rendere il risultato più costante.'],
    en: ['Good preparation: maintain this accuracy in the next block.', 'The result is solid; keep working on the remaining mistakes.', 'Good understanding, with room to make the result more consistent.'],
    fr: ['Bonne préparation : conservez cette précision dans le prochain bloc.', 'Le résultat est solide ; continuez à travailler sur les erreurs restantes.', 'Bon niveau de compréhension, avec une marge pour gagner en régularité.'],
    es: ['Buena preparación: mantén esta precisión en el siguiente bloque.', 'El resultado es sólido; sigue trabajando en los errores restantes.', 'Buen nivel de comprensión, con margen para ganar regularidad.'],
  },
  excellent: {
    it: ['Padronanza molto buona: prosegui mantenendo lo stesso livello di attenzione.', 'Risultato molto solido; il prossimo obiettivo è confermare la continuità.', 'Ottima precisione nel blocco: continua con lo stesso metodo.'],
    en: ['Very good command: continue with the same level of attention.', 'A very solid result; the next goal is to confirm this consistency.', 'Excellent accuracy in this block: keep using the same method.'],
    fr: ['Très bonne maîtrise : poursuivez avec le même niveau d’attention.', 'Résultat très solide ; le prochain objectif est de confirmer cette régularité.', 'Excellente précision dans ce bloc : continuez avec la même méthode.'],
    es: ['Muy buen dominio: continúa con el mismo nivel de atención.', 'Un resultado muy sólido; el siguiente objetivo es confirmar esta regularidad.', 'Excelente precisión en este bloque: continúa con el mismo método.'],
  },
} as const;

function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

function BlockResultsScreen({
  lang,
  correct,
  total,
  percentage,
  topicTitle,
  blockNumber,
  nextBlockSize,
  categoryColor,
  onReviewErrors,
  onContinue,
}: {
  lang: Locale;
  correct: number;
  total: number;
  percentage: number;
  topicTitle?: string;
  blockNumber: number;
  nextBlockSize: number;
  categoryColor: string;
  onReviewErrors?: () => void;
  onContinue: () => void;
}) {
  const band = correct <= 4 ? 'low' : correct <= 6 ? 'developing' : correct <= 8 ? 'good' : 'excellent';
  const variants = BLOCK_MOTIVATION[band][lang];
  const motivation = variants[(blockNumber - 1) % variants.length];
  const wrong = total - correct;
  const covered = topicTitle
    ? interpolate(BLOCK_COPY.covered[lang], { count: total, topic: topicTitle })
    : interpolate(BLOCK_COPY.coveredGeneric[lang], { count: total });

  return (
    <div className={`min-h-screen bg-gradient-to-b ${categoryColor} text-white grid place-items-center px-4 py-8`}>
      <section className="w-full max-w-xl rounded-3xl border border-white/20 bg-black/20 p-6 shadow-2xl backdrop-blur sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/70">
          {BLOCK_COPY.title[lang]}
        </p>

        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-4xl font-bold tabular-nums sm:text-5xl">
              {correct} / {total}
            </p>
            <p className="mt-1 text-base text-white/80">{BLOCK_COPY.correct[lang]}</p>
          </div>
          <p className="text-4xl font-bold tabular-nums sm:text-5xl">{percentage}%</p>
        </div>

        <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-emerald-400" style={{ width: `${percentage}%` }} />
        </div>

        <div className="mt-6 space-y-2 rounded-2xl bg-white/10 p-4 text-sm leading-relaxed text-white/90">
          <p>{covered}</p>
          <p>
            {wrong === 0
              ? BLOCK_COPY.noMistakes[lang]
              : interpolate(BLOCK_COPY.mistakes[lang], { count: wrong })}
          </p>
        </div>

        <p className="mt-6 text-lg font-medium leading-relaxed">{motivation}</p>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          {onReviewErrors && (
            <button
              type="button"
              className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 font-semibold text-white transition hover:bg-white/15"
              onClick={onReviewErrors}
            >
              {BLOCK_COPY.reviewErrors[lang]}
            </button>
          )}
          <button
            type="button"
            className={`rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-white transition hover:bg-emerald-600 ${onReviewErrors ? '' : 'sm:col-span-2'}`}
            onClick={onContinue}
          >
            {interpolate(BLOCK_COPY.continue[lang], { count: nextBlockSize })}
          </button>
        </div>
      </section>
    </div>
  );
}

type Props = {
  /** Organization study keeps progress, but emits no marketing/analytics events. Default preserves personal study. */
  disableTelemetry?: boolean;
  lang: Locale;

  /** Carica IL POOL di domande (idealmente molte, es. 500 max). */
  fetchQuestions: (hint?: { pool?: string }) => Promise<Question[] | { questions: Question[]; poolToken?: string }>;
  /** Topic training: il server fissa il pool della sessione con un token (vedi blocco "pool della sessione"). */
  pinTopicPool?: boolean;
  resolveVersionedTraining?: () => Promise<VersionedTrainingClient | null>;

  /** Chiave base per autosave locale (internamente separiamo per mode). */
  storageScope: string;

  // UI
  categoryColor?: string;

  /** default interno (usato solo se NON passi mode come prop) */
  initialMode?: Mode;

  /** ✅ Controlled mode: se lo passi, QuizEngine usa SEMPRE questo */
  mode?: Mode;

  /**
   * TIMER (legacy):
   * - se usi solo questo: comportamento vecchio (durationSec totale o qs.length * 60)
   * - se invece passi durationsByMode, quello vince.
   */
  durationSec?: number | null;

  /** Timer per modalità */
  durationsByMode?: Partial<Record<Mode, number | null>>;

  /** Numero domande per modalità */
  limitsByMode?: Partial<Record<Mode, number>>;

  /**
   * Dimensione dei blocchi in training (es. 10): ogni multiplo mette in
   * pausa l'avanzamento con una schermata di riepilogo blocco. Ignorato
   * fuori da training (vedi condizione in next()). Passata solo da
   * QuizTopicClient — exam/assessment/mixed/mock-exam non la usano.
   */
  blockSize?: number;

  /** callback best-effort quando finisce */
  onFinish?: (summary: QuizSummary & { mode: Mode }) => Promise<void> | void;

  /** URL per tornare indietro */
  backToHref?: string;

  /** Contesto visivo sopra al quiz (breadcrumb + badge + link back) */
  context?: QuizContext;

  /** notifica quando cambia modalità */
  onModeChange?: (mode: Mode) => void;

  /** Nasconde il toggle Training / Exam (usato per Mock Exam) */
  hideModeSwitch?: boolean;

    /** Segnala un problema sulla domanda (typo/errata/etc.) */

  /**
   * Anteprima amministrativa (una sola domanda per ID). Se presente, il motore e' in SOLA LETTURA: la correttezza e la spiegazione
   * arrivano da questa funzione (endpoint admin) e NESSUN effetto collaterale parte: niente tentativi, statistiche, progressi,
   * autosave/snapshot, sync DB, quota, analytics/funnel/pixel, `/me/*`. Vedi il blocco `previewGuards` nel componente.
   */
  previewCheckAnswer?: (questionId: number, answerId: number, lang: Locale) => Promise<AnswerCheckResult>;

  onFeedback?: (p: {
    questionId: number;
    type: "typo" | "wrong_answer" | "outdated" | "other";
    description?: string;
  }) => Promise<void>;
};


/**
 * Anteprima admin: ogni funzione con effetti collaterali (rete verso /me/*, localStorage, analytics) e' sostituita da un no-op
 * e `checkAnswer` dall'endpoint di anteprima. Le funzioni sono costanti di modulo: l'identita' resta stabile fra i render.
 */
const NOOP = () => undefined;
const PREVIEW_API = async () => new Response(null, { status: 404 });
export function previewMode(previewCheck: Props["previewCheckAnswer"], disableTelemetry = false) {
  if (!previewCheck) {
    return {
      apiFetch: apiFetchReal, saveProgress: saveProgressReal, clearProgress: clearProgressReal, saveSnapshot: saveSnapshotReal,
      pruneStaleSnapshots: pruneStaleSnapshotsReal, saveExamAttempt: saveExamAttemptReal, clearExamAttempt: clearExamAttemptReal,
      savePendingClose: savePendingCloseReal, clearPendingClose: clearPendingCloseReal, closeServerProgress: closeServerProgressReal,
      trackEventOnce: disableTelemetry ? NOOP as typeof trackEventOnceReal : trackEventOnceReal,
      trackFunnelEvent: disableTelemetry ? NOOP as typeof trackFunnelEventReal : trackFunnelEventReal,
      trackFunnelEventOnce: disableTelemetry ? NOOP as typeof trackFunnelEventOnceReal : trackFunnelEventOnceReal,
      trackAnalyticsEvent: disableTelemetry ? NOOP as typeof trackAnalyticsEventReal : trackAnalyticsEventReal,
      trackMetaPixel: disableTelemetry ? NOOP as typeof trackMetaPixelReal : trackMetaPixelReal, checkAnswer: checkAnswerReal,
    } as const;
  }
  return {
    apiFetch: PREVIEW_API as unknown as typeof apiFetchReal, saveProgress: NOOP as unknown as typeof saveProgressReal,
    clearProgress: NOOP as unknown as typeof clearProgressReal, saveSnapshot: NOOP as unknown as typeof saveSnapshotReal,
    pruneStaleSnapshots: NOOP as unknown as typeof pruneStaleSnapshotsReal, saveExamAttempt: NOOP as unknown as typeof saveExamAttemptReal,
    clearExamAttempt: NOOP as unknown as typeof clearExamAttemptReal, savePendingClose: NOOP as unknown as typeof savePendingCloseReal,
    clearPendingClose: NOOP as unknown as typeof clearPendingCloseReal,
    closeServerProgress: (async () => true) as unknown as typeof closeServerProgressReal,
    trackEventOnce: NOOP as unknown as typeof trackEventOnceReal, trackFunnelEvent: NOOP as unknown as typeof trackFunnelEventReal,
    trackFunnelEventOnce: NOOP as unknown as typeof trackFunnelEventOnceReal, trackAnalyticsEvent: NOOP as unknown as typeof trackAnalyticsEventReal,
    trackMetaPixel: NOOP as unknown as typeof trackMetaPixelReal,
    checkAnswer: ((id: number | string, aid: number | string, l: Locale) => previewCheck(Number(id), Number(aid), l)) as unknown as typeof checkAnswerReal,
  } as const;
}

export default function QuizEngine({
  disableTelemetry = false,
  lang,
  fetchQuestions,
  pinTopicPool,
  resolveVersionedTraining,
  storageScope,
  categoryColor = 'from-blue-900 to-blue-700',
  initialMode = 'training',
  mode: controlledMode,
  durationSec,
  durationsByMode,
  limitsByMode,
  blockSize,
  onFinish,
  backToHref,
  onModeChange,
  hideModeSwitch = false,
  context,
  onFeedback,
  previewCheckAnswer,
}: Props) {
  const router = useRouter();
  const previewGuards = previewMode(previewCheckAnswer, disableTelemetry);
  const {
    apiFetch, saveProgress, clearProgress, saveSnapshot, pruneStaleSnapshots, saveExamAttempt, clearExamAttempt, savePendingClose, clearPendingClose,
    closeServerProgress, trackEventOnce, trackFunnelEvent, trackFunnelEventOnce, trackAnalyticsEvent, trackMetaPixel, checkAnswer,
  } = previewGuards;
  // Gli eventi quiz del motore passano dalla guardia: in anteprima admin `trackAnalyticsEvent` e' un no-op,
  // quindi nessun evento GA4 (quiz_loaded, study_started, quiz_question_reached, ...) con o senza consenso.
  const trackQuizEvent = (
    eventName: string,
    params: Record<string, string | number | boolean | null | undefined> = {}
  ) => trackAnalyticsEvent(eventName, { event_category: 'quiz', ...params });
  const searchParams = useSearchParams();
  const conversionContext = useMemo(() => readConversionContext(searchParams), [searchParams]);
  const { user } = useAuth();
  const versionedTrainingRef=useRef<VersionedTrainingClient|null>(null);
  const answerCheckingRef=useRef(new Set<string>());
  // Invalidate pending feedback when a quiz is reset, reloaded or unmounted.
  const answerSessionRef = useRef(0);
  const versionedRestartingRef = useRef(false);
  const [versionedReload,setVersionedReload]=useState(0);
  useEffect(()=>{const reconnect=()=>{if(versionedTrainingRef.current)setVersionedReload(n=>n+1);};window.addEventListener('online',reconnect);return()=>window.removeEventListener('online',reconnect);},[]);

  // i18n quiz microcopy
  const tQuiz = getDict(lang).quiz;

  /* ─────────────────────────────────────────────────────────────
     PREMIUM (non invasivo)
     ------------------------------------------------------------
     - QuizEngine NON legge flags direttamente.
     - Riceve dal caller la decisione finale: context.premiumLocked
  ───────────────────────────────────────────────────────────── */
   const isPremiumUser = !!context?.isPremiumUser;
  const premiumLocked = !!context?.premiumLocked;
  

  const isLoggedIn = !!context?.isAuthenticated || !!context?.isPremiumUser;

  const { registerLimitReached, increment } = useGuestQuizCount(isLoggedIn);
  const sessionExpired = useSessionExpired();

  // ── NUOVO: contatore spiegazioni errori free ──────────────
  // null = illimitato (premium/admin o non ancora caricato)
  // numero = quante spiegazioni-errore free restano
  const [wrongExpLeft, setWrongExpLeft] = useState<number | null>(
    context?.freeWrongExpLeft ?? null
  );
  // Limite effettivo (10 per il Gruppo A/controllo, eventualmente diverso per
  // il Gruppo B dell'esperimento Rewarded Ads): serve per il testo del gate,
  // che altrimenti resterebbe hardcoded su "10" anche per chi ha un limite diverso.
  const [wrongExpLimit, setWrongExpLimit] = useState<number>(10);
  // true SOLO se il server ha detto che le spiegazioni sono illimitate per questa
  // certificazione (Premium, o pacchetto Study/Complete posseduto): serve a non
  // mostrare upsell per una risorsa che l'utente ha gia'. Mai dedotto dal client.
  const [explanationsUnlimited, setExplanationsUnlimited] = useState(false);
  const [experimentVariant, setExperimentVariant] = useState<string | null>(null);
  // Domande sbloccate via rewarded ad in questa sessione: bypassano il gate
  // senza toccare wrongExpLeft (il reward non è credito extra, è mirato a
  // UNA domanda specifica, vedi rewardedAdsService.consumeGrant lato backend).
  const [adUnlockedQuestionIds, setAdUnlockedQuestionIds] = useState<Set<number>>(new Set());

  // ── Paywall Phase 2: correttezza e spiegazione vengono dal SERVER ─────────
  // Il payload della domanda non contiene piu' `answers[].isCorrect` ne'
  // `explanation`. Dopo ogni risposta (training) o a fine tentativo
  // (exam/assessment) il server dice cosa era giusto e se l'utente ha diritto
  // alla spiegazione. Qui teniamo solo il risultato ricevuto: il client non
  // decide nulla e non conosce la risposta giusta prima di rispondere.
  const [results, setResults] = useState<Record<string, AnswerCheckResult>>({});
  const resultOf = (questionId: number | string): AnswerCheckResult | undefined =>
    results[String(questionId)];
  const correctIdOf = (questionId: number | string): number | string | null =>
    resultOf(questionId)?.correct_answer_id ?? null;
  const isAnswerCorrect = (questionId: number | string, answerId: number | string | null | undefined) => {
    const correctId = correctIdOf(questionId);
    return correctId != null && answerId != null && String(correctId) === String(answerId);
  };
  const mergeResults = (incoming: AnswerCheckResult[]) => {
    if (!incoming.length) return;
    setResults((prev) => {
      const next = { ...prev };
      for (const r of incoming) next[String(r.question_id)] = r;
      return next;
    });
  };
  const blockReviewGateTrackedOpeningsRef = useRef(new Set<number>());
  const blockReviewOpeningCounterRef = useRef(0);

  // ── NUOVO: hard paywall post explanation-gate ─────────────
  // Stato sincronizzato dalla stessa /me/explanation-status (nessuna
  // richiesta di rete aggiuntiva). Il server è sempre la fonte autorevole:
  // questo stato locale serve solo per un render immediato, mai per decidere
  // da solo se sbloccare qualcosa.
  const [postGateHardLocked, setPostGateHardLocked] = useState(false);
  const [postGateUsed, setPostGateUsed] = useState<number>(0);
  const [postGateLimit, setPostGateLimit] = useState<number>(5);
  const consumedPostGateQuestionIdsRef = useRef(new Set<string>());

  // Carica lo stato dal backend al mount (solo utenti loggati non premium)
useEffect(() => {
  if (!isLoggedIn || isPremiumUser) return;

  // Il contesto puo' ricevere certificationId DOPO il mount: una risposta della
  // richiesta senza certificazione (vista FREE) non deve sovrascrivere quella,
  // corretta, della richiesta con certificazione.
  let alive = true;

  apiFetch(`/me/explanation-status${context?.certificationId ? `?certification_id=${context.certificationId}` : ""}`)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((data) => {
      if (!alive) return;
      setExplanationsUnlimited(data.unlimited === true);
      if (data.unlimited) setWrongExpLeft(null);
      else setWrongExpLeft(data.remaining ?? 0);
      if (typeof data.limit === "number") setWrongExpLimit(data.limit);
      if (data.experimentVariant) setExperimentVariant(data.experimentVariant);
      if (data.postGate) {
        // Senza certificazione lo stato e' quello generale dell'account: non puo'
        // chiudere il quiz, perche' alcune certificazioni (PEKIT Expert) hanno le
        // domande sempre gratuite. Se il limite vale davvero, il server risponde 403.
        setPostGateHardLocked(resolvePostGateLock(data.postGate, context?.certificationId));
        if (typeof data.postGate.used === "number") setPostGateUsed(data.postGate.used);
        if (typeof data.postGate.limit === "number") setPostGateLimit(data.postGate.limit);
      }
    })
    .catch((err) => {
      console.error("Errore explanation-status:", err);
    });

  return () => {
    alive = false;
  };
}, [isLoggedIn, isPremiumUser, context?.certificationId]);

  // Upsell Premium: solo per chi non ha gia' le spiegazioni illimitate.
  const showPremiumUpsell = shouldShowPremiumUpsell({ isPremiumUser, explanationsUnlimited });

  // Chiamato quando l'utente free (già oltre l'explanation gate) risponde a
  // una domanda, corretta o sbagliata che sia — vedi isPostGateHardLocked.
  const recordPostGateQuestion = async (questionId: number | string) => {
    // Nessun filtro su stato letto al mount: se il gate viene superato in questa
    // stessa sessione (o in un'altra scheda) quello stato sarebbe stale e la
    // risposta non verrebbe mai contata. Decide il server (applicable:false).
    if (!shouldReportPostGateAnswer({ isPremiumUser, isLoggedIn })) return;
    if (!claimPostGateQuestionConsumption(
      consumedPostGateQuestionIdsRef.current,
      questionId
    )) return;

    try {
      const cohort = user?.id != null ? readPostGateCohort(user.id) : null;
      const res = await apiFetch("/me/post-gate-question-seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: Number(questionId),
          certification_id: context?.certificationId ?? null,
          cert_slug: context?.certificationSlug ?? null,
          topic_slug: context?.topicSlug ?? null,
          lang,
          mode: effectiveMode,
          gate_instance_id: cohort?.gateInstanceId ?? null,
          // Identificatori di funnel per l'evento server-side post_gate_quiz_limit_reached
          // (mai usati per il conteggio o per decidere l'hard lock: quello e' server-side).
          session_id: getAnonymousSessionId() ?? null,
          visitor_id: getAnonymousVisitorId() ?? null,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.applicable === false) return;
      if (typeof data.used === "number") setPostGateUsed(data.used);
      if (typeof data.limit === "number") setPostGateLimit(data.limit);
      setPostGateHardLocked(!!data.hardLocked);
    } catch (err) {
      console.error("Errore post-gate-question-seen:", err);
    }
  };

  // Chiamato quando l'utente free vede la spiegazione di un errore
// Paywall Phase 2: il consumo delle 10 spiegazioni gratuite NON e' piu' una
// chiamata del client (era POST /me/explanation-seen, saltabile e senza
// question_id). Ora lo fa il server dentro POST /answers/check, in modo
// atomico e idempotente per (utente, domanda).
  // ---------------- Sticky timer (UI-only) ----------------
  const examDurationSec = durationsByMode?.exam ?? durationSec ?? null;

  const timeStrFromSec = (s: number) => {
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return `${mm}:${String(ss).padStart(2, '0')}`;
  };

  const timerLabel =
    lang === 'it'
      ? 'Tempo rimanente'
      : lang === 'fr'
      ? 'Temps restant'
      : lang === 'es'
      ? 'Tiempo restante'
      : 'Time remaining';

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  // Fine dell'attesa (Retry-After) prima di poter ripremere "Riprova" dopo un errore transitorio.
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [retryNow, setRetryNow] = useState(() => Date.now());
  useEffect(() => {
    if (retryAt == null) return;
    const t = setInterval(() => setRetryNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [retryAt]);
  const [versionedConflict,setVersionedConflict]=useState(false);
  // Menu delle azioni secondarie (solo mobile; da sm in su sono sempre visibili).
  const [actionsOpen, setActionsOpen] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const restartDialogRef = useRef<HTMLDialogElement>(null);
  // Stato della verifica per domanda: serve a mostrare attesa ed errore con "Riprova".
  const [checkState, setCheckState] = useState<Record<string, 'pending' | 'failed'>>({});
  const invalidateAnswerSession = () => {
    answerSessionRef.current += 1;
    answerCheckingRef.current = new Set<string>();
  };
  const setCheck = useCallback((key: string, value: 'pending' | 'failed' | null) => {
    setCheckState((current) => {
      if (value === null) {
        if (!(key in current)) return current;
        const next = { ...current };
        delete next[key];
        return next;
      }
      return { ...current, [key]: value };
    });
  }, []);
  const [recheckNonce, setRecheckNonce] = useState(0);
  const retryCurrentCheckRef = useRef<() => void>(() => {});
  // L'avviso di errore viene portato in vista una sola volta, quando compare.
  const answerErrorRef = useRef<HTMLDivElement>(null);
  const revealAnswerErrorRef = useRef(false);
  useEffect(() => {
    if (!revealAnswerErrorRef.current) return;
    revealAnswerErrorRef.current = false;
    answerErrorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [checkState]);
  // Posizione di scorrimento dopo una navigazione chiesta dall'utente (mai al ripristino).
  const scrollToQuestionRef = useRef(false);
  const questionCardRef = useRef<HTMLDivElement>(null);
  const examTimerRef = useRef<HTMLDivElement>(null);
  // Altezza reale della barra fissa: il contenuto deve poter scorrere tutto sopra di essa.
  const [barElement, setBarElement] = useState<HTMLDivElement | null>(null);
  const [barHeight, setBarHeight] = useState(0);
  useEffect(() => {
    if (!barElement || typeof ResizeObserver === 'undefined') return;
    const measure = () => setBarHeight(barElement.offsetHeight);
    const observer = new ResizeObserver(measure);
    observer.observe(barElement);
    measure();
    return () => observer.disconnect();
  }, [barElement]);
  useEffect(() => {
    const dialog = restartDialogRef.current;
    if (confirmRestart && dialog && !dialog.open) dialog.showModal();
  }, [confirmRestart]);
  useEffect(() => {
    const reconnect = () => retryCurrentCheckRef.current();
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, []);

const [fbOpen, setFbOpen] = useState(false);
const [fbType, setFbType] = useState<"typo" | "wrong_answer" | "outdated" | "other">("typo");
const [fbText, setFbText] = useState("");
const [fbSending, setFbSending] = useState(false);
const [fbSent, setFbSent] = useState(false);

const [reportEmail, setReportEmail] = useState("");
const [reportConsent, setReportConsent] = useState(false);
const [reportSending, setReportSending] = useState(false);
const [reportSubmitted, setReportSubmitted] = useState(false);
const [reportMessage, setReportMessage] = useState<string | null>(null);

const openFeedback = () => {
  setActionsOpen(false);      // se usi il menu azioni
  setFbType("typo");
  setFbText("");
  setFbSent(false);
  setFbOpen(true);
};

  /** Pool completo */
  const [pool, setPool] = useState<Question[]>([]);

  /** Mode interno (solo se NON controlled) */
  const [internalMode, setInternalMode] = useState<Mode>(initialMode);

  /** ✅ Mode effettivo */
  const effectiveMode: Mode = controlledMode ?? internalMode;

  /** Domande attive (dipendono da mode) */
  const [questions, setQuestions] = useState<Question[]>([]);

  /** Indice domanda corrente */
  const [idx, setIdx] = useState(0);

  const [reviewMode, setReviewMode] = useState(false);

  /** true tra un blocco da blockSize e il successivo (solo training, vedi next()) */
  const [blockPaused, setBlockPaused] = useState(false);
  const [blockReview, setBlockReview] = useState<{
    positions: number[];
    cursor: number;
    openingId: number;
  } | null>(null);

  // q.id -> answer.id | null
  const [marked, setMarked] = useState<Record<string | number, string | number | null>>({});
  const [reviewLater, setReviewLater] = useState<Set<string | number>>(new Set());

  const [finished, setFinished] = useState(false);
  const [lastSummary, setLastSummary] = useState<(QuizSummary & { mode: Mode }) | null>(null);

  // timer
  const [remaining, setRemaining] = useState<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const practiceStartedAtRef = useRef<number | null>(null);
  const assessmentStartedTrackedRef = useRef(false);
  const studyStartedTrackedRef = useRef(false);
  const completedTrackedRef = useRef(false);
  const abandonedTrackedRef = useRef(false);
  const latestProgressRef = useRef({ idx: 0, finished: false, answered: 0 });
  const premiumClickedRef = useRef(false);
  const [premiumClicked, setPremiumClicked] = useState(false);
  // Mock Exam FREE/guest: id del tentativo in cui il server ha negato mock_review
  // (solo summary). null = review disponibile o non ancora valutato.
  const [mockReviewGate, setMockReviewGate] = useState<string | null>(null);

  useEffect(() => {
    if (!finished || !mockReviewGate) return;
    trackFunnelEventOnce(`mock_review_paywall_viewed:${mockReviewGate}`, {
      event: 'mock_review_paywall_viewed',
      cert_slug: context?.certificationSlug ?? null,
      lang,
      paywall_type: 'mock_review',
      metadata: { certification_id: context?.certificationId ?? null, source_page: 'mock_exam_result' },
    });
    trackAnalyticsEvent('mock_review_paywall_viewed', {
      language: lang,
      certification_slug: context?.certificationSlug ?? null,
      certification_id: context?.certificationId ?? null,
      source_page: 'mock_exam_result',
    });
  }, [finished, mockReviewGate, lang, context?.certificationSlug, context?.certificationId]);

  // Seed dello shuffle deterministico della sessione corrente (per scopedKey).
  // Impostato nell'effetto di load/resume e in restart(), letto dall'autosave.
  const seedRef = useRef<number | null>(null);

  // Contatore monotono per scope: sale a ogni salvataggio (locale o DB),
  // usato come tiebreak dal guard server-side su quiz_progress.rev. Dopo
  // OGNI PUT riuscita viene riallineato al rev restituito dal server,
  // incondizionatamente (non solo quando si sospetta un conflitto): è così
  // che un client con rev disallineato (rete caduta, riga DB sconosciuta)
  // si autocorregge al primo giro andato a buon fine, invece di continuare
  // a scrivere nel vuoto scartato in silenzio dal guard >=.
  const revRef = useRef<number>(0);

  // true solo dopo che la riconciliazione locale/DB del load è conclusa:
  // finché è false, l'autosave verso il DB non parte (nemmeno su
  // visibilitychange/pagehide). Senza questo gate, un click nella finestra
  // fra il mount e la risposta della GET (stato ancora "vuoto", seed
  // fresco, rev 0) potrebbe far partire una PUT che compete con la
  // riconciliazione stessa.
  const hydratedRef = useRef(false);
  // Specchio di hydratedRef come stato: serve solo a far ripartire gli effect
  // di autosave quando l'idratazione finisce (un ref non innesca render).
  // La decisione "posso scrivere?" resta quella sincrona del ref.
  const [hydrated, setHydrated] = useState(false);
  const [attemptClosed, setAttemptClosed] = useState(false);
  const [loadGeneration, setLoadGeneration] = useState(0);
  // Token del pool fissato della sessione in corso (solo topic training): viaggia con il progresso locale e DB.
  const poolTokenRef = useRef<string | null>(null);
  const attemptRef = useRef<ExamAttempt | null>(null);
  const attemptClockRef = useRef<{ left: number; perfAt: number } | null>(null);

  // Completamento: la valutazione finale e' in corso / e' fallita (recuperabile).
  // Il quiz diventa "finished" solo quando la valutazione ha avuto successo: un
  // errore di rete o un 5xx non devono produrre uno 0% artificiale ne' cancellare
  // le risposte. `expired` = l'errore e' avvenuto a tempo scaduto (input bloccato).
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<{ expired: boolean; rejected?: boolean } | null>(null);
  const finishingRef = useRef(false);
  // true dal momento in cui il quiz e' concluso: nessuna PUT di progresso deve
  // piu' partire (debounce gia' armato, pagehide, visibilitychange). Il server
  // ignora comunque le PUT tardive dello stesso seed (tombstone).
  const completedRef = useRef(false);
  // Identificativo stabile del risultato concluso (registrazione in cronologia):
  // nasce a ogni valutazione riuscita e viaggia in summary.attemptId; i retry
  // del salvataggio lo riusano (vedi save-exam-outbox).
  const resultAttemptIdRef = useRef<string | null>(null);
  // Una scrittura DB debounced e' armata e non ancora partita (per il flush allo smontaggio).
  const dbFlushPendingRef = useRef(false);
  const dbFlushRef = useRef<(() => Promise<void>) | null>(null);

  // Inizio del countdown exam appena ripristinato: l'effect di init del timer
  // (piu' sotto) azzera startedAtRef a ogni cambio di questions.length, cioe'
  // proprio subito dopo il ripristino. Questo ref porta il valore ripristinato
  // oltre quel reset, cosi' il tempo trascorso lontano dalla pagina resta
  // contato invece di tornare al valore pieno.
  const pendingExamStartRef = useRef<number | null>(null);

  // Id (stringa) delle domande che al ripristino risultavano gia' risposte.
  // Il feedback del server (risposta corretta/spiegazione) non e' persistito
  // di proposito: per queste domande viene richiesto di nuovo, una volta, al
  // momento in cui l'utente le rivede (vedi effect di re-check).
  const restoredAnsweredRef = useRef(new Set<string>());
  const recheckAttemptedRef = useRef(new Set<string>());

  // Ancora per il countdown exam quando la fonte è il server (sync riuscito
  // via GET o PUT): {remainingAtSync, perfAtSync}. Il tick calcola SOLO un
  // delta monotono locale da perfAtSync (performance.now(), immune a salti
  // dell'orologio di sistema) — mai un timestamp assoluto del server
  // reinterpretato lato client, mai l'orologio di parete per il confronto.
  // Resta null (fallback al meccanismo Date.now()/startedAtRef esistente,
  // invariato) finché nessun sync col server è ancora avvenuto: anonimo,
  // rete giù, o sessione appena iniziata.
  const examServerSyncRef = useRef<{ remainingAtSync: number; perfAtSync: number } | null>(null);

  /**
   * Storage separato per modalità E per utente:
   * - mixed:security-plus:en:training:user:42
   * - mixed:security-plus:en:exam:anon
   * Senza lo user id nella chiave, il localStorage (scoped solo per
   * origine/topic/lingua/mode, non per account) fa "sanguinare" lo stato di
   * un utente in quello del successivo che accede sullo stesso browser —
   * scoperto testando dal vivo il resume cross-device: le risposte di un
   * utente finivano nella riga DB di un altro. Su un device condiviso (aula,
   * ufficio — la norma per questo prodotto) non è un caso limite.
   */
  const userKeyPart = user?.id != null ? `user:${user.id}` : 'anon';
  const scopedKey = `${storageScope}:${effectiveMode}:${userKeyPart}`;

  const milestoneTrackingRef = useRef<{ scope: string; tracked: Set<number> } | null>(null);

  useEffect(() => {
    assessmentStartedTrackedRef.current = false;
    studyStartedTrackedRef.current = false;
    completedTrackedRef.current = false;
    abandonedTrackedRef.current = false;
  }, [scopedKey]);

  /* -------------------- helpers: limit + duration -------------------- */

  const effectiveLimit = useMemo(() => {
    const lim = limitsByMode?.[effectiveMode];
    if (!lim) return undefined;
    return Math.max(1, lim);
  }, [limitsByMode, effectiveMode]);

  const effectiveDuration = useMemo(() => {
    if (durationsByMode && durationsByMode[effectiveMode] !== undefined) {
      return durationsByMode[effectiveMode] as number | null;
    }
    return durationSec;
  }, [durationsByMode, durationSec, effectiveMode]);

  /** Pesca subset per TRAINING/EXAM: shuffle seedato del pool + slice a limit (no mutazione del pool) */
  function buildActiveQuestions(p: Question[], m: Mode, seed: number): Question[] {
    if (!p?.length) return [];

    const target =
  m === 'training'
    ? (limitsByMode?.training ?? p.length)
    : m === 'assessment'
    ? (limitsByMode?.assessment ?? effectiveLimit ?? 10)
    : (effectiveLimit ?? p.length);

    const n = Math.max(1, Math.min(p.length, target));

    const shuffled = seededShuffle(p, seed);

    return shuffled.slice(0, n);
  }

  /* -------------------- LOAD POOL + RIPRISTINO PER MODE -------------------- */
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    hydratedRef.current = false;
    setHydrated(false);
    versionedRestartingRef.current = false;
    setCheckState({});
    revealAnswerErrorRef.current = false;

    (async () => {
      setLoading(true);
      setErr(null);
      setVersionedConflict(false);
      setAttemptClosed(false);
      attemptRef.current = null;
      attemptClockRef.current = null;
      // Nuova sessione di lavoro: si riabilitano le scritture di progresso e si
      // azzera un eventuale errore di completamento del tentativo precedente.
      completedRef.current = false;
      setFinishError(null);

      try {
        const transport=effectiveMode==='training'?await resolveVersionedTraining?.():null;
        if(!alive)return;
        versionedTrainingRef.current=transport||null;
        if(transport){
          const a=await transport.open();if(!alive)return;
          const active=a.questions.map(q=>({...q,exhibit:q.exhibit as Question['exhibit']}));
          const restored:Record<string,AnswerCheckResult>={...(a.state.evaluations||{})};
          for(const [qid,aid]of Object.entries(a.state.marked)){if(aid!=null&&!restored[qid]){try{restored[qid]=await transport.checkAnswer(Number(qid),aid);}catch(e){console.warn('Pending versioned answer remains ungraded',e);}}}
          if(!alive)return;
          setPool(active);setQuestions(active);setMarked(a.state.marked);setResults(restored);setReviewLater(new Set(a.state.reviewLater));setIdx(Math.min(a.state.currentIndex,active.length-1));seedRef.current=a.seed;startedAtRef.current=a.startedAt;revRef.current=a.rev;setRemaining(null);
          practiceStartedAtRef.current = a.startedAt;
          setFinished(a.state.completed===true);setLastSummary(a.state.summary?{...a.state.summary,marked:a.state.marked,durationSec:null,mode:'training'}:null);setReviewMode(false);setBlockPaused(false);setBlockReview(null);
          return;
        }
        const storedAttempt = effectiveMode === 'exam' ? readExamAttempt(scopedKey) : { exists: false, attempt: null };
        if (storedAttempt.exists && (!storedAttempt.attempt || attemptRemaining(storedAttempt.attempt) <= 0)) {
          if (storedAttempt.attempt) {
            attemptRef.current = storedAttempt.attempt.status === 'active'
              ? closeAttempt(storedAttempt.attempt, 'expired') : storedAttempt.attempt;
            saveExamAttempt(attemptRef.current);
          }
          setRemaining(0);
          setQuestions([]);
          setPool([]);
          setResults({});
          setAttemptClosed(true);
          return;
        }

        pendingExamStartRef.current = null;
        restoredAnsweredRef.current = new Set();
        recheckAttemptedRef.current = new Set();

        let local = loadProgress(scopedKey) as any;

        // Migrazione anon -> user: se l'utente è loggato ma non ha ancora
        // nulla sotto la propria chiave, e c'era una sessione anonima
        // precedente per lo stesso scope (stesso browser, tipicamente
        // registrazione avvenuta a metà quiz), la adotto e la rinomino.
        // Senza questo, dopo il login la chiave letta non è più quella
        // anonima e il progresso fatto da ospite sparirebbe silenziosamente
        // — il caso "DB vuoto + locale presente -> adotta il locale" più
        // sotto non avrebbe più nulla da trovare.
        let migratedFromAnon = false;
        if (user?.id != null && !local) {
          const anonKey = `${storageScope}:${effectiveMode}:anon`;
          const anonLocal = loadProgress(anonKey) as any;
          if (anonLocal) {
            // Anche le domande consegnate seguono il progresso: senza, il
            // ripristino dopo il login (pool casuale) non avrebbe da dove
            // ricostruire la sessione. Si rietichetta per il nuovo account;
            // la validazione resta quella di sempre (TTL, mode, lingua).
            const anonSnap = loadSnapshot(anonKey) as any;
            saveProgress(scopedKey, anonLocal);
            clearProgress(anonKey);
            if (anonSnap && typeof anonSnap === 'object') {
              saveSnapshot(scopedKey, { ...anonSnap, scope: scopedKey, userKey: userKeyPart });
            }
            local = anonLocal;
            migratedFromAnon = true;
          }
        }

        // DB solo per loggati, e non per assessment (test one-shot, submit
        // unico, nessun concetto di "riprendi dopo" — vedi onFinish in
        // QuizTopicClient: assessment non ha resume, quiz_progress non va
        // wired lì anche se il mode è nell'ENUM).
        const topicId = context?.topicId;
        const dbEligible = isLoggedIn && effectiveMode !== 'assessment' && !!topicId;

        let dbRow: any = null;
        let dbReachable = true; // true = risposta definitiva (riga o null); false = rete/errore

        if (dbEligible) {
          try {
            const res = await apiFetch(
              `/me/quiz-progress/${topicId}?lang=${lang}&mode=${effectiveMode}`,
              { signal: controller.signal }
            );
            if (!alive) return;

            if (res.ok) {
              const data = await res.json();
              if (!alive) return;
              dbRow = data?.row ?? null;
            } else {
              dbReachable = false;
            }
          } catch {
            if (!alive) return;
            dbReachable = false;
          }
        }
        if (!alive) return;

        // ---- tentativo gia' concluso ----
        // A fine quiz il server sostituisce la riga con un tombstone
        // (row.completed): non e' una sessione da ripristinare. Lo stesso vale se
        // la chiusura non era andata a buon fine su questo device (marker locale):
        // la si ritenta e la riga si tratta come chiusa. Si conserva solo il pavimento
        // di rev, cosi' il nuovo tentativo non viene scartato dal guard >= del server.
        let dbFloorRev: number | null = null;
        if (dbRow) {
          const pendingClose = readPendingClose(scopedKey);
          if (pendingClose && !dbRow.completed && pendingClose.seed === dbRow.seed) {
            void closeServerProgress(apiFetch, { topicId: topicId as number, lang, mode: effectiveMode, ...pendingClose })
              .then((ok) => {
                const current = readPendingClose(scopedKey);
                if (ok && current?.seed === pendingClose.seed && current.rev === pendingClose.rev) clearPendingClose(scopedKey);
              });
            dbRow = { ...dbRow, completed: true };
          } else if (pendingClose) {
            clearPendingClose(scopedKey);
          }
          if (dbRow.completed) {
            dbFloorRev = Number(dbRow.rev) + 1;
            // Un salvataggio locale dello stesso tentativo chiuso (concluso da un altro
            // dispositivo) e' obsoleto; uno con seed diverso e' un tentativo piu' recente.
            if (local && local.seed === dbRow.seed) {
              clearProgress(scopedKey);
              local = null;
            }
            dbRow = null;
          }
        }
        const dbRevFloor = dbEligible ? (dbRow ? Number(dbRow.rev) + 1 : dbFloorRev ?? 0) : 0;

        // ---- scelta della fonte ----
        // (1) rete giù -> locale se c'è, mai azzerare un progresso che sta
        //     letteralmente sul disco dell'utente solo perché non ho potuto
        //     leggere il DB.
        // (2) DB raggiungibile ma vuoto (prima volta, o subito dopo una
        //     registrazione a metà quiz) -> adotta il locale se c'è.
        // (3) DB ha una riga: locale vince SOLO se stesso seed e rev locale
        //     più alto (es. l'ultimo flush prima della chiusura non è mai
        //     arrivato) — in ogni altro caso vince il DB.
        let source: { data: any; kind: 'local' | 'db' } | null = null;

        // Se ho appena migrato una sessione anonima nella chiave dell'utente,
        // quel locale vince SEMPRE, saltando il confronto seed/rev con la
        // DB — perché l'utente lo ha appena fatto, su questo device, un
        // attimo fa. Senza questo scavalco esplicito, un'eventuale riga DB
        // preesistente (anche vecchia o vuota, es. da una visita precedente
        // loggata sullo stesso topic) vince quasi sempre per il confronto
        // standard (seed diverso = certo, dato che il seed anonimo è nuovo
        // di zecca) e il progresso appena migrato sparisce silenziosamente
        // — bug trovato testando dal vivo in produzione, non dedotto.
        if (migratedFromAnon) {
          source = { data: local, kind: 'local' };
        } else if (!dbEligible) {
          source = local ? { data: local, kind: 'local' } : null; // step 1 invariato (anonimo/assessment)
        } else if (!dbReachable) {
          source = local ? { data: local, kind: 'local' } : null;
        } else if (!dbRow) {
          source = local ? { data: local, kind: 'local' } : null;
        } else if (local && local.seed === dbRow.seed && (local.rev ?? 0) > dbRow.rev) {
          source = { data: local, kind: 'local' };
        } else {
          source = { data: dbRow, kind: 'db' };
        }

        // ---- pool della sessione ----
        // Topic training: il pool di una sessione e' FISSATO dal server con un token firmato (poolToken) salvato insieme al
        // progresso (locale e DB). Ripresa = stesso token = stessi ID, a prescindere da orario, deploy o dispositivo.
        //   nessuna sessione salvata        -> 'new'    (campione dall'INTERO pool eleggibile)
        //   sessione salvata con token      -> il token
        //   sessione salvata SENZA token    -> 'legacy' (nata col vecchio comportamento: le stesse prime 100, ora fissate)
        // La fonte si sceglie PRIMA di scaricare il pool: per questo il fetch sta qui e non piu' all'inizio.
        const pinPool = !!pinTopicPool && effectiveMode !== 'assessment';
        const savedPoolToken = savedPoolTokenOf(source);
        let qs: Question[] = [];
        let fetchError: unknown = null;
        let servedPoolToken: string | null = null;
        const runFetch = async (hint?: string) => {
          qs = [];
          fetchError = null;
          servedPoolToken = null;
          try {
            const res = await fetchQuestions(hint ? { pool: hint } : undefined);
            if (Array.isArray(res)) qs = res;
            else { qs = res?.questions ?? []; servedPoolToken = typeof res?.poolToken === 'string' ? res.poolToken : null; }
          } catch (e) {
            fetchError = e;
          }
        };
        await runFetch(poolHint(pinPool, source));
        if (!alive) return;

        // Solo un guasto di trasporto (rete, 5xx, 429) puo' essere assorbito
        // dallo snapshot, e solo piu' sotto. Ogni altro errore (401, paywall,
        // lock post-gate, mock non disponibile) segue il percorso di sempre.
        if (fetchError && !isTransientFetchError(fetchError)) throw fetchError;

        let poolQ = Array.isArray(qs) ? qs : [];
        if (!fetchError) setPool(poolQ);

        // Seed "candidato" dalla fonte scelta (se c'è) — usato SOLO per
        // verificare se è ancora valido contro il pool attuale.
        const candidateSeed =
          source && typeof source.data.seed === 'number' ? source.data.seed : makeSeed();

        let active = buildActiveQuestions(poolQ, effectiveMode, candidateSeed);
        let activeIds = active.map((q) => q.id);

        // Guard sull'ordine domande: primitiva diversa a seconda della fonte
        // (array intero per il locale, hash per il DB — vedi migrazione per
        // il perché), stessa garanzia: se il pool è cambiato da quando la
        // riga/il salvataggio è stato scritto, non ripristinare idx/risposte
        // su un ordine che non corrisponde più.
        const idMatch =
          !!source &&
          (source.kind === 'local'
            ? Array.isArray(source.data.qIds) && arraysEqual(source.data.qIds, activeIds)
            : typeof source.data.qidsHash === 'number' && hashIds(activeIds) === source.data.qidsHash);

        // Il pool appena scaricato non ricostruisce la sessione salvata
        // (MIXED e mock-exam estraggono un campione casuale a ogni fetch): si
        // ripristinano le domande GIA' CONSEGNATE dallo snapshot. Solo se il
        // server ha appena confermato l'accesso con un pool non vuoto, oppure
        // e' irraggiungibile per un guasto di trasporto: un paywall, un lock
        // post-gate o un 403 hanno gia' interrotto il flusso sopra.
        let snapshotQuestions: Question[] | null = null;
        if (!idMatch && source?.kind === 'local' && (poolQ.length > 0 || fetchError)) {
          snapshotQuestions = restoreSnapshot(loadSnapshot(scopedKey), {
            scope: scopedKey,
            userKey: userKeyPart,
            mode: effectiveMode,
            lang,
            // A premium delivery requires a fresh positive server decision.
            isPremium: isPremiumUser && !fetchError,
            qIds: Array.isArray(source.data.qIds) ? source.data.qIds : undefined,
          });
        }
        if (snapshotQuestions) {
          active = snapshotQuestions;
          activeIds = active.map((q) => q.id);
        }

        // Sessione salvata non ricostruibile dal pool servito (es. sessione legacy i cui contenuti sono cambiati, o una domanda
        // fissata e' stata ritirata): si riparte pulito, ma da un pool NUOVO sull'intero pool eleggibile, non da quello vecchio.
        if (pinPool && !fetchError && !idMatch && !snapshotQuestions && source && savedPoolToken !== 'new') {
          await runFetch('new');
          if (!alive) return;
          if (fetchError && !isTransientFetchError(fetchError)) throw fetchError;
          poolQ = Array.isArray(qs) ? qs : [];
          if (!fetchError) setPool(poolQ);
          active = buildActiveQuestions(poolQ, effectiveMode, candidateSeed);
          activeIds = active.map((q) => q.id);
        }

        const canRestore = idMatch || !!snapshotQuestions;

        // Unavailable authorization/payload is not a definitive invalidation.
        if (fetchError && !canRestore) throw fetchError;

        // An existing attempt may never silently become a different exam,
        // even if its progress/snapshot vanished or can no longer be restored.
        if (effectiveMode === 'exam' && (storedAttempt.exists || !!source) &&
          (!canRestore || (storedAttempt.exists && (!storedAttempt.attempt ||
           !sameAttemptQuestions(storedAttempt.attempt, activeIds) ||
           (source?.kind === 'local' && source.data.attemptId && source.data.attemptId !== storedAttempt.attempt.attemptId))))) {
          if (storedAttempt.attempt) {
            attemptRef.current = closeAttempt(storedAttempt.attempt, 'unavailable');
          } else {
            attemptRef.current = closeAttempt(createExamAttempt({
              scope: scopedKey, totalSec: effectiveDuration ?? Math.max(1, active.length) * 60,
              qIds: [], seed: candidateSeed,
            }), 'unavailable');
          }
          // Keep the old evidence if storage cannot persist the tombstone.
          if (saveExamAttempt(attemptRef.current)) clearProgress(scopedKey);
          setQuestions([]); setPool([]); setResults({}); setRemaining(0);
          setAttemptClosed(true);
          return;
        }

        // Pool irraggiungibile e nessuno snapshot valido: errore come prima.
        if (fetchError && !canRestore) throw fetchError;
        if (fetchError && snapshotQuestions) setPool(snapshotQuestions);

        // Se il candidato non è valido (pool cambiato, o nessuna fonte),
        // il seed candidato NON va riusato per la sessione nuova: genero un
        // seed davvero nuovo e ricostruisco active di conseguenza. Senza
        // questo, un mismatch produceva un "reset" che azzerava risposte/
        // indice ma continuava a usare il seed (eventualmente disallineato)
        // della fonte scartata — trovato testando dal vivo, non dedotto.
        let seed = candidateSeed;
        if (!canRestore) {
          seed = makeSeed();
          active = buildActiveQuestions(poolQ, effectiveMode, seed);
          activeIds = active.map((q) => q.id);
        }
        seedRef.current = seed;
        poolTokenRef.current = pinPool ? (canRestore ? (servedPoolToken ?? savedPoolToken) : servedPoolToken) : null;
        // A restored session must obtain feedback for the current account.
        // Never reuse explanations/results from the previous in-memory scope.
        setResults({});
        setQuestions(active);

        const total =
          effectiveDuration === null ? null : effectiveDuration ?? active.length * 60;

        if (effectiveMode === 'exam' && total != null && active.length > 0) {
          const legacyLeft = storedAttempt.attempt
            ? Math.max(0, Math.min(total, typeof source?.data.remainingSec === 'number' ? source.data.remainingSec : total))
            : canRestore && source?.kind === 'local'
            ? examRemainingAfterAway({ remainingSec: source.data.remainingSec, savedAt: source.data.savedAt, totalSec: total })
            : canRestore && source?.kind === 'db' && typeof source.data.remainingSec === 'number'
              ? Math.max(0, Math.min(total, source.data.remainingSec)) : total;
          const attempt = storedAttempt.attempt ?? createExamAttempt({ scope: scopedKey, totalSec: total, remainingSec: legacyLeft, qIds: activeIds, seed });
          const left = Math.min(attemptRemaining(attempt), legacyLeft);
          attemptRef.current = checkpointAttempt(attempt, left);
          const saved = saveExamAttempt(attemptRef.current);
          if (!saved && !storedAttempt.exists) {
            throw new Error('Exam attempt cannot be saved. Enable browser storage and retry.');
          }
          attemptClockRef.current = { left, perfAt: performance.now() };
          if (left === 0) {
            setRemaining(0);
            setQuestions([]); setPool([]); setResults({});
            setAttemptClosed(true);
            return;
          }
        }

        examServerSyncRef.current = null;

        if (canRestore && source!.kind === 'local') {
          const p = source!.data;
          practiceStartedAtRef.current = effectiveMode === 'training' ? p.practiceStartedAt ?? null : null;

          setMarked(p.marked ?? {});
          setReviewLater(new Set(p.reviewLater ?? []));
          setIdx(Math.min(p.idx ?? 0, Math.max(0, active.length - 1)));
          restoredAnsweredRef.current = new Set(
            Object.entries(p.marked ?? {})
              .filter(([, v]) => v != null)
              .map(([k]) => String(k))
          );

          if (total == null) {
            setRemaining(null);
            startedAtRef.current = p.startedAt ?? null;
          } else if (effectiveMode === 'exam') {
            // Il tempo passato lontano dalla pagina conta. Si riparte dalla
            // scadenza, non da startedAt: l'effect di init del timer azzera
            // startedAtRef al cambio delle domande (vedi pendingExamStartRef).
            const left = attemptRef.current ? attemptRemaining(attemptRef.current) : examRemainingAfterAway({
              remainingSec: p.remainingSec,
              savedAt: p.savedAt,
              totalSec: total,
            });
            const startedAt = Date.now() - (total - left) * 1000;
            setRemaining(left);
            startedAtRef.current = startedAt;
            pendingExamStartRef.current = startedAt;
          } else {
            setRemaining(Math.min(total, p.remainingSec ?? total));
            startedAtRef.current = p.startedAt ?? null;
          }
          // Mai sotto il pavimento noto della DB (se una riga esiste, anche
          // scartata/non usata come fonte, es. nel caso di migrazione
          // anon->user sopra): altrimenti la prima PUT verrebbe scartata in
          // silenzio dal guard >= lato server, e il progresso appena
          // ripristinato non si sincronizzerebbe mai.
          revRef.current = Math.max(p.rev ?? 0, dbRevFloor);
        } else if (canRestore && source!.kind === 'db') {
          const row = source!.data;
          const st = row.state ?? {};
          practiceStartedAtRef.current = null;

          setMarked(st.marked ?? {});
          setReviewLater(new Set(st.reviewLater ?? []));
          setIdx(Math.min(row.currentIndex ?? 0, Math.max(0, active.length - 1)));
          restoredAnsweredRef.current = new Set(
            Object.entries(st.marked ?? {})
              .filter(([, v]) => v != null)
              .map(([k]) => String(k))
          );
          startedAtRef.current = null;

          if (effectiveMode === 'exam' && typeof row.remainingSec === 'number') {
            setRemaining(Math.max(0, row.remainingSec));
            examServerSyncRef.current = { remainingAtSync: row.remainingSec, perfAtSync: performance.now() };
          } else {
            setRemaining(total);
          }

          revRef.current = row.rev ?? 0;
        } else {
          setMarked({});
          setResults({});  // i risultati server seguono le risposte
          setReviewLater(new Set());
          setIdx(0);
          setRemaining(total);
          startedAtRef.current = null;
          practiceStartedAtRef.current = effectiveMode === 'training' ? Date.now() : null;
          clearProgress(scopedKey);

          // rev non riparte mai da 0 se sapevamo di una riga DB (anche se
          // scartata per hash non combaciante): altrimenti la prima PUT del
          // nuovo tentativo verrebbe scartata in silenzio dal guard >= lato
          // server, e l'utente gioca una sessione intera mai persistita.
          revRef.current = dbRevFloor;
        }

        // Checkpoint di blocco: ripristinato solo se l'indice e' davvero su un
        // confine di blocco (altrimenti il riepilogo non avrebbe senso).
        const restoredIdx = canRestore && source?.kind === 'local' ? Number(source.data.idx ?? 0) : 0;
        const restoredBlockPaused =
          canRestore &&
          source?.kind === 'local' &&
          effectiveMode === 'training' &&
          !!blockSize &&
          !!source.data.blockPaused &&
          restoredIdx > 0 &&
          restoredIdx % blockSize === 0;

        setFinished(false);
        setLastSummary(null);
        setReviewMode(false);
        setBlockPaused(restoredBlockPaused);
        setBlockReview(null);
      } catch (e: unknown) {
        if (!alive) return;
        if(e instanceof VersionedTrainingError&&e.status===409&&e.server&&e.pending){setVersionedConflict(true);return;}

        // A rejected reload may follow an in-place account/scope change.
        // Drop the previous session before hydration enables autosave again.
        // Otherwise it would be written under the new user's storage key.
        setQuestions([]);
        setPool([]);
        setResults({});

        const err: any = e;
        const status: number | undefined =
          typeof err?.status === 'number' ? err.status : undefined;

        // Only a definitive denial after the HTTP client's refresh path may
        // invalidate this scope; transport/malformed/5xx keep saved progress.
        if (status === 401 || status === 403 || status === 404 || status === 410) {
          clearProgress(scopedKey);
        }

        if (status === 401) {
          setErr(
            lang === 'it'
              ? 'Non sei loggato su questo dispositivo. Accedi per salvare progressi e (in futuro) funzioni premium.'
              : 'You are not logged in. Sign in to save progress and (later) premium features.'
          );
          return;
        }

        // Server enforcement del hard paywall post-gate (Fase A): il batch
        // Training è stato rifiutato perché l'utente è già hardLocked. NON è
        // un errore generico — niente setErr, questions resta [] e il
        // fallback in STATO BASE mostra lo stesso paywall di GATE 2bis.
        // Applichiamo subito i valori dal body del 403 (già autorevoli, non
        // serve aspettare la fetch separata di /me/explanation-status).
        if (isPostGateLimitError(err)) {
          setPostGateHardLocked(true);
          if (typeof err.detail.used === 'number') setPostGateUsed(err.detail.used);
          if (typeof err.detail.limit === 'number') setPostGateLimit(err.detail.limit);
          return;
        }

        // Errore transitorio (429, 5xx, timeout, rete): la sessione salvata
        // (token, ID, risposte, posizione) resta intatta in locale e sul
        // server; si mostra un messaggio localizzato con "Riprova", che
        // rispetta Retry-After. Nessun retry automatico (anti-abuso).
        if (isTransientFetchError(err)) {
          const ra = typeof err?.retryAfterSec === 'number' ? err.retryAfterSec : (status === 429 ? 15 : 3);
          setRetryAt(Date.now() + ra * 1000);
          setErr(TRANSIENT_LOAD_MESSAGE[lang] ?? TRANSIENT_LOAD_MESSAGE.en);
          return;
        }

        setRetryAt(null);
        setErr(
          typeof err?.message === 'string' && err.message.trim()
            ? err.message
            : 'Load error'
        );
      } finally {
        if (alive) {
          setLoading(false);
          hydratedRef.current = true;
          setHydrated(true);
        }
      }
    })();

    return () => {
      alive = false;
      invalidateAnswerSession();
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchQuestions, resolveVersionedTraining, versionedReload, scopedKey, effectiveMode, effectiveDuration, effectiveLimit, isLoggedIn, context?.topicId, loadGeneration]);

    // ✅ Analytics — traccia quando un assessment/free test viene realmente avviato.
  // Usiamo un ref per evitare eventi doppi causati da re-render o Strict Mode.
  useEffect(() => {
    if (effectiveMode !== 'assessment') return;
    if (loading || err || !questions.length) return;
    if (assessmentStartedTrackedRef.current) return;

    assessmentStartedTrackedRef.current = true;

    const assessmentStartProperties = {
      lang,
      quiz_mode: effectiveMode,
      certification_slug: context?.certificationSlug ?? null,
      storage_scope: storageScope,
      certification: context?.certificationName ?? null,
      topic: context?.topicTitle ?? null,
      kind: context?.kind ?? null,
      total_questions: questions.length,
    };
    trackQuizEvent('assessment_started', assessmentStartProperties);
    // diagnostic_quiz_started was a duplicate alias; historical series stays intact.
    trackQuizEvent('quiz_loaded', assessmentStartProperties);
    trackFunnelEventOnce(
      `assessment_started:${storageScope}`,
      {
        event: 'assessment_started',
        cert_slug: context?.certificationSlug ?? null,
        topic_slug: context?.topicSlug ?? null,
        lang,
      }
    );
  }, [
    effectiveMode,
    loading,
    err,
    questions.length,
    lang,
    storageScope,
    context?.certificationName,
    context?.certificationSlug,
    context?.topicSlug,
    context?.topicTitle,
    context?.kind,
  ]);

  useEffect(() => {
    if (effectiveMode === 'assessment') return;
    if (loading || err || !questions.length || studyStartedTrackedRef.current) return;
    studyStartedTrackedRef.current = true;

    trackQuizEvent('quiz_loaded', {
      language: lang, quiz_mode: effectiveMode, certification_slug: context?.certificationSlug ?? null,
    });
    // Legacy metric remains a content load; study_engaged measures the first answer.
    trackQuizEvent('study_started', {
      language: lang,
      quiz_mode: effectiveMode,
      certification_slug: context?.certificationSlug ?? null,
      topic_slug: context?.topicSlug ?? null,
      source_page: 'quiz',
      conversion_source: conversionContext.source,
      assessment_score: conversionContext.score,
    });
    trackFunnelEventOnce(
      `study_started:${storageScope}:${effectiveMode}`,
      {
        event: 'study_started',
        cert_slug: context?.certificationSlug ?? null,
        topic_slug: context?.topicSlug ?? null,
        lang,
      }
    );
  }, [
    effectiveMode,
    loading,
    err,
    questions.length,
    lang,
    context?.certificationSlug,
    context?.topicSlug,
    conversionContext.source,
    conversionContext.score,
  ]);

  const trackQuestionMilestone = useCallback((question: HTMLParagraphElement | null) => {
    if (!question || blockReview) return;
    if (milestoneTrackingRef.current?.scope !== scopedKey) {
      milestoneTrackingRef.current = { scope: scopedKey, tracked: new Set<number>() };
    }
    return observeQuizQuestionMilestone(question, idx + 1, milestoneTrackingRef.current.tracked, reached => {
      trackQuizEvent("quiz_question_reached", {
        language: lang,
        quiz_mode: effectiveMode,
        question_milestone: reached,
        certification_slug: context?.certificationSlug ?? null,
        source_page: "quiz",
      });
    });
  }, [idx, lang, effectiveMode, context?.certificationSlug, blockReview, scopedKey]);

  useEffect(() => {
    latestProgressRef.current = {
      idx,
      finished,
      answered: Object.values(marked).filter((value) => value != null).length,
    };
  }, [idx, finished, marked]);

  useEffect(() => {
    const onPageHide = () => {
      const progress = latestProgressRef.current;
      if (abandonedTrackedRef.current || progress.finished || progress.answered === 0) return;
      abandonedTrackedRef.current = true;
      trackQuizEvent("quiz_abandoned", {
        language: lang,
        quiz_mode: effectiveMode,
        last_question_reached: progress.idx + 1,
        answered_questions: progress.answered,
        certification_slug: context?.certificationSlug ?? null,
        source_page: "quiz",
      });
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [lang, effectiveMode, context?.certificationSlug]);

  /* -------------------- QUIZ TUTOR CONTEXT SYNC -------------------- */
  const { setQuizTutorData } = useQuizTutor();

  useEffect(() => {
    const tutorIndex = blockReview?.positions[blockReview.cursor] ?? idx;
    const current = questions[tutorIndex];
    if (!current) return;

    const chosenId = marked[current.id];
    const chosenAnswer =
      chosenId != null
        ? current.answers.find((a) => String(a.id) === String(chosenId))
        : undefined;
    const correct = current.answers.find((a) => isAnswerCorrect(current.id, a.id));

    setQuizTutorData({
      question: current.question ?? null,
      userAnswer: chosenAnswer?.text ?? null,
      correctAnswer: correct?.text ?? null,
      topicTitle: context?.topicTitle ?? null,
      certificationName: context?.certificationName ?? null,
    });
  }, [idx, marked, questions, blockReview, context?.topicTitle, context?.certificationName, setQuizTutorData]);

  // Reset del context tutor quando il quiz viene smontato
  useEffect(() => {
    return () => setQuizTutorData(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------- MODE SWITCH (controlled-friendly) -------------------- */
  const setModeSafe = (m: Mode) => {
    if (m === effectiveMode) return;

    // blocca switch se già risposto qualcosa (se ti rompe, commenta)
    if (Object.keys(marked).length > 0) return;

    invalidateAnswerSession();
    setCheckState({});
    clearProgress(`${storageScope}:training`);
clearProgress(`${storageScope}:exam`);
clearProgress(`${storageScope}:assessment`);

    onModeChange?.(m);

    if (controlledMode == null) setInternalMode(m);

    setIdx(0);
    setReviewMode(false);
    setBlockReview(null);
    // Esplicito e non solo dedotto dal guard "marked non vuoto" sopra:
    // se quel guard cambiasse in futuro, blockPaused non deve mai
    // sopravvivere a un cambio di mode (schermata blocco visibile in
    // training che resta appesa dopo lo switch a exam).
    setBlockPaused(false);
    startedAtRef.current = null;
    practiceStartedAtRef.current = null;
  };

  /* -------------------------------------------------------------
     TIMER EXAM — INIT + TICK stabile
  ------------------------------------------------------------- */

  useEffect(() => {
    if (effectiveMode === 'exam') {
      // Dopo un ripristino il countdown riparte dalla scadenza ricostruita,
      // non da zero (vedi pendingExamStartRef). Si consuma una volta sola.
      startedAtRef.current = pendingExamStartRef.current;
      pendingExamStartRef.current = null;

      const total =
        effectiveDuration === null ? null : effectiveDuration ?? questions.length * 60;

      if (total == null) return;

      setRemaining((prev) => (prev == null ? total : prev));
      return;
    }

    if (tickRef.current) cancelAnimationFrame(tickRef.current);
    tickRef.current = null;
    startedAtRef.current = null;
    setRemaining(null);
  }, [effectiveMode, effectiveDuration, questions.length]);

  useEffect(() => {
    // finishError.expired: con la valutazione fallita a tempo scaduto il loop non
    // deve rilanciare doFinish a ogni frame; l'utente usa "Riprova".
    if (effectiveMode !== 'exam' || finished || attemptClosed || finishError?.expired || !hydrated || !attemptRef.current) {
      if (tickRef.current) cancelAnimationFrame(tickRef.current);
      tickRef.current = null;
      return;
    }

    if (remaining == null) return;

    const total =
      effectiveDuration === null ? null : effectiveDuration ?? questions.length * 60;

    if (total == null) return;

    if (startedAtRef.current == null) startedAtRef.current = Date.now();

    const loop = () => {
      tickRef.current = requestAnimationFrame(loop);

      // Se abbiamo un'ancora dal server (resume cross-device riuscito),
      // il countdown scala da lì con un delta monotono locale
      // (performance.now(), immune a salti dell'orologio di sistema) invece
      // che dal meccanismo Date.now()/startedAtRef qui sotto — quel valore
      // arriva già calcolato dal server (TIMESTAMPDIFF su NOW()), non è mai
      // un timestamp assoluto che il client reinterpreta.
      let rest: number;
      if (examServerSyncRef.current) {
        const { remainingAtSync, perfAtSync } = examServerSyncRef.current;
        rest = Math.max(0, Math.floor(remainingAtSync - (performance.now() - perfAtSync) / 1000));
      } else {
        const elapsed = Math.floor(
          (Date.now() - (startedAtRef.current || Date.now())) / 1000
        );
        rest = Math.max(0, total - elapsed);
      }

      if (attemptRef.current && attemptClockRef.current) {
        rest = Math.max(0, Math.min(rest, attemptRemaining(attemptRef.current),
          Math.floor(attemptClockRef.current.left - (performance.now() - attemptClockRef.current.perfAt) / 1000)));
      }

      setRemaining(rest);

      if (rest === 0) {
        if (tickRef.current) cancelAnimationFrame(tickRef.current);
        tickRef.current = null;
        doFinish(true);
      }
    };

    loop();

    return () => {
      if (tickRef.current) cancelAnimationFrame(tickRef.current);
      tickRef.current = null;
    };
  // doFinish reads the latest quiz state; including it would restart the RAF
  // loop on every render and disturb timer scheduling.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveMode, finished, effectiveDuration, questions.length, remaining, hydrated, attemptClosed, finishError?.expired]);

  /* -------------------------- AUTOSAVE LOCALE ------------------------- */
  useEffect(() => {
    // Nessuna scrittura finche' il load/ripristino non e' concluso. Al mount lo
    // stato e' quello vuoto iniziale (qIds=[], idx=0): scriverlo qui, un frame
    // dopo il mount ma PRIMA che l'effect asincrono di load legga il
    // salvataggio, distruggeva il progresso che stava per essere ripristinato
    // (reload, tab scartata dal browser mobile, ritorno dal background). Vale
    // anche al cambio di scopedKey (login/logout, cambio mode): finche' il
    // load non e' finito, lo stato in memoria appartiene alla chiave
    // PRECEDENTE e non va scritto sotto quella nuova. Senza domande non c'e'
    // nulla di valido da salvare (errore di load, pool vuoto, paywall).
    if (!hydratedRef.current || questions.length === 0) return;
    // Quiz concluso: il salvataggio e' stato cancellato da doFinish e non deve
    // risorgere (un ripristino riaprirebbe un quiz gia' chiuso).
    if (finished || attemptClosed) return;

    if(versionedTrainingRef.current){
      if(finished)return;
      void versionedTrainingRef.current.save({marked:Object.fromEntries(Object.entries(marked).map(([q,a])=>[q,a==null?null:Number(a)])),reviewLater:[...reviewLater].map(Number),currentIndex:idx}).catch(e=>console.warn('Versioned progress retained for retry',e));
      return;
    }
    // Nuova "versione" dello stato a ogni cambiamento significativo. Sale
    // anche per i cambi innescati dal ripristino nel load effect (non solo
    // dalle azioni utente): non è un problema, resta monotono, che è
    // l'unica garanzia che serve al tiebreak server-side.
    revRef.current += 1;

    const payload = {
      qIds: questions.map((q) => q.id),
      marked,
      reviewLater: Array.from(reviewLater),
      mode: effectiveMode,
      remainingSec: remaining,
      startedAt: startedAtRef.current,
      practiceStartedAt: effectiveMode === 'training' ? practiceStartedAtRef.current : undefined,
      idx,
      seed: seedRef.current ?? undefined,
      rev: revRef.current,
      savedAt: Date.now(),
      blockPaused: effectiveMode === 'training' ? blockPaused : false,
      attemptId: effectiveMode === 'exam' ? attemptRef.current?.attemptId : undefined,
      poolToken: poolTokenRef.current ?? undefined,
    };

    const flush = () => {
      if ((seedRef.current ?? undefined) !== payload.seed) return;
      saveProgress(scopedKey, payload);
      if (effectiveMode === 'exam' && attemptRef.current?.scope === scopedKey && remaining != null) {
        attemptRef.current = checkpointAttempt(attemptRef.current, remaining);
        saveExamAttempt(attemptRef.current);
      }
    };
    const id = requestAnimationFrame(flush);

    // Chrome (e altri) sospendono i callback rAF nei tab in background: senza
    // questo, "rispondi -> cambia tab/chiudi" perde l'ultimo autosave in modo
    // silenzioso. visibilitychange/pagehide forzano il flush immediato.
    const onHide = () => {
      if (document.hidden) {
        cancelAnimationFrame(id);
        flush();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);

    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, [questions, marked, reviewLater, effectiveMode, remaining, idx, scopedKey, loading, hydrated, finished, blockPaused, attemptClosed]);

  /* ------------------- SNAPSHOT DOMANDE CONSEGNATE ------------------- */
  // Effetto separato da quello sopra, di proposito: l'autosave gira a ogni
  // secondo in exam (cambia `remaining`), mentre le domande consegnate
  // cambiano solo a inizio sessione, al ripristino e al Restart. Scrivere
  // qui l'intero set a ogni tick sarebbe un costo senza alcun beneficio.
  // Contiene solo il payload gia' ricevuto dal browser (vedi lib/quiz-session):
  // mai correttezza, risposta corretta o spiegazione.
  useEffect(() => {
    if (versionedTrainingRef.current || !hydratedRef.current || questions.length === 0 || finished) return;
    const snapshot = buildSnapshot({
      scope: scopedKey,
      userKey: userKeyPart,
      mode: effectiveMode,
      lang,
      // l'etichetta premium si fissa alla consegna: non si perde se il premium
      // scade a sessione aperta
      isPremium:
        isPremiumUser ||
        wasDeliveredToPremium(loadSnapshot(scopedKey), questions.map((q) => q.id)),
      questions,
    });
    if (snapshot) {
      saveSnapshot(scopedKey, snapshot);
      pruneStaleSnapshots(SNAPSHOT_TTL_MS.training);
    }
  }, [questions, scopedKey, userKeyPart, effectiveMode, lang, isPremiumUser, hydrated, finished]);

  /* -------------------------- SYNC DB (resume cross-device) -------------------------
     Effetto separato da quello locale sopra, deliberatamente: quello locale
     ha `remaining` fra le dipendenze (serve, per salvare il countdown ogni
     tick), ma se lo stesso dep facesse ripartire anche il debounce verso il
     DB, un countdown che cambia ogni secondo lo resetterebbe continuamente e
     la PUT non partirebbe mai durante un esame attivo. Qui `remaining` non
     c'è di proposito.
  ------------------------------------------------------------------- */
  useEffect(() => {
    const topicId = context?.topicId;
    const dbSyncEnabled = isLoggedIn && effectiveMode !== 'assessment' && !!topicId;
    dbFlushPendingRef.current = false;
    dbFlushRef.current = null;
    if(versionedTrainingRef.current)return;
    if (!dbSyncEnabled) return;

    const effectSeed = seedRef.current;
    const flushDb = async () => {
      // A stale debounce/pagehide closure must not send old answers with the new seed.
      if (seedRef.current !== effectSeed) return;
      if(versionedTrainingRef.current)return;
      dbFlushPendingRef.current = false;
      // Quiz concluso: lo stato e' stato chiuso lato server (tombstone). Un
      // debounce gia' armato o un pagehide non devono piu' scrivere.
      if (completedRef.current) return;
      // Gate di idratazione: finché il load effect non ha concluso la
      // riconciliazione locale/DB, non scrivere — altrimenti una PUT con
      // seed fresco e rev 0 competerebbe con la riconciliazione stessa
      // (il guard >= lato server la scarterebbe comunque, ma è comunque
      // uno stato transitorio da evitare, non solo da tollerare).
      if (!hydratedRef.current) return;
      if (seedRef.current == null) return;

      // Dirty-state gate: niente PUT finché non c'è almeno una risposta data
      // o un avanzamento reale (idx > 0) — altrimenti ogni apertura di un
      // topic da loggato crea una riga vuota e genera traffico a vuoto.
      // ECCEZIONE deliberata: in exam mode è sempre "dirty" fin dall'inizio.
      // Il countdown parte comunque al mount (vedi tick loop sopra) — se
      // aspettassimo la prima risposta anche lì, un utente potrebbe evitare
      // di persistere mai l'inizio dell'esame semplicemente non rispondendo
      // subito, chiudere e riaprire, e ottenere un countdown pieno ogni
      // volta: esattamente l'exploit "pausa chiudendo il tab" che expires_at
      // esiste per chiudere. Per training (e implicitamente assessment, già
      // escluso sopra) non c'è un orologio da proteggere, quindi il gate si
      // applica per intero.
      const isDirty =
        effectiveMode === 'exam' || Object.keys(marked).length > 0 || idx > 0;
      if (!isDirty) return;

      // Fuori dal training currentBlock deve restare 0 anche quando la
      // stessa istanza di QuizTopicClient conserva blockSize durante lo
      // switch runtime a exam. La colonna è INT UNSIGNED NOT NULL ed è
      // validata server-side con isUInt; il doppio guard evita sia NaN
      // quando la prop è assente, sia blocchi spurii nelle altre modalità.
      const body: Record<string, unknown> = {
        seed: seedRef.current,
        qidsHash: hashIds(questions.map((q) => q.id)),
        currentIndex: idx,
        currentBlock:
          effectiveMode === 'training' && blockSize
            ? Math.floor(idx / blockSize)
            : 0,
        state: {
          marked,
          reviewLater: Array.from(reviewLater),
          ...(poolTokenRef.current ? { poolToken: poolTokenRef.current } : {}),
        },
        rev: revRef.current,
      };

      // Mandata a OGNI PUT in exam mode, non solo alla "prima" — è il
      // server a decidere quando usarla (VALUES(seed) <> seed): il client
      // non può sapere in modo affidabile quale PUT è la prima in assoluto
      // per questo seed (rete/pagehide possono far perdere quella "giusta").
      if (effectiveMode === 'exam' && effectiveDuration != null) {
        body.durationSec = effectiveDuration;
      }

      const answerSession = answerSessionRef.current;
      try {
        const res = await apiFetch(
          `/me/quiz-progress/${topicId}?lang=${lang}&mode=${effectiveMode}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            keepalive: true,
          }
        );
        if (!res.ok) return;

        const data = await res.json();
        const row = data?.row;
        if (!row || answerSession !== answerSessionRef.current || seedRef.current !== effectSeed) return;

        // Un client con rev piu' basso di quello del server (rete caduta
        // prima, riga DB sconosciuta) si autocorregge al primo giro riuscito,
        // invece di continuare a scrivere con un rev troppo basso che il
        // guard server-side scarta in silenzio per sempre. Non si scende mai:
        // una risposta lenta con rev inferiore a quello nel frattempo salito
        // in locale farebbe partire la PUT successiva sotto il rev gia' sul server.
        revRef.current = adoptServerRev(revRef.current, row.rev);

        if (effectiveMode === 'exam' && typeof row.remainingSec === 'number') {
          examServerSyncRef.current = { remainingAtSync: row.remainingSec, perfAtSync: performance.now() };
        }
      } catch {
        // offline: il prossimo giro (debounce, o il prossimo hide/pagehide) riprova
      }
    };

    const timeoutId = setTimeout(flushDb, 2500);
    // Scrittura armata e non ancora partita: se il componente si smonta prima
    // dei 2,5 s (navigazione client-side, che non emette pagehide), la invia
    // l'effect di smontaggio qui sotto.
    dbFlushPendingRef.current = true;
    dbFlushRef.current = flushDb;

    const onHideDb = () => {
      if (document.hidden) {
        clearTimeout(timeoutId);
        flushDb();
      }
    };
    document.addEventListener('visibilitychange', onHideDb);
    window.addEventListener('pagehide', flushDb);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onHideDb);
      window.removeEventListener('pagehide', flushDb);
    };
  }, [questions, marked, reviewLater, effectiveMode, idx, scopedKey, isLoggedIn, context?.topicId, lang, effectiveDuration]);

  // Smontaggio (navigazione client-side verso un'altra pagina): se c'e' una PUT
  // armata dal debounce la si invia ora, con keepalive. Le altre uscite (chiusura
  // tab, background) passano da pagehide/visibilitychange gestiti sopra.
  useEffect(() => {
    return () => {
      if (dbFlushPendingRef.current) void dbFlushRef.current?.();
    };
  }, []);

  /* ------------- RE-CHECK DELLE RISPOSTE RIPRISTINATE (training) -------------
     Correttezza e spiegazione non vengono mai salvate lato client (Paywall
     Phase 2): dopo un ripristino `results` e' vuoto. Quando l'utente rivede
     una domanda gia' risposta, il feedback viene richiesto di nuovo al
     server — la stessa /answers/check di choose(), idempotente per
     (utente, domanda): la quota FREE e' consumata al primo tentativo, qui
     non si consuma altro e una spiegazione gia' concessa viene riconsegnata.
     Una sola richiesta per domanda e solo per quelle presenti al ripristino
     (una risposta nuova la verifica choose()). Se fallisce, la domanda resta
     neutra e si riprova alla prossima visita.
  --------------------------------------------------------------------- */
  const recheckPosition = blockReview?.positions[blockReview.cursor] ?? idx;
  useEffect(() => {
    if (versionedTrainingRef.current || !hydrated || finished || effectiveMode !== 'training') return;
    const q = questions[recheckPosition];
    if (!q) return;
    const key = String(q.id);
    const chosen = marked[q.id];
    if (chosen == null) return;
    if (!restoredAnsweredRef.current.has(key)) return;
    if (results[key] || recheckAttemptedRef.current.has(key)) return;

    recheckAttemptedRef.current.add(key);
    const answerSession = answerSessionRef.current;
    let alive = true;
    let settled = false;
    setCheck(key, 'pending');
    (async () => {
      try {
        const checked = await withTimeout((signal) => checkAnswer(q.id, chosen, lang, signal), ANSWER_CHECK_TIMEOUT_MS);
        if (!alive || answerSession !== answerSessionRef.current) return;
        settled = true;
        setCheck(key, null);
        mergeResults([checked]);
        applyCheckedAccess(checked);
      } catch (err) {
        if (!alive || answerSession !== answerSessionRef.current) return;
        settled = true;
        recheckAttemptedRef.current.delete(key); // riprova alla prossima visita
        setCheck(key, 'failed');
        if (isPostGateLimitError(err)) applyPostGate({ hardLocked: true });
        console.error("Errore answers/check (ripristino):", err);
      }
    })();

    return () => {
      alive = false;
      if (answerSession !== answerSessionRef.current) return;
      recheckAttemptedRef.current.delete(key);
      if (!settled) setCheck(key, null);
    };
    // mergeResults/applyCheckedAccess leggono solo setter e props correnti
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, finished, effectiveMode, recheckPosition, questions, marked, results, lang, recheckNonce]);

  // Dopo Avanti/Indietro: se l'inizio della nuova domanda e' rimasto sopra lo
  // schermo, lo si riporta sotto l'header. Se e' gia' visibile non si muove nulla.
  // In modalita' esame il riferimento e' il timer, che deve restare in vista.
  useEffect(() => {
    if (!scrollToQuestionRef.current) return;
    const target = examTimerRef.current ?? questionCardRef.current;
    if (!target) return; // riepilogo di blocco: si applica quando torna la domanda
    scrollToQuestionRef.current = false;
    const header = document.querySelector('header');
    const headerBottom = header && ['sticky', 'fixed'].includes(getComputedStyle(header).position)
      ? header.getBoundingClientRect().bottom
      : 0;
    const delta = target.getBoundingClientRect().top - headerBottom - 8;
    if (delta < 0) window.scrollBy({ top: delta, behavior: 'auto' });
  }, [recheckPosition, blockPaused]);

  /* ----------------------------- DERIVATI ----------------------------- */
  const answeredCount = useMemo(
    () => Object.values(marked).filter((v) => v != null).length,
    [marked]
  );

  const hasUnanswered = useMemo(
    () => questions.some((q) => marked[q.id] === undefined || marked[q.id] === null),
    [questions, marked]
  );

  const unansweredPositions = useMemo(() => {
    return questions
      .map((q, i) => ((marked[q.id] === undefined || marked[q.id] === null) ? i : -1))
      .filter((i) => i >= 0);
  }, [questions, marked]);

  const reviewUnansweredPositions = useMemo(() => {
    return questions
      .map((q, i) => {
        const isUnanswered = marked[q.id] === undefined || marked[q.id] === null;
        return reviewLater.has(q.id) && isUnanswered ? i : -1;
      })
      .filter((i) => i >= 0);
  }, [questions, marked, reviewLater]);

  const reviewPositions = useMemo(() => {
    return questions
      .map((q, i) => (reviewLater.has(q.id) ? i : -1))
      .filter((i) => i >= 0);
  }, [questions, reviewLater]);

  const scorePct = useMemo(() => {
    if (!questions.length) return 0;
    let ok = 0;
    for (const q of questions) {
      if (isAnswerCorrect(q.id, marked[q.id])) ok++;
    }
    return Math.round((ok / questions.length) * 100);
  }, [marked, questions, results]);

  const [blockGrades, setBlockGrades] = useState<{
    questions: Question[];
    results: Record<string, AnswerCheckResult>;
  } | null>(null);
  const [blockGradeError, setBlockGradeError] = useState(false);
  const [blockGradeRetry, setBlockGradeRetry] = useState(0);
  const blockResults = useMemo(() => ({
    ...(blockGrades?.questions === questions ? blockGrades.results : {}),
    ...results,
  }), [blockGrades, questions, results]);

  const pendingBlockGrades = useMemo(() => {
    if (!hydrated || loading || !blockPaused || effectiveMode !== 'training' || !blockSize || versionedTrainingRef.current) return [];
    return questions.slice(Math.max(0, idx - blockSize), idx)
      .filter((q) => marked[q.id] != null && !blockResults[String(q.id)])
      .map((q) => ({ question_id: Number(q.id), answer_id: Number(marked[q.id]) }));
  }, [hydrated, loading, blockPaused, effectiveMode, blockSize, questions, idx, marked, blockResults]);

  useEffect(() => {
    if (!pendingBlockGrades.length) return;
    let active = true;
    setBlockGradeError(false);
    void gradeTrainingAnswers(pendingBlockGrades, lang).then(({ grades, limited }) => {
      if (!active) return;
      if (limited.length) dropLimitedAnswers(limited);
      setBlockGrades((previous) => ({
        questions,
        results: { ...(previous?.questions === questions ? previous.results : {}), ...grades },
      }));
    }).catch(() => {
      if (active) setBlockGradeError(true);
    });
    return () => { active = false; };
  }, [pendingBlockGrades, lang, questions, blockGradeRetry, scopedKey]);

  const blockResult = useMemo(() => {
    if (!blockPaused || effectiveMode !== 'training' || !blockSize) return null;

    // next() ha già avanzato idx alla prima domanda del blocco successivo.
    return calculateCompletedBlock({
      questions,
      marked,
      results: blockResults,
      nextQuestionIndex: idx,
      blockSize,
    });
  }, [blockPaused, blockSize, effectiveMode, idx, marked, questions, blockResults]);

  const blockWrongPositions = useMemo(() => {
    if (!blockPaused || effectiveMode !== 'training' || !blockSize) return [];
    return getCompletedBlockWrongPositions({
      questions,
      marked,
      results: blockResults,
      nextQuestionIndex: idx,
      blockSize,
    });
  }, [blockPaused, blockSize, effectiveMode, idx, marked, questions, blockResults]);

  /* ----------------------------- HANDLER ------------------------------ */
  // Aggiorna quota e limite spiegazioni dalla risposta del server. Usata sia
  // da choose() sia dal re-check dopo un ripristino: la regola e' una sola.
  const applyPostGate = (state: { used?: number; limit?: number; hardLocked?: boolean }) => {
    if (typeof state.used === "number") setPostGateUsed(state.used);
    if (typeof state.limit === "number") setPostGateLimit(state.limit);
    setPostGateHardLocked(!!state.hardLocked);
  };

  const dropLimitedAnswers = (questionIds: number[]) => {
    applyPostGate({ hardLocked: true });
    setMarked((current) => {
      const next = { ...current };
      for (const id of questionIds) delete next[id as keyof typeof next];
      return next;
    });
  };

  const applyCheckedAccess = (checked: AnswerCheckResult) => {
    if (checked.post_gate?.applicable) applyPostGate(checked.post_gate);
    const remaining = checked.explanation_access?.remaining;
    if (checked.explanation_access?.unlimited) {
      setExplanationsUnlimited(true);
      setWrongExpLeft(null);
    } else if (typeof remaining === "number") {
      setWrongExpLeft(remaining);
      if (remaining === 0 && checked.explanation_access?.consumed) {
        trackQuizEvent('free_limit_reached', {
          language: lang,
          certification_slug: context?.certificationSlug ?? null,
          limit_type: 'wrong_explanations',
          limit: checked.explanation_access?.limit ?? wrongExpLimit,
        });
      }
    }
    if (typeof checked.explanation_access?.limit === "number") {
      setWrongExpLimit(checked.explanation_access.limit);
    }
  };

 const choose = async (q: Question, a: Answer) => {
  if (versionedRestartingRef.current || !hydratedRef.current) return;
  const answerSession = answerSessionRef.current;
  setActionsOpen(false);
  if (blockReview) return;
  // Valutazione finale in corso, o fallita a tempo scaduto: le risposte sono quelle
  // gia' date e non devono cambiare sotto la valutazione/il retry.
  if (!versionedTrainingRef.current && (finishingRef.current || finishError?.expired)) return;
  const key = String(q.id);
  if (!isTestLike) {
    if (blockResults[key] || restoredAnsweredRef.current.has(key) || answerCheckingRef.current.has(key)) return;
    if (marked[q.id] != null && String(marked[q.id]) !== String(a.id)) return;
    answerCheckingRef.current.add(key);
  }
  const engagementKey = studyEngagementKey(storageScope,effectiveMode);
  trackEventOnce(engagementKey, 'study_engaged', {
    language: lang, quiz_mode: effectiveMode, certification_slug: context?.certificationSlug ?? null,
  });
  trackFunnelEventOnce(engagementKey, {
    event: 'study_engaged', cert_slug: context?.certificationSlug ?? null, topic_slug: context?.topicSlug ?? null,
    lang, metadata: { quiz_mode: effectiveMode },
  });
  setMarked((m) => ({ ...m, [q.id]: a.id }));
  if (!isLoggedIn && (isTestLike || marked[q.id] == null)) increment(); // ✅ aggiunto

  // Paywall Phase 2: in training la correttezza (e la spiegazione, se
  // spettante) arrivano dal server ORA, dopo la risposta. In exam/assessment
  // NON si chiede nulla durante il tentativo: nessun feedback puo' rivelare la
  // risposta, la valutazione avviene in blocco alla fine (doFinish).
  let checked: AnswerCheckResult | null = resultOf(q.id) ?? null;
  if (!isTestLike && !checked) {
    setCheck(key, 'pending');
    try {
      // Nessun timeout sul percorso CCST versionato: ha una propria coda di scritture
      // e un secondo invio mentre il primo e' ancora in volo non va introdotto.
      checked = versionedTrainingRef.current?await versionedTrainingRef.current.checkAnswer(Number(q.id),Number(a.id)):await withTimeout((signal) => checkAnswer(q.id, a.id, lang, signal), ANSWER_CHECK_TIMEOUT_MS);
      if (answerSession !== answerSessionRef.current) return;
      setCheck(key, null);
      mergeResults([checked]);
      applyCheckedAccess(checked);
    } catch (err) {
      if (answerSession !== answerSessionRef.current) return;
      if (isPostGateLimitError(err)) {
        // Rifiutata dal server: la risposta non esiste. Si toglie la scelta,
        // cosi' la domanda resta non risposta e compare il paywall.
        const detail = (err as { detail?: { used?: number; limit?: number } }).detail;
        applyPostGate({ used: detail?.used, limit: detail?.limit, hardLocked: true });
        setCheck(key, null);
        setMarked((current) => {
          const next = { ...current };
          delete next[q.id];
          return next;
        });
        return;
      }
      console.error("Errore answers/check:", err);
      revealAnswerErrorRef.current = true;
      setCheck(key, 'failed');
      setMarked((current) => ({ ...current }));
    } finally {
      if (answerSession === answerSessionRef.current) answerCheckingRef.current.delete(key);
    }
  }

  const cohort = user?.id != null ? readPostGateCohort(user.id) : null;
  if (isLoggedIn && !isPremiumUser && cohort && String(q.id) !== cohort.gateQuestionId) {
    const isCorrect = checked?.correct ?? isAnswerCorrect(q.id, a.id);
    if (claimContinuedFree(cohort)) {
      trackFunnelEvent({
        event: "continued_free_after_gate",
        cert_slug: context?.certificationSlug ?? null,
        topic_slug: context?.topicSlug ?? null,
        lang,
        gate_instance_id: cohort.gateInstanceId,
        metadata: {
          gate_type: "wrong_explanation",
          first_post_gate_question_id: Number(q.id),
          quiz_mode: effectiveMode,
        },
      });
    }
    trackFunnelEventOnce(`post_gate_question:${cohort.gateInstanceId}:${getAnonymousSessionId()}:${q.id}`, {
      event: "post_gate_question_answered",
      cert_slug: context?.certificationSlug ?? null,
      topic_slug: context?.topicSlug ?? null,
      lang,
      gate_instance_id: cohort.gateInstanceId,
      metadata: { question_id: Number(q.id), correct: isCorrect, quiz_mode: effectiveMode },
    });
  }

  // Solo backend precedente: il nuovo conta dentro /answers/check.
  if (shouldSendLegacyPostGateReport({ checked, questionId: q.id, gateQuestionId: cohort?.gateQuestionId })) {
    void recordPostGateQuestion(q.id);
  }
};

  // "Riprova": stessa risposta gia' scelta. /answers/check e' idempotente lato server.
  const retryCheck = (q: Question) => {
    const key = String(q.id);
    if (checkState[key] !== 'failed') return;
    if (restoredAnsweredRef.current.has(key) && !versionedTrainingRef.current) {
      recheckAttemptedRef.current.delete(key);
      setRecheckNonce((n) => n + 1);
      return;
    }
    const answer = q.answers.find((a) => String(a.id) === String(marked[q.id]));
    if (answer) void choose(q, answer);
  };
  retryCurrentCheckRef.current = () => {
    // Il CCST versionato si risincronizza gia' da solo al ritorno della rete.
    const current = questions[recheckPosition];
    if (current && !versionedTrainingRef.current) retryCheck(current);
  };

  const next = () => {
  setActionsOpen(false); // ✅ chiude menu quando vai avanti
  scrollToQuestionRef.current = true;

  if (blockReview) {
    if (blockReview.cursor < blockReview.positions.length - 1) {
      setBlockReview((current) => current ? { ...current, cursor: current.cursor + 1 } : null);
    } else {
      setBlockReview(null);
      setBlockPaused(true);
    }
    return;
  }

  if (reviewMode) {
    const currentPos = reviewPositions.indexOf(idx);
    const nextPos = reviewPositions[currentPos + 1];

    if (nextPos !== undefined) setIdx(nextPos);
    else setReviewMode(false);
    return;
  }

  if (idx < questions.length - 1) {
    if (shouldPauseAtBlockBoundary({
      mode: effectiveMode,
      blockSize,
      currentIndex: idx,
      questionCount: questions.length,
    })) {
      setBlockPaused(true);
    }
    setIdx((i) => i + 1);
    return;
  }

  if (effectiveMode === 'training' && reviewPositions.length > 0) {
    setReviewMode(true);
    setIdx(reviewPositions[0]);
  }
};

const prev = () => {
  setActionsOpen(false); // ✅ chiude menu quando vai indietro
  scrollToQuestionRef.current = true;
  if (blockReview) {
    setBlockReview((current) =>
      current && current.cursor > 0 ? { ...current, cursor: current.cursor - 1 } : current
    );
    return;
  }
  setIdx((i) => Math.max(i - 1, 0));
};

const exitBlockReview = () => {
  setBlockReview(null);
  setBlockPaused(true);
};


const toggleReviewLater = (qId: Question['id']) => {
  setActionsOpen(false); // ✅ chiude menu quando usi azione

  setReviewLater((old) => {
    const n = new Set(old);
    if (n.has(qId)) n.delete(qId);
    else n.add(qId);
    return n;
  });

  setReviewMode(false);
};

const goToFirstUnanswered = () => {
  setActionsOpen(false); // ✅ chiude menu quando salti domanda
  scrollToQuestionRef.current = true;

  if (reviewUnansweredPositions.length > 0) {
    setIdx(reviewUnansweredPositions[0]);
    return;
  }

  if (unansweredPositions.length > 0) {
    setIdx(unansweredPositions[0]);
  }
};

 async function doFinish(timeExpired = false) {
  // Un solo completamento alla volta: doppio click, timer scaduto durante una
  // valutazione in corso o retry sovrapposto non devono duplicare salvataggi.
  // completedRef copre anche il frame del timer d'esame che scatta tra la fine di
  // runFinish e il re-render con finished=true (altrimenti: seconda valutazione e
  // seconda registrazione con un nuovo attemptId).
  if (finishingRef.current || completedRef.current) return;
  finishingRef.current = true;
  setFinishing(true);
  try {
    await runFinish(timeExpired);
  } finally {
    finishingRef.current = false;
    setFinishing(false);
  }
}

 async function runFinish(timeExpired: boolean) {
  const isVersioned = !!versionedTrainingRef.current;
  // CCST versionato: flusso invariato (chiude e valuta con il proprio client).
  if (isVersioned) {
    setFinished(true);
    setMockReviewGate(null);
  }

  const examAttempt = effectiveMode === 'exam' ? attemptRef.current : null;
  const startedAt = effectiveMode === 'training'
    ? practiceStartedAtRef.current
    : examAttempt?.startedAt ?? startedAtRef.current;
  const endedAt = Math.min(Date.now(), examAttempt?.deadlineAt ?? Infinity);
  const elapsedSec = startedAt == null ? null : Math.max(0, Math.floor((endedAt - startedAt) / 1000));
  const total = questions.length;

  // Exam/assessment non valutano durante il tentativo (nessun feedback che
  // riveli la risposta). L'assessment mantiene il batch legacy; l'exam usa
  // invece l'endpoint mock dedicato, che restituisce sempre il summary ma
  // include i dettagli per-question solo se il server autorizza mock_review.
  let evaluated = results;
  let serverCorrect: number | null = null;
  if(versionedTrainingRef.current){try{
    for(const q of questions){if(marked[q.id]!=null&&!evaluated[String(q.id)]){const r=await versionedTrainingRef.current.checkAnswer(Number(q.id),Number(marked[q.id]));evaluated={...evaluated,[String(q.id)]:r};}}
    const completed=await versionedTrainingRef.current.complete();serverCorrect=completed.state.summary?.correct??null;setResults(evaluated);
  }catch(e){setFinished(false);console.error('Versioned completion failed',e);return;}}

  // Valutazione finale. Il quiz NON e' "finished" finche' non ha successo: se la
  // chiamata fallisce (rete, 5xx, 429) si esce qui senza chiudere l'attempt,
  // senza salvare un risultato, senza cancellare il progresso, e si mostra un
  // errore con "Riprova". Prima l'errore veniva solo loggato e il punteggio
  // risultava 0% (salvato davvero in quiz_results via onFinish).
  if (!isVersioned) {
    setMockReviewGate(null);
    try {
    if (isTestLike) {
      if (effectiveMode === 'exam' && context?.certificationId) {
        const submitted = questions.map((q) => ({
          question_id: Number(q.id),
          answer_id: marked[q.id] != null ? Number(marked[q.id]) : null,
        }));
        const res = await evaluateMockExam(context.certificationId, submitted, lang);
        serverCorrect = Number(res.summary?.correct ?? 0);
        setMockReviewGate(res.reviewAvailable ? null : crypto.randomUUID());

        const mockDetails: AnswerCheckResult[] = (res.details || []).map((r) => ({
          question_id: Number(r.question_id),
          correct: r.correct === true,
          correct_answer_id:
            r.correct_answer_id == null ? null : Number(r.correct_answer_id),
          explanation: null,
          explanation_access: {
            granted: false,
            reason: res.reviewAvailable ? 'mock_review' : 'access_required',
          },
        }));

        mergeResults(mockDetails);
        evaluated = { ...results };
        for (const r of mockDetails) evaluated[String(r.question_id)] = r;
      } else {
        const pending = questions
          .filter((q) => marked[q.id] != null && !results[String(q.id)])
          .map((q) => ({
            question_id: Number(q.id),
            answer_id: Number(marked[q.id]),
          }));

        if (pending.length > 0) {
          const res = await evaluateAnswers(pending, lang, { assessment: true });
          // Senza esiti per domanda il punteggio e' quello del server.
          if (res.scoreOnly) serverCorrect = Number(res.summary?.correct ?? 0);
          else if ((res.results || []).some((r) => (r as { error?: string }).error === POST_GATE_LIMIT)) {
            setFinishError({ expired: timeExpired, rejected: true });
            return;
          }
          mergeResults(res.results || []);
          evaluated = { ...results };
          for (const r of res.results || []) evaluated[String(r.question_id)] = r;
        }
      }
    } else if (effectiveMode === 'training') {
      const pending = questions
        .filter((q) => marked[q.id] != null && !blockResults[String(q.id)])
        .map((q) => ({ question_id: Number(q.id), answer_id: Number(marked[q.id]) }));
      const graded = await gradeTrainingAnswers(pending, lang);
      if (graded.limited.length) {
        // Il quiz non si chiude: restano senza risposta e compare il paywall.
        dropLimitedAnswers(graded.limited);
        return;
      }
      evaluated = { ...blockResults, ...graded.grades };
    }
    } catch (err) {
      console.error("Errore valutazione risposte:", err);
      setFinishError({ expired: timeExpired, rejected: scoreRejection(err) });
      return;
    }

    // Valutazione riuscita: da qui il tentativo e' concluso.
    if (effectiveMode === 'exam' && attemptRef.current) {
      attemptRef.current = closeAttempt(attemptRef.current, timeExpired ? 'expired' : 'completed');
      saveExamAttempt(attemptRef.current);
    }
    setResults(evaluated);
    completedRef.current = true;
    setFinishError(null);
    setFinished(true);
  }

  let correctCount = 0;
  for (const q of questions) {
    const chosen = marked[q.id];
    const correctId = evaluated[String(q.id)]?.correct_answer_id ?? null;
    if (chosen != null && correctId != null && String(chosen) === String(correctId)) {
      correctCount++;
    }
  }

  const correct = serverCorrect ?? correctCount;

  // Preserve the existing analytics duration independently of the result card.
  const analyticsDurationSec = startedAtRef.current != null
    ? Math.floor((Date.now() - startedAtRef.current) / 1000)
    : 0;

  // I dettagli per-question possono mancare volutamente nel Mock FREE:
  // in quel caso nessuna risposta corretta viene ricostruita sul client.
  const attempts = questions.map((q) => {
    const chosen = marked[q.id] ?? null;
    const correctId = evaluated[String(q.id)]?.correct_answer_id ?? null;

    return {
      questionId: Number(q.id),
      chosenAnswerId: chosen != null ? Number(chosen) : null,
      isCorrect:
        chosen != null &&
        correctId != null &&
        String(chosen) === String(correctId),
    };
  });

  const serverScorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
  // Sempre nuovo a ogni completamento riuscito: un id rimasto da un quiz precedente
  // farebbe passare un risultato diverso per un duplicato lato server.
  resultAttemptIdRef.current = createAttemptId();
  const summary: QuizSummary & { mode: Mode; attempts: typeof attempts } = {
    total,
    correct,
    scorePct: serverScorePct,
    marked,
    durationSec: elapsedSec,
    mode: effectiveMode,
    attempts,
    attemptId: resultAttemptIdRef.current,
  };

  setLastSummary(summary);

  // ✅ Analytics — completamento quiz / assessment.
  if (!completedTrackedRef.current) {
    completedTrackedRef.current = true;

    if (effectiveMode === "assessment") {
      const funnelContext = {
        cert_slug: context?.certificationSlug ?? null,
        topic_slug: context?.topicSlug ?? null,
        lang,
        score: serverScorePct,
      };
      trackFunnelEvent({ event: "assessment_completed", ...funnelContext });
      trackFunnelEvent({ event: "quiz_result_viewed", ...funnelContext });
    }

    trackQuizEvent(
      effectiveMode === 'assessment'
        ? 'assessment_completed'
        : 'quiz_completed',
      {
        lang,
        mode: effectiveMode,
        storage_scope: storageScope,
        certification: context?.certificationName ?? null,
        topic: context?.topicTitle ?? null,
        kind: context?.kind ?? null,
        total_questions: total,
        correct,
        score_pct: serverScorePct,
        duration_sec: analyticsDurationSec,
      }
    );
    trackQuizEvent("quiz_result_viewed", {
      language: lang,
      quiz_mode: effectiveMode,
      certification_slug: context?.certificationSlug ?? null,
      source_page: "quiz_result",
      score_pct: serverScorePct,
    });
  }

  // Registrazione in cronologia: parte subito (la parte sincrona dell'onFinish
  // scrive la voce write-ahead in localStorage PRIMA di clearProgress) ma non
  // blocca la chiusura del progresso. Un fallimento NON e' ignorato: lo stato
  // vive nello store dell'outbox e SaveResultBanner lo mostra con il retry.
  const savePromise = (async () => {
    try {
      if (!versionedTrainingRef.current) await onFinish?.(summary);
    } catch (err) {
      console.error('Registrazione del risultato in cronologia non riuscita:', err);
    }
  })();

  clearProgress(scopedKey);

  // Chiusura lato server del progresso (tombstone legato al seed): senza, la riga
  // quiz_progress restava e il quiz concluso risorgeva alla riapertura. Se la
  // chiamata non riesce si lascia un marker locale e si ritenta al prossimo caricamento.
  const closeTopicId = context?.topicId;
  if (!isVersioned && isLoggedIn && effectiveMode !== 'assessment' && closeTopicId && seedRef.current != null) {
    const closing = {
      seed: seedRef.current,
      rev: revRef.current,
      qidsHash: hashIds(questions.map((q) => q.id)),
    };
    const closed = await closeServerProgress(apiFetch, { topicId: closeTopicId, lang, mode: effectiveMode, ...closing });
    if (closed) clearPendingClose(scopedKey);
    else savePendingClose(scopedKey, closing);
  }

  await savePromise;
}

const submitAssessmentReport = async () => {
  if (!lastSummary || reportSubmitted) return;

  const email = reportEmail.trim().toLowerCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setReportMessage(
      lang === "it"
        ? "Inserisci un'email valida."
        : lang === "fr"
        ? "Entre une adresse email valide."
        : lang === "es"
        ? "Introduce un email válido."
        : "Enter a valid email."
    );
    return;
  }

  if (!reportConsent) {
    setReportMessage(
      lang === "it"
        ? "Devi accettare per ricevere il report via email."
        : lang === "fr"
        ? "Tu dois accepter pour recevoir le rapport par email."
        : lang === "es"
        ? "Debes aceptar para recibir el informe por email."
        : "You need to accept to receive the report by email."
    );
    return;
  }

  setReportSending(true);
  setReportMessage(null);

  try {
    const res = await fetch("/api/backend/assessment-report", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
  email,
  lang,
  source: "assessment_result",
  gdprConsent: reportConsent,

  certification: context?.certificationSlug ?? null,
  topic: context?.topicSlug ?? null,

  kind: context?.kind ?? null,
  scorePct: lastSummary.scorePct,
  correct: lastSummary.correct,
  total: lastSummary.total,
}),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.ok) {
      throw new Error(data?.message || "Report failed");
    }

    setReportSubmitted(true);

   trackQuizEvent("assessment_email_submitted", {
  lang,
  source_page: "assessment_result",
  certification: context?.certificationSlug ?? null,
  topic: context?.topicSlug ?? null,
  score_pct: lastSummary.scorePct,
});
    setReportMessage(
      lang === "it"
        ? "Perfetto. Ti invieremo il report e i prossimi quiz consigliati."
        : lang === "fr"
        ? "Parfait. Nous t’enverrons le rapport et les prochains quiz conseillés."
        : lang === "es"
        ? "Perfecto. Te enviaremos el informe y los próximos cuestionarios recomendados."
        : "Perfect. We’ll send your report and recommended next quizzes."
    );
  } catch (e) {
    console.error("assessment report submit failed", e);
    setReportMessage(
      lang === "it"
        ? "Errore durante l'invio. Riprova tra poco."
        : lang === "fr"
        ? "Erreur pendant l’envoi. Réessaie dans un instant."
        : lang === "es"
        ? "Error durante el envío. Inténtalo de nuevo en un momento."
        : "Send failed. Please try again in a moment."
    );
  } finally {
    setReportSending(false);
  }
};

  const restart = async () => {
  if (finishingRef.current || versionedRestartingRef.current) return;
  invalidateAnswerSession();
  setActionsOpen(false);
  setCheckState({});
  revealAnswerErrorRef.current = false;
  scrollToQuestionRef.current = true;
  if (versionedTrainingRef.current) {
    versionedRestartingRef.current = true;
    try { await versionedTrainingRef.current.restart(); }
    catch (e) { console.error('Versioned restart failed', e); }
    // Reload authoritative state on either outcome; do not accept new answers in between.
    setVersionedReload(n => n + 1);
    return;
  }
  // An explicit restart abandons this legacy topic attempt. Reuse the existing
  // server tombstone protocol so a late PUT cannot restore its old answers.
  // Leave the durable marker until the server confirms the same seed is closed.
  if (!completedRef.current && isLoggedIn && effectiveMode === 'training' && context?.topicId && seedRef.current != null && (answeredCount > 0 || idx > 0 || reviewLater.size > 0)) {
    const closing = { seed: seedRef.current, rev: revRef.current, qidsHash: hashIds(questions.map(q => q.id)) };
    savePendingClose(scopedKey, closing);
    void closeServerProgress(apiFetch, { topicId: context.topicId, lang, mode: effectiveMode, ...closing }).then(ok => {
      const pending = readPendingClose(scopedKey);
      if (ok && pending?.seed === closing.seed && pending.rev === closing.rev) clearPendingClose(scopedKey);
    });
  }
  completedRef.current = false;
  resultAttemptIdRef.current = null;
  setFinishError(null);
  clearProgress(scopedKey);
  if (effectiveMode === 'exam') {
    clearExamAttempt(scopedKey);
    attemptRef.current = null;
    attemptClockRef.current = null;
    setAttemptClosed(false);
    setLoadGeneration(n => n + 1); // Fresh authorization/pool after explicit intent.
    return;
  }
  pendingExamStartRef.current = null;
  restoredAnsweredRef.current = new Set();
  recheckAttemptedRef.current = new Set();

  assessmentStartedTrackedRef.current = false;
  completedTrackedRef.current = false;
  setReportSubmitted(false);
  setReportMessage(null);

  // Assessment: ogni prova e' una serie nuova firmata dal server (una sola correzione per serie).
  if (effectiveMode === 'assessment') {
    poolTokenRef.current = null;
    setLoadGeneration(n => n + 1);
    return;
  }

  if (pinTopicPool && finished && effectiveMode === 'training') {
    // Quiz concluso: la sessione e' chiusa (tombstone). Ricominciare = NUOVA sessione, quindi nuovo pool dall'intero pool eleggibile.
    poolTokenRef.current = null;
    setLoadGeneration(n => n + 1);
    return;
  }

  setIdx(0);
  setMarked({});
  setResults({});  // i risultati server seguono le risposte
  setReviewLater(new Set());
  setFinished(false);
  setLastSummary(null);
  startedAtRef.current = null;
  practiceStartedAtRef.current = effectiveMode === 'training' ? Date.now() : null;
  setReviewMode(false);
  setBlockPaused(false);
  setBlockReview(null);

  const newSeed = makeSeed();
  seedRef.current = newSeed;
  const active = buildActiveQuestions(pool, effectiveMode, newSeed);
  setQuestions(active);

  const total =
    effectiveDuration === null ? null : effectiveDuration ?? active.length * 60;

  setRemaining(total);
};

  // Hard paywall post-gate: unica definizione JSX, riusata sia qui (STATO
  // BASE, quando il batch Training è stato rifiutato server-side e
  // `questions` è vuoto) sia da GATE 2bis più sotto (quando un batch era
  // già stato consegnato prima del lock e si blocca solo la domanda
  // successiva). Non creare una seconda versione: stesso componente,
  // stessa copy, stesso tracking in entrambi i casi.
  const renderPostGateHardPaywall = () => (
    <div className={`min-h-[100dvh] bg-gradient-to-b ${categoryColor} text-white`}>
      <div className="mobile-safe-top max-w-2xl mx-auto px-4 pt-20 pb-28">
        <HardQuizPaywallShownTracker
          lang={lang}
          mode={effectiveMode}
          certificationSlug={context?.certificationSlug ?? null}
          topicSlug={context?.topicSlug ?? null}
          userId={Number(user?.id)}
          postGateQuestionsUsed={postGateUsed}
          postGateQuestionLimit={postGateLimit}
        />
        <div className="bg-white/10 rounded-2xl p-6 text-center text-white">
          <div className="text-3xl mb-2">🔒</div>
          <h2 className="text-lg font-bold mb-2">
            {lang === 'it'
              ? 'Hai raggiunto il limite delle domande gratuite'
              : lang === 'fr'
              ? 'Vous avez atteint la limite de questions gratuites'
              : lang === 'es'
              ? 'Has alcanzado el límite de preguntas gratuitas'
              : "You've reached the free questions limit"}
          </h2>
          <p className="text-sm text-white/80 mb-4">
            {lang === 'it'
              ? 'Hai utilizzato le domande gratuite disponibili dopo il limite delle spiegazioni. Passa a Premium per continuare senza limiti.'
              : lang === 'fr'
              ? "Vous avez utilisé les questions gratuites disponibles après la limite d'explications. Passez à Premium pour continuer sans limite."
              : lang === 'es'
              ? 'Has usado las preguntas gratuitas disponibles tras el límite de explicaciones. Pasa a Premium para continuar sin límites.'
              : "You've used up the free questions available after the explanation limit. Go Premium to keep going without limits."}
          </p>
          <Link
            href={`${pricingPath(lang)}?source=post_gate_quiz_limit&cta=post_gate_quiz_limit${context?.certificationSlug ? `&certification_slug=${encodeURIComponent(context.certificationSlug)}` : ""}`}
            onClick={() => {
              const cohort = user?.id != null ? readPostGateCohort(user.id) : null;
              trackQuizEvent('premium_cta_clicked', {
                lang,
                mode: effectiveMode,
                source_page: 'post_gate_quiz_limit',
                post_gate_questions_used: postGateUsed,
              });
              trackFunnelEvent({
                event: "premium_clicked_post_gate_quiz_limit",
                cert_slug: context?.certificationSlug ?? null,
                topic_slug: context?.topicSlug ?? null,
                lang,
                paywall_type: "post_explanation_quiz_limit",
                gate_instance_id: cohort?.gateInstanceId ?? null,
                metadata: premiumClickMetadata("post_gate_quiz_limit"),
              });
            }}
            className="inline-block rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600"
          >
            {lang === 'it'
              ? 'Passa a Premium'
              : lang === 'fr'
              ? 'Passer à Premium'
              : lang === 'es'
              ? 'Pasar a Premium'
              : 'Go Premium'}
          </Link>
          {!previewCheckAnswer && !disableTelemetry && isLoggedIn && showPremiumUpsell && (
            <ChristmasGateOffer lang={lang} slug={context?.certificationSlug} source="post_gate_quiz_limit" />
          )}
        </div>
      </div>
    </div>
  );

  /* --------------------------- STATO BASE ----------------------------- */
  if (loading) return <div className="min-h-screen grid place-items-center">⏳</div>;
  if(versionedConflict)return <div className="min-h-screen grid place-items-center"><div role="alert" className="max-w-lg p-6 space-y-4"><p>{({en:'This session changed on another device. Your unsent progress is retained locally. Continue with the saved session and keep a local backup of the unsent copy.',it:'La sessione è cambiata su un altro dispositivo. I progressi non inviati sono conservati localmente. Continua con la sessione salvata mantenendo una copia locale dei progressi non inviati.',fr:'La session a changé sur un autre appareil. Votre progression non envoyée est conservée localement. Continuez avec la session enregistrée en gardant une copie locale.',es:'La sesión cambió en otro dispositivo. El progreso no enviado se conserva localmente. Continúa con la sesión guardada manteniendo una copia local.'})[lang]}</p><button type="button" className="rounded bg-emerald-600 p-3" onClick={async()=>{try{await versionedTrainingRef.current?.useServerProgress();setVersionedReload(n=>n+1);}catch(e){setErr(e instanceof Error?e.message:'Retry failed');}}}>{({en:'Use saved session',it:'Usa la sessione salvata',fr:'Utiliser la session enregistrée',es:'Usar la sesión guardada'})[lang]}</button>{err&&<p>{err}</p>}</div></div>;
  if (err) {
    const waitSec = retryAt != null ? Math.max(0, Math.ceil((retryAt - retryNow) / 1000)) : 0;
    return <div className="min-h-screen grid place-items-center p-6">
    <div className="space-y-4 text-center"><p role="alert" data-testid="load-error" className="text-red-600">{err}</p>
      <button disabled={waitSec > 0} data-testid="load-retry" className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-60" onClick={() => { setRetryAt(null); setLoadGeneration(n => n + 1); }}>
        {(lang === 'it' ? 'Riprova' : lang === 'fr' ? 'Réessayer' : lang === 'es' ? 'Reintentar' : 'Retry') + (waitSec > 0 ? ` (${waitSec})` : '')}
      </button>
    </div>
  </div>;
  }
  if (attemptClosed && effectiveMode === 'exam') {
    return <div data-testid="exam-attempt-closed" className="min-h-screen grid place-items-center p-6">
      <div className="space-y-4 text-center">
        <h1 className="text-xl font-bold">{lang === 'it' ? 'Tentativo d’esame concluso o non ripristinabile' : lang === 'fr' ? 'Tentative terminée ou non récupérable' : lang === 'es' ? 'Intento finalizado o no recuperable' : 'Exam attempt ended or cannot be resumed'}</h1>
        <p>{lang === 'it' ? 'Per iniziare un nuovo tentativo, premi Ricomincia.' : lang === 'fr' ? 'Démarrez une nouvelle tentative pour continuer.' : lang === 'es' ? 'Inicia un nuevo intento para continuar.' : 'Start a new attempt to continue.'}</p>
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-white" onClick={restart}>{label('restart', lang)}</button>
      </div>
    </div>;
  }
  if (!questions.length) {
    // Il batch Training può essere vuoto perché il backend l'ha rifiutato
    // (Fase A, enforcement server-side su /questions* con mode=training)
    // invece che per un reale vuoto di contenuti: in quel caso mostra lo
    // stesso hard paywall, non "No questions."
    if (isPostGateHardLocked({
      isPremiumUser,
      isLoggedIn,
      mode: effectiveMode,
      hardLocked: postGateHardLocked,
    })) {
      return renderPostGateHardPaywall();
    }
    return <div className="min-h-screen grid place-items-center">No questions.</div>;
  }

  const gradient = `bg-gradient-to-b ${categoryColor} text-white`;

  /* ---------------------- CHECKPOINT BLOCCO TRAINING ---------------------- */
  if (pendingBlockGrades.length > 0) {
    return (
      <div className="min-h-screen grid place-content-center gap-4" role="status">
        {blockGradeError ? (
          <>
            <p>{label('gradeError', lang)}</p>
            <button type="button" onClick={() => setBlockGradeRetry((n) => n + 1)}>
              {label('gradeRetry', lang)}
            </button>
          </>
        ) : <p>{label('gradeLoading', lang)}</p>}
      </div>
    );
  }

  if (blockPaused && effectiveMode === 'training' && blockSize && blockResult) {
    return (
      <BlockResultsScreen
        lang={lang}
        correct={blockResult.correct}
        total={blockResult.total}
        percentage={blockResult.percentage}
        topicTitle={context?.topicTitle}
        blockNumber={blockResult.blockNumber}
        nextBlockSize={getNextBlockQuestionCount({
          blockSize,
          nextQuestionIndex: idx,
          questionCount: questions.length,
        })}
        categoryColor={categoryColor}
        onReviewErrors={blockWrongPositions.length > 0 ? () => {
          blockReviewOpeningCounterRef.current += 1;
          setBlockReview({
            positions: blockWrongPositions,
            cursor: 0,
            openingId: blockReviewOpeningCounterRef.current,
          });
          setBlockPaused(false);
        } : undefined}
        onContinue={() => setBlockPaused(false)}
      />
    );
  }

  /* ------------------------- SCHERMATA FINALE ------------------------- */
  if (finished) {
    const total = lastSummary?.total ?? questions.length;
    const correct = lastSummary?.correct ?? 0;
    const scorePct = lastSummary?.scorePct ?? 0;
    const wrong = total - correct;
    const duration =
      lastSummary?.durationSec != null ? fmt(lastSummary.durationSec) : null;

    const backUrl = backToHref || withLang(lang, '/quiz-home');
    const markedMap = lastSummary?.marked ?? marked;

    const isAssessmentResult = effectiveMode === 'assessment';
    const assessmentStudyHref = withConversionContext(context?.backHref || backUrl, {
      source: 'assessment_result',
      certificationSlug: context?.certificationSlug,
      topicSlug: context?.topicSlug,
      score: scorePct,
    });
    const assessmentRegisterHref = withConversionContext(withLang(lang, '/register'), {
      source: 'assessment_result',
      certificationSlug: context?.certificationSlug,
      topicSlug: context?.topicSlug,
      score: scorePct,
      redirect: assessmentStudyHref,
    });

const assessmentCopy =
  scorePct < 50
    ? {
        badge: '⚠️',
        title: {
          it: 'Non sei ancora pronto per l’esame',
          en: 'You are not ready for the exam yet',
          fr: "Tu n'es pas encore prêt pour l'examen",
          es: 'Todavía no estás listo para el examen',
        },
        subtitle: {
          it: 'Hai ancora lacune importanti. Se facessi l’esame oggi, rischieresti seriamente di non superarlo.',
          en: 'You still have important gaps. If you took the exam today, you would seriously risk failing it.',
          fr: "Tu as encore des lacunes importantes. Si tu passais l'examen aujourd'hui, tu risquerais sérieusement de ne pas le réussir.",
          es: 'Todavía tienes lagunas importantes. Si hicieras el examen hoy, correrías un riesgo real de no aprobarlo.',
        },
        cta: {
          it: 'Inizia la preparazione seriamente',
          en: 'Start preparing seriously',
          fr: 'Commencer une vraie préparation',
          es: 'Empieza a prepararte en serio',
        },
      }
    : scorePct < 75
    ? {
        badge: '📘',
        title: {
          it: 'Sei sulla strada giusta',
          en: 'You are on the right track',
          fr: 'Tu es sur la bonne voie',
          es: 'Vas por el buen camino',
        },
        subtitle: {
          it: 'Hai buone basi, ma ci sono ancora errori che potrebbero costarti caro in un esame reale.',
          en: 'You have a decent base, but there are still mistakes that could cost you in a real exam.',
          fr: "Tu as de bonnes bases, mais il reste des erreurs qui pourraient te coûter cher lors d'un vrai examen.",
          es: 'Tienes una buena base, pero aún hay errores que podrían costarte caro en un examen real.',
        },
        cta: {
          it: 'Colma le lacune',
          en: 'Close your gaps',
          fr: 'Combler tes lacunes',
          es: 'Corrige tus puntos débiles',
        },
      }
    : {
        badge: '🔥',
        title: {
          it: 'Sei vicino a passare l’esame',
          en: 'You are close to passing the exam',
          fr: "Tu es proche de réussir l'examen",
          es: 'Estás cerca de aprobar el examen',
        },
        subtitle: {
          it: 'Il livello è buono. Ora devi consolidare gli errori e allenarti con simulazioni più realistiche.',
          en: 'Your level is good. Now you need to fix your weak spots and train with more realistic simulations.',
          fr: 'Ton niveau est bon. Il faut maintenant consolider tes erreurs et t’entraîner avec des simulations plus réalistes.',
          es: 'Tu nivel es bueno. Ahora debes consolidar tus errores y practicar con simulaciones más realistas.',
        },
        cta: {
          it: 'Preparati a passarlo davvero',
          en: 'Get ready to actually pass it',
          fr: 'Te préparer à vraiment le réussir',
          es: 'Prepárate para aprobarlo de verdad',
        },
      };

    const wrongDetails = questions
      .map((q, index) => {
        const chosenId = markedMap?.[q.id];
        const correctId = resultOf(q.id)?.correct_answer_id ?? null;
        const rightAns = correctId != null ? q.answers.find((a) => String(a.id) === String(correctId)) : undefined;
        const chosenAns = q.answers.find((a) => String(a.id) === String(chosenId));

        if (!rightAns || chosenId == null || String(chosenId) === String(rightAns.id)) return null;

        return {
          key: `${q.id}-${index}`,
          question: q.question ?? '',
          correct: rightAns.text ?? '',
          chosen: chosenAns?.text ?? '',
        };
      })
      .filter(Boolean) as {
      key: string;
      question: string;
      correct: string;
      chosen: string;
    }[];

    return (
      <div className={`min-h-screen ${gradient}`}>
        <div className="mobile-safe-top max-w-3xl mx-auto px-4 pt-20 pb-28">
          <div className="bg-white text-gray-900 rounded-2xl shadow-xl p-6 space-y-4">
            {!isAssessmentResult && lastSummary?.attemptId && (
              <SaveResultBanner lang={lang} userId={user?.id} attemptId={lastSummary.attemptId} />
            )}
            {isAssessmentResult ? (
  <div className="space-y-3">
    <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">
      {label('assessment', lang)}
    </div>

    <div className="flex items-end gap-3">
      <div className="text-6xl font-black tracking-tight text-gray-950">
        {scorePct}%
      </div>
      <div className="pb-2 text-sm text-gray-500">
        {correct}/{total} {label('correctLabel', lang).toLowerCase()}
      </div>
    </div>

    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <h1 className="text-2xl font-bold text-amber-950">
        {assessmentCopy.badge} {assessmentCopy.title[lang]}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-amber-900">
        {assessmentCopy.subtitle[lang]}
      </p>
    </div>
  </div>
) : (
  <>
    <h1 className="text-2xl font-semibold mb-2">
      {label(effectiveMode === 'training' ? 'trainingSummaryTitle' : 'summaryTitle', lang)}
    </h1>
    <p className="text-sm text-gray-600">
      {label('score', lang)} {scorePct}% · {total} {label('questionsLabel', lang)}
    </p>
  </>
)}

            <div className={`grid ${duration == null ? "grid-cols-2" : "grid-cols-3"} gap-3 text-center text-sm`}>
              <div className="bg-emerald-50 rounded-xl p-3">
                <div className="text-xs uppercase text-emerald-700">
                  {label('correctLabel', lang)}
                </div>


                <div className="text-xl font-semibold text-emerald-900">
                  {correct}
                </div>
              </div>
              <div className="bg-red-50 rounded-xl p-3">
                <div className="text-xs uppercase text-red-700">
                  {label('wrongLabel', lang)}
                </div>
                <div className="text-xl font-semibold text-red-900">
                  {wrong}
                </div>
              </div>
              {duration != null && <div className="bg-slate-50 rounded-xl p-3">
                <div className="text-xs uppercase text-slate-700">
                  {label('durationLabel', lang)}
                </div>
                <div className="text-xl font-semibold text-slate-900">
                  {duration}
                </div>
              </div>}
            </div>

            {isAssessmentResult && (
  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
    <h2 className="text-lg font-bold text-emerald-950">
      {lang === "it"
        ? "📩 Ricevi il report del tuo risultato"
        : lang === "fr"
        ? "📩 Reçois le rapport de ton résultat"
        : lang === "es"
        ? "📩 Recibe el informe de tu resultado"
        : "📩 Get your result report"}
    </h2>

    <p className="mt-2 text-sm leading-relaxed text-emerald-900">
      {lang === "it"
        ? "Ti invieremo il riepilogo del test, i prossimi quiz consigliati e consigli pratici per migliorare."
        : lang === "fr"
        ? "Nous t’enverrons le résumé du test, les prochains quiz conseillés et des conseils pratiques pour progresser."
        : lang === "es"
        ? "Te enviaremos el resumen del test, los próximos cuestionarios recomendados y consejos prácticos para mejorar."
        : "We’ll send your test summary, recommended next quizzes, and practical tips to improve."}
    </p>

    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
      <input
        type="email"
        value={reportEmail}
        onChange={(e) => setReportEmail(e.target.value)}
        placeholder={
          lang === "it"
            ? "La tua email"
            : lang === "fr"
            ? "Ton email"
            : lang === "es"
            ? "Tu email"
            : "Your email"
        }
        className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-emerald-500"
      />

      <button
        type="button"
        disabled={reportSending || reportSubmitted || !reportConsent}
        onClick={submitAssessmentReport}
        className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {reportSending
          ? lang === "it"
            ? "Invio..."
            : lang === "fr"
            ? "Envoi..."
            : lang === "es"
            ? "Enviando..."
            : "Sending..."
          : lang === "it"
          ? "Invia report"
          : lang === "fr"
          ? "Envoyer le rapport"
          : lang === "es"
          ? "Enviar informe"
          : "Send report"}
      </button>
    </div>

    <label className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-emerald-900">
      <input
        type="checkbox"
        checked={reportConsent}
        onChange={(e) => setReportConsent(e.target.checked)}
        disabled={reportSubmitted}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
      />
      <span>
        {lang === "it"
          ? "Accetto di ricevere il report via email."
          : lang === "fr"
          ? "J'accepte de recevoir le rapport par email."
          : lang === "es"
          ? "Acepto recibir el informe por email."
          : "I agree to receive the report by email."}
      </span>
    </label>

    {reportMessage && (
      <p className="mt-2 text-xs font-medium text-emerald-900">
        {reportMessage}
      </p>
    )}

    <p className="mt-2 text-[11px] text-emerald-900/70">
      {lang === "it"
        ? "Niente spam. Puoi disiscriverti quando vuoi."
        : lang === "fr"
        ? "Pas de spam. Tu peux te désinscrire à tout moment."
        : lang === "es"
        ? "Sin spam. Puedes darte de baja cuando quieras."
        : "No spam. You can unsubscribe anytime."}
    </p>

    {!user && (
      <Link
        href={assessmentRegisterHref}
        className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-emerald-300 bg-white px-5 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
      >
        {lang === 'it'
          ? 'Salva il risultato e continua a studiare'
          : lang === 'fr'
          ? 'Enregistrer le résultat et continuer à étudier'
          : lang === 'es'
          ? 'Guardar el resultado y seguir estudiando'
          : 'Save your result and continue studying'}
      </Link>
    )}
  </div>
)}

           {!isAssessmentResult && !!wrongDetails.length && (
              <div className="mt-4 border-t pt-4">
                <h2 className="text-sm font-semibold text-gray-800 mb-2">
                  {label('wrongSummaryTitle', lang)} ({wrongDetails.length})
                </h2>
                <ul className="space-y-3 max-h-72 overflow-auto pr-1">
                  {wrongDetails.map((item, i) => (
                    <li key={item.key} className="bg-slate-50 rounded-xl p-3 text-sm">
                      <p className="font-medium mb-1">
                        {i + 1}. {item.question}
                      </p>
                      {item.chosen && (
                        <p className="text-red-700 text-xs mb-0.5">
                          {label('yourAnswer', lang)} {item.chosen}
                        </p>
                      )}
                      <p className="text-emerald-700 text-xs">
                        {label('correctAnswer', lang)} {item.correct}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {effectiveMode === 'exam' && mockReviewGate && !isPremiumUser && (
              <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
                <h2 className="text-lg font-bold text-gray-950">
                  🔒 {lang === 'it'
                    ? 'Mock Review: scopri dove hai sbagliato'
                    : lang === 'fr'
                    ? 'Mock Review : découvre où tu t\'es trompé'
                    : lang === 'es'
                    ? 'Mock Review: descubre dónde fallaste'
                    : 'Mock Review: see exactly where you went wrong'}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-700">
                  {context?.mockLabels?.reviewNote ?? (lang === 'it'
                    ? 'Rivedi ogni domanda della simulazione con la tua risposta e quella corretta. Incluso nel pass Complete della certificazione e in Premium.'
                    : lang === 'fr'
                    ? 'Revois chaque question de la simulation avec ta réponse et la bonne réponse. Inclus dans le pass Complete de la certification et dans Premium.'
                    : lang === 'es'
                    ? 'Revisa cada pregunta de la simulación con tu respuesta y la correcta. Incluido en el pase Complete de la certificación y en Premium.'
                    : 'Review every simulation question with your answer and the correct one. Included in the certification Complete pass and in Premium.')}
                </p>
                {context?.certificationSlug && <MockCompleteLink lang={lang} certificationSlug={context.certificationSlug} />}
                <a
                  href={(() => {
                    const q = new URLSearchParams({ source: 'mock_review', cta: 'mock_review' });
                    if (context?.certificationSlug) q.set('certification_slug', context.certificationSlug);
                    return `${pricingPath(lang)}?${q.toString()}`;
                  })()}
                  onClick={() => {
                    trackFunnelEvent({
                      event: 'mock_review_cta_clicked',
                      cert_slug: context?.certificationSlug ?? null,
                      lang,
                      score: scorePct,
                      paywall_type: 'mock_review',
                      metadata: { certification_id: context?.certificationId ?? null, source_page: 'mock_exam_result' },
                    });
                    trackAnalyticsEvent('mock_review_cta_clicked', {
                      language: lang,
                      certification_slug: context?.certificationSlug ?? null,
                      source_page: 'mock_exam_result',
                      score_pct: scorePct,
                    });
                  }}
                  className="mt-4 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
                >
                  {lang === 'it'
                    ? 'Sblocca la Mock Review'
                    : lang === 'fr'
                    ? 'Débloquer la Mock Review'
                    : lang === 'es'
                    ? 'Desbloquear la Mock Review'
                    : 'Unlock Mock Review'}
                </a>
              </div>
            )}

            {isAssessmentResult && !explanationsUnlimited && (
  <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <h2 className="text-lg font-bold text-gray-950">
      🔒 {lang === 'it'
        ? 'Review completa disponibile con Premium'
        : lang === 'fr'
        ? 'Correction complète disponible avec Premium'
        : lang === 'es'
        ? 'Revisión completa disponible con Premium'
        : 'Full review available with Premium'}
    </h2>

    <p className="mt-2 text-sm leading-relaxed text-gray-600">
      {lang === 'it'
        ? 'Sblocca spiegazioni dettagliate, ripasso errori e simulazioni realistiche per capire dove stai sbagliando davvero.'
        : lang === 'fr'
        ? 'Débloque les explications détaillées, la révision des erreurs et les simulations réalistes pour comprendre tes vrais points faibles.'
        : lang === 'es'
        ? 'Desbloquea explicaciones detalladas, repaso de errores y simulaciones realistas para entender tus puntos débiles reales.'
        : 'Unlock detailed explanations, mistake review, and realistic simulations to understand your real weak spots.'}
    </p>

   {!isPremiumUser && (
  <button
    type="button"
    disabled={premiumClicked}
    className="mt-4 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
    onClick={() => {
  if (premiumClickedRef.current) return;
  premiumClickedRef.current = true;
  setPremiumClicked(true);

  // ✅ GA / analytics frontend
  trackQuizEvent('premium_cta_clicked', {
    lang,
    mode: effectiveMode,
    source_page: 'assessment_result',
    storage_scope: storageScope,
    certification: context?.certificationName ?? null,
    topic: context?.topicTitle ?? null,
    score_pct: scorePct,
  });

  // ✅ Funnel tracking backend → DB/admin
  trackFunnelEvent({
    event: "premium_clicked",
    cert_slug: context?.certificationSlug ?? null,
    topic_slug: context?.topicSlug ?? null,
    lang,
    score: scorePct,
    metadata: premiumClickMetadata("quiz_result_unlock"),
  });

  const pricing = new URL(pricingPath(lang), window.location.origin);
  pricing.searchParams.set("source", "quiz_result");
  pricing.searchParams.set("cta", "quiz_result_unlock");
  if (context?.certificationSlug) pricing.searchParams.set("certification_slug", context.certificationSlug);
  router.push(`${pricing.pathname}${pricing.search}`);
}}
  >
    {lang === "it"
      ? `Sblocca il tuo piano ${context?.certificationName ?? "di preparazione"}`
      : lang === "fr"
      ? `Débloquez votre plan ${context?.certificationName ?? "de préparation"}`
      : lang === "es"
      ? `Desbloquea tu plan ${context?.certificationName ?? "de preparación"}`
      : `Unlock your ${context?.certificationName ?? "study"} plan`}
  </button>
)}
 </div>
)}

           {/* ✅ Upsell consentito SOLO a fine quiz (non invasivo) */}
{!isAssessmentResult && showPremiumUpsell && (
  <div className="pt-2">
    <PremiumTeaserBox
      lang={lang}
      certificationSlug={context?.certificationSlug}
      topicSlug={context?.topicSlug}
      score={scorePct}
    />
  </div>
)}

<div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 p-5">
  <h2 className="text-lg font-bold text-blue-950">
    {lang === "it"
      ? "Continua ad allenarti"
      : lang === "fr"
      ? "Continuez à vous entraîner"
      : lang === "es"
      ? "Sigue practicando"
      : "Keep practicing"}
  </h2>

  <p className="mt-2 text-sm leading-relaxed text-blue-900">
    {lang === "it"
      ? "Hai completato questo quiz. Ora puoi tornare alla certificazione, riprovare il quiz o continuare la preparazione con altri argomenti."
      : lang === "fr"
      ? "Vous avez terminé ce quiz. Vous pouvez maintenant revenir à la certification, refaire le quiz ou continuer votre préparation avec d’autres sujets."
      : lang === "es"
      ? "Has completado este quiz. Ahora puedes volver a la certificación, repetir el quiz o continuar la preparación con otros temas."
      : "You completed this quiz. You can now go back to the certification, retry the quiz, or continue preparing with other topics."}
  </p>

  <div className="mt-4 flex flex-wrap gap-2">
    {context?.backHref && (
      <Link
        href={context.backHref}
        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
      >
        {lang === "it"
  ? "Prova altri topic"
  : lang === "fr"
  ? "Essayer d’autres sujets"
  : lang === "es"
  ? "Probar otros temas"
  : "Try other topics"}
      </Link>
    )}

    <button
      type="button"
      onClick={restart}
      className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100"
    >
      {lang === "it"
        ? "Riprova il quiz"
        : lang === "fr"
        ? "Refaire le quiz"
        : lang === "es"
        ? "Repetir el quiz"
        : "Retry quiz"}
    </button>

    {showPremiumUpsell && (
      <button
        type="button"
        onClick={() => router.push(withCtaParam(pricingPath(lang), "quiz_result_upsell"))}
        className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
      >
        {lang === "it"
          ? "Sblocca spiegazioni Premium"
          : lang === "fr"
          ? "Débloquer les explications Premium"
          : lang === "es"
          ? "Desbloquear explicaciones Premium"
          : "Unlock Premium explanations"}
      </button>
    )}
  </div>
</div>

<div className="mt-4 flex flex-wrap gap-3 items-center justify-between">
  <div className="flex flex-wrap gap-2 text-sm">
    <button
      type="button"
      className="px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 cursor-pointer"
      onClick={() => router.push(backUrl)}
    >
      {label("backToQuizHome", lang)}
    </button>

    <button
      type="button"
      className="px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 cursor-pointer"
      onClick={() => router.push(withLang(lang, "/profile"))}
    >
      {label("seeProfile", lang)}
    </button>
  </div>
</div>
          </div>
        </div>
      </div>
    );
  }

  /* --------------------------- UI QUIZ NORMALE ------------------------ */
const displayedIndex = blockReview?.positions[blockReview.cursor] ?? idx;
const q = questions[displayedIndex];

const isExam = effectiveMode === 'exam';
const isAssessment = effectiveMode === 'assessment';
const isTestLike = isExam || isAssessment;



const submitFeedback = async () => {
  if (!onFeedback) return;
  if (!q?.id) return;

  setFbSending(true);
  setFbSent(false);

  try {
    await onFeedback({
      questionId: Number(q.id),
      type: fbType,
      description: fbText.trim() || undefined,
    });

    setFbSent(true);
    setFbOpen(false);
    setFbText("");
    setFbType("typo");
  } catch (e) {
    console.error("🟥 feedback FAILED", e);
    alert(lang === "it" ? "Errore invio feedback" : "Failed to send feedback");
  } finally {
    setFbSending(false);
  }
};

const chosen = marked[q.id];

// Conferma solo se c'e' qualcosa da perdere (risposte o domande segnate).
const requestRestart = () => {
  setActionsOpen(false);
  if (answeredCount === 0 && reviewLater.size === 0) {
    void restart();
    return;
  }
  // Browser senza <dialog> modale (iOS precedenti a 15.4): conferma nativa.
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) {
    if (window.confirm(`${CHECK_COPY.restartTitle[lang]}\n${CHECK_COPY.restartBody[lang]}`)) void restart();
    return;
  }
  setConfirmRestart(true);
};

const reviewTotal = reviewPositions.length;
const reviewIndex = reviewMode ? Math.max(0, reviewPositions.indexOf(idx)) + 1 : 0;
const blockReviewIndex = blockReview ? blockReview.cursor + 1 : 0;

const canGoNext =
  !!blockReview ||
  idx < questions.length - 1 ||
  (effectiveMode === 'training' && reviewPositions.length > 0);
   /* ============================================================
   GATING QUIZ

   1. REGISTRATION GATE (guest, dopo 5 domande)
      - utente non loggato che ha risposto >= 5 domande
      - mostra RegistrationGate con score parziale
      - NON scatta in modalità assessment

   2. PREMIUM GATE (free loggato, dopo 20 domande) — MAI IMPLEMENTATO.
      Descritto qui in passato ("PremiumQuestionLimitGate") ma il
      componente non esiste ed è irraggiungibile: nessun limite sul
      totale domande è mai scattato per un utente free loggato prima
      del gate 2bis sotto. Lasciato come nota storica, non rimuovere
      questo avviso senza aver verificato che nessuno lo cerchi ancora.

   2bis. HARD PAYWALL POST EXPLANATION-GATE (free loggato, solo training)
      - scatta quando isPostGateHardLocked(...) === true, cioè quando il
        server (users.free_post_gate_questions_used, vedi
        postGateQuestionService.js) segnala che l'utente ha già risposto
        a FREE_POST_GATE_QUESTION_LIMIT domande dopo aver esaurito le
        spiegazioni gratuite (punto 3 sotto)
      - blocca SOLO una domanda non ancora risposta (chosen == null):
        la domanda che ha fatto scattare il limite resta visibile con il
        suo feedback, si blocca solo l'avanzamento alla successiva
      - NON scatta in modalità assessment né exam (scope esplicito di
        questa prima iterazione, vedi commento sulla funzione pura)
      - Premium/admin/package: mai bloccati (stesso principio del
        gate 3)

   3. SPIEGAZIONI LOCKED (free loggato, in training)
      - premiumLocked arriva dal context (single source of truth)
      - se backend locka: q.explanation arriva null per i free
      - premium/admin: spiegazione completa
      - free: preview + CTA

   Regole generali:
   - NON ricalcolare isPremiumUser/premiumLocked dentro QuizEngine
   - usare SOLO context.isPremiumUser, context.premiumLocked, context.isAuthenticated
   - l'assessment bypassa tutti i gate (ha il suo flusso)

   Backend contract:
   - explanation === null quando lock attivo + utente free
   - explanation !== null per premium/admin

   Flags:
   - Railway: PREMIUM_ENABLED=1, PREMIUM_LOCK_EXPLANATIONS=1
   - Vercel:  NEXT_PUBLIC_PREMIUM_ENABLED=1,
              NEXT_PUBLIC_PREMIUM_LOCK_EXPLANATIONS=1
============================================================ */

// ------------------------------------------------------------------
// PREMIUM (frontend) — single source of truth
// - isLoggedIn: context.isAuthenticated || context.isPremiumUser
// - isPremiumUser: viene dal context
// - premiumLocked: viene dal context
// - q.explanation: se backend locka, può arrivare null per i free
// - REGISTER_LIMIT: gate registrazione dopo 5 domande (guest)
// - FREE_LIMIT: gate Premium dopo 20 domande (free loggato)
// ------------------------------------------------------------------

// Paywall Phase 2: la spiegazione mostrata e' SOLO quella che il server ha
// deciso di consegnare dopo la risposta (q.explanation non arriva piu' col
// payload della domanda).
const serverResult = resultOf(q.id);
const serverExplanation = serverResult?.explanation ?? null;
const explainText = serverExplanation ? stripExplainPrefix(serverExplanation) : '';

// ------------------------------------------------------------------
// GATE 0 — Sessione scaduta: non si prosegue da ospite senza rifare l'accesso
// ------------------------------------------------------------------
if (!isLoggedIn && sessionExpired && !isAssessment) {
  return (
    <div className={`min-h-[100dvh] ${gradient}`}>
      <div className="mobile-safe-top max-w-5xl mx-auto px-4 pt-20 pb-28">
        <SessionExpiredNotice lang={lang} />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// GATE 1 — Registrazione (guest, non assessment)
// ------------------------------------------------------------------
if (!isLoggedIn && registerLimitReached && !isAssessment) {
  const answeredValues = Object.values(marked).filter(v => v != null);
  const correctSoFar = questions.slice(0, 5).filter(q => isAnswerCorrect(q.id, marked[q.id])).length;

  return (
    <div className={`min-h-[100dvh] ${gradient}`}>
      <div className="mobile-safe-top max-w-5xl mx-auto px-4 pt-20 pb-28">
        <RegistrationGate
          lang={lang}
          certificationSlug={context?.certificationSlug}
          topicSlug={context?.topicSlug}
          correctCount={correctSoFar}
          totalAnswered={Math.min(answeredValues.length, 5)}
          backHref={backToHref || context?.backHref || withLang(lang, '/quiz-home')}
        />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// GATE 2bis — Hard paywall post explanation-gate (training, free loggato,
// non assessment/exam in questa prima iterazione). Blocca SOLO una domanda
// non ancora risposta (chosen == null): la domanda che ha fatto scattare
// il limite resta visibile con il suo feedback normale.
// ------------------------------------------------------------------
if (
  !blockReview &&
  chosen == null &&
  isPostGateHardLocked({
    isPremiumUser,
    isLoggedIn,
    mode: effectiveMode,
    hardLocked: postGateHardLocked,
  })
) {
  return renderPostGateHardPaywall();
}

return (
  <div className={`min-h-[100dvh] ${gradient} flex flex-col`}>
    {/* ===================== TOP (non scrolla) ===================== */}
    <div className="mobile-safe-top max-w-5xl mx-auto w-full px-3 sm:px-4 pt-3 sm:pt-6">

      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="text-sm opacity-90">
          {blockReview
            ? `${BLOCK_COPY.reviewErrors[lang]} ${blockReviewIndex}/${blockReview.positions.length}`
            : `${label('question', lang)} ${idx + 1}/${questions.length}`} ·{' '}
          {label('answered', lang)} {answeredCount}
          <span className="ml-2 inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-xs">
            {isAssessment ? label('assessment', lang) : isExam ? (context?.mockLabels?.modeBadge ?? tQuiz.modeExam) : tQuiz.modeTraining}
          </span>

          {hideModeSwitch && isExam && (
            <span className="ml-2 inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-xs">
              🧪{' '}
              {context?.mockLabels?.practiceBadge ??
                (lang === 'it'
                  ? 'Mock Exam'
                  : lang === 'fr'
                  ? 'Mock examen'
                  : lang === 'es'
                  ? 'Simulacro'
                  : 'Mock Exam')}
            </span>
          )}

          {reviewMode && reviewTotal > 0 && (
            <>
              {' '}
              ·{' '}
              <span className="inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-xs">
                ★ Review {reviewIndex}/{reviewTotal}
              </span>
            </>
          )}

          {isExam && (
            <>
              {' '}
              · {label('score', lang)} {scorePct}%
            </>
          )}
        </div>

        {!hideModeSwitch && (
          <div className="flex items-center gap-2">
            <button
              className={`px-3 py-1.5 rounded-full text-sm ${
                !isExam ? 'bg-emerald-500' : 'bg-white/10'
              }`}
              onClick={() => setModeSafe('training')}
            >
              {label('training', lang)}
            </button>

            <button
              className={`px-3 py-1.5 rounded-full text-sm ${
                isExam ? 'bg-emerald-500' : 'bg-white/10'
              }`}
              onClick={() => setModeSafe('exam')}
            >
              {label('exam', lang)}
            </button>
          </div>
        )}
      </div>


        {/* ✅ Sticky timer — exam mode (top area, stabile) */}
        {effectiveMode === 'exam' &&
          typeof remaining === 'number' &&
          typeof examDurationSec === 'number' && (
            <div ref={examTimerRef} className="mb-2">
              <div className="mx-auto w-fit rounded-full border border-slate-200 bg-white/90 px-2 py-1 text-xs sm:text-sm font-semibold shadow-sm backdrop-blur">

                <span className="opacity-80">⏱️</span>{' '}
                <span className="text-slate-600">{timerLabel}:</span>{' '}
                <span
                  className={[
                    'tabular-nums',
                    remaining <= examDurationSec * 0.2 ? 'text-amber-700' : 'text-slate-900',
                  ].join(' ')}
                >
                  {timeStrFromSec(remaining)}
                </span>
              </div>
            </div>
          )}

       {/* Exam / Free Test notice */}
{isTestLike && (
  <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
    <p className="text-sm font-semibold">
      ⚠️{' '}
      {!isAssessment && context?.mockLabels ? context.mockLabels.notice : (<>{lang === 'it'
        ? isAssessment
          ? 'Free test: niente soluzioni immediate'
          : 'Modalità esame: niente feedback immediato'
        : lang === 'fr'
        ? isAssessment
          ? 'Test gratuit : aucune solution immédiate'
          : "Mode examen : aucun retour immédiat"
        : lang === 'es'
        ? isAssessment
          ? 'Test gratuito: sin soluciones inmediatas'
          : 'Modo examen: sin feedback inmediato'
        : isAssessment
        ? 'Free test: no instant answers'
        : 'Exam mode: no instant feedback'}</>)}
    </p>

    <p className="mt-1 text-sm text-amber-900/90">
      {!isAssessment && context?.mockLabels ? context.mockLabels.noticeSub : (<>{lang === 'it'
        ? isAssessment
          ? 'Rispondi come in un vero esame. Vedrai il risultato alla fine.'
          : 'Concentrati su gestione del tempo e precisione. Potrai rivedere le risposte alla fine.'
        : lang === 'fr'
        ? isAssessment
          ? "Réponds comme à un vrai examen. Tu verras le résultat à la fin."
          : "Concentre-toi sur le temps et la précision. Tu pourras revoir tes réponses à la fin."
        : lang === 'es'
        ? isAssessment
          ? 'Responde como en un examen real. Verás el resultado al final.'
          : 'Concéntrate en el tiempo y la precisión. Podrás revisar tus respuestas al final.'
        : isAssessment
        ? 'Answer like a real exam. You will see your result at the end.'
        : 'Focus on time management and accuracy. You can review your answers at the end.'}</>)}
    </p>
  </div>
)}

        {context && (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-white/90">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{context.certificationName}</span>

              {context.topicTitle && (
                <>
                  <span className="opacity-70">›</span>
                  <span className="opacity-95">{context.topicTitle}</span>
                </>
              )}

              <span className="ml-1 inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-xs">
                {context.kind === 'topic' ? 'TOPIC' : context.kind === 'mixed' ? 'MIXED' : (context.mockLabels?.contextBadge ?? 'MOCK EXAM')}
              </span>

              {premiumLocked && (
                <span className="ml-1 inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-xs">
                  Premium
                </span>
              )}
            </div>

            {context.backHref && (
              <a
                href={context.backHref}
                className="ml-auto text-xs underline underline-offset-2 opacity-80 hover:opacity-100"
              >
                {context.backLabel ?? '← Back'}
              </a>
            )}
          </div>
        )}
      </div>

      {/* ===================== MIDDLE (solo qui scroll) ===================== */}
     <div
        className="max-w-5xl mx-auto w-full px-3 sm:px-4 flex-1 min-h-0 overflow-y-auto pb-[var(--quiz-bar-space,6rem)] sm:pb-16"
        style={barHeight ? ({ '--quiz-bar-space': `${barHeight + 24}px` } as React.CSSProperties) : undefined}
      >


        {/* domanda + exhibit realmente necessario per gli item pratici */}
        <div ref={questionCardRef} className="bg-white text-gray-900 rounded-2xl shadow-lg p-5 mb-4 min-h-32">
          {q.exhibit?.content && (
            <figure className="mb-5 overflow-hidden rounded-xl border border-slate-300 bg-slate-950 text-slate-100">
              <figcaption className="border-b border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-300">
                {q.exhibit.title || (lang === "it" ? "Exhibit" : "Exhibit")}
              </figcaption>
              <pre className="overflow-x-auto whitespace-pre p-4 font-mono text-xs leading-relaxed sm:text-sm" aria-label={q.exhibit.title || "Question exhibit"}>
                {q.exhibit.content}
              </pre>
            </figure>
          )}
          <p ref={trackQuestionMilestone} className="font-medium leading-relaxed text-[17px]">{q.question}</p>
        </div>

        {/* feedback (sempre disponibile se onFeedback è passato) */}
{onFeedback && (
  <div className="mb-3">
    <button
      type="button"
      className="text-xs underline underline-offset-2 opacity-80 hover:opacity-100"
      onClick={() => {
        setFbSent(false);
        setFbOpen((v) => !v);
      }}
    >
      {lang === "it"
        ? "Segnala un problema"
        : lang === "fr"
        ? "Signaler un problème"
        : lang === "es"
        ? "Reportar un problema"
        : "Report an issue"}
    </button>

    {fbOpen && (
      <div className="mt-2 rounded-xl border border-white/15 bg-black/20 backdrop-blur p-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="rounded-lg bg-white/10 px-2 py-1 text-xs"
            value={fbType}
            onChange={(e) => setFbType(e.target.value as any)}
          >
            <option value="typo">{lang === "it" ? "Refuso" : "Typo"}</option>
            <option value="wrong_answer">{lang === "it" ? "Risposta errata" : "Wrong answer"}</option>
            <option value="outdated">{lang === "it" ? "Non aggiornato" : "Outdated"}</option>
            <option value="other">{lang === "it" ? "Altro" : "Other"}</option>
          </select>

          <button
            type="button"
            className="ml-auto rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-white disabled:opacity-40"
            onClick={submitFeedback}
            disabled={fbSending}
          >
            {fbSending
              ? (lang === "it" ? "Invio..." : "Sending...")
              : (lang === "it" ? "Invia" : "Send")}
          </button>
        </div>

        <textarea
          className="mt-2 w-full rounded-lg bg-white/10 p-2 text-xs"
          rows={3}
          placeholder={
            lang === "it"
              ? "Descrivi il problema (opzionale)"
              : lang === "fr"
              ? "Décris le problème (optionnel)"
              : lang === "es"
              ? "Describe el problema (opcional)"
              : "Describe the issue (optional)"
          }
          value={fbText}
          onChange={(e) => setFbText(e.target.value)}
        />

        {fbSent && (
          <div className="mt-2 text-xs text-emerald-200">
            ✅ {lang === "it" ? "Inviato" : "Sent"}
          </div>
        )}
      </div>
    )}
  </div>
)}
        {/* risposte (altezza stabile + no scale) */}
        <div className="space-y-3">
          {q.answers.map((a) => {
            const isChosen = chosen === a.id;
            const isRight = isAnswerCorrect(q.id, a.id);
            // Il verdetto e' del server: finche' non e' arrivato (risposta
            // appena data, o domanda ripristinata dopo un reload) la scelta
            // resta neutra invece di apparire "sbagliata".
            const showFeedback = !isTestLike && chosen != null && !!serverResult;

            let btnClasses =
              'bg-white text-gray-900 border border-white/20 hover:bg-white/90';

            if (isTestLike) {
              if (isChosen) {
                btnClasses =
                  'bg-emerald-500 text-white border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.5)] ring-2 ring-white/70';
              }
            } else {
              if (!showFeedback) {
                if (isChosen) {
                  btnClasses =
                    'bg-blue-600 text-white border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.5)] ring-2 ring-white/70';
                }
              } else {
                if (isRight) {
                  btnClasses =
                    'bg-emerald-500 text-white border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.5)]';
                } else if (isChosen && !isRight) {
                  btnClasses =
                    'bg-red-500 text-white border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.5)] ring-2 ring-white/70';
                }
              }
            }

            return (
              <button
                key={String(a.id)}
                type="button"
                onClick={() => choose(q, a)}
                disabled={!!blockReview || (!isTestLike && (!!blockResults[String(q.id)] || restoredAnsweredRef.current.has(String(q.id)) || answerCheckingRef.current.has(String(q.id)) || (chosen != null && String(chosen) !== String(a.id))))}
                className={`w-full text-left rounded-2xl px-4 py-3 min-h-[56px] leading-snug whitespace-normal transition border-2 ${btnClasses} ${blockReview ? 'cursor-default' : ''}`}
              >
                {a.text}
                {!isTestLike && isChosen && !serverResult && checkState[String(q.id)] === 'pending' && (
                  <DelayedSpinner label={CHECK_COPY.pending[lang]} />
                )}
                {showFeedback && (
                  <span className="ml-2 text-xs opacity-80">
                    {isRight ? '✓' : isChosen ? '✗' : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>

 {/* verifica non riuscita: la scelta resta, si puo' riprovare */}
  {!isTestLike && !blockReview && chosen != null && !serverResult && checkState[String(q.id)] === 'failed' && (
    <div
      role="alert"
      data-testid="answer-check-error"
      ref={answerErrorRef}
      style={barHeight ? { scrollMarginBottom: barHeight + 24 } : undefined}
      className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-300/60 bg-amber-500/20 p-3 text-sm"
    >
      <span>{CHECK_COPY.failed[lang]}</span>
      <button
        type="button"
        className="min-h-11 shrink-0 rounded-lg bg-white px-4 text-sm font-semibold text-gray-900"
        onClick={() => retryCheck(q)}
      >
        {CHECK_COPY.retry[lang]}
      </button>
    </div>
  )}

 {/* spiegazione (training) — gate errori free */}
  {!isTestLike && chosen != null && serverResult && (() => {
    const isWrong = !serverResult.correct;

    // Spiegazione consegnata dal server (risposta corretta, quota disponibile,
    // Premium/pacchetto o sblocco rewarded): si mostra e basta.
    if (explainText) {
      return (
        <div className="mt-4 bg-white/10 rounded-xl p-4 text-sm">
          <b>{label('explain', lang)}</b>{' '}
          {explainText}
        </div>
      );
    }

    // Nessuna spiegazione nel payload: o non esiste per questa domanda, o il
    // server l'ha negata (quota finita). Il gate si mostra solo nel secondo
    // caso, e la decisione e' quella del server, non del client.
    const isLocked = isWrong && serverResult.explanation_access?.granted === false;

   if (isLocked) {
  // Gate mini — mostra solo su risposte sbagliate quando finito il credito
  return (
    <div className="mt-4 bg-white/10 rounded-xl p-4 text-sm">
      <GateShownTracker
        questionId={q.id}
        lang={lang}
        mode={effectiveMode}
        certificationSlug={context?.certificationSlug ?? null}
        topicSlug={context?.topicSlug ?? null}
        userId={Number(user?.id)}
        source={blockReview ? 'block-review' : undefined}
        onBlockReviewGateViewed={blockReview ? () => {
          if (!claimBlockReviewGateOpening(
            blockReviewGateTrackedOpeningsRef.current,
            blockReview.openingId
          )) return;

          void apiFetch('/me/block-review-gate-viewed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cert_slug: context?.certificationSlug ?? null,
              topic_slug: context?.topicSlug ?? null,
              lang,
              session_id: getAnonymousSessionId() ?? null,
              visitor_id: getAnonymousVisitorId() ?? null,
            }),
          });
        } : undefined}
      />

      <div className="flex items-start gap-3">
        <span className="text-xl">🔒</span>

        <div>
          <p className="font-semibold text-white">
            {lang === "it"
              ? `Hai esaurito le ${wrongExpLimit} spiegazioni gratuite.`
              : lang === "fr"
              ? `Vous avez épuisé vos ${wrongExpLimit} explications gratuites.`
              : lang === "es"
              ? `Has agotado tus ${wrongExpLimit} explicaciones gratuitas.`
              : `You've used all ${wrongExpLimit} free explanations.`}
          </p>

          <p className="mt-1 text-xs text-white/75">
            {lang === "it"
              ? "Sblocca tutte le spiegazioni e continua la preparazione senza limiti."
              : lang === "fr"
              ? "À partir de maintenant, vous risquez de refaire les mêmes erreurs sans savoir pourquoi. Les explications détaillées et le Tutor IA sont réservés à Premium."
              : lang === "es"
              ? "A partir de ahora puedes seguir fallando las mismas preguntas sin saber por qué. Las explicaciones detalladas y el Tutor IA solo están disponibles con Premium."
              : "Unlock every explanation and continue preparing without limits."}
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-white/20 bg-black/20 p-3">
            <p className="font-semibold text-white text-xs">
              🔒{' '}
              {lang === 'it'
                ? "Il Tutor AI ti spiega ogni errore all'istante"
                : lang === 'fr'
                ? 'Le Tutor IA explique chaque erreur instantanément'
                : lang === 'es'
                ? 'El Tutor IA explica cada error al instante'
               : "The AI Tutor explains every mistake instantly"}
            </p>
            <p className="mt-1 text-xs text-white/70">
              {lang === 'it'
                ? 'Chiedi "perché ho sbagliato?" e ricevi una spiegazione su misura, non un testo generico. Illimitato con Premium.'
                : lang === 'fr'
                ? 'Demandez "pourquoi je me suis trompé ?" et recevez une explication sur mesure. Illimité avec Premium.'
                : lang === 'es'
                ? 'Pregunta "¿por qué me equivoqué?" y recibe una explicación a medida. Ilimitado con Premium.'
                : 'Ask "why did I get this wrong?" and get a tailored explanation, not generic text. Unlimited with Premium.'}
            </p>
            <Link
              href={`${pricingPath(lang)}?source=explanation_paywall&cta=wrong_explanation_locked${context?.certificationSlug ? `&certification_slug=${encodeURIComponent(context.certificationSlug)}` : ""}`}
              onClick={() => {
                const cohort = user?.id != null
                  ? getOrCreatePostGateCohort(user.id, q.id)
                  : null;
                trackQuizEvent('premium_cta_clicked', {
                  lang,
                  mode: effectiveMode,
                  source_page: 'locked_wrong_explanation',
                  question_id: Number(q.id),
                  experiment_variant: experimentVariant,
                });

                // ✅ Tracking click Premium nel funnel (DB), oltre a GA4 sopra
                trackFunnelEvent({
                  event: "premium_clicked_locked_explanation",
                  cert_slug: context?.certificationSlug ?? null,
                  topic_slug: context?.topicSlug ?? null,
                  lang,
                  gate_instance_id: cohort?.gateInstanceId ?? null,
                  metadata: premiumClickMetadata("wrong_explanation_locked"),
                });
              }}
              className="mt-2 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600"
            >
              {lang === 'it'
                ? 'Passa a Premium'
                : lang === 'fr'
                ? 'Passer à Premium'
                : lang === 'es'
                ? 'Pasar a Premium'
                : 'Go Premium'}
            </Link>
          </div>
          {!previewCheckAnswer && !disableTelemetry && isLoggedIn && showPremiumUpsell && (
            <ChristmasGateOffer lang={lang} slug={context?.certificationSlug} source="locked_wrong_explanation" />
          )}
        </div>
      );
    }

    // Nessuna spiegazione per questa domanda (campo vuoto a DB) e nessun
    // gate da mostrare: non si rende nulla. Il consumo della quota non e' piu'
    // una chiamata del client (lo fa il server in /answers/check).
    return null;
  })()}
  {/* fonti verificabili: componente SEPARATO dal blocco spiegazione; il server decide cosa consegnare */}
  {!isTestLike && chosen != null && serverResult && (
    <VerifiedSources
      key={`sources-${q.id}`}
      sources={serverResult.sources}
      lang={lang}
      explanationGranted={serverResult.explanation_access?.granted}
    />
  )}
      </div>
{/* ===================== BOTTOM (fixed) + PROGRESS (attached) ===================== */}
<div ref={setBarElement} data-quiz-action-bar className="fixed inset-x-0 bottom-0 z-30">
  <div className="mx-auto max-w-5xl px-3 sm:px-4 pb-[env(safe-area-inset-bottom)] relative">

    {/* PROGRESS BAR (WOW) — sempre sopra la barra, mai sopra i bottoni */}
    <div className="absolute -top-3 left-3 right-3 sm:left-4 sm:right-4">
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ease-out
            ${
              isExam
                ? scorePct < 50
                  ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.75)]'
                  : scorePct < 75
                  ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.75)]'
                  : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.75)]'
                : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.6)]'
            }`}
          style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
        />
      </div>
    </div>

    {/* ERRORE DI VALUTAZIONE FINALE (recuperabile: risposte e progresso conservati) */}
    {finishError && (
      <div
        role="alert"
        data-testid="finish-error"
        className="mb-3 rounded-xl border border-amber-300/60 bg-amber-500/20 p-3 text-sm flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <span>
          {finishError.rejected
            ? lang === 'it'
              ? 'Questa prova non può più essere corretta. Avviane una nuova.'
              : lang === 'fr'
              ? 'Cet essai ne peut plus être corrigé. Lancez-en un nouveau.'
              : lang === 'es'
              ? 'Este intento ya no se puede corregir. Empieza uno nuevo.'
              : 'This attempt can no longer be scored. Please start a new one.'
            : lang === 'it'
            ? 'Non siamo riusciti a calcolare il risultato. Le tue risposte sono state conservate: riprova.'
            : lang === 'fr'
            ? "Impossible de calculer le résultat. Vos réponses sont conservées : réessayez."
            : lang === 'es'
            ? 'No pudimos calcular el resultado. Tus respuestas se han conservado: inténtalo de nuevo.'
            : "We couldn't calculate your result. Your answers have been kept: please try again."}
        </span>
        <button
          type="button"
          className="px-3 py-2 rounded-lg bg-white text-gray-900 text-sm font-semibold disabled:opacity-60"
          disabled={finishing}
          onClick={() => (finishError.rejected ? restart() : doFinish(finishError.expired))}
        >
          {finishError.rejected
            ? lang === 'it' ? 'Nuova prova' : lang === 'fr' ? 'Nouvel essai' : lang === 'es' ? 'Nuevo intento' : 'New attempt'
            : lang === 'it' ? 'Riprova' : lang === 'fr' ? 'Réessayer' : lang === 'es' ? 'Reintentar' : 'Try again'}
        </button>
      </div>
    )}

    {/* NAV BAR
        Mobile: una sola riga (opaca) con le azioni principali; le altre in "Altro".
        Da sm in su: stessa disposizione di sempre. I pulsanti esistono una volta sola. */}
    <div
      data-testid="quiz-nav-bar"
      className="rounded-xl bg-slate-900 border border-white/10 p-2 mb-1 sm:mb-0 sm:bg-black/20 sm:backdrop-blur"
      onKeyDown={(event) => { if (event.key === 'Escape') setActionsOpen(false); }}
    >
      <div className="flex flex-wrap items-stretch gap-2 sm:flex-nowrap sm:items-center sm:justify-between">

        {/* ROW 1 */}
        <div className="contents sm:flex sm:gap-2">
          <button
            type="button"
            aria-label={`‹ ${label('back', lang)}`}
            className="order-1 min-h-11 min-w-11 px-3 py-2 rounded-lg bg-white/10 text-sm disabled:opacity-40 disabled:cursor-not-allowed sm:order-none sm:min-h-0 sm:min-w-[auto] sm:w-full"
            onClick={prev}
            disabled={blockReview ? blockReview.cursor === 0 : idx === 0}
          >
            ‹<span className="hidden sm:inline"> {label('back', lang)}</span>
          </button>

          <button
            type="button"
            className={`order-3 min-h-11 min-w-0 flex-1 basis-0 px-1 py-1 leading-tight rounded-lg bg-emerald-500 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed sm:order-none sm:min-h-0 sm:min-w-[auto] sm:w-full sm:flex-initial sm:px-4 sm:py-2 sm:leading-normal ${
              !canGoNext && (isTestLike || idx === questions.length - 1) ? 'hidden sm:block' : ''
            }`}
            onClick={next}
            disabled={!canGoNext}
          >
            {label('next', lang)} ›
          </button>
        </div>

        {/* ROW 2 */}
        <div className="contents sm:flex sm:flex-nowrap sm:items-center sm:justify-end sm:gap-2">

          {/* ✅ Segnala (solo se onFeedback esiste) */}
          {onFeedback && (
            <button
              type="button"
              className={`${actionsOpen ? 'order-first basis-full min-h-11' : 'hidden'} px-3 py-2 rounded-lg bg-white/10 text-sm sm:order-none sm:block sm:basis-auto sm:min-h-0`}
              onClick={openFeedback}
            >
              {lang === "it"
                ? "Segnala"
                : lang === "fr"
                ? "Signaler"
                : lang === "es"
                ? "Reportar"
                : "Report"}
            </button>
          )}

          {/* Rivedi dopo: stella in barra durante l'allenamento, voce in "Altro" nelle prove */}
          {!blockReview && <button
            type="button"
            aria-label={`${label('review', lang)} ${reviewLater.has(q.id) ? '★' : '☆'}`}
            aria-pressed={reviewLater.has(q.id)}
            className={`${
              isTestLike
                ? actionsOpen ? 'order-first basis-full min-h-11' : 'hidden'
                : 'order-2 min-h-11 min-w-11'
            } px-3 py-2 rounded-lg bg-white/10 text-sm sm:order-none sm:block sm:basis-auto sm:min-h-0 sm:min-w-0`}
            onClick={() => toggleReviewLater(q.id)}
          >
            <span className={isTestLike ? '' : 'hidden sm:inline'}>{label('review', lang)} </span>
            {reviewLater.has(q.id) ? '★' : '☆'}
          </button>}

          {!blockReview && <button
            type="button"
            className={`${actionsOpen ? 'order-first basis-full min-h-11' : 'hidden'} px-3 py-2 rounded-lg bg-white/10 text-sm disabled:opacity-40 disabled:cursor-not-allowed sm:order-none sm:block sm:basis-auto sm:min-h-0`}
            onClick={goToFirstUnanswered}
            disabled={!hasUnanswered && reviewUnansweredPositions.length === 0}
          >
            <span className="sm:hidden">{label('gotoUnShort', lang)}</span>
            <span className="hidden sm:inline">{label('gotoUn', lang)}</span>
          </button>}

          {blockReview && (
            <button
              type="button"
              className="order-4 min-h-11 min-w-0 flex-1 basis-0 px-1 py-1 rounded-lg bg-white/10 text-sm leading-tight sm:order-none sm:min-h-0 sm:flex-none sm:basis-auto sm:px-3 sm:py-2 sm:leading-normal"
              onClick={exitBlockReview}
            >
              {lang === 'it' ? 'Torna al riepilogo' : lang === 'fr' ? 'Retour au récapitulatif' : lang === 'es' ? 'Volver al resumen' : 'Back to summary'}
            </button>
          )}

          {blockReview ? null : isTestLike ? (
            <button
              type="button"
              className="order-4 min-h-11 min-w-0 flex-1 basis-0 px-1 py-1 rounded-lg bg-red-500 text-sm font-semibold leading-tight sm:order-none sm:min-h-0 sm:flex-none sm:basis-auto sm:px-3 sm:py-2 sm:leading-normal"
              onClick={() => doFinish(false)}
            >
              {isAssessment
                ? lang === "it"
                  ? "Vedi risultato"
                  : lang === "fr"
                  ? "Voir le résultat"
                  : lang === "es"
                  ? "Ver resultado"
                  : "See result"
                : label("finish", lang)}
            </button>
          ) : idx === questions.length - 1 ? (
            <button
              type="button"
              className="order-4 min-h-11 min-w-0 flex-1 basis-0 px-1 py-1 rounded-lg bg-emerald-500 text-sm font-semibold leading-tight text-white sm:order-none sm:min-h-0 sm:flex-none sm:basis-auto sm:px-3 sm:py-2 sm:leading-normal"
              onClick={() => doFinish(false)}
            >
              {lang === "it"
                ? "Vedi risultato"
                : lang === "fr"
                ? "Voir le résultat"
                : lang === "es"
                ? "Ver resultado"
                : "See result"}
            </button>
          ) : (
            <button
              type="button"
              className={`${actionsOpen ? 'order-first basis-full min-h-11' : 'hidden'} px-3 py-2 rounded-lg bg-white/10 text-sm sm:order-none sm:block sm:basis-auto sm:min-h-0`}
              onClick={requestRestart}
            >
              {label("restart", lang)}
            </button>
          )}

          {(onFeedback || !blockReview) && (
            <button
              type="button"
              data-testid="quiz-more-actions"
              aria-label={CHECK_COPY.more[lang]}
              aria-expanded={actionsOpen}
              className="order-5 min-h-11 min-w-11 rounded-lg bg-white/10 text-lg leading-none sm:hidden"
              onClick={() => setActionsOpen((open) => !open)}
            >
              ⋯
            </button>
          )}
        </div>

      </div>
    </div>

  </div>
</div>

{confirmRestart && (
  <dialog
    ref={restartDialogRef}
    data-testid="restart-dialog"
    aria-labelledby="quiz-restart-title"
    onClose={() => setConfirmRestart(false)}
    className="m-auto w-[min(20rem,calc(100vw-2rem))] rounded-2xl bg-white p-5 text-gray-900 shadow-2xl backdrop:bg-black/50"
  >
    <h2 id="quiz-restart-title" className="text-base font-semibold">{CHECK_COPY.restartTitle[lang]}</h2>
    <p className="mt-1 text-sm text-gray-600">{CHECK_COPY.restartBody[lang]}</p>
    <div className="mt-4 flex justify-end gap-2">
      <button
        type="button"
        autoFocus
        className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm font-medium"
        onClick={() => setConfirmRestart(false)}
      >
        {CHECK_COPY.cancel[lang]}
      </button>
      <button
        type="button"
        data-testid="restart-confirm"
        className="min-h-11 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white"
        onClick={() => { setConfirmRestart(false); void restart(); }}
      >
        {label('restart', lang)}
      </button>
    </div>
  </dialog>
)}
    </div>
  );
} 

function GateShownTracker({
  questionId,
  lang,
  mode,
  certificationSlug,
  topicSlug,
  source,
  onBlockReviewGateViewed,
  userId,
}: {
  questionId: number | string;
  lang: string;
  mode: string;
  certificationSlug: string | null;
  topicSlug: string | null;
  source?: 'block-review';
  onBlockReviewGateViewed?: () => void;
  userId: number;
}) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    const cohort = getOrCreatePostGateCohort(userId, questionId);

    trackQuizEvent("explanation_paywall_viewed", explanationPaywallParams({
      language: lang,
      quizMode: mode,
      questionId: Number(questionId),
      certificationSlug,
      source,
    }));
    trackQuizEvent('paywall_viewed', {
      language: lang,
      quiz_mode: mode,
      certification_slug: certificationSlug,
      topic_slug: topicSlug,
      paywall_type: 'wrong_explanation',
      source_page: source ?? 'quiz',
    });
    trackFunnelEventOnceReal(
      `paywall_viewed:wrong_explanation:${cohort.gateInstanceId}:${getAnonymousSessionId()}:${source ?? 'quiz'}`,
      {
        event: 'paywall_viewed',
        cert_slug: certificationSlug,
        topic_slug: topicSlug,
        lang,
        paywall_type: 'wrong_explanation',
        gate_instance_id: cohort.gateInstanceId,
        metadata: {
          first_question_id: Number(questionId),
          quiz_mode: mode,
          source: source ?? 'quiz',
        },
      }
    );
    onBlockReviewGateViewed?.();
    trackMetaPixelReal("Lead");
  }, [questionId, lang, mode, certificationSlug, topicSlug, source, onBlockReviewGateViewed, userId]);

  return null;
}

/**
 * Sorella di GateShownTracker per il nuovo hard paywall post-gate. Stesso
 * gate_instance_id del cohort dell'explanation gate originale (letto, non
 * creato: a questo punto il cohort esiste già, l'utente lo ha attraversato
 * per arrivare qui) — questo è ciò che tiene la catena di attribuzione
 * checkout_started → checkout_created → premium_converted joinabile alla
 * stessa "storia" utente, senza toccare billingRoutes.js/billingWebhook.js.
 */
function HardQuizPaywallShownTracker({
  lang,
  mode,
  certificationSlug,
  topicSlug,
  userId,
  postGateQuestionsUsed,
  postGateQuestionLimit,
}: {
  lang: string;
  mode: string;
  certificationSlug: string | null;
  topicSlug: string | null;
  userId: number;
  postGateQuestionsUsed: number;
  postGateQuestionLimit: number;
}) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    const cohort = userId != null ? readPostGateCohort(userId) : null;

    trackQuizEvent('paywall_viewed', {
      language: lang,
      quiz_mode: mode,
      certification_slug: certificationSlug,
      topic_slug: topicSlug,
      paywall_type: 'post_explanation_quiz_limit',
      post_gate_questions_used: postGateQuestionsUsed,
      post_gate_question_limit: postGateQuestionLimit,
    });
    trackFunnelEventOnceReal(
      `paywall_viewed:post_explanation_quiz_limit:${cohort?.gateInstanceId ?? 'no-cohort'}:${getAnonymousSessionId()}`,
      {
        event: 'paywall_viewed',
        cert_slug: certificationSlug,
        topic_slug: topicSlug,
        lang,
        paywall_type: 'post_explanation_quiz_limit',
        gate_instance_id: cohort?.gateInstanceId ?? null,
        metadata: {
          post_gate_questions_used: postGateQuestionsUsed,
          post_gate_question_limit: postGateQuestionLimit,
          quiz_mode: mode,
        },
      }
    );
    trackMetaPixelReal("Lead");
  }, [lang, mode, certificationSlug, topicSlug, userId, postGateQuestionsUsed, postGateQuestionLimit]);

  return null;
}
/* ===== helpers ===== */

function arraysEqual(a: Array<any>, b: Array<any>) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (String(a[i]) !== String(b[i])) return false;
  return true;
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function stripExplainPrefix(text: string) {
  if (!text) return text;

  return text
    .replace(/^(Explanation|Explication|Spiegazione|Explicación)\s*:\s*/i, '')
    .replace(/^(Explanation|Explication|Spiegazione|Explicación)\s*:\s*/i, '')
    .trim();
}

function trackQuizEvent(
  eventName: string,
  params: Record<string, string | number | boolean | null | undefined> = {}
) {
  trackAnalyticsEventReal(eventName, {
    event_category: 'quiz',
    ...params,
  });
}
