import { resolveQuizInventory, unavailableQuizLabels } from "@/lib/quiz-availability";
// src/components/CertificationPage.tsx
import { isAi103Slug } from "@/lib/ai103-public-copy";
import Image from "next/image";
import Link from "next/link";
import type {
  CertificationData,
  LocalizedText,
  CertificationTopic,
  GuideSection,
} from "@/certifications/types";
import CertificationPracticeBox from "@/components/certifications/CertificationPracticeBox";
import StudyMaterialGrid from "@/components/certification/StudyMaterialGrid";
import { isEipassStandardSlug, EIPASS_STANDARD_PACKAGE_NAME, EIPASS_STANDARD_PACKAGE_SCOPE_NOTE } from "@/lib/eipass-standard";
import { EipassStandardPointer, EipassUserPointer } from "@/components/certification/EipassStandardComingSoon";
import EipassStandardModules from "@/components/certification/EipassStandardModules";
import PremiumResourcesCta from "@/components/certification/PremiumResourcesCta";
import CertificationPackageOffers from "@/components/certification/CertificationPackageOffers";
import ContentUpdateBadge from "@/components/certification/ContentUpdateBadge";
import { getActiveContentBadge, type ContentUpdate } from "@/lib/content-update-badges";
import ExamBlueprintCard from "@/components/certification/ExamBlueprintCard";
import UpcomingTopics from "@/components/certification/UpcomingTopics";
import { getUpcomingTopics } from "@/certifications/upcoming-topics";
import type { CertificationResources } from "@/lib/data";
import { certificationsPath, certPath, guidePath, interactiveLabsPath, mapsPath, offensiveSecurityPath } from "@/lib/paths";
import ContextualLeadMagnetBox from "@/components/newsletter/ContextualLeadMagnetBox";
import StructuredData from "@/components/StructuredData";
import CertificationAnalytics from "@/components/analytics/CertificationAnalytics";
import TopicIntro from "@/components/TopicIntro";
import { resolveQuestionCountTokens } from "@/lib/question-count-tokens";
import { practiceTopicCoverage, practiceTopicLimit } from "@/lib/practice-topic-coverage";
import { EIPASS_USER_COPY } from "@/lib/eipass-user-release";
import ChristmasCertCard from "@/components/promo/ChristmasCertCard";
import { icdlPackageNote, isIcdlSlug, packageCertificationName } from "@/lib/icdl-package";
import { isPl300Slug, pl300PackageNote } from "@/lib/pl300-package";
import { isNetworkPlusSlug, networkPlusPackageNote } from "@/lib/network-plus-package";
import Pl300LabCsvDownload from "@/components/certification/Pl300LabCsvDownload";
import { CCNA_EN_RELATED_RESOURCES, CCNA_EN_RELATED_RESOURCES_TITLE, CCNA_EN_REVIEWS_LINK } from "@/lib/ccna-en-related-resources";
type Lang = "it" | "en" | "fr" | "es";

type TopicLinkItem = {
  title: LocalizedText | string;
  slug?: Partial<Record<Lang, string>>;
};
type DbTopicLink = {
  title: string;
  slug: string;
};
/* -------------------- i18n helpers -------------------- */
// Etichetta tradotta per lo stato editoriale "needs-review": non si mostra mai
// la stringa tecnica. Gli altri stati mantengono il comportamento esistente.
const NEEDS_REVIEW_NOTICE_LABEL: Record<Lang, string> = {
  it: "Aggiornamento in corso",
  en: "Update in progress",
  fr: "Mise à jour en cours",
  es: "Actualización en curso",
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(/\/+$/, "");
const CERT_LIST_LABEL: Record<Lang, string> = {
  it: "Certificazioni",
  en: "Certifications",
  fr: "Certifications",
  es: "Certificaciones",
};

function pickLabel(obj: LocalizedText | string | undefined, lang: Lang): string {
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  return obj[lang] ?? obj.it ?? obj.en ?? obj.fr ?? obj.es ?? "";
}

function isLocalizedArray<T>(v: unknown): v is Readonly<Record<Lang, ReadonlyArray<T>>> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const rec = v as Record<string, unknown>;
  return (["it", "en", "fr", "es"] as const).some((k) => Array.isArray(rec[k]));
}

function getList<T>(rec: Readonly<Record<Lang, ReadonlyArray<T>>> | undefined, lang: Lang): T[] {
  if (!rec) return [];
  const list = rec[lang] ?? rec.it ?? rec.en ?? rec.fr ?? rec.es ?? ([] as readonly T[]);
  return Array.isArray(list) ? [...list] : [];
}
/** Conteggio per lingua dal backend; `undefined` = SCONOSCIUTO (non zero). */
function getQuestionCountByLang(data: CertificationData, lang: Lang): number | undefined {
  const counts = (data as CertificationData & {
    questionCountByLang?: Partial<Record<Lang, number>>;
    questionCount?: number;
  }).questionCountByLang;

  return (
    counts?.[lang] ??
    (data as CertificationData & { questionCount?: number }).questionCount ??
    undefined
  );
}
function isTopicLinkItem(value: unknown): value is TopicLinkItem {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return "title" in value;
}

function isLocalizedText(value: unknown): value is LocalizedText {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const rec = value as Record<string, unknown>;
  return (
    typeof rec.it === "string" &&
    typeof rec.en === "string" &&
    typeof rec.fr === "string" &&
    typeof rec.es === "string"
  );
}

function toLocalizedText(topic: CertificationTopic): LocalizedText {
  if (typeof topic === "string") {
    return {
      it: topic,
      en: topic,
      fr: topic,
      es: topic,
    };
  }

  if (isTopicLinkItem(topic)) {
    if (typeof topic.title === "string") {
      return {
        it: topic.title,
        en: topic.title,
        fr: topic.title,
        es: topic.title,
      };
    }

    return topic.title;
  }

  if (isLocalizedText(topic)) {
    return topic;
  }

  return {
    it: "",
    en: "",
    fr: "",
    es: "",
  };
}

const startQuizLabels = {
  it: { cta: "Inizia il quiz gratuito", note: "Puoi iniziare gratis; l'accesso completo dipende dal tuo piano." },
  en: { cta: "Start the free quiz", note: "You can start for free; full access depends on your plan." },
  fr: { cta: "Commencer le quiz gratuit", note: "Vous pouvez commencer gratuitement ; l'accès complet dépend de votre formule." },
  es: { cta: "Empezar el quiz gratis", note: "Puedes empezar gratis; el acceso completo depende de tu plan." },
} as const;

/* -------------------- componente -------------------- */
export default function CertificationPage({
  lang,
  data,
  dbTopics = [],
  hasScenarios = false,
  resources = null,
  contentUpdates,
}: {
  lang: Lang;
  data: CertificationData;
  dbTopics?: DbTopicLink[];
  hasScenarios?: boolean;
  resources?: CertificationResources | null;
  /** Registro letto dalla vista server; assente = solo quello statico. */
  contentUpdates?: ReadonlyArray<ContentUpdate>;
}) {
  const {
    title,
    description,
    topics = [],
    level,
    imageUrl,
    extraContent,
    imageSide = "left",
    examBlueprint,
    lifecycleStatus,
    lifecycleNotice,
  } = data;

  // Inventario: conteggio per lingua del dettaglio; se manca (API in errore) si
  // usa quello di `resources`; se manca anche questo e' SCONOSCIUTO, non zero.
  const inventory = resolveQuizInventory(
    getQuestionCountByLang(data, lang),
    resources?.quiz?.questionCount
  );
  const questionCount = inventory.state === "available" ? inventory.count : 0;
  // I testi del registry possono contenere `{questionCount}`: si risolve col
  // conteggio live (o col fallback indicato nel segnaposto).
  const withLiveCount = (text: string) =>
    resolveQuestionCountTokens(text, inventory.state === "available" ? inventory.count : undefined, lang);

  const pageTitle = withLiveCount(pickLabel(title, lang) || "Certification");
  const pageDescription = withLiveCount(pickLabel(description, lang));
  // Solo uno zero confermato dal backend nasconde la pratica; "sconosciuto" no.
  const hasQuestions = inventory.state !== "zero";

const questionLabel = {
  it: "domande",
  en: "questions",
  fr: "questions",
  es: "preguntas",
}[lang];

  const levelText =
    pickLabel(
      level ?? { it: "Principiante", en: "Beginner", fr: "Débutant", es: "Principiante" },
      lang
    ) || "";

  // ✅ Topic box:
// Usa SOLO i topic reali dal DB per creare i link.
// Se il DB non restituisce topic, mostra i topic statici SENZA link
// per evitare slug legacy/404 dai file src/certifications/data/*.ts.
const pageTopics =
  dbTopics.length > 0
    ? dbTopics
        .map((t) => ({
          label: t.title,
          href: t.slug
            ? `${certPath(lang, data.slug)}/${t.slug}`
            : null,
        }))
        .filter((t) => t.label)
    : topics
        .map((t) => ({
          label: pickLabel(toLocalizedText(t), lang),
          href: null as string | null,
        }))
        .filter((t) => t.label);
        
  // ✅ Practice box: normalizza sempre al formato LocalizedText
  const practiceBoxTopics = practiceTopicCoverage(
    data.slug,
    dbTopics.map((t) => t.title),
    topics.map((t) => toLocalizedText(t))
  );

  const learn = isLocalizedArray<string>(extraContent?.learn)
    ? getList<string>(extraContent.learn, lang)
    : [];

  const whyChoose = isLocalizedArray<string>(extraContent?.whyChoose)
    ? getList<string>(extraContent.whyChoose, lang)
    : [];

  const currentCertification = isLocalizedArray<string>(extraContent?.currentCertification)
    ? getList<string>(extraContent.currentCertification, lang).map(withLiveCount)
    : [];

  const guideSections = isLocalizedArray<GuideSection>(extraContent?.guideSections)
    ? getList<GuideSection>(extraContent.guideSections, lang).filter(
        (s) => s?.title && ((s.paragraphs?.length ?? 0) > 0 || (s.items?.length ?? 0) > 0)
      )
    : [];

  type FaqItem = { q: string; a: string };
  const faqRaw =isLocalizedArray<FaqItem>(extraContent?.faq)
    ? getList<FaqItem>(extraContent.faq, lang)
    : [];

  type RefItem = { text: string; url: string };
  const examRefsRaw = isLocalizedArray<RefItem>(extraContent?.examReference)
    ? getList<RefItem>(extraContent.examReference, lang)
    : [];

  const faq = faqRaw.map((f) => ({ q: f?.q ?? "", a: f?.a ?? "" })).filter((x) => x.q || x.a);
  const examRefs = examRefsRaw.map((r) => ({ text: r?.text ?? "", url: r?.url }));

  // JSON-LD: Course (solo se abbiamo una description reale, non il placeholder "Certification")
  const courseLd = pageDescription
    ? ({
        "@context": "https://schema.org",
        "@type": "Course",
        name: pageTitle,
        description: pageDescription,
        provider: {
          "@type": "Organization",
          name: "CertifyQuiz",
          sameAs: "https://certifyquiz.com",
        },
        inLanguage: lang,
      } as const)
    : null;

  // JSON-LD: percorso Home > Certificazioni > certificazione, sugli URL canonici.
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "CertifyQuiz", path: lang === "en" ? "/" : `/${lang}` },
      { name: CERT_LIST_LABEL[lang], path: certificationsPath(lang) },
      { name: pageTitle, path: certPath(lang, data.slug) },
    ].map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };

  // JSON-LD: FAQPage — solo le FAQ con sia domanda che risposta, e solo se la
  // sezione FAQ è effettivamente visibile in pagina (stessa condizione sotto)
  const faqForLd = faq.filter((f) => f.q && f.a);
  const faqLd =
    faqForLd.length > 0
      ? ({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqForLd.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.a,
            },
          })),
        } as const)
      : null;

  const basePath = lang === "en" ? "" : `/${lang}`;

  const prioritySeoLinks = (() => {
    if (data.slug === "ccna") {
      return {
        title: { it: "Continua il percorso CCNA", en: "Continue your CCNA preparation", fr: "Poursuivre votre préparation CCNA", es: "Continúa tu preparación CCNA" }[lang],
        links: [
          { label: { it: "Roadmap networking", en: "Network engineer and CCNA roadmap", fr: "Roadmap networking et CCNA", es: "Roadmap networking y CCNA" }[lang], href: lang === "en" ? "/roadmap-networking" : `/${lang}/roadmap-networking` },
          { label: { it: "Simulazione esame CCNA", en: "CCNA 200-301 mock test", fr: "Examen blanc CCNA 200-301", es: "Simulacro CCNA 200-301" }[lang], href: `/${lang}/quiz/ccna/mock-exam` },
        ],
      };
    }
    if (data.slug === "isc2-cc") {
      return {
        title: { it: "Continua il percorso ISC2 CC", en: "Continue your ISC2 CC preparation", fr: "Poursuivre votre préparation ISC2 CC", es: "Continúa tu preparación ISC2 CC" }[lang],
        links: [
          { label: { it: "Roadmap cybersecurity", en: "Beginner cybersecurity roadmap", fr: "Roadmap cybersécurité débutant", es: "Roadmap de ciberseguridad para principiantes" }[lang], href: lang === "en" ? "/roadmap-cybersecurity" : `/${lang}/roadmap-cybersecurity` },
          { label: { it: "Quiz ISC2 CC", en: "ISC2 CC quiz and practice questions", fr: "Quiz et questions ISC2 CC", es: "Quiz y preguntas ISC2 CC" }[lang], href: `/${lang}/quiz/isc2-cc` },
        ],
      };
    }
    if (data.slug === "ceh") {
      return {
        title: { it: "Continua il percorso offensive security", en: "Continue your offensive security path", fr: "Poursuivre votre parcours offensive security", es: "Continúa tu ruta de offensive security" }[lang],
        links: [
          { label: { it: "Percorso Offensive Security: da CEH al pentesting", en: "Offensive Security Path: from CEH to pentesting", fr: "Parcours Offensive Security : du CEH au pentest", es: "Ruta Offensive Security: de CEH al pentesting" }[lang], href: offensiveSecurityPath(lang) },
          { label: { it: "CEH Offensive Labs", en: "CEH Offensive Labs", fr: "CEH Offensive Labs", es: "CEH Offensive Labs" }[lang], href: `${interactiveLabsPath(lang)}?certification=ceh` },
        ],
      };
    }
    if (data.slug === "comptia-network-plus" || data.slug === "cisco-ccst-networking") {
      return {
        title: { it: "Continua il percorso networking", en: "Continue your networking path", fr: "Poursuivre votre parcours networking", es: "Continúa tu ruta de networking" }[lang],
        links: [
          { label: { it: "Roadmap certificazioni networking", en: "Networking certification roadmap", fr: "Parcours certifications networking", es: "Ruta de certificaciones de networking" }[lang], href: lang === "en" ? "/roadmap-networking" : `/${lang}/roadmap-networking` },
        ],
      };
    }
    return null;
  })();

  const quizHref = data.quizRoute?.[lang] ?? data.quizRoute?.it ?? `${basePath}/quiz/${data.slug}`;
  const reviewsHref = (() => {
  switch (lang) {
    case "it":
      return "/it/ripassi";
    case "en":
      return "/reviews";
    case "fr":
      return "/fr/revisions";
    case "es":
      return "/es/repasos";
  }
})();

  if (process.env.NODE_ENV !== "production" && data.quizRoute) {
    const anyQ = data.quizRoute[lang] || data.quizRoute.it || "";
    if (anyQ && !anyQ.includes(`/quiz/`)) {
      console.warn(`[CertificationPage] quizRoute looks odd for "${data.slug}" → "${anyQ}"`);
    }
  }

  const scenariHref = (() => {
    switch (lang) {
      case "it": return `/it/certificazioni/${data.slug}/scenari`;
      case "en": return `/certifications/${data.slug}/scenarios`;
      case "fr": return `/fr/certifications/${data.slug}/scenarios`;
      case "es": return `/es/certificaciones/${data.slug}/escenarios`;
    }
  })();

  const updateBadge = getActiveContentBadge(data.slug, lang, new Date(), contentUpdates);

  return (
    <>
      <CertificationAnalytics slug={data.slug} language={lang} />
    <>
      {courseLd && <StructuredData id={`ld-cert-course-${data.slug}`} data={courseLd} />}
      {faqLd && <StructuredData id={`ld-cert-faq-${data.slug}`} data={faqLd} />}
      <StructuredData id={`ld-cert-breadcrumb-${data.slug}`} data={breadcrumbLd} />
      <div className="min-h-screen bg-blue-50 flex flex-col items-center pt-6 md:pt-[12vh] md:pb-12 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden p-6">
        {/* Header titolo + logo */}
        <header
          className={`flex items-center justify-center gap-4 sm:gap-6 mb-4 text-center ${
            imageSide === "right" ? "flex-row-reverse" : "flex-row"
          }`}
        >
          {imageUrl ? (
            <div className="shrink-0 bg-blue-100 rounded-xl p-2">
              <Image
                src={imageUrl}
                alt={pageTitle || "Certification"}
                width={96}
                height={96}
                className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain"
              />
            </div>
          ) : null}

          <div className="max-w-full">
            <h1 className="text-3xl font-bold text-blue-900 mb-2 leading-tight">{pageTitle}</h1>
            {levelText && (
              <span className="inline-block bg-orange-700 text-white text-sm font-semibold px-3 py-1 rounded-full">
                🎓 {levelText}
              </span>
            )}
            {updateBadge ? (
              <div className="mt-2">
                <ContentUpdateBadge label={updateBadge.label} />
              </div>
            ) : null}
          </div>
        </header>

        {pageDescription ? (
          <TopicIntro text={pageDescription} className="text-gray-700 mb-4" />
        ) : null}

        {lifecycleStatus && lifecycleStatus !== "active" && lifecycleNotice ? (
          <aside className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950" role="note">
            {lifecycleStatus === "needs-review" ? (
              <strong className="mr-1">{NEEDS_REVIEW_NOTICE_LABEL[lang]}:</strong>
            ) : (
              <strong className="mr-1 uppercase">{lifecycleStatus}:</strong>
            )}
            {pickLabel(lifecycleNotice, lang)}
          </aside>
        ) : null}

        {/* Su mobile il blueprint spinge la prima azione oltre la seconda schermata:
            il pulsante di avvio sta sopra, la card "Quiz" resta nel materiale di studio. */}
        {hasQuestions && (
          <div className="mb-5">
            <div className="flex flex-wrap items-center gap-2">
            <Link
              href={quizHref}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-base font-extrabold text-white shadow hover:bg-blue-700 sm:inline-flex sm:w-auto"
            >
              {startQuizLabels[lang].cta}
            </Link>
            <span id="cert-package-shortcut" className="contents" />
            </div>
            <p className="mt-2 text-xs text-slate-600">{startQuizLabels[lang].note}</p>
          </div>
        )}

        {data.slug === "eipass" && lang === "it" && <EipassStandardPointer />}
        {isEipassStandardSlug(data.slug) && lang === "it" && <EipassUserPointer />}
        {data.slug === "ccna" && <p className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4"><Link className="font-semibold underline" href={lang === "en" ? "/study-path/ccna" : `/${lang}/study-path/ccna`}>{({it:"Scopri quanto sei preparato per il CCNA · 30 domande",en:"Find out how ready you are for the CCNA · 30 questions",fr:"Découvrez où vous en êtes pour le CCNA · 30 questions",es:"Descubre cómo vas de preparación para el CCNA · 30 preguntas"})[lang]}</Link></p>}


        {/* Standard uses the dedicated module list instead of the generic quiz inventory. */}
        {inventory.state === "zero" && !isEipassStandardSlug(data.slug) && <p className="mb-4 text-slate-600">{unavailableQuizLabels[lang]}</p>}
        {/* EIPASS Standard (planned): no study material exists yet, so the generic grid (which always offers the reviews index) is not rendered. */}
        {!isEipassStandardSlug(data.slug) && <StudyMaterialGrid
          quizQuestionCount={inventory.state === "available" ? inventory.count : inventory.state === "zero" ? 0 : undefined}
          quizTopicCount={inventory.state === "zero" ? 0 : dbTopics.length > 0 ? dbTopics.length : undefined}
          lang={lang}
          resources={resources}
          certificationSlug={data.slug}
          quizHref={quizHref}
          reviewsHref={reviewsHref}
          scenariosHref={scenariHref}
          guideHref={
            resources?.guide.available && resources.guide.slug
              ? guidePath(lang, resources.guide.slug)
              : null
          }
          mapsHref={mapsPath(lang)}
          labsHref={`${interactiveLabsPath(lang)}?certification=${encodeURIComponent(data.slug)}`}
        />}

        {isPl300Slug(data.slug) && <Pl300LabCsvDownload lang={lang} />}

        {/* Acquisition primaria: il test viene prima delle offerte e chiede
            l'email solo dopo aver mostrato il risultato. */}
        {hasQuestions && (<ContextualLeadMagnetBox
          lang={lang}
          variant="cert"
          certificationSlug={data.slug}
          quizHref={quizHref}
          className="mb-8"
        />)}

        <ChristmasCertCard lang={lang} slug={data.slug} name={resources?.certificationName || pageTitle} />

        {/* EIPASS Standard: only the Dolphin Study card (shown only when the backend has an active offer), with an
            explicit Italian-only scope note. No Premium CTA: its client-rendered copy promises "complete preparation". */}
        {isEipassStandardSlug(data.slug) && (
          <CertificationPackageOffers
            lang={lang}
            certificationSlug={data.slug}
            freeQuizHref={hasQuestions ? quizHref : undefined}
            resources={null}
            certificationName={EIPASS_STANDARD_PACKAGE_NAME}
            scopeNote={EIPASS_STANDARD_PACKAGE_SCOPE_NOTE}
          />
        )}
        {!isEipassStandardSlug(data.slug) && (
          <>
            <CertificationPackageOffers
              lang={lang}
              certificationSlug={data.slug}
              freeQuizHref={hasQuestions ? quizHref : undefined}
              resources={resources}
              certificationName={data.slug === "eipass" ? EIPASS_USER_COPY.name[lang] : isIcdlSlug(data.slug) || isPl300Slug(data.slug) || isNetworkPlusSlug(data.slug) ? packageCertificationName(data.slug, null, lang) ?? undefined : undefined}
              scopeNote={data.slug === "eipass" ? EIPASS_USER_COPY.packageNote[lang] : icdlPackageNote(data.slug, lang) ?? pl300PackageNote(data.slug, lang) ?? networkPlusPackageNote(data.slug, lang)}
            />

            <PremiumResourcesCta
              lang={lang}
              certificationName={data.slug === "eipass" || isAi103Slug(data.slug) ? pageTitle : resources?.certificationName || pageTitle}
              certificationId={resources?.certificationId ?? null}
              certificationSlug={data.slug}
              hasGuide={!!resources?.guide.available}
              hasMaps={!!resources?.maps.available}
              hasScenarios={hasScenarios}
            />
          </>
        )}

        <ExamBlueprintCard blueprint={examBlueprint} lang={lang} />

        {/* fallback: se l'endpoint aggregato non risponde, il conteggio dal
            registry evita di lasciare la pagina senza alcun numero */}
        {!resources && questionCount > 0 && (
  <div className="mb-6 inline-flex items-center rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-800">
    ✅ {questionCount}+ {questionLabel}
  </div>
)}

        {/* SEO booster */}
        {currentCertification.length > 0 && (
          <section className="mt-4 mb-4 bg-blue-100 p-4 rounded-xl shadow">
            <h2 className="text-lg font-semibold text-blue-800 mb-2">
              {extraContent?.currentCertificationHeading?.[lang] ??
                ({
                  it: "Certificazione attuale",
                  en: "Current certification",
                  fr: "Certification actuelle",
                  es: "Certificación actual",
                } as const)[lang] ??
                "Current certification"}
            </h2>

            <div className="text-sm text-gray-800 space-y-2">
              {currentCertification.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>
        )}

        {/* Practice box */}
        {hasQuestions && (<CertificationPracticeBox
          lang={lang}
          certificationTitle={pickLabel(data.practiceName, lang) || pageTitle}
          quizHref={quizHref}
          topics={practiceBoxTopics}
          maxTopics={practiceTopicLimit(data.slug)}
        />)}

        {prioritySeoLinks && (
          <nav aria-label={prioritySeoLinks.title} className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <h2 className="text-lg font-semibold text-blue-900">{prioritySeoLinks.title}</h2>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {prioritySeoLinks.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="font-semibold text-blue-700 hover:underline">{item.label} →</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {data.slug === "ccna" && lang === "en" && (
          <section aria-labelledby="ccna-related-resources" className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
            <h2 id="ccna-related-resources" className="text-lg font-semibold text-slate-900">{CCNA_EN_RELATED_RESOURCES_TITLE}</h2>
            <ul className="mt-2 space-y-2 text-sm">
              {[...CCNA_EN_RELATED_RESOURCES, CCNA_EN_REVIEWS_LINK].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="font-semibold text-blue-700 hover:underline">{item.label}</Link>
                  <span className="text-slate-600"> — {item.description}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Blocchi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {/* EIPASS Standard (coming soon): the seven official modules, each "Prossimamente" with a disabled button
              instead of the generic checked list (a checkmark would suggest an available module). */}
          {isEipassStandardSlug(data.slug) && (
            <div className="sm:col-span-2">
              <EipassStandardModules />
            </div>
          )}

          {/* Topics */}
          {!isEipassStandardSlug(data.slug) && pageTopics.length > 0 && (
            <div className="bg-blue-100 p-4 rounded-xl shadow">
              <h2 className="text-lg font-semibold text-blue-800 mb-2">
                {extraContent?.topicsHeading?.[lang] ??
                  ({
                    it: "Argomenti dell'esame",
                    en: "Exam Topics",
                    fr: "Sujets de l'examen",
                    es: "Temas del examen",
                  } as const)[lang] ??
                  "Exam Topics"}
              </h2>

              <ul className="list-disc list-inside text-sm text-gray-800 space-y-1">
                {pageTopics.map((t, i) => (
                  <li key={i}>
                    ✅{" "}
                    {t.href ? (
                      <Link href={t.href} className="text-blue-700 hover:underline font-medium">
                        {t.label}
                      </Link>
                    ) : (
                      t.label
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Exam references */}
          {examRefs.length > 0 && (
          <div className="bg-blue-100 p-4 rounded-xl shadow">
              <h2 className="text-lg font-semibold text-blue-800 mb-2">
                {extraContent?.examReferenceHeading?.[lang] ??
                  ({
                    it: "Esami ufficiali di riferimento",
                    en: "Official reference exams",
                    fr: "Examens officiels",
                    es: "Exámenes oficiales",
                  } as const)[lang] ??
                  "Official reference exams"}
              </h2>
              <ul className="list-disc list-inside text-sm text-gray-800 space-y-1">
                {examRefs.map((item, idx) => (
                  <li key={idx}>
                    📘{" "}
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        {item.text}
                      </a>
                    ) : (
                      item.text
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Argomenti ufficiali non ancora disponibili: solo presentazione, non entrano in pageTopics ne' nei conteggi */}
          <UpcomingTopics
            topics={getUpcomingTopics(data.slug, lang, dbTopics.map((t) => t.slug))}
            lang={lang}
          />

          {/* Why choose */}
          {whyChoose.length > 0 && (
            <div className="bg-blue-100 p-4 rounded-xl shadow col-span-full">
              <h2 className="text-lg font-semibold text-blue-800 mb-2">
                {({
                  it: "Perché scegliere questa certificazione",
                  en: "Why choose this certification",
                  fr: "Pourquoi choisir cette certification",
                  es: "Por qué elegir esta certificación",
                } as const)[lang] ?? "Why choose this certification"}
              </h2>
              <ul className="list-disc list-inside text-sm text-gray-800 space-y-1">
                {whyChoose.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Learn */}
        {learn.length > 0 && (
          <section className="mt-4">
            <h2 className="text-lg font-semibold mb-2">
              {({
                it: "Cosa impari",
                en: "What you'll learn",
                fr: "Ce que vous apprendrez",
                es: "Lo que aprenderás",
              } as const)[lang] ?? "What you'll learn"}
            </h2>
            <ul className="list-disc list-inside text-sm text-gray-800 space-y-1">
              {learn.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Sezioni editoriali (come prepararsi, errori comuni, ...) */}
        {guideSections.map((section, idx) => (
          <section key={idx} className="mt-6" aria-labelledby={`guide-section-${idx}`}>
            <h2 id={`guide-section-${idx}`} className="text-lg font-semibold mb-2">
              {section.title}
            </h2>
            {section.paragraphs?.map((p, i) => (
              <p key={i} className="text-sm text-gray-800 mb-2">
                {p}
              </p>
            ))}
            {section.items && section.items.length > 0 && (
              <ul className="list-disc pl-5 text-sm text-gray-800 space-y-1">
                {section.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {/* FAQ */}
        {faq.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-bold mb-2">FAQ</h2>
            <div className="space-y-4">
              {faq.map((f, idx) => (
                <div key={idx}>
                  {f.q ? <p className="font-semibold">{f.q}</p> : null}
                  {f.a ? <p className="text-gray-700">{f.a}</p> : null}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      </div>
    </>
    </>
  );
}
