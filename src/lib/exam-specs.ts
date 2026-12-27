// src/lib/exam-specs.ts
// -----------------------------------------------------------------------------
// Exam specs ufficiali (o realistici) per certificazione.
// Usati dal QuizEngine per:
// - limitare il numero di domande in modalità EXAM
// - impostare la durata totale dell’esame
// -----------------------------------------------------------------------------
//
// NOTE IMPORTANTI:
// - Le chiavi sono i certification_id del DB
// - I valori NON influenzano il training
// - Se una cert non è presente → fallback automatico
// -----------------------------------------------------------------------------

export type ExamSpec = {
  /** Numero domande in modalità EXAM */
  questions: number;
  /** Durata totale dell’esame in secondi */
  durationSec: number;
};

/* ---------------------------------------------------------------------------
   MAPPA PRINCIPALE
--------------------------------------------------------------------------- */
export const EXAM_SPECS_BY_CERT_ID: Record<number, ExamSpec> = {
  /* ===================== COMP TIA ===================== */

  // 1 — CompTIA ITF+, oggi Tech+ FC0-U71: max 70 domande in 60 minuti (comptia.org, verificato 24/12/2026)
  1: { questions: 70, durationSec: 60 * 60 },

  // 2 — CompTIA A+
  // (2 esami separati in realtà, qui simulazione unica)
  2: { questions: 90, durationSec: 90 * 60 },

  // 6 — CompTIA Security+
  6: { questions: 90, durationSec: 90 * 60 },

  // 11 — CompTIA Network+
  11: { questions: 90, durationSec: 90 * 60 },

  // 13 — CompTIA Cloud+
  13: { questions: 90, durationSec: 90 * 60 },

  /* ===================== CISCO ===================== */

  // 10 — CCNA
  10: { questions: 100, durationSec: 120 * 60 },

  // 33 — Cisco CCST – Networking: 50 minuti (learningnetwork.cisco.com, verificato 24/12/2026).
  // Cisco non dichiara il numero di domande: 50 e' una scelta di prodotto.
  33: { questions: 50, durationSec: 50 * 60 },

  // 34 — Cisco CCST – Cybersecurity (era erroneamente mappato su id 12,
  // certification_id inesistente: la mock-exam cadeva sul fallback generico).
  // Durata: 50 minuti (esame Cisco 100-160). Cisco non dichiara il numero di
  // domande: 50 e' una scelta di prodotto, non una specifica ufficiale.
  34: { questions: 50, durationSec: 50 * 60 },

  /* ===================== SECURITY ADVANCED ===================== */

  // 7 — CISSP: esame adattivo da 100-150 domande in 3 ore (isc2.org, verificato 24/12/2026).
  // 100 e' il minimo ufficiale e coincide con quante ne consegna gia' il server (tetto 100).
  7: { questions: 100, durationSec: 180 * 60 },

  // 8 — ISC2 CC
  8: { questions: 100, durationSec: 120 * 60 },

  // 9 — CEH
  9: { questions: 125, durationSec: 240 * 60 },

  /* ===================== CLOUD ===================== */

  // 15 — AWS Solutions Architect
  15: { questions: 65, durationSec: 130 * 60 },

  // 31 — Google Cloud (Cloud Digital Leader)
  31: { questions: 50, durationSec: 90 * 60 },

  // 38 — ITIL 4 Foundation
  38: { questions: 40, durationSec: 60 * 60 },

  // 16 — Microsoft Azure Fundamentals: 45 minuti (Microsoft Learn, verificato 24/12/2026).
  // 40 domande e' una scelta di prodotto: Microsoft non dichiara il numero.
  16: { questions: 40, durationSec: 45 * 60 },
  // DP-900: 60 questions is a CertifyQuiz choice; Microsoft assessment duration is 45 minutes.
  52: { questions: 60, durationSec: 45 * 60 },

  /* ===================== DATABASE ===================== */

  // 26 — MongoDB Associate Developer: 53 domande in 75 minuti (mongodb.com, verificato 24/12/2026)
  26: { questions: 53, durationSec: 75 * 60 },

  // 27 — MySQL Certification
  27: { questions: 60, durationSec: 90 * 60 },

  // 30 — Microsoft SQL Server
  30: { questions: 60, durationSec: 120 * 60 },

  /* ===================== DEV / PROGRAMMING ===================== */

  // 18 — Microsoft C#
  18: { questions: 60, durationSec: 120 * 60 },

  // 19 — Python
  19: { questions: 60, durationSec: 120 * 60 },

  // 20 — Java SE
  20: { questions: 60, durationSec: 120 * 60 },

  // 21 — Javascript Developer
  21: { questions: 60, durationSec: 120 * 60 },

  /* ===================== INFRA / VENDOR ===================== */

  // 22 — VMware VCP-VCF (2V0-17.25): 60 domande in 135 minuti (Broadcom, verificato 24/12/2026)
  22: { questions: 60, durationSec: 135 * 60 },

  // 28 — JNCIE
  28: { questions: 80, durationSec: 120 * 60 },

  // 29 — F5 Certified Professional
  29: { questions: 80, durationSec: 120 * 60 },
};

/* ---------------------------------------------------------------------------
   SOLO SIMULAZIONE
   Certificazioni che finora usavano il fallback (60 domande in 60 minuti).
   Tenute separate per non cambiare il timer della modalita' EXAM dei singoli
   topic. Valori verificati sulle pagine dei vendor il 24/12/2026.
   Deve coincidere con MOCK_EXAM_SPECS del backend (services/questionDelivery.js).
--------------------------------------------------------------------------- */
export const MOCK_ONLY_EXAM_SPECS_BY_CERT_ID: Record<number, ExamSpec> = {
  // 32 — AWS Cloud Practitioner (CLF-C02)
  32: { questions: 65, durationSec: 90 * 60 },
  // 36 — AWS AI Practitioner (AIF-C01)
  36: { questions: 65, durationSec: 90 * 60 },
  // 71 — AWS Developer Associate
  71: { questions: 65, durationSec: 130 * 60 },
  // 51 — PL-300: 100 minuti (Microsoft Learn); 60 domande e' una scelta di prodotto
  51: { questions: 60, durationSec: 100 * 60 },
  // 41 — KCNA
  41: { questions: 60, durationSec: 90 * 60 },
  // 53 — Professional Scrum Master I
  53: { questions: 80, durationSec: 60 * 60 },
  // 72 — AZ-802: 120 minuti d'esame (Microsoft Learn); 50 domande e' una scelta di prodotto. Richiede la PR backend #205.
  72: { questions: 50, durationSec: 120 * 60 },
  // 77 — CompTIA PenTest+ (massimo 90 domande)
  77: { questions: 90, durationSec: 165 * 60 },
};

/* ---------------------------------------------------------------------------
   FALLBACK SICURO
--------------------------------------------------------------------------- */
export function getExamSpecForCert(
  certificationId: number | null,
  poolSize: number
): ExamSpec {
  // fallback ragionevole:
  // - max 60 domande
  // - 60s per domanda
  const fallbackQuestions = Math.min(60, Math.max(1, poolSize));
  const fallbackDuration = fallbackQuestions * 60;

  if (!certificationId) {
    return {
      questions: fallbackQuestions,
      durationSec: fallbackDuration,
    };
  }

  return (
    EXAM_SPECS_BY_CERT_ID[certificationId] ?? {
      questions: fallbackQuestions,
      durationSec: fallbackDuration,
    }
  );
}

/** Spec della simulazione completa: include le voci valide solo per il mock. */
export function getMockExamSpecForCert(
  certificationId: number | null,
  poolSize: number
): ExamSpec {
  return (
    (certificationId ? MOCK_ONLY_EXAM_SPECS_BY_CERT_ID[certificationId] : undefined) ??
    getExamSpecForCert(certificationId, poolSize)
  );
}
