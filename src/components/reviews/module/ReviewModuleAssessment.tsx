"use client";

import { ai103ShortName } from "@/lib/ai103-release";
import { useCallback } from "react";

import QuizEngine from "@/components/quiz/QuizEngine";
import { useAuth } from "@/components/auth/AuthProvider";
import { getTopicAssessmentQuestions, type Question as ApiQuestion } from "@/lib/apiClient";
import type { Question as UiQuestion, QuizSummary, Locale } from "@/lib/quiz-types";

function normalizeQuestion(q: ApiQuestion): UiQuestion {
  return {
    id: Number(q.id),
    question: q.question ?? "",
    questionType: q.question_type,
    blueprintDomain: q.blueprint_domain,
    blueprintObjectiveId: q.blueprint_objective_id,
    skillType: q.skill_type,
    exhibit: q.exhibit,
    answers: (q.answers ?? []).map((a) => ({
      id: Number(a.id),
      text: a.text ?? "",
    })),
  };
}

type Props = {
  lang: Locale;
  reviewId: number;
  topicId: number;
  certificationId: number;
  certSlug: string;
  topicTitle: string;
  questionLimit: number;
  onFinish: (summary: { total: number; correct: number; scorePct: number }) => void;
};

/**
 * Valutazione finale del modulo: NON è un motore quiz nuovo, è lo stesso
 * QuizEngine già usato per topic/mixed/mock-exam, in modalità "assessment"
 * (la stessa già cablata in QuizTopicClient per /quiz/topic/:id?mode=assessment)
 * scoped alle domande del topic della review. Nessun comportamento degli
 * altri simulatori viene toccato: stessi props, stesso componente.
 */
export default function ReviewModuleAssessment({
  lang,
  reviewId,
  topicId,
  certificationId,
  certSlug,
  topicTitle,
  questionLimit,
  onFinish,
}: Props) {
  const { isPremiumUser, premiumLocked, user } = useAuth();

  // Identita' stabile: il motore rifa' il fetch (un nuovo campione casuale)
  // ogni volta che la funzione cambia, e questo componente si ri-renderizza a
  // ogni aggiornamento di useAuth (es. refresh del token).
  const fetchQuestions = useCallback(async (): Promise<UiQuestion[]> => {
    try {
      // Route di ASSESSMENT di topic: il server decide scopo, conteggio
      // (10), shuffle e strict-per-lingua. `questionLimit` resta il
      // taglio editoriale della UI (blockSize/limitsByMode): il server
      // non ne consegna mai piu' di ASSESSMENT_QUESTION_COUNT (10), che
      // coincide con il valore usato da tutte le strutture esistenti.
      const res = await getTopicAssessmentQuestions(topicId, lang);
      const raw: ApiQuestion[] = res.questions;
      return (raw ?? []).map(normalizeQuestion);
    } catch {
      return [];
    }
  }, [topicId, lang]);

  return (
    <QuizEngine
      lang={lang}
      storageScope={`review-assessment:${reviewId}:${lang}`}
      mode="assessment"
      hideModeSwitch
      blockSize={questionLimit}
      limitsByMode={{ assessment: questionLimit }}
      durationsByMode={{ assessment: null }}
      context={{
        kind: "topic",
        certificationName: ai103ShortName(certSlug) ?? certSlug.toUpperCase(),
        certificationSlug: certSlug,
        certificationId,
        topicId,
        topicTitle,
        isPremiumUser,
        premiumLocked,
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
      }}
      fetchQuestions={fetchQuestions}
      onFinish={async (summary: QuizSummary & { mode: "training" | "exam" | "assessment" }) => {
        if (summary.mode !== "assessment") return;
        onFinish({ total: summary.total ?? 0, correct: summary.correct ?? 0, scorePct: summary.scorePct ?? 0 });
      }}
    />
  );
}
