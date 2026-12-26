// src/certifications/types.ts

// Lingue supportate
export type Lang = "it" | "en" | "fr" | "es";

// Oggetto localizzato immutabile
export type LocalizedText = Readonly<{
  it: string;
  en: string;
  fr: string;
  es: string;
}>;

export type LocalizedRoute = Readonly<{
  it: string;
  en: string;
  fr: string;
  es: string;
}>;

// ✅ Nuovo formato topic con title + slug
export type TopicLinkItem = Readonly<{
  title: LocalizedText | string;
  slug?: Partial<Record<Lang, string>>;
}>;

// ✅ Supporta:
// - formato vecchio: LocalizedText
// - eventuale stringa semplice
// - formato nuovo: { title, slug }
export type CertificationTopic = LocalizedText | string | TopicLinkItem;

export type ExamDomain = Readonly<{
  /** Nome ufficiale pubblicato dall'ente certificatore. */
  name: string;
  /** Assente quando l'ente non pubblica un peso preciso. */
  percentage?: number | null;
  /** Range pubblicato dall'ente invece di un valore fisso (es. Microsoft: "25–30%").
   *  Se presente, ha priorità su `percentage` per la visualizzazione. */
  percentageMin?: number | null;
  percentageMax?: number | null;
}>;

export type ExamBlueprint = Readonly<{
  examName?: string | null;
  examCode?: string | null;
  examVersion?: string | null;
  provider?: string | null;
  officialSourceName: string;
  officialSourceUrl: string;
  /** Pagina riepilogativa dell'esame, distinta dal documento dei topic. */
  officialExamPageUrl?: string | null;
  /** Programma gia' pubblicato della versione successiva, durante il periodo di passaggio. */
  nextVersionSourceName?: string;
  nextVersionSourceUrl?: string;
  /** Data ISO (YYYY-MM-DD) dell'ultima verifica della fonte ufficiale. */
  lastVerifiedAt?: string | null;
  /** Nota informativa breve (es. requisito di un secondo esame a scelta,
   *  o un cambio di programma già annunciato dall'ente). Va localizzata: una stringa
   *  semplice viene mostrata identica in tutte le lingue. */
  note?: string | LocalizedText | null;
  /** Articolo del blog CertifyQuiz collegato a questa certificazione (es. guida alle domande d'esame). */
  relatedArticleUrl?: string | null;
  relatedArticleTitle?: string | null;
  /** Lingua dell'articolo di `relatedArticleUrl`. Se diversa dalla lingua della pagina,
   *  il link dichiara esplicitamente la lingua del contenuto (fallback senza traduzione). */
  relatedArticleLang?: "it" | "en" | "fr" | "es";
  /** Versioni tradotte dell'articolo, solo dove esistono davvero (URL verificati). */
  relatedArticleByLang?: Partial<Record<"it" | "en" | "fr" | "es", Readonly<{ url: string; title: string }>>>;
  domains: ReadonlyArray<ExamDomain>;
  /** Sotto-esami quando la certificazione richiede più esami separati
   *  (es. CompTIA A+ Core 1 + Core 2, Cisco CCNP core + concentrazione).
   *  Se presente, ha priorità su `domains` per la visualizzazione nel box. */
  exams?: ReadonlyArray<Readonly<{
    label: string;
    examCode?: string | null;
    examVersion?: string | null;
    /** Sovrascrive officialSourceUrl/officialSourceName per questo esame, se l'ente pubblica un documento separato. */
    sourceUrl?: string | null;
    sourceName?: string | null;
    domains: ReadonlyArray<ExamDomain>;
  }>>;
}>;

export type TaxonomyScenarioPriority = "none" | "low" | "medium" | "high";
export type TaxonomyLabSuitability = "low" | "medium" | "high";
export type TaxonomyDifficulty = "foundational" | "intermediate" | "advanced";

export type CertificationTaxonomy = Readonly<{
  officialObjectives: ReadonlyArray<Readonly<{
    id: string;
    domain: string;
    summary: string;
    primaryTopicSlug: string;
    secondaryTopicSlugs: ReadonlyArray<string>;
  }>>;
  topics: ReadonlyArray<Readonly<{
    order: number;
    slug: string;
    titleEn: string;
    purpose: string;
    blueprintDomains: ReadonlyArray<string>;
    officialObjectiveIds: ReadonlyArray<string>;
    prerequisites: ReadonlyArray<string>;
    coreConcepts: ReadonlyArray<string>;
    commonMistakes: ReadonlyArray<string>;
    crossTopicDependencies: ReadonlyArray<string>;
    mvpQuizCount: number;
    targetExpandedQuizCount: number;
    predominantDifficulty: TaxonomyDifficulty;
    allocationRationale: string;
    reviewRequired: boolean;
    scenarioPriority: TaxonomyScenarioPriority;
    scenarioCount: number;
    futureLabSuitability: TaxonomyLabSuitability;
  }>>;
  domainQuizAllocation: ReadonlyArray<Readonly<{
    domain: string;
    quizCount: number;
  }>>;
  scenarioGroups: ReadonlyArray<Readonly<{
    id: string;
    topicSlug: string;
    blueprintObjectiveIds: ReadonlyArray<string>;
    count: number;
    competency: string;
    difficulty: TaxonomyDifficulty;
    requiresRationale: true;
  }>>;
  reviewContract: Readonly<{
    requiredSections: ReadonlyArray<string>;
    requiresLastVerifiedAt: true;
  }>;
}>;

/**
 * Sezione editoriale libera della landing (es. "Come prepararsi", "Errori comuni").
 * Ogni sezione ha un titolo e almeno uno tra paragrafi ed elenco puntato.
 */
export type GuideSection = Readonly<{
  title: string;
  paragraphs?: ReadonlyArray<string>;
  items?: ReadonlyArray<string>;
}>;

export type ExtraContent = {
  /** Sezioni editoriali aggiuntive mostrate dopo "Cosa impari" e prima delle FAQ. */
  guideSections?: Readonly<Record<keyof LocalizedText, ReadonlyArray<GuideSection>>>;
  /** Override opzionali dei titoli dei riquadri "argomenti" e "riferimenti", per programmi che non sono esami (es. corsi). */
  topicsHeading?: Readonly<Partial<Record<keyof LocalizedText, string>>>;
  examReferenceHeading?: Readonly<Partial<Record<keyof LocalizedText, string>>>;
  // liste immutabili per ogni lingua
  learn?: Readonly<Record<keyof LocalizedText, ReadonlyArray<string>>>;
  whyChoose?: Readonly<Record<keyof LocalizedText, ReadonlyArray<string>>>;
  examReference?: Readonly<
    Record<
      keyof LocalizedText,
      ReadonlyArray<Readonly<{ text: string; url: string }>>
    >
  >;
  faq?: Readonly<
    Record<
      keyof LocalizedText,
      ReadonlyArray<Readonly<{ q: string; a: string }>>
    >
  >;

  // ✅ NEW: blocco SEO (risponde a "current certification", "2021", "2023")
  currentCertification?: Readonly<Record<keyof LocalizedText, ReadonlyArray<string>>>;
  /** Override opzionale dell'H2 del blocco sopra (il default storico menziona
   *  "SQL" e non è pertinente per ogni certificazione). Lingue non valorizzate
   *  qui restano sul default esistente. */
  currentCertificationHeading?: Readonly<Partial<Record<keyof LocalizedText, string>>>;
};

export type CertificationData = {
  // 🔢 opzionale, valorizzato via mapping ids.ts
  id?: number;

  slug: string;
  /** Planned entries are registry contracts only: they must not render or be indexed. */
  /**
   * "planned" = registry contract only (404, unlisted). "coming_soon" = ONLY the landing is public (HTTP 200,
   * indexable) with no quiz, topic pages or practice: it never declares the preparation available.
   * Absent / "published" = fully public.
   */
  publicationStatus?: "published" | "planned" | "coming_soon";
  /**
   * Only meaningful for "coming_soon": list the landing in the public catalogue (and only in the languages of
   * `launchScope`). Home and category pages never list a coming-soon certification.
   */
  listedInCatalog?: boolean;
  /**
   * Where the certification is offered. Language and country are separate axes:
   * `languages` decides which language routes exist (the others are 404),
   * `countries` is the target market (ISO 3166-1 alpha-2) and never drives routing.
   * Absent = no restriction (historical behaviour).
   */
  launchScope?: Readonly<{
    languages: ReadonlyArray<Lang>;
    countries: ReadonlyArray<string>;
  }>;
  imageUrl: string;
  officialUrl: string;
  companyProductsUrl?: string;

  title: LocalizedText;
  level: LocalizedText;
  description: LocalizedText;

  /** Stato editoriale del programma, distinto dalla disponibilità dei quiz. */
  lifecycleStatus?: "active" | "retired" | "legacy" | "needs-review";
  lifecycleNotice?: LocalizedText;

  metaTitle?: LocalizedText;
  metaDescription?: LocalizedText;

  /** Nome breve usato nell'H2/testo del box "domande di pratica". Se assente si
   *  usa il titolo (H1) della landing: utile solo quando l'H1 è già un nome pulito. */
  practiceName?: LocalizedText;

  /** Programma verificato dell'esame; se assente la relativa card non viene mostrata. */
  examBlueprint?: ExamBlueprint;

  /** Planning contract used before topics and editorial resources are persisted. */
  taxonomy?: CertificationTaxonomy;

  

  // ✅ ora accetta sia il vecchio formato sia il nuovo con slug
  topics: ReadonlyArray<CertificationTopic>;

  extraContent?: ExtraContent;

  quizRoute: LocalizedRoute;
  backRoute: LocalizedRoute;

  // 🎨 opzionale (usato in alcune UI)
  color?: string;

  imageSide?: "left" | "right";
};
