// src/app/[lang]/profile/profile-client.tsx
"use client";

import ChristmasProfileStatus from "@/components/promo/ChristmasProfileStatus";
import NewYearProfileStatus from "@/components/promo/NewYearProfileStatus";
import { useEffect, useMemo, useState, type FC } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/auth";
import { getLabel } from "@/lib/i18n";
import ReadinessCard from "@/components/profile/ReadinessCard";
import PushNotificationCard from "@/components/push/PushNotificationCard";
import MyPackages from "@/components/profile/MyPackages";
import { useTwa } from "@/hooks/useTwa";
import { reviewErrorsPath } from "@/lib/paths";
import { fetchMistakeReviewAccess, type MistakeReviewAccess } from "@/lib/mistake-review-access";
import { needsPaymentRecovery, recoveryCopy, requestPortalUrl } from "@/lib/billing-recovery";
import PaymentRecoveryNotice from "@/components/billing/PaymentRecoveryNotice";
import { WITHDRAW_COPY, WITHDRAW_LABEL, WITHDRAW_PATH } from "@/lib/withdrawal";

// 📈 Grafico andamento
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// —— Tipi base
type Locale = "it" | "en" | "fr" | "es";

type User = {
  id: number;
  email?: string;
  username?: string;
  name?: string;
  role?: string;
  premium?: boolean;
};

type QuizHistoryRow = {
  id: number|string;
  quiz_id: number | null;
  certification_id: number | null;
  certification_name?: string;
  correct_answers?: number | null;
  total_questions?: number | null;
  percentage?: number | null;
  score?: number | null | string;
  passed?: 0 | 1 | boolean | null;
  date?: string | null;
  created_at?: string | null;
};

// 🔧 include anche campi extra da endpoint categorie
type CategoryProgressRow = {
  category: string;
  total_topics: number;
  quizTaken: number;
  totalQuestions: number;
  completed?: number;
  avgPercentage?: number;
};

type CertRow = { id: number; name: string };
type CertStat = {
  total_exams: number;
  average_score: number;
  max_score: number;
} | null;

type SubscriptionStatus = {
  premium: boolean;
  status: string | null;
  trialEnd?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
};

type WeakArea = {
  topic_id: number;
  topic_slug: string;
  topic_title: string;
  certification_id: number;
  certification_slug: string;
  certification_name: string;
  wrongs: number;
  seen: number;
  questions_with_errors: number;
  last_wrong_at: string | null;
};

type WeakAreasResponse = {
  success: boolean;
  items: WeakArea[];
};
const clamp = (v: number) => Math.max(0, Math.min(100, v));
const FEATURE_ERROR_REVIEW =
  process.env.NEXT_PUBLIC_FEATURE_ERROR_REVIEW === "1";


// ——— Label localizzate (senza toccare dict globale)
const LBL = {
  profile: {
    it: "Profilo",
    en: "Profile",
    fr: "Profil",
    es: "Perfil",
  },
  loading: {
    it: "Caricamento profilo…",
    en: "Loading profile…",
    fr: "Chargement du profil…",
    es: "Cargando perfil…",
  },
  leaderboard: {
    it: "Classifica",
    en: "Leaderboard",
    fr: "Classement",
    es: "Clasificación",
  },
  friends: {
    it: "Amici",
    en: "Friends",
    fr: "Amis",
    es: "Amigos",
  },
  history: {
    it: "Storico simulazioni",
    en: "Exam history",
    fr: "Historique des simulations",
    es: "Historial de simulaciones",
  },
  noHistory: {
    it: "Nessuna simulazione trovata",
    en: "No simulations found",
    fr: "Aucune simulation trouvée",
    es: "No se encontraron simulaciones",
  },
  mixedQuiz: {
    it: "Quiz Misto",
    en: "Mixed Quiz",
    fr: "Quiz mixte",
    es: "Cuestionario mixto",
  },
  dateMissing: {
    it: "Data non disponibile",
    en: "No date",
    fr: "Date indisponible",
    es: "Sin fecha",
  },
  streak: {
    it: "🔥 Slancio",
    en: "🔥 Streak",
    fr: "🔥 Série",
    es: "🔥 Racha",
  },
  bestStreak: {
    it: "🎯 Record",
    en: "🎯 Best streak",
    fr: "🎯 Meilleure série",
    es: "🎯 Mejor racha",
  },
  average: {
    it: "📊 Media",
    en: "📊 Average",
    fr: "📊 Moyenne",
    es: "📊 Media",
  },
  badges: {
    it: "🏅 Badge",
    en: "🏅 Badges",
    fr: "🏅 Badges",
    es: "🏅 Insignias",
  },
  earnedBadges: {
    it: "Badge ottenuti",
    en: "Earned badges",
    fr: "Badges obtenus",
    es: "Insignias obtenidas",
  },
  earnHint: {
    it: "Ancora nessun badge — fai un quiz per sbloccarne uno!",
    en: "No badges yet — do a quiz to earn one!",
    fr: "Pas encore de badge — faites un quiz pour en gagner un !",
    es: "Aún no hay insignias — ¡haz un cuestionario para ganar una!",
  },
  selectCert: {
    it: "Seleziona certificazione:",
    en: "Select certification:",
    fr: "Sélectionnez la certification :",
    es: "Selecciona certificación:",
  },
  all: {
    it: "-- Tutte --",
    en: "-- All --",
    fr: "-- Toutes --",
    es: "-- Todas --",
  },
  simulations: {
    it: "Simulazioni",
    en: "Simulations",
    fr: "Simulations",
    es: "Simulaciones",
  },
  highest: {
    it: "Massimo",
    en: "Highest score",
    fr: "Meilleur score",
    es: "Puntuación más alta",
  },
  avgScore: {
    it: "Media",
    en: "Average score",
    fr: "Score moyen",
    es: "Puntuación media",
  },
  byCategory: {
    it: "Progresso per categoria",
    en: "Progress by category",
    fr: "Progrès par catégorie",
    es: "Progreso por categoría",
  },
  category: {
    it: "Categoria",
    en: "Category",
    fr: "Catégorie",
    es: "Categoría",
  },
  questions: {
    it: "Domande",
    en: "Questions",
    fr: "Questions",
    es: "Preguntas",
  },
  trendTitle: {
    it: "Andamento punteggi",
    en: "Score trend",
    fr: "Évolution des scores",
    es: "Evolución de los puntajes",
  },

  avgNote: {
  it: "Media basata solo su quiz completati",
  en: "Average based only on completed quizzes",
  fr: "Moyenne basée uniquement sur les quiz terminés",
  es: "Media basada solo en cuestionarios completados",
},
testAttemptsExcluded: {
  it: "• {n} tentativi di prova esclusi",
  en: "• {n} test attempts excluded",
  fr: "• {n} tentatives de test exclues",
  es: "• {n} intentos de prueba excluidos",
},
showMore: {
  it: "Mostra di più",
  en: "Show more",
  fr: "Afficher plus",
  es: "Mostrar más",
},
showLess: {
  it: "Mostra meno",
  en: "Show less",
  fr: "Afficher moins",
  es: "Mostrar menos",
},
badgeUnlocked: {
  it: "Sbloccato",
  en: "Unlocked",
  fr: "Débloqué",
  es: "Desbloqueado",
},
badgeLocked: {
  it: "Bloccato",
  en: "Locked",
  fr: "Verrouillé",
  es: "Bloqueado",
},
badgeNotEarned: {
  it: "Non ancora ottenuto",
  en: "Not earned yet",
  fr: "Pas encore obtenu",
  es: "Aún no obtenido",
},
badgeLockedHint: {
  it: "Bloccato — completa quiz per sbloccarlo",
  en: "Locked — complete quizzes to unlock it",
  fr: "Verrouillé — terminez des quiz pour le débloquer",
  es: "Bloqueado — completa cuestionarios para desbloquearlo",
},


readinessTitle: {
  it: "Quanto manca per l’esame",
  en: "How close are you to the exam?",
  fr: "À quel point êtes-vous prêt pour l’examen ?",
  es: "¿Cuánto te falta para el examen?",
},
readinessSelectHint: {
  it: "Seleziona una certificazione per vedere la readiness.",
  en: "Select a certification to see your readiness.",
  fr: "Sélectionnez une certification pour voir votre préparation.",
  es: "Selecciona una certificación para ver tu preparación.",
},

errorReviewTitle: {
  it: "Ripasso errori",
  en: "Error review",
  fr: "Révision des erreurs",
  es: "Repaso de errores",
},
errorReviewDesc: {
  it: "Ripassa le domande sbagliate finché le azzeri.",
  en: "Review the questions you got wrong until you clear them.",
  fr: "Révisez les questions ratées jusqu’à les éliminer.",
  es: "Repasa las preguntas falladas hasta eliminarlas.",
},
errorReviewCta: {
  it: "Ripassa ora",
  en: "Review now",
  fr: "Réviser",
  es: "Repasar",
},
errorReviewPremiumOnly: {
  it: "Solo Premium",
  en: "Premium only",
  fr: "Premium uniquement",
  es: "Solo Premium",
},
unlockPremium: {
  it: "Sblocca Premium",
  en: "Unlock Premium",
  fr: "Débloquer Premium",
  es: "Desbloquear Premium",
},

};

// ---------- helper fetch JSON (mai throw)
async function tryJson<T>(path: string): Promise<T | null> {
  try {
    const r = await apiFetch(path);
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

// 🔧 prova più endpoint in ordine
async function tryJsonMulti<T>(paths: string[]): Promise<T | null> {
  for (const p of paths) {
    const v = await tryJson<T>(p);
    if (v) return v;
  }
  return null;
}

// ---------- coercizioni numeriche robuste (supporta "72,5" e stringhe)
const toNumFlexible = (v: unknown, dflt = 0): number => {
  if (typeof v === "string") {
    const s = v.replace(",", ".").trim();
    const n = Number(s);
    return Number.isFinite(n) ? n : dflt;
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : dflt;
};

// 🔧 calcolo percentuale “intelligente” lato client
// Usa percentage solo se ha senso; altrimenti cade su correct/total o score.
const computePercent = (ex: {
  percentage?: number | string | null;
  correct_answers?: number | string | null;
  total_questions?: number | string | null;
  score?: number | string | null;
}) => {
  // prima leggo correct/total e score, così posso decidere se fidarmi di percentage=0
  const correct = toNumFlexible(ex.correct_answers, NaN);
  const total = toNumFlexible(ex.total_questions, NaN);
  let s = toNumFlexible(ex.score, NaN);

  // 1) percentage
  let p = toNumFlexible(ex.percentage, NaN);
  if (Number.isFinite(p)) {
    // se è frazione 0–1 → 0–100
    if (p > 0 && p <= 1) p = p * 100;

    // mi fido di 0% solo se anche correct e score sono coerenti con 0
    if (
      p > 0 ||
      ((Number.isFinite(correct) && correct === 0) ||
        (Number.isFinite(s) && s === 0))
    ) {
      return clamp(Math.round(p));
    }
    // altrimenti non mi fido di questo 0 e vado ai fallback
  }

  // 2) correct/total
  if (Number.isFinite(correct) && Number.isFinite(total) && total > 0) {
    const pct = (correct / total) * 100;
    return clamp(Math.round(pct));
  }

  // 3) score (es. "0.50" → 50)
  if (Number.isFinite(s)) {
    if (s > 0 && s <= 1) s = s * 100;
    return clamp(Math.round(s));
  }

  return null;
};

// ---------- normalizzatori per liste
// 🔧 compat con /user-history /quiz-results
function normalizeHistory(data: any): QuizHistoryRow[] {
  const raw: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
    ? data.items
    : [];

  return raw.map((r, i) => {
    const correct = toNumFlexible(r?.correct_answers ?? r?.correct, 0);
    const total = toNumFlexible(r?.total_questions ?? r?.total, 0);

    const scoreRaw = r?.score ?? null;
    const scoreNum = scoreRaw != null ? toNumFlexible(scoreRaw, NaN) : NaN;

    const percentageRaw =
      r?.percentage ?? r?.avgScorePct ?? r?.avg_percentage ?? null;
    const percentageNum =
      percentageRaw != null ? toNumFlexible(percentageRaw, NaN) : NaN;

    const passedRaw = r?.passed;
    const passed =
      passedRaw === true ||
      passedRaw === 1 ||
      passedRaw === "1" ||
      (typeof passedRaw === "string" &&
        passedRaw.toLowerCase() === "true")
        ? 1
        : passedRaw === false ||
          passedRaw === 0 ||
          passedRaw === "0" ||
          (typeof passedRaw === "string" &&
            passedRaw.toLowerCase() === "false")
        ? 0
        : null;

    const created_at = r?.created_at ?? r?.date ?? null;

    const quizIdNum = toNumFlexible(r?.quiz_id, NaN);
const certIdNum = toNumFlexible(r?.certification_id, NaN);

return {
  id: typeof r?.id==='string'&&r.id.startsWith('ccst-v2:')?r.id:toNumFlexible(r?.id,i+1),
  quiz_id: Number.isFinite(quizIdNum) ? quizIdNum : null,
  certification_id: Number.isFinite(certIdNum) ? certIdNum : null,
  certification_name:
    r?.certification_name ?? r?.cert_name ?? r?.name ?? undefined,
  correct_answers: Number.isFinite(correct) ? correct : 0,
  total_questions: Number.isFinite(total) ? total : 0,
  percentage: Number.isFinite(percentageNum) ? percentageNum : null,
  score: Number.isFinite(scoreNum) ? scoreNum : null,
  passed,
  created_at,
  date: r?.date ?? null,
};

  });
}

// 🔧 normalizza le stats da endpoint /user-certification-stats
// + fallback su history filtrata
function normalizeCertStats(
  raw: any,
  historyRows: QuizHistoryRow[]
): CertStat {
  const hasHistory =
    Array.isArray(historyRows) && historyRows.length > 0;

  // 1) provo a leggere i campi dal backend
  const total_exams = toNumFlexible(
    raw?.total_exams ??
      raw?.totalAttempts ??
      raw?.exams_count ??
      raw?.count ??
      raw?.total ??
      0
  );

  let avg = toNumFlexible(
    raw?.average_score ??
      raw?.avgScorePct ??
      raw?.avg_score ??
      raw?.avg_percentage ??
      raw?.average ??
      raw?.avg ??
      0
  );

  let max = toNumFlexible(
    raw?.max_score ??
      raw?.best_score ??
      raw?.highest ??
      raw?.maxPct ??
      raw?.max_percentage ??
      0
  );

  // se il backend usa frazioni 0–1 → porto a 0–100
  if (avg > 0 && avg <= 1) avg *= 100;
  if (max > 0 && max <= 1) max *= 100;

  avg = clamp(Math.round(avg * 10) / 10);
  max = clamp(Math.round(max));

  const hasBackendStats =
    Number.isFinite(total_exams) &&
    total_exams > 0 &&
    Number.isFinite(avg) &&
    Number.isFinite(max);

  if (hasBackendStats) {
    return {
      total_exams,
      average_score: avg,
      max_score: max,
    };
  }

  // 2) fallback → calcolo dalle righe di history (filtrate)
  if (!hasHistory) return null;

  const percents = historyRows
    .map((ex) => computePercent(ex))
    .filter((p): p is number => p != null && Number.isFinite(p));

  if (!percents.length) return null;

  const total = historyRows.length;
  const maxFromHistory = Math.max(...percents);
  const avgFromHistory =
    percents.reduce((sum, p) => sum + p, 0) / percents.length;

  return {
    total_exams: total,
    average_score: Math.round(avgFromHistory * 10) / 10,
    max_score: Math.round(maxFromHistory),
  };
}

const ProfileClient: FC<{ lang: Locale }> = ({ lang }) => {
  const router = useRouter();
  const pathname = usePathname() ?? `/${lang}/profile`;

  // —— Hydration-safe
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => setIsHydrated(true), []);

  const [authStatus, setAuthStatus] = useState<"loading" | "authed" | "guest">("loading");

useEffect(() => {
  let alive = true;

  (async () => {
    const raw =
      (await tryJson<any>("/auth/me")) ||
      (await tryJson<any>("/user/me")) ||
      (await tryJson<any>("/me"));

    if (!alive) return;

    const u: User | null = raw?.user ?? raw ?? null;

    if (u && u.id) {
      setUser(u);
      setAuthStatus("authed");
      try {
        localStorage.setItem("user", JSON.stringify(u));
      } catch {}
    } else {
      setAuthStatus("guest");
    }

    setLoadingUser(false);
  })();

  return () => {
    alive = false;
  };
}, []);

useEffect(() => {
  if (authStatus === "guest") {
    router.replace(`/${lang}/login?redirect=${encodeURIComponent(pathname)}`);
  }
}, [authStatus, lang, pathname, router]);

  const [loadingUser, setLoadingUser] = useState(true);

  // —— User
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      // 🔧 leggiamo la risposta grezza (può essere { user: {...} } oppure direttamente {...})
      const raw =
        (await tryJson<any>("/auth/me")) ||
        (await tryJson<any>("/user/me")) ||
        (await tryJson<any>("/me"));

      if (!alive) return;

      const u: User | null = raw?.user ?? raw ?? null;

      if (u && u.id) {
        setUser(u);
        try {
          localStorage.setItem("user", JSON.stringify(u));
        } catch {
          // ignore
        }
      } else {
        // fallback da localStorage se esiste qualcosa
        try {
          const ls = JSON.parse(localStorage.getItem("user") || "null");
          if (ls?.id) setUser(ls);
        } catch {
          // ignore
        }
      }

      setLoadingUser(false);
    })();

    return () => {
      alive = false;
    };
  }, []);

  // —— Streak
const [streak, setStreak] = useState<{ current: number; record: number; lastActivityDate: string | null }>({
  current: 0,
  record: 0,
  lastActivityDate: null,
});

useEffect(() => {
  let alive = true;
  (async () => {
    const data =
      (await tryJson<any>("/user/slancio")) ||
      (await tryJson<any>("/user/slancio/0"));
    if (!alive) return;
    const current = toNumFlexible(
      data?.current ?? data?.current_streak ?? data?.streak,
      0
    );
    const record = toNumFlexible(
      data?.best_streak ??
        data?.longest ??
        data?.longest_streak ??
        data?.max_streak ??
        data?.record,
      0
    );
    const lastActivityDate = data?.last_activity_date ?? data?.last ?? null;
    setStreak({ current, record, lastActivityDate });
  })();
  return () => {
    alive = false;
  };
}, []);

// —— Badge (catalogo completo + stato utente)
const [badges, setBadges] = useState<any[]>([]);
useEffect(() => {
  let alive = true;
  (async () => {
    const rows = (await tryJson<any[]>("/user/user-badges")) || [];
    if (alive) setBadges(Array.isArray(rows) ? rows : []);
  })();
  return () => {
    alive = false;
  };
}, []);

// —— Subscription status (trial / cancellazione programmata)
const [subStatus, setSubStatus] = useState<SubscriptionStatus | null>(null);
const [portalLoading, setPortalLoading] = useState(false);
const isTwa = useTwa();

useEffect(() => {
  let alive = true;
  (async () => {
    const data = await tryJson<SubscriptionStatus>("/billing/subscription-status");
    if (alive) setSubStatus(data);
  })();
  return () => {
    alive = false;
  };
}, []);

// Pagamento fallito (past_due/unpaid): Premium resta sospeso, ma il cliente deve poter aprire il portale e aggiornare il metodo di pagamento.
const [portalError, setPortalError] = useState(false);
// Nell'app Android (TWA, consumption-only) non compare nulla sui pagamenti: comportamento invariato rispetto a prima.
const paymentRecovery = needsPaymentRecovery(subStatus?.status) && !isTwa;

async function handleManageSubscription() {
  setPortalLoading(true);
  setPortalError(false);
  const result = await requestPortalUrl(() => apiFetch("/billing/create-portal-session", { method: "POST" }));
  if (result.ok) {
    window.location.href = result.url;
    return;
  }
  console.error("portal session error", result.reason);
  setPortalError(true);
  setPortalLoading(false);
}


// —— Storico quiz (senza /exam-history, che è 404)
const [history, setHistory] = useState<QuizHistoryRow[]>([]);
const [weakAreas, setWeakAreas] = useState<WeakArea[]>([]);

useEffect(() => {
  let alive = true;

  (async () => {
    const data =
      (await tryJsonMulti<any>([
        "/user/user-history",
        "/quiz-results",
        "/api/backend/user-history",
        "/api/backend/quiz-results",
      ])) ?? [];

    const rows = normalizeHistory(data);
    if (alive) setHistory(rows);
  })();

  return () => {
    alive = false;
  };
}, []);

useEffect(() => {
  let alive = true;

  (async () => {
    const data = await tryJson<WeakAreasResponse>(
      `/me/weak-areas?lang=${lang}`
    );

    if (!alive) return;

    setWeakAreas(Array.isArray(data?.items) ? data.items : []);
  })();

  return () => {
    alive = false;
  };
}, [lang]);

  // —— Certificazioni + filtro + stats
const [certs, setCerts] = useState<CertRow[]>([]);

useEffect(() => {
  let alive = true;
  (async () => {
    const data = await tryJson<any[]>("/certifications");
    if (!alive) return;
    const rows = Array.isArray(data) ? data.map((c: any) => ({
      id: c.id,
      name: lang === "en" ? (c.name_en || c.name)
          : lang === "fr" ? (c.name_fr || c.name)
          : lang === "es" ? (c.name_es || c.name)
          : c.name,
    })) : [];
    setCerts(rows);
  })();
  return () => { alive = false; };
}, [lang]);

 useEffect(() => {
  let alive = true;

  (async () => {
    const data = await tryJson<WeakAreasResponse>(
      `/me/weak-areas?lang=${lang}`
    );

    console.log("WEAK AREAS", data);

    if (!alive) return;

    setWeakAreas(Array.isArray(data?.items) ? data.items : []);
  })();

  return () => {
    alive = false;
  };
}, [lang]);


  const [selectedCertId, setSelectedCertId] = useState<string>(""); // "" = tutte
  const [certStats, setCertStats] = useState<CertStat>(null);


  // 🔍 numero della cert selezionata (o null se "tutte")
  const selectedCertNumeric = useMemo(
    () => (selectedCertId ? Number(selectedCertId) : null),
    [selectedCertId]
  );

  // 🔍 history filtrata per certificazione (usata da: storico + grafico + stats box)
  const filteredHistory = useMemo(
    () =>
      selectedCertNumeric
        ? history.filter(
            (row) => row.certification_id === selectedCertNumeric
          )
        : history,
    [history, selectedCertNumeric]
  );

// ✅ definizione quiz "valido" (esclude simulazioni tecniche / abbandonate)
const COMPLETION_THRESHOLD = 0.6; // 60%

const validHistory = useMemo(() => {
  return filteredHistory.filter((row) => {
    const total = row.total_questions ?? 0;
    const correct = row.correct_answers ?? 0;

    if (!total) return false;

    // quiz considerato valido se è stato completato almeno al 60%
    return correct / total >= COMPLETION_THRESHOLD;
  });
}, [filteredHistory]);

const testAttemptsCount =
  filteredHistory.length - validHistory.length;


  // 🔢 stats calcolate SOLO dalla history (no endpoint fantasma /user-certification-stats)
useEffect(() => {
  let alive = true;

  (async () => {
    // Se non ho history valida → nessuna stats
    const statsFromHistory = normalizeCertStats(null, validHistory);
    if (alive) setCertStats(statsFromHistory);
  })();

  return () => {
    alive = false;
  };
}, [validHistory]);


 // —— Progresso per categoria
const [categoryProgress, setCategoryProgress] = useState<CategoryProgressRow[]>(
  []
);

useEffect(() => {
  let alive = true;

  (async () => {
    try {
      const fromUser = await tryJson<any[]>("/user/user-categories-progress");
      const raw = Array.isArray(fromUser) ? fromUser : [];

      const rows: CategoryProgressRow[] = raw.map((r: any) => ({
        category: r.category ?? r.name ?? r.category_name ?? "",
        total_topics: toNumFlexible(
          r.total_topics ?? r.totalTopics ?? r.total_topics_count ?? r.total ?? 0
        ),
        quizTaken: toNumFlexible(
          r.quizTaken ?? r.quiz_taken ?? r.taken ?? r.completed_quiz ?? 0
        ),
        totalQuestions: toNumFlexible(
          r.totalQuestions ?? r.total_questions ?? r.questions ?? 0
        ),
        completed: toNumFlexible(r.completed ?? r.completed_topics ?? r.done ?? 0),
        avgPercentage: toNumFlexible(
          r.avgPercentage ?? r.avg_percentage ?? r.percentage ?? 0
        ),
      }));

      if (alive) setCategoryProgress(rows);
    } catch (e) {
      console.error("[categories] fetch failed", e);
      if (alive) setCategoryProgress([]);
    }
  })();

  return () => {
    alive = false;
  };
}, []);

  // —— Date formatter deterministico (evita mismatch SSR/CSR)
  const locale = lang === "it" ? "it-IT" : lang === "en" ? "en-US" : lang === "fr" ? "fr-FR" : "es-ES";
  const dtf = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [locale]
  );

  // —— Media generale (sempre su TUTTO lo storico, non filtrata)
 const overallAverage = useMemo(() => {
  if (!validHistory.length) return null;

  const values = validHistory
    .map((ex) => computePercent(ex))
    .filter((n): n is number => n != null);

  if (!values.length) return null;

  return (
    values.reduce((s, n) => s + n, 0) / values.length
  ).toFixed(1);
}, [validHistory]);

const improvement = useMemo(() => {
  if (validHistory.length < 2) return null;
  const sorted = [...validHistory].sort((a, b) =>
    new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()
  );
  const first = computePercent(sorted[0]);
  const last = computePercent(sorted[sorted.length - 1]);
  if (first == null || last == null) return null;
  return last - first;
}, [validHistory]);
  

const firstQuizDate = useMemo(() => {
  if (!validHistory.length) return null;
  const sorted = [...validHistory].sort((a, b) =>
    new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()
  );
  const raw = sorted[0]?.created_at ?? sorted[0]?.date ?? null;
  if (!raw) return null;
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(raw));
}, [validHistory, locale]);

// —— Exam goals
// —— Exam goals
const [examGoals, setExamGoals] = useState<any[]>([]);
const [examGoalCerts, setExamGoalCerts] = useState<{id: number; name: string}[]>([]);
const [showAddGoal, setShowAddGoal] = useState(false);
const [goalCertId, setGoalCertId] = useState("");
const [goalDate, setGoalDate] = useState("");

useEffect(() => {
  let alive = true;
  (async () => {
    const data = await tryJson<any[]>("/user/exam-goals");
    if (alive) setExamGoals(Array.isArray(data) ? data : []);
  })();
  return () => { alive = false; };
}, []);

useEffect(() => {
  let alive = true;
  (async () => {
    const data = await tryJson<any[]>("/certifications");
    if (!alive) return;
    const certs = Array.isArray(data) ? data.map((c: any) => ({
      id: c.id,
      name: lang === "en" ? (c.name_en || c.name)
          : lang === "fr" ? (c.name_fr || c.name)
          : lang === "es" ? (c.name_es || c.name)
          : c.name,
    })) : [];
    setExamGoalCerts(certs);
  })();
  return () => { alive = false; };
}, [lang]);
async function saveExamGoal() {
  if (!goalCertId || !goalDate) return;
  try {
    await apiFetch("/user/exam-goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ certification_id: Number(goalCertId), exam_date: goalDate }),
    });
    const data = await tryJson<any[]>("/user/exam-goals");
    setExamGoals(Array.isArray(data) ? data : []);
    setShowAddGoal(false);
    setGoalCertId("");
    setGoalDate("");
  } catch (e) {
    console.error("saveExamGoal error", e);
  }
}

async function deleteExamGoal(certificationId: number) {
  try {
    await apiFetch(`/user/exam-goals/${certificationId}`, { method: "DELETE" });
    setExamGoals((prev) => prev.filter((g) => g.certification_id !== certificationId));
  } catch (e) {
    console.error("deleteExamGoal error", e);
  }
}
  const earnedBadges = badges.filter(
    (b) =>
      b?.earned ||
      b?.awarded ||
      b?.obtained ||
      b?.unlocked ||
      b?.user_has_badge ||
      b?.isUnlocked ||
      b?.obtained_at ||
      b?.awarded_at ||
      b?.status === "earned" ||
      b?.status === "obtained" ||
      b?.mine === true
  );
// ✅ Set degli ID dei badge ottenuti (per match rapido)
// ✅ Catalogo completo già pronto dal backend
const allBadges = badges;




// Error review: Premium is enough; everyone else (package owners, admins) asks
// the server.
const [reviewAccess, setReviewAccess] = useState<MistakeReviewAccess>("checking");
const reviewUserId = user?.id;
const reviewUserPremium = !!user?.premium;
useEffect(() => {
  if (!FEATURE_ERROR_REVIEW || !reviewUserId) return;
  if (reviewUserPremium) {
    setReviewAccess("allowed");
    return;
  }
  let alive = true;
  setReviewAccess("checking");
  fetchMistakeReviewAccess(apiFetch).then((access) => {
    if (alive) setReviewAccess(access);
  });
  return () => {
    alive = false;
  };
}, [reviewUserId, reviewUserPremium]);

// 4. stato Mostra di più / meno
const BADGES_COLLAPSED = 4;
const [showAllBadges, setShowAllBadges] = useState(false);

// 5. visibleBadges  ⬅️ DOPO
const visibleBadges = useMemo(() => {
  return showAllBadges
    ? allBadges
    : allBadges.slice(0, BADGES_COLLAPSED);
}, [allBadges, showAllBadges]);

  // —— Render: loader SSR-safe
if (!isHydrated || loadingUser || authStatus === "loading") {
  return (
    <div className="min-h-screen flex items-center justify-center text-lg">
      <div className="animate-pulse rounded-xl border px-6 py-4 bg-white/70">
        {getLabel(LBL.loading, lang)}
      </div>
    </div>
  );
}

// se sappiamo che NON siamo autenticati → redirect in corso
if (authStatus === "guest") {
  return null;
}
  const displayName = user?.username || user?.name || "User";
  const email = user?.email || "—";
const isPremium = !!user?.premium || user?.role === "admin";

const avatarBorderClass =
  user?.role === "admin"
    ? "ring-2 ring-red-400 bg-red-50"
    : isPremium
    ? "ring-2 ring-amber-400 bg-amber-50"
    : "ring-2 ring-slate-200 bg-sky-50";



  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-indigo-50/30 text-[#0a1f44] p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
<div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-5">
  <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:justify-between">
    {/* Colonna sinistra: avatar + dati profilo */}
    <div className="flex items-start gap-6 group">
      {/* Wrapper avatar */}
      <div className="relative">
        {/* Halo neon dietro l'avatar */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-28 h-28 rounded-full bg-indigo-400/25 blur-xl group-hover:bg-pink-400/30 transition-colors duration-500" />
        </div>

        {/* Cerchio con gradiente e bordo dinamico */}
        <div className="relative w-24 h-24">
          <div
            className={`
              absolute inset-0
              rounded-full
              bg-gradient-to-br from-indigo-400 via-purple-400 to-pink-400
              opacity-80
              group-hover:opacity-100
              transition-opacity duration-300
            `}
          />

          <div
            className={`
              relative w-full h-full
              rounded-full
              shadow-lg overflow-hidden
              flex items-center justify-center
              transition-transform duration-300 ease-out
              group-hover:scale-110 group-hover:rotate-3
              ${avatarBorderClass}
            `}
          >
            {/* Avatar BOTTTs (robot) */}
            <img
              src={`https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                user?.username || user?.email || "user"
              )}`}
              alt="Avatar utente"
              className="w-full h-full rounded-full object-cover bg-white"
            />
          </div>

          {/* Chip "CQ" */}
          <div className="absolute -bottom-1 -left-1 rounded-md bg-slate-900 text-[10px] px-1.5 py-0.5 text-slate-100 shadow ring-1 ring-slate-700/80">
            CQ
          </div>

          {/* Badge Premium (piccolo, sull'avatar) */}
          {user?.premium && (
            <div className="absolute -bottom-1 -right-1 rounded-full bg-yellow-400 text-xs px-1.5 py-0.5 shadow ring-1 ring-yellow-500 animate-pulse">
              ⭐
            </div>
          )}
        </div>
      </div>

      {/* Testo profilo */}
      <div className="min-w-0 flex-1 flex flex-col justify-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug break-words">
          {getLabel(LBL.profile, lang)}:{" "}
          <span className="break-words">{displayName}</span>
        </h1>

        <div className="mt-2 flex flex-col gap-1 text-sm text-slate-700">
          {/* Email */}
          <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 ring-1 ring-slate-200 max-w-full min-w-0">
            📧 <span className="font-medium min-w-0 flex-1 truncate">{email}</span>
          </div>

          {/* ID + ruolo */}
          {(user?.id || user?.role) && (
            <div className="inline-flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
              {user?.id && (
                <span className="inline-flex items-center gap-1">
                  🆔 <span>ID: {user.id}</span>
                </span>
              )}
              {user?.role && (
                <span className="inline-flex items-center gap-1">
                  🤖 <span>Ruolo: {user.role}</span>
                </span>
              )}
            </div>
          )}

          {/* Premium chip */}
          {user?.premium && (
            <div className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-1 text-yellow-800 ring-1 ring-yellow-200 text-xs font-semibold mt-1 w-fit">
              ⭐ Premium attivo
            </div>
          )}

{/* Data primo quiz */}
{firstQuizDate && (
  <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700 ring-1 ring-indigo-200 text-xs mt-1 w-fit">
    📅 {lang === "it" ? `Con CertifyQuiz dal ${firstQuizDate}` : lang === "fr" ? `Sur CertifyQuiz depuis le ${firstQuizDate}` : lang === "es" ? `En CertifyQuiz desde el ${firstQuizDate}` : `On CertifyQuiz since ${firstQuizDate}`}
  </div>
)}
        </div>
      </div>
    </div>

    {/* Colonna destra: azioni (Ripasso + Leaderboard) */}
    <div className="flex flex-col items-start sm:items-end gap-3 w-full sm:w-auto">
      {/* ✅ Ripasso errori (vicino al leaderboard) */}
      {FEATURE_ERROR_REVIEW && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 shadow-sm w-full sm:w-[280px]">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-slate-900">
              🧠 {getLabel(LBL.errorReviewTitle, lang)}
            </div>

            {reviewAccess === "denied" && (
              <span className="text-[11px] font-semibold rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 ring-1 ring-amber-200">
                {getLabel(LBL.errorReviewPremiumOnly, lang)}
              </span>
            )}
          </div>

          <div className="mt-1 text-xs text-slate-600">
            {getLabel(LBL.errorReviewDesc, lang)}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {reviewAccess === "allowed" ? (
              <Link
  href={reviewErrorsPath({ limit: 20, lang })}
  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-white text-sm font-semibold shadow"
>
  {getLabel(LBL.errorReviewCta, lang)}
</Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-200 px-3 py-2 text-slate-500 text-sm font-semibold cursor-not-allowed"
                  title={reviewAccess === "denied" ? getLabel(LBL.errorReviewPremiumOnly, lang) : undefined}
                >
                  {getLabel(LBL.errorReviewCta, lang)}
                </button>

                {reviewAccess === "denied" && (
                  <Link
                    href={`/${lang}/premium`}
                    className="text-sm font-semibold text-amber-700 hover:text-amber-800 underline underline-offset-4"
                  >
                    {getLabel(LBL.unlockPremium, lang)}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 🏆 Leaderboard / 👥 Amici */}
      <div className="flex gap-2">
        <Link
          href={`/${lang}/leaderboard`}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500/90 hover:bg-amber-500 px-3.5 py-2 text-white text-sm font-semibold shadow"
        >
          🏆 {getLabel(LBL.leaderboard, lang)}
        </Link>
        <Link
          href={`/${lang}/friends`}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-700/90 hover:bg-slate-700 px-3.5 py-2 text-white text-sm font-semibold shadow"
        >
          👥 {getLabel(LBL.friends, lang)}
        </Link>
      </div>
    </div>
  </div>
</div>
{/* App Android (TWA): niente push nella v1, niente pacchetti/acquisti (consumption-only) */}
{!isTwa && <PushNotificationCard lang={lang} />}
{!isTwa && <ChristmasProfileStatus lang={lang} />}
{!isTwa && <NewYearProfileStatus lang={lang} />}
{!isTwa && (
  <div id="my-packages">
    <MyPackages lang={lang} />
  </div>
)}
{/* Gestione abbonamento: anche con un pagamento da regolarizzare, quando Premium non e' attivo */}
{(user?.premium || paymentRecovery) && (
  <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <div className="text-sm font-semibold text-slate-900">
          ⭐{" "}
          {lang === "it"
            ? "Il tuo abbonamento"
            : lang === "fr"
            ? "Votre abonnement"
            : lang === "es"
            ? "Tu suscripción"
            : "Your subscription"}
        </div>

        {subStatus?.status === "trialing" && subStatus.trialEnd && (
          <div className="mt-1 text-sm text-blue-700">
            🎁{" "}
            {lang === "it"
              ? `Prova gratuita fino al ${new Date(subStatus.trialEnd).toLocaleDateString("it-IT")}`
              : lang === "fr"
              ? `Essai gratuit jusqu'au ${new Date(subStatus.trialEnd).toLocaleDateString("fr-FR")}`
              : lang === "es"
              ? `Prueba gratuita hasta el ${new Date(subStatus.trialEnd).toLocaleDateString("es-ES")}`
              : `Free trial until ${new Date(subStatus.trialEnd).toLocaleDateString("en-US")}`}
          </div>
        )}

        {subStatus?.cancelAtPeriodEnd && subStatus.currentPeriodEnd && (
          <div className="mt-1 text-sm text-red-700">
            ⚠️{" "}
            {lang === "it"
              ? `Cancellazione programmata per il ${new Date(subStatus.currentPeriodEnd).toLocaleDateString("it-IT")}`
              : `Cancellation scheduled for ${new Date(subStatus.currentPeriodEnd).toLocaleDateString("en-US")}`}
          </div>
        )}

        {subStatus?.status === "active" && !subStatus?.cancelAtPeriodEnd && (
          <div className="mt-1 text-sm text-slate-600">
            {lang === "it" ? "Abbonamento attivo" : lang === "fr" ? "Abonnement actif" : lang === "es" ? "Suscripción activa" : "Subscription active"}
          </div>
        )}

        {paymentRecovery && (
          <PaymentRecoveryNotice lang={lang} message="body" failed={portalError} />
        )}

        {portalError && !paymentRecovery && (
          <p role="alert" className="mt-2 text-sm text-red-700">{recoveryCopy(lang).error}</p>
        )}
      </div>

      {/* App Android (TWA): il portale Stripe non e' raggiungibile (consumption-only) */}
      {!isTwa && (
      <button
        type="button"
        onClick={handleManageSubscription}
        disabled={portalLoading}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-white text-sm font-semibold shadow disabled:opacity-50 whitespace-nowrap"
      >
        ⚙️{" "}
        {portalLoading
          ? "..."
          : paymentRecovery
          ? recoveryCopy(lang).cta
          : lang === "it"
          ? "Gestisci abbonamento"
          : lang === "fr"
          ? "Gérer l'abonnement"
          : lang === "es"
          ? "Gestionar suscripción"
          : "Manage subscription"}
      </button>
      )}
    </div>
  </div>
)}
{/* Recesso: distinto dalla gestione del rinnovo, visibile anche a chi non ha piu' l'abbonamento. */}
<div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
  <p className="text-sm text-slate-700">{WITHDRAW_COPY[lang].notCancel}</p>
  <Link
    href={WITHDRAW_PATH[lang]}
    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-2 border-slate-900 px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
  >
    {WITHDRAW_LABEL[lang]}
  </Link>
</div>

      {/* Streak status */}
{(() => {
  // Lo streak backend è calcolato sul calendario civile Europe/Rome (v. quizRoutes.js),
  // quindi il confronto qui deve usare lo stesso fuso, non l'UTC del browser.
  const STREAK_TZ = "Europe/Rome";
  const romeDateStr = (d: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: STREAK_TZ }).format(d);
  const today = romeDateStr(new Date());
  const yesterday = romeDateStr(new Date(Date.now() - 86400000));
  const last = streak.lastActivityDate?.slice(0, 10) ?? null;
  const atRisk = streak.current > 0 && last === yesterday;
  const safe = last === today;
  return atRisk ? (
    <div className="col-span-2 md:col-span-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">
      ⚠️ {lang === "it" ? `Hai una serie di ${streak.current} giorni — fai un quiz oggi per non perderla!` : lang === "fr" ? `Vous avez une série de ${streak.current} jours — faites un quiz aujourd'hui pour ne pas la perdre !` : lang === "es" ? `Tienes una racha de ${streak.current} días — ¡haz un quiz hoy para no perderla!` : `You have a ${streak.current}-day streak — do a quiz today to keep it!`}
    </div>
  ) : safe ? (
    <div className="col-span-2 md:col-span-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
      ✅ {lang === "it" ? "Streak al sicuro per oggi!" : lang === "fr" ? "Série en sécurité pour aujourd'hui !" : lang === "es" ? "¡Racha a salvo por hoy!" : "Streak safe for today!"}
    </div>
  ) : null;
})()}

{/* Stat cards */}
<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
  <StatCard
    label={getLabel(LBL.streak, lang)}
    value={`${streak.current} ${
      lang === "it"
        ? streak.current === 1
          ? "giorno"
          : "giorni"
        : lang === "fr"
        ? streak.current === 1
          ? "jour"
          : "jours"
        : "days"
    }`}
  />
  <StatCard
    label={getLabel(LBL.bestStreak, lang)}
    value={`${streak.record} ${
      lang === "it"
        ? streak.record === 1
          ? "giorno"
          : "giorni"
        : lang === "fr"
        ? streak.record === 1
          ? "jour"
          : "jours"
        : "days"
    }`}
  />
         <div>
  <StatCard
    label={getLabel(LBL.average, lang)}
    value={overallAverage ? `${overallAverage}%` : "—"}
  />
  <p className="mt-1 text-[11px] leading-tight text-slate-500">
    {getLabel(LBL.avgNote, lang)}
    {testAttemptsCount > 0 && (
      <>
        {" "}
        {getLabel(LBL.testAttemptsExcluded, lang).replace(
          "{n}",
          String(testAttemptsCount)
        )}
      </>
    )}
  </p>
</div>


         <StatCard
  label={getLabel(LBL.badges, lang)}
  value={earnedBadges.length}
/>
<StatCard
  label={lang === "it" ? "🎯 Quiz totali" : lang === "fr" ? "🎯 Quiz au total" : lang === "es" ? "🎯 Quiz totales" : "🎯 Total quizzes"}
  value={validHistory.length}
/>
        </div>
{/* Obiettivo esame */}
{examGoals.length > 0 && examGoals.map((goal) => {
  const today = new Date();
  const examDay = new Date(goal.exam_date);
  const daysLeft = Math.ceil((examDay.getTime() - today.getTime()) / 86400000);
  const urgentColor = daysLeft <= 7
    ? "border-red-200 bg-red-50"
    : daysLeft <= 30
    ? "border-amber-200 bg-amber-50"
    : "border-emerald-200 bg-emerald-50";
  const textColor = daysLeft <= 7
    ? "text-red-800"
    : daysLeft <= 30
    ? "text-amber-800"
    : "text-emerald-800";
  const emoji = daysLeft <= 7 ? "🚨" : daysLeft <= 30 ? "⏳" : "🎯";

  return (
    <div key={goal.id} className={`rounded-2xl border p-4 ${urgentColor}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className={`text-sm font-semibold ${textColor}`}>
            {emoji} {lang === "it" ? "Obiettivo esame" : lang === "fr" ? "Objectif examen" : lang === "es" ? "Objetivo examen" : "Exam goal"}
            {" — "}{goal.certification_name}
          </div>
          <div className={`mt-1 text-2xl font-extrabold ${textColor}`}>
            {daysLeft <= 0
              ? (lang === "it" ? "Oggi!" : lang === "fr" ? "Aujourd'hui !" : lang === "es" ? "¡Hoy!" : "Today!")
              : `${daysLeft} ${lang === "it" ? daysLeft === 1 ? "giorno" : "giorni" : lang === "fr" ? daysLeft === 1 ? "jour" : "jours" : lang === "es" ? daysLeft === 1 ? "día" : "días" : daysLeft === 1 ? "day" : "days"}`}
          </div>
          <div className={`text-xs mt-0.5 ${textColor} opacity-70`}>
            {examDay.toLocaleDateString(lang === "it" ? "it-IT" : lang === "fr" ? "fr-FR" : lang === "es" ? "es-ES" : "en-US", { day: "2-digit", month: "long", year: "numeric" })}
          </div>
        </div>
        <button
          type="button"
          onClick={() => deleteExamGoal(goal.certification_id)}
          className={`text-xs underline underline-offset-2 opacity-60 hover:opacity-100 ${textColor}`}
        >
          {lang === "it" ? "Rimuovi" : lang === "fr" ? "Supprimer" : lang === "es" ? "Eliminar" : "Remove"}
        </button>
      </div>
    </div>
  );
})}

{/* Aggiungi obiettivo esame */}
{showAddGoal ? (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="text-sm font-semibold text-slate-900 mb-3">
      🎯 {lang === "it" ? "Imposta obiettivo esame" : lang === "fr" ? "Définir un objectif d'examen" : lang === "es" ? "Establecer objetivo de examen" : "Set exam goal"}
    </div>
    <div className="flex flex-col sm:flex-row gap-2">
      <select
        className="flex-1 border rounded-lg px-3 py-2 text-sm"
        value={goalCertId}
        onChange={(e) => setGoalCertId(e.target.value)}
      >
        <option value="">{lang === "it" ? "Seleziona certificazione" : lang === "fr" ? "Sélectionner la certification" : lang === "es" ? "Seleccionar certificación" : "Select certification"}</option>
        {examGoalCerts.map((c) => (
          <option key={c.id} value={String(c.id)}>{c.name}</option>
        ))}
      </select>
      <input
        type="date"
        className="border rounded-lg px-3 py-2 text-sm"
        value={goalDate}
        min={new Date().toISOString().slice(0, 10)}
        onChange={(e) => setGoalDate(e.target.value)}
      />
      <button
        type="button"
        onClick={saveExamGoal}
        disabled={!goalCertId || !goalDate}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
      >
        {lang === "it" ? "Salva" : lang === "fr" ? "Sauvegarder" : lang === "es" ? "Guardar" : "Save"}
      </button>
      <button
        type="button"
        onClick={() => setShowAddGoal(false)}
        className="text-sm text-slate-500 underline"
      >
        {lang === "it" ? "Annulla" : lang === "fr" ? "Annuler" : lang === "es" ? "Cancelar" : "Cancel"}
      </button>
    </div>
  </div>
) : (
  <button
    type="button"
    onClick={() => setShowAddGoal(true)}
    className="w-full rounded-2xl border border-dashed border-slate-300 bg-white py-3 text-sm font-semibold text-slate-500 hover:border-slate-400 hover:text-slate-700 transition"
  >
    + {lang === "it" ? "Aggiungi obiettivo esame" : lang === "fr" ? "Ajouter un objectif d'examen" : lang === "es" ? "Añadir objetivo de examen" : "Add exam goal"}
  </button>
)}



{weakAreas.length > 0 && (
  <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
    <h3 className="text-lg font-bold text-slate-900">
      🎯 Aree da migliorare
    </h3>

    <p className="mt-1 text-sm text-slate-600">
      Argomenti dove hai accumulato più errori nei quiz.
    </p>

    <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
     {weakAreas.slice(0, 5).map((area) => {
  const topicPageHref =
    lang === "en"
      ? `/certifications/${area.certification_slug}/${area.topic_slug}`
      : lang === "es"
        ? `/es/certificaciones/${area.certification_slug}/${area.topic_slug}`
        : `/${lang}/certificazioni/${area.certification_slug}/${area.topic_slug}`;

  return (
    <div
      key={`${area.certification_id}-${area.topic_id}`}
      className="rounded-xl border border-slate-200 bg-slate-50 p-3"
    >
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {area.certification_name}
      </div>

      <div className="mt-1 font-bold text-slate-900">
        {area.topic_title}
      </div>

      <div className="mt-2 text-sm text-slate-600">
        🔥 {area.wrongs} errori • {area.questions_with_errors} domande coinvolte
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden">
  <div
    className="h-full rounded-full bg-red-500"
    style={{
      width: `${Math.min(100, Math.round((area.wrongs / Math.max(...weakAreas.map(a => a.wrongs), 1)) * 100))}%`,
    }}
  />
</div>
      <Link
        href={topicPageHref}
        className="mt-3 inline-flex text-sm font-semibold text-blue-700 hover:underline"
      >
        Allenati su questo argomento →
      </Link>
    </div>
  );
})}
        </div>
  </div>
)}
        {/* Badge */}
<div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
  <div className="flex items-center justify-between gap-3">
    <h3 className="text-lg font-semibold mb-2">
      {getLabel(LBL.earnedBadges, lang)}{" "}
      <span className="ml-2 text-sm font-normal text-slate-500">
        ({earnedBadges.length}/{allBadges.length})
      </span>
    </h3>

    {allBadges.length > BADGES_COLLAPSED && (
      <button
        type="button"
        onClick={() => setShowAllBadges((v) => !v)}
        className="text-sm font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4"
      >
        {showAllBadges
          ? getLabel(LBL.showLess, lang)
          : getLabel(LBL.showMore, lang)}
      </button>
    )}
  </div>

  {!earnedBadges.length ? (
    <p className="text-sm text-slate-600">
      {getLabel(LBL.earnHint, lang)}
    </p>
  ) : null}

  <ul className="grid [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))] gap-3 mt-2">
    {visibleBadges.map((b, i) => (
      <li
        key={`badge-${b.id ?? "x"}-${i}`}

        className={[
          "flex items-center gap-3 rounded-xl border p-3 transition",
          b.earned
            ? "border-slate-200 bg-slate-50/70"
            : "border-slate-200 bg-white opacity-70 grayscale",
        ].join(" ")}
        title={
          b.earned
            ? getLabel(LBL.badgeUnlocked, lang)
            : getLabel(LBL.badgeLockedHint, lang)
        }
      >
        <div
          className={[
            "size-12 rounded-lg grid place-items-center ring-1 ring-black/5",
            b.earned ? "bg-white text-slate-500" : "bg-slate-100 text-slate-400",
          ].join(" ")}
        >
          {b.earned ? "🏅" : "🔒"}
        </div>

        <div className="min-w-0 flex-1">
          <span className="text-sm font-medium leading-tight line-clamp-2">
            {b.title}
          </span>

          {!b.earned && (
            <div className="mt-0.5 text-xs text-slate-500">
              {getLabel(LBL.badgeNotEarned, lang)}
            </div>
          )}
        </div>
      </li>
    ))}
  </ul>
</div>


  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
  {/* Colonna destra: filtro certificazione + grafico (PRIMA in mobile, DESTRA in desktop) */}
  <div className="order-1 lg:order-2 space-y-6">
    <FiltersAndStats
      lang={lang}
      certs={certs}
      selectedCertId={selectedCertId}
      setSelectedCertId={setSelectedCertId}
      stats={certStats}
      improvement={improvement}
    />

  {/* 🎯 Readiness: quanto manca all’esame */}
{selectedCertNumeric ? (
  <ReadinessCard
    certificationId={selectedCertNumeric}
    title={getLabel(LBL.readinessTitle, lang)}
    lang={lang}
  />
) : (
  <div className="rounded-2xl border border-slate-200 bg-white p-4">
    <div className="text-sm font-semibold text-slate-900">
      {getLabel(LBL.readinessTitle, lang)}
    </div>
    <div className="mt-2 text-sm text-slate-600">
      {getLabel(LBL.readinessSelectHint, lang)}
    </div>
  </div>
)}



  
    {/* Grafico andamento punteggi per la selezione corrente */}
    <PerformanceChart lang={lang} rows={validHistory} dtf={dtf} />
  </div>

  {/* Colonna sinistra: storico + tabella categorie (SECONDA in mobile, SINISTRA in desktop) */}
  <div className="order-2 lg:order-1 lg:col-span-2 space-y-6">
    {/* Storico filtrato in base alla certificazione selezionata */}
    <HistoryGrid lang={lang} rows={filteredHistory} dtf={dtf} />

    {/* Progresso per categoria */}
    <CategoryTable lang={lang} rows={categoryProgress} />
  </div>
</div>

      </div>
    </div>
  );
};

export default ProfileClient;


// ——— Mini componenti ———
const StatCard: FC<{ label: string; value: string | number }> = ({
  label,
  value,
}) => (
  <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 p-4">
    <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
      {label}
    </div>
    <div className="text-xl font-extrabold mt-0.5">{value}</div>
  </div>
);

const HistoryGrid: FC<{
  lang: Locale;
  rows: QuizHistoryRow[];
  dtf: Intl.DateTimeFormat;
}> = ({ lang, rows, dtf }) => {
  const tNoDate = getLabel(LBL.dateMissing, lang);
  const tHistory = getLabel(LBL.history, lang);
  const tMixed = getLabel(LBL.mixedQuiz, lang);

  // ✅ Collassa lo storico (default compatto)
  const HISTORY_COLLAPSED = 6; // metti 4 se vuoi ancora più corto su mobile
  const [showAllHistory, setShowAllHistory] = useState(false);

  const rowsToShow = useMemo(() => {
    return showAllHistory ? rows : rows.slice(0, HISTORY_COLLAPSED);
  }, [rows, showAllHistory]);

  const hasMoreHistory = rows.length > HISTORY_COLLAPSED;

  if (!rows.length) {
    return (
      <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
        <h2 className="text-lg font-semibold mb-3">📝 {tHistory}</h2>
        <p className="italic text-gray-600">{getLabel(LBL.noHistory, lang)}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-lg font-semibold">📝 {tHistory}</h2>

        {hasMoreHistory && (
          <button
            type="button"
            onClick={() => setShowAllHistory((v) => !v)}
            className="text-sm font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4"
          >
            {showAllHistory
              ? getLabel(LBL.showLess, lang)
              : getLabel(LBL.showMore, lang)}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {rowsToShow.map((ex, i) => {
          const percent = computePercent(ex);
          const shown = percent == null ? "—" : `${percent}%`;

          const total = toNumFlexible(ex.total_questions, 0);
          const correct = toNumFlexible(ex.correct_answers, 0);

          const raw = ex.created_at || ex.date || null;
          const formatted = raw ? dtf.format(new Date(raw)) : tNoDate;

          const color =
            percent == null
              ? "bg-slate-50 ring-slate-200"
              : percent >= 80
              ? "bg-green-50 ring-green-200"
              : percent >= 60
              ? "bg-yellow-50 ring-yellow-200"
              : "bg-red-50 ring-red-200";

          return (
            <div
              key={ex.id ?? i}
              className={`rounded-xl p-3 ring-1 shadow-sm ${color}`}
            >
              <div className="font-semibold text-sm mb-1 truncate">
                {typeof ex.quiz_id === "number" && ex.quiz_id < 0
                  ? `🧩 ${tMixed}`
                  : ex.certification_name || "—"}
              </div>
              <div className="text-xs opacity-70">{formatted}</div>
              <div className="mt-1 text-sm">
                ({correct} / {total})
              </div>
              <div className="text-lg font-extrabold">{shown}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};


// 📈 Grafico andamento punteggi in base allo storico filtrato
const PerformanceChart: FC<{
  lang: Locale;
  rows: QuizHistoryRow[];
  dtf: Intl.DateTimeFormat;
}> = ({ lang, rows, dtf }) => {
  if (!rows.length) return null;

  // Costruiamo dataset: ultimi 10 tentativi con percentuale valida
  const data = rows
    .map((ex) => {
      const pct = computePercent(ex);
      if (pct == null) return null;

      const raw = ex.created_at || ex.date || null;
      const label = raw ? dtf.format(new Date(raw)) : "#";

      return {
        label,
        value: pct,
      };
    })
    .filter((d): d is { label: string; value: number } => !!d)
    .slice(-10); // ultimi 10

  if (!data.length) return null;

  const title = getLabel(LBL.trendTitle, lang);

  return (
  <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
    <h3 className="text-lg font-semibold mb-2">📈 {title}</h3>

    {Array.isArray(data) && data.length > 1 ? (
      <div className="h-52 min-h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Line type="monotone" dataKey="value" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    ) : (
      <p className="text-sm text-slate-500">—</p>
    )}
  </div>
);
};

const FiltersAndStats: FC<{
  lang: Locale;
  certs: CertRow[];
  selectedCertId: string;
  setSelectedCertId: (v: string) => void;
  stats: CertStat;
  improvement: number | null;
}> = ({ lang, certs, selectedCertId, setSelectedCertId, stats, improvement }) => (
  <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4 space-y-3">
    <div>
      <label className="block font-semibold mb-1">
        📚 {getLabel(LBL.selectCert, lang)}
      </label>
      <select
        className="w-full border px-3 py-2 rounded"
        value={selectedCertId}
        onChange={(e) => setSelectedCertId(e.target.value)}
      >
        <option value="">{getLabel(LBL.all, lang)}</option>
        {(Array.isArray(certs) ? certs : []).map((c) => (
          <option key={c.id} value={String(c.id)}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
    {stats && stats.total_exams > 0 && (
      <ul className="text-sm list-disc list-inside pt-1">
        <li>
          {getLabel(LBL.simulations, lang)}: {stats.total_exams}
        </li>
        <li>
          {getLabel(LBL.highest, lang)}: {stats.max_score}%
        </li>
        <li>
          {getLabel(LBL.avgScore, lang)}:{" "}
          {Number(stats.average_score).toFixed(1)}%
        </li>
        {improvement != null && (
          <li>
            {lang === "it" ? "Miglioramento" : lang === "fr" ? "Progression" : lang === "es" ? "Mejora" : "Improvement"}:{" "}
            <span className={improvement >= 0 ? "text-emerald-600 font-semibold" : "text-red-500 font-semibold"}>
              {improvement >= 0 ? "+" : ""}{Math.round(improvement)}%
            </span>
          </li>
        )}
      </ul>
    )}
  </div>
);
const CategoryTable: FC<{ lang: Locale; rows: CategoryProgressRow[] }> = ({
  lang,
  rows,
}) => {
  if (!rows.length) return null;
  return (
    <div className="rounded-2xl bg-white shadow ring-1 ring-black/5 p-4">
      <h3 className="font-bold text-lg mb-2">
        📚 {getLabel(LBL.byCategory, lang)}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-blue-50 text-blue-900">
            <tr>
              <th className="text-left px-3 py-2">
                {getLabel(LBL.category, lang)}
              </th>
              <th className="text-center px-3 py-2">Quiz</th>
              <th className="text-center px-3 py-2">Topic</th>
              <th className="text-center px-3 py-2">
                {getLabel(LBL.questions, lang)}
              </th>
              <th className="text-center px-3 py-2">%</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r, i) => {
              const percent =
                r.total_topics > 0
                  ? Math.round((r.quizTaken / r.total_topics) * 100)
                  : 0;
              return (
                <tr key={i} className="odd:bg-white even:bg-slate-50">
                  <td className="px-3 py-2">{r.category}</td>
                  <td className="text-center px-3 py-2">
                    {r.quizTaken}
                  </td>
                  <td className="text-center px-3 py-2">
                    {r.total_topics}
                  </td>
                  <td className="text-center px-3 py-2">
                    {r.totalQuestions}
                  </td>
                  <td className="text-center px-3 py-2">
                    <div className="text-xs font-medium mb-1">
                      {percent}%
                    </div>
                    <div className="w-full bg-gray-200 rounded h-1.5">
                      <div
                        className="h-1.5 rounded bg-blue-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
