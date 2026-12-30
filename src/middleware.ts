import { NextResponse, type NextRequest } from "next/server";
import { resolveLegacyRedirect } from "./lib/legacyRedirects";
import { AUDITED_TOPIC_REDIRECTS } from "./lib/audited-topic-redirects";

const LOCALES = new Set(["it", "en", "fr", "es"]);

const BLOG_EDITORIAL_REDIRECTS: Record<string, string> = {
  "/fr/blog/comment-fonctionnent-les-attaques-d-acces-non-autorise-ceh-guide-pratique":
    "/fr/blog/acces-non-autorise-ceh-techniques-reelles-attaques-et-comment-s-en-defendre",
  "/it/blog/esempi-pratici-della-triade-cia-come-applicarla-nella-sicurezza-informatica-security":
    "/it/blog/triade-cia-spiegata-semplice-riservatezza-integrita-e-disponibilita-security",
  "/es/blog/vlan-separar-para-proteger":
    "/es/blog/switching-y-vlan-la-base-real-de-cualquier-red-moderna-ccnp-enterprise",
  "/blog/cia-triad-vs-real-attacks-how-hackers-break-confidentiality-integrity-and-availability-security":
    "/blog/cia-triad-explained-with-real-examples-confidentiality-integrity-and-availability-security",
  "/en/blog/cia-triad-vs-real-attacks-how-hackers-break-confidentiality-integrity-and-availability-security":
    "/blog/cia-triad-explained-with-real-examples-confidentiality-integrity-and-availability-security",
  "/blog/security-controls-and-the-cia-triad-how-to-protect-data-effectively-security":
    "/blog/cia-triad-explained-with-real-examples-confidentiality-integrity-and-availability-security",
  "/en/blog/security-controls-and-the-cia-triad-how-to-protect-data-effectively-security":
    "/blog/cia-triad-explained-with-real-examples-confidentiality-integrity-and-availability-security",
  "/es/blog/como-funcionan-los-ataques-de-acceso-no-autorizado-ceh-guia-practica":
    "/es/blog/acceso-no-autorizado-ceh-ataques-reales-y-como-defenderte",
  "/fr/blog/controles-de-securite-et-triade-cia-comment-proteger-les-donnees-efficacement-security":
    "/fr/blog/triade-cia-expliquee-avec-des-exemples-concrets-confidentialite-integrite-et-disponibilite",
  "/fr/blog/triade-cia-et-cyberattaques-comment-les-attaquants-ciblent-la-confidentialite-l-integrite-et-la":
    "/fr/blog/triade-cia-expliquee-avec-des-exemples-concrets-confidentialite-integrite-et-disponibilite",
};

function isLocale(s?: string) {
  return !!s && LOCALES.has(s);
}

function buildPath(parts: string[]) {
  return "/" + parts.filter(Boolean).join("/");
}

// Detect locale from any pathname.
// EN root canonical: if no locale prefix, assume "en".
function detectLocaleFromPath(pathname: string) {
  const first = pathname.split("/")[1];
  if (isLocale(first)) return first;
  return "en";
}

// Attach cookie used by RootLayout (<html lang>)
function withLangCookie(res: NextResponse, lang: string) {
  res.cookies.set("cq_lang", lang, { path: "/" });
  return res;
}

// 301 helper + set language cookie
function redirect301(req: NextRequest, pathname: string) {
  const url = req.nextUrl.clone();
  url.pathname = pathname;

  const res = NextResponse.redirect(url, 301);
  const lang = detectLocaleFromPath(pathname);

  return withLangCookie(res, lang);
}

// 307 helper (non permanente) + set language cookie.
// Usato per redirect che potrebbero tornare indietro in futuro (es. pagine
// dismesse per traffico organico trascurabile, non per un errore di URL).
function redirect307(req: NextRequest, pathname: string) {
  const url = req.nextUrl.clone();
  url.pathname = pathname;

  const res = NextResponse.redirect(url, 307);
  const lang = detectLocaleFromPath(pathname);

  return withLangCookie(res, lang);
}
export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const pathname = url.pathname;

  // ---------------------------------------------------------------------
  // SKIP assets / api
  // ---------------------------------------------------------------------
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/robots.txt" ||
    pathname === "/ads.txt" ||
    // Digital Asset Links (app Android TWA): risposta statica, senza cookie ne' redirect.
    pathname.startsWith("/.well-known/") ||
    pathname.startsWith("/sitemap") ||
    // Risorse statiche gratuite (es. CSV dei laboratori PL-300): nessun redirect di lingua.
    pathname.startsWith("/downloads/") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // Private business Sandbox: tokens remain in fragments; no referrer or indexing.
  if (/^\/(?:(?:it|en|fr|es)\/)?business(?:\/|$)/.test(pathname)) {
    const response=withLangCookie(NextResponse.next(),detectLocaleFromPath(pathname));
    response.headers.set('Referrer-Policy','no-referrer');
    // `/business` (EN) e' la landing pubblica per le aziende: l'indicizzazione la decide la pagina, che con l'app aperta resta noindex.
    // Tutto il resto (/business/..., /it/business, ...) e' area privata.
    if (!/^\/business\/?$/.test(pathname)) response.headers.set('X-Robots-Tag','noindex, nofollow');
    return response;
  }

  // Reset password: il link contiene un token monouso. L'intestazione impedisce che l'indirizzo viaggi come
  // referrer anche verso i file statici, richiesti prima che il browser legga il meta tag della pagina.
  if (/^\/(?:(?:it|fr|es)\/)?reset-password$/.test(pathname)) {
    const res = withLangCookie(NextResponse.next(), detectLocaleFromPath(pathname));
    res.headers.set("Referrer-Policy", "no-referrer");
    return res;
  }

  // ---------------------------------------------------------------------
  // QUICK TRAPS
  // Spam / crawler weird paths / broken generated URLs
  // ---------------------------------------------------------------------

  // Asset sporchi tipo /favicon.ico/undefined/database
  if (pathname.startsWith("/favicon.ico/")) {
    return redirect301(req, "/favicon.ico");
  }

  // /free-test dismessa: 9 clic in 90gg su tutta la superficie, 4 lingue
  // (dato Search Console, 25/08/2026) — indistinguibile dal rumore di fondo
  // del sito. 307 e non 301: potrebbe tornare utile come landing di
  // campagna in futuro. La query string (source/cert/topic/quiz) viene
  // preservata da redirect307 ma ignorata da quiz-home: innocua.
  if (pathname === "/free-test") {
    return redirect307(req, "/quiz-home");
  }
  if (pathname === "/it/free-test") {
    return redirect307(req, "/it/quiz-home");
  }
  if (pathname === "/fr/free-test") {
    return redirect307(req, "/fr/quiz-home");
  }
  if (pathname === "/es/free-test") {
    return redirect307(req, "/es/quiz-home");
  }

  // URL rotti con "undefined" generati/scoperti da crawler o vecchi link.
  // Esempi:
  // /roadmap-management/undefined/database
  // /how-it-works/undefined/reti
  // /privacy/undefined/virtualizzazione
  // /quiz-suggeriti/undefined/database
  // /&/undefined/cloud
// Nota: alcuni crawler richiedono l'URL con "&" percent-encoded ("%26"),
// quindi va controllato sia il pathname grezzo che quello decodificato.
if (pathname.startsWith("/&/undefined/") || pathname.startsWith("/%26/undefined/")) {
  const category = decodeURIComponent(pathname).split("/").pop();

  const map: Record<string, string> = {
    sicurezza: "/it/categorie/sicurezza",
    reti: "/it/categorie/reti",
    cloud: "/it/categorie/cloud",
    database: "/it/categorie/database",
    base: "/it/categorie/base",
    ai: "/it/categorie/intelligenza-artificiale",
    virtualizzazione: "/it/categorie/virtualizzazione",
    programmazione: "/it/categorie/programmazione",
  };

  return redirect301(req, map[category ?? ""] ?? "/it/categorie");
}

if (pathname.startsWith("/favicon.ico/undefined")) {
  return redirect301(req, "/");
}

if (pathname.startsWith("/quiz-suggeriti/undefined")) {
  return redirect301(req, "/suggested");
}

if (pathname.startsWith("/roadmap-management/undefined")) {
  return redirect301(req, "/paths");
}

if (pathname.startsWith("/how-it-works/undefined")) {
  return redirect301(req, "/");
}

if (pathname.startsWith("/privacy/undefined")) {
  return redirect301(req, "/privacy");
}

if (pathname.includes("/undefined/") || pathname.endsWith("/undefined")) {
  return redirect301(req, "/");
}

  // ---------------------------------------------------------------------
  // LEGACY REDIRECTS (src/lib/legacyRedirects.ts)
  // Prima degli alias, dei prefix generici e della normalizzazione /en:
  // le destinazioni sono già finali (un solo salto).
  // ---------------------------------------------------------------------
  const auditedTarget = AUDITED_TOPIC_REDIRECTS[pathname];
  if (auditedTarget) return redirect301(req, auditedTarget);

  const legacyTarget = resolveLegacyRedirect(pathname);
  if (legacyTarget) {
    return redirect301(req, legacyTarget);
  }


  // ---------------------------------------------------------------------
  // HARD ALIASES
  // Redirect stabili
  // ---------------------------------------------------------------------

  if (pathname === "/inizia") {
    return redirect301(req, "/quiz-home");
  }
  if (pathname === "/it/inizia") {
    return redirect301(req, "/it/quiz-home");
  }
  if (pathname === "/fr/inizia") {
    return redirect301(req, "/fr/quiz-home");
  }
  if (pathname === "/es/inizia") {
    return redirect301(req, "/es/quiz-home");
  }
  if (pathname === "/quiz-suggeriti") {
    return redirect301(req, "/suggested");
  }

  // IT: C# alias
  if (pathname === "/it/certificazioni/microsoft-csharp") {
    return redirect301(req, "/it/certificazioni/csharp");
  }

  // IT: Terms slug EN dentro IT
  if (pathname === "/it/terms") {
    return redirect301(req, "/it/termini");
  }

  if (pathname === "/it/terms-conditions") {
    return redirect301(req, "/it/termini");
  }

  // Slug legacy certificazioni
  if (pathname === "/certifications/tensorflow-developer") {
    return redirect301(req, "/certifications/tensorflow");
  }

  if (pathname === "/it/certificazioni/tensorflow-developer") {
    return redirect301(req, "/it/certificazioni/tensorflow");
  }

  if (pathname === "/certifications/mysql-certification") {
  return redirect301(req, "/certifications/mysql");
}

if (pathname === "/en/certifications/mysql-certification") {
  return redirect301(req, "/certifications/mysql");
}

if (pathname === "/it/certificazioni/mysql-certification") {
  return redirect301(req, "/it/certificazioni/mysql");
}

if (pathname === "/it/certifications/mysql-certification") {
  return redirect301(req, "/it/certificazioni/mysql");
}

if (pathname === "/fr/certifications/mysql-certification") {
  return redirect301(req, "/fr/certifications/mysql");
}

if (pathname === "/es/certificaciones/mysql-certification") {
  return redirect301(req, "/es/certificaciones/mysql");
}

if (pathname.startsWith("/certifications/mysql-certification/")) {
  return redirect301(
    req,
    pathname.replace("/certifications/mysql-certification/", "/certifications/mysql/")
  );
}

if (pathname.startsWith("/it/certificazioni/mysql-certification/")) {
  return redirect301(
    req,
    pathname.replace("/it/certificazioni/mysql-certification/", "/it/certificazioni/mysql/")
  );
}

if (pathname.startsWith("/es/certificaciones/mysql-certification/")) {
  return redirect301(
    req,
    pathname.replace("/es/certificaciones/mysql-certification/", "/es/certificaciones/mysql/")
  );
}

  if (pathname === "/certifications/csharp-certification") {
    return redirect301(req, "/certifications/csharp");
  }

  if (pathname === "/it/certificazioni/csharp-certification") {
    return redirect301(req, "/it/certificazioni/csharp");
  }

  if (pathname === "/certifications/microsoft-csharp") {
    return redirect301(req, "/certifications/csharp");
  }

  if (pathname === "/certifications/vmware-certified-professional") {
    return redirect301(req, "/certifications/vmware-vcp");
  }

  if (pathname === "/it/certificazioni/vmware-certified-professional") {
    return redirect301(req, "/it/certificazioni/vmware-vcp");
  }
  
  
  // ---------------------------------------------------------------------
// RECENT 404 FIXES
// ---------------------------------------------------------------------

if (pathname.startsWith("/it/quiz/data-analytics-foundations/")) {
  const topicSlug = pathname.replace(
    "/it/quiz/data-analytics-foundations/",
    ""
  );

  // Runtime quiz modes are real routes, not legacy SEO topic slugs.
  // Keep assessment/training queries on mixed and preserve mock-exam too.
  if (topicSlug !== "mixed" && topicSlug !== "mock-exam") {
    return redirect301(
      req,
      `/it/certificazioni/data-analytics-foundations/${topicSlug}`
    );
  }
}
// Legacy hub IBM Security
if (pathname === "/hub/ibm-security") {
  return redirect301(req, "/categories/security");
}

if (pathname === "/it/hub/ibm-security") {
  return redirect301(req, "/it/hub/ibm");
}

if (pathname === "/fr/hub/ibm-security") {
  return redirect301(req, "/fr/hub/ibm");
}

if (pathname === "/es/hub/ibm-security") {
  return redirect301(req, "/es/hub/ibm");
}

// Legacy hub Security
if (pathname === "/hub/security") {
  return redirect301(req, "/categories/security");
}

// Microsoft AI Fundamentals vecchio slug con topic figli
if (pathname.startsWith("/certifications/microsoft-ai-fundamentals/")) {
  return redirect301(req, "/certifications/microsoft-ai");
}

if (pathname.startsWith("/it/certificazioni/microsoft-ai-fundamentals/")) {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}

if (pathname.startsWith("/fr/certifications/microsoft-ai-fundamentals/")) {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}

if (pathname.startsWith("/es/certificaciones/microsoft-ai-fundamentals/")) {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}

// Networking roadmap legacy

if (pathname === "/roadmaps/networking") {
  return redirect301(req, "/roadmap-networking");
}

if (pathname === "/it/roadmaps/networking") {
  return redirect301(req, "/it/roadmap-networking");
}

if (pathname === "/fr/roadmaps/networking") {
  return redirect301(req, "/fr/roadmap-networking");
}

if (pathname === "/es/roadmaps/networking") {
  return redirect301(req, "/es/roadmap-networking");
}

// Kubernetes legacy -> KCNA

if (pathname === "/certifications/kubernetes") {
  return redirect301(req, "/certifications/kcna-kubernetes-cloud-native");
}

if (pathname === "/it/certificazioni/kubernetes") {
  return redirect301(req, "/it/certificazioni/kcna-kubernetes-cloud-native");
}

if (pathname === "/fr/certifications/kubernetes") {
  return redirect301(req, "/fr/certifications/kcna-kubernetes-cloud-native");
}

if (pathname === "/es/certificaciones/kubernetes") {
  return redirect301(req, "/es/certificaciones/kcna-kubernetes-cloud-native");
}

if (pathname.startsWith("/es/quiz/aws-cloud-practitioner/")) {
  const topicSlug = pathname.replace(
    "/es/quiz/aws-cloud-practitioner/",
    ""
  );

  // "mixed" e "mock-exam" sono pagine quiz reali (non slug di topic SEO):
  // non vanno redirette altrimenti finiscono su uno slug inesistente.
  const QUIZ_MODE_SEGMENTS = new Set(["mixed", "mock-exam"]);
  if (!QUIZ_MODE_SEGMENTS.has(topicSlug)) {
    return redirect301(
      req,
      `/es/certificaciones/aws-cloud-practitioner/${topicSlug}`
    );
  }
}

// Cookie Policy legacy -> cookie pages

if (pathname === "/cookie-policy") {
  return redirect301(req, "/cookies");
}

if (pathname === "/en/cookie-policy") {
  return redirect301(req, "/cookies");
}

if (pathname === "/it/cookie-policy") {
  return redirect301(req, "/it/cookie");
}

if (pathname === "/fr/cookie-policy") {
  return redirect301(req, "/fr/cookie");
}

if (pathname === "/es/cookie-policy") {
  return redirect301(req, "/es/cookie");
}
// Google Cloud Digital Leader old IT topic slug
if (
  pathname ===
  "/it/certificazioni/google-cloud-digital-leader/infrastruttura-sicurezza-costi-cloud"
) {
  return redirect301(
    req,
    "/it/certificazioni/google-cloud-digital-leader/sicurezza-e-operazioni-con-google-cloud"
  );
}

// CEH — topic 353 rinominato/split: sniffing-session-hijacking -> sniffing
if (pathname === "/it/certificazioni/ceh/sniffing-session-hijacking") {
  return redirect301(req, "/it/certificazioni/ceh/sniffing");
}
if (pathname === "/it/certificazioni/ceh/sniffing-session-hijacking/ripasso") {
  return redirect301(req, "/it/certificazioni/ceh/sniffing/ripasso");
}

// NOTA: il redirect "topic 80 -> scansione-delle-reti" introdotto in c3975ab4
// (2026-09-02) anticipava uno split del topic 80 (Scansione delle reti +
// Vulnerability Analysis + Exploitation Techniques) mai eseguito sul DB.
// "scansione-delle-reti" non corrisponde a nessun topic reale: la regola
// mandava in 404 l'unico slug realmente esistente del topic 80
// (scansione-delle-vulnerabilita-e-exploit). Rimossa il 2026-09-17 — nessun
// nuovo slug creato, nessuno split effettuato: il topic 80 resta un unico
// topic con lo slug canonico originale finché lo split non verrà deciso ed
// eseguito separatamente (vedi audit blueprint CEH).

// Microsoft AI-901: 5 topic legacy soft-ritirati nel cutover 2026-09-07
// (0 domande attive nel DB) -> redirect alla pagina certificazione.
// NOTA: il vecchio next.config.ts non è mai stato caricato da Next (ordine di
// risoluzione next.config.js → .mjs → .ts: vinceva sempre next.config.mjs),
// per questo le sue regole "non scattavano". Rimosso il 2026-09-29: i
// redirect legacy vivono qui o in src/lib/legacyRedirects.ts.
if (pathname === "/it/certificazioni/microsoft-ai/concetti-di-ai") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/it/certificazioni/microsoft-ai/concetti-di-ai/ripasso") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/ai-concepts") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/ai-concepts/review") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/concepts-de-lia") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/concepts-de-lia/revision") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/conceptos-de-ia") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/conceptos-de-ia/repaso") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}

if (pathname === "/it/certificazioni/microsoft-ai/machine-learning-su-azure") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/it/certificazioni/microsoft-ai/machine-learning-su-azure/ripasso") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/machine-learning-on-azure") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/machine-learning-on-azure/review") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/apprentissage-automatique-sur-azure") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/apprentissage-automatique-sur-azure/revision") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/aprendizaje-automatico-en-azure") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/aprendizaje-automatico-en-azure/repaso") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}

if (pathname === "/it/certificazioni/microsoft-ai/visione-artificiale") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/it/certificazioni/microsoft-ai/visione-artificiale/ripasso") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/computer-vision") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/computer-vision/review") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/vision-par-ordinateur") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/vision-par-ordinateur/revision") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/vision-por-computadora") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/vision-por-computadora/repaso") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}

if (pathname === "/it/certificazioni/microsoft-ai/elaborazione-del-linguaggio-naturale") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/it/certificazioni/microsoft-ai/elaborazione-del-linguaggio-naturale/ripasso") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/natural-language-processing") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/natural-language-processing/review") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/traitement-du-langage-naturel") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/traitement-du-langage-naturel/revision") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/procesamiento-de-lenguaje-natural") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/procesamiento-de-lenguaje-natural/repaso") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}

if (pathname === "/it/certificazioni/microsoft-ai/ai-generativa") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/it/certificazioni/microsoft-ai/ai-generativa/ripasso") {
  return redirect301(req, "/it/certificazioni/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/generative-ai") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/certifications/microsoft-ai/generative-ai/review") {
  return redirect301(req, "/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/ia-generative") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/fr/certifications/microsoft-ai/ia-generative/revision") {
  return redirect301(req, "/fr/certifications/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/ia-generativa") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}
if (pathname === "/es/certificaciones/microsoft-ai/ia-generativa/repaso") {
  return redirect301(req, "/es/certificaciones/microsoft-ai");
}

    // ---------------------------------------------------------------------
  // LEGACY CERTIFICATION SLUGS
  // Vecchi slug singoli ancora indicizzati da Google
  // ---------------------------------------------------------------------

  // Google TensorFlow -> TensorFlow
  if (pathname === "/certifications/google-tensorflow") {
    return redirect301(req, "/certifications/tensorflow");
  }

  if (pathname === "/it/certificazioni/google-tensorflow") {
    return redirect301(req, "/it/certificazioni/tensorflow");
  }

  if (pathname === "/fr/certifications/google-tensorflow") {
    return redirect301(req, "/fr/certifications/tensorflow");
  }

  if (pathname === "/es/certificaciones/google-tensorflow") {
    return redirect301(req, "/es/certificaciones/tensorflow");
  }

  // Python -> Python Developer
  if (pathname === "/certifications/python") {
    return redirect301(req, "/certifications/python-developer");
  }

  if (pathname === "/it/certificazioni/python") {
    return redirect301(req, "/it/certificazioni/python-developer");
  }

  if (pathname === "/fr/certifications/python") {
    return redirect301(req, "/fr/certifications/python-developer");
  }

  if (pathname === "/es/certificaciones/python") {
    return redirect301(req, "/es/certificaciones/python-developer");
  }

  // CompTIA Network+ — slug canonico (DB/registry): comptia-network-plus
  if (pathname === "/certifications/network-plus") {
    return redirect301(req, "/certifications/comptia-network-plus");
  }

  if (pathname === "/it/certificazioni/network-plus") {
    return redirect301(req, "/it/certificazioni/comptia-network-plus");
  }

  if (pathname === "/fr/certifications/network-plus") {
    return redirect301(req, "/fr/certifications/comptia-network-plus");
  }

  if (pathname === "/fr/certifications/comptia-network") {
    return redirect301(req, "/fr/certifications/comptia-network-plus");
  }

  if (pathname === "/es/certificaciones/network-plus") {
    return redirect301(req, "/es/certificaciones/comptia-network-plus");
  }
    // ---------------------------------------------------------------------
  // STATIC LEGACY PAGES
  // Vecchie pagine statiche/localizzate non più esistenti
  // ---------------------------------------------------------------------

  if (pathname === "/it/come-funziona") {
    return redirect301(req, "/it/percorsi");
  }

  if (pathname === "/es/como-funciona") {
    return redirect301(req, "/es/rutas");
  }

  if (pathname === "/fr/fonctionnement") {
    return redirect301(req, "/fr/parcours");
  }

  if (pathname === "/es/contactos") {
    return redirect301(req, "/es");
  }

  // ---------------------------------------------------------------------
  // LEGACY HUBS
  // ---------------------------------------------------------------------

  if (pathname === "/hub/security") {
    return redirect301(req, "/categories/security");
  }

  if (pathname === "/it/hub/security") {
    return redirect301(req, "/it/categorie/sicurezza");
  }

  if (pathname === "/es/hub/security") {
    return redirect301(req, "/es/categorias/seguridad");
  }

  if (pathname === "/fr/hub/security") {
    return redirect301(req, "/fr/categories/securite");
  }

  // ---------------------------------------------------------------------
  // ECDL -> ICDL
  // ---------------------------------------------------------------------

  if (pathname === "/certifications/ecdl" || pathname === "/en/certifications/ecdl") {
    return redirect301(req, "/certifications/icdl");
  }

  if (pathname === "/it/certificazioni/ecdl") {
    return redirect301(req, "/it/certificazioni/icdl");
  }

  if (pathname === "/fr/certifications/ecdl") {
    return redirect301(req, "/fr/certifications/icdl");
  }

  if (pathname === "/es/certificaciones/ecdl") {
    return redirect301(req, "/es/certificaciones/icdl");
  }
  // ---------------------------------------------------------------------
  // LEGACY CERTIFICATION TOPIC URLS
  //
  // Vecchia struttura:
  // /certifications/:certSlug/:topicSlug
  // /it/certificazioni/:certSlug/:topicSlug
  // /fr/certifications/:certSlug/:topicSlug
  // /es/certificaciones/:certSlug/:topicSlug
  //
  // Nuova struttura: redirect alla pagina certificazione.
  // ---------------------------------------------------------------------
    // DISABILITATO:
  // Questa regola era troppo aggressiva.
  // Intercettava anche URL validi dei topic SEO / topic pages
  // e riportava l'utente alla pagina certificazione invece che al topic/quiz.
  //
  // const legacyCertTopicRedirect = redirectLegacyCertificationTopic(req, pathname);
  //
  // if (legacyCertTopicRedirect) {
  //   return legacyCertTopicRedirect;
  // }
  // ---------------------------------------------------------------------
  // LEGACY "mixed by category" -> NEW /it/quiz/<cert>/mixed
  //
  // IMPORTANTE:
  // Questo blocco deve stare PRIMA del redirect generale /quiz/* -> /en/quiz/*
  // altrimenti /quiz/reti/mixed diventa /en/quiz/reti/mixed e resta rotto.
  // ---------------------------------------------------------------------

  if (pathname === "/quiz/sicurezza/mixed") {
    return redirect301(req, "/it/quiz/security-plus/mixed");
  }

  if (pathname === "/quiz/reti/mixed") {
    return redirect301(req, "/it/quiz/ccna/mixed");
  }

  if (pathname === "/quiz/cloud/mixed") {
    return redirect301(req, "/it/quiz/aws-cloud-practitioner/mixed");
  }

  if (pathname === "/quiz/database/mixed") {
    return redirect301(req, "/it/quiz/microsoft-sql-server/mixed");
  }

  if (pathname === "/quiz/programmazione/mixed") {
    return redirect301(req, "/it/quiz/javascript-developer/mixed");
  }

  if (pathname === "/quiz/virtualizzazione/mixed") {
    return redirect301(req, "/it/quiz/vmware-vcp/mixed");
  }

  if (pathname === "/quiz/intelligenza-artificiale/mixed") {
    return redirect301(req, "/it/quiz/microsoft-ai-fundamentals/mixed");
  }

  if (pathname === "/it/quiz/sicurezza/mixed") {
    return redirect301(req, "/it/quiz/security-plus/mixed");
  }

  if (pathname === "/it/quiz/reti/mixed") {
    return redirect301(req, "/it/quiz/ccna/mixed");
  }

  if (pathname === "/it/quiz/cloud/mixed") {
    return redirect301(req, "/it/quiz/aws-cloud-practitioner/mixed");
  }

  if (pathname === "/it/quiz/database/mixed") {
    return redirect301(req, "/it/quiz/microsoft-sql-server/mixed");
  }

  if (pathname === "/it/quiz/programmazione/mixed") {
    return redirect301(req, "/it/quiz/javascript-developer/mixed");
  }

  if (pathname === "/it/quiz/virtualizzazione/mixed") {
    return redirect301(req, "/it/quiz/vmware-vcp/mixed");
  }

  if (pathname === "/it/quiz/intelligenza-artificiale/mixed") {
    return redirect301(req, "/it/quiz/microsoft-ai-fundamentals/mixed");
  }
// Google Cloud has its own real DB topics. Only the audited exact legacy
// mappings above may move a topic to Digital Leader.
  // ---------------------------------------------------------------------
  // QUIZ
  // EN canonical = /en/quiz/*
  //
  // - /quiz/* root -> /en/quiz/*
  // - legacy specifici vengono gestiti prima
  // ---------------------------------------------------------------------

  if (pathname === "/quiz/javascript") {
    return redirect301(req, "/en/quiz/javascript-developer");
  }

  if (pathname === "/it/quiz/javascript") {
    return redirect301(req, "/it/quiz/javascript-developer");
  }

  // Qualsiasi /quiz/* senza prefisso lingua => /en/quiz/*
  // Non tocca /it/quiz, /fr/quiz, /es/quiz, /en/quiz
  if (pathname === "/quiz" || pathname.startsWith("/quiz/")) {
    return redirect301(req, `/en${pathname}`);
  }

  // ---------------------------------------------------------------------
  // REVIEW ERRORS
  // EN-root
  // ---------------------------------------------------------------------

  if (pathname === "/review" || pathname.startsWith("/review/")) {
    return withLangCookie(NextResponse.next(), detectLocaleFromPath(pathname));
  }

  // Il ripasso errori ha una pagina localizzata per it/fr/es: non va riportata
  // alla versione inglese.
  if (/^\/(it|fr|es)\/review\/errors\/?$/.test(pathname)) {
    return withLangCookie(NextResponse.next(), detectLocaleFromPath(pathname));
  }

  const reviewPrefixed = pathname.match(/^\/(it|en|fr|es)\/review(\/|$)/);

  if (reviewPrefixed) {
    return redirect301(req, pathname.replace(/^\/(it|en|fr|es)/, ""));
  }

  // ---------------------------------------------------------------------
  // BLOG
  // EN root optional: /en/blog -> /blog
  // ---------------------------------------------------------------------

  const editorialBlogTarget = BLOG_EDITORIAL_REDIRECTS[pathname];
  if (editorialBlogTarget) {
    return redirect301(req, editorialBlogTarget);
  }

  if (pathname.startsWith("/en/blog")) {
    return redirect301(req, pathname.replace(/^\/en/, ""));
  }

  // ---------------------------------------------------------------------
  // NORMALIZZAZIONE PREFISSI LINGUA + SEGMENTI SPORCHI
  // ---------------------------------------------------------------------

  const parts = pathname.split("/").filter(Boolean);

  if (parts.length === 0) {
    return withLangCookie(NextResponse.next(), detectLocaleFromPath(pathname));
  }

  let changed = false;

  // EN root: rimuovi /en SOLO per SEO pages.
  // Non rimuovere /en da quiz e blog.
  if (parts[0] === "en" && parts[1] !== "quiz" && parts[1] !== "blog") {
    parts.shift();
    changed = true;
  }

  // Doppia lingua: /it/en/... -> /en/...
  // Tiene solo la seconda lingua.
  if (isLocale(parts[0]) && isLocale(parts[1])) {
    const second = parts[1];
    parts.splice(0, 2, second);
    changed = true;
  }

  // Locale corrente
  const locale = isLocale(parts[0]) ? parts[0] : "en";
  const segIndex = isLocale(parts[0]) ? 1 : 0;
  const seg = parts[segIndex];

  // Segmenti canonici per lingua
  if (locale === "fr") {
    if (seg === "certificazioni") {
      parts[segIndex] = "certifications";
      changed = true;
    }

    if (seg === "categorie") {
      parts[segIndex] = "categories";
      changed = true;
    }
  }

  if (locale === "es") {
    if (seg === "certificazioni") {
      parts[segIndex] = "certificaciones";
      changed = true;
    }

    if (seg === "categorie") {
      parts[segIndex] = "categorias";
      changed = true;
    }

    if (seg === "certifications") {
      parts[segIndex] = "certificaciones";
      changed = true;
    }
  }

  if (locale === "it") {
    if (seg === "certifications") {
      parts[segIndex] = "certificazioni";
      changed = true;
    }

    if (seg === "categories") {
      parts[segIndex] = "categorie";
      changed = true;
    }
  }

  if (!changed) {
    return withLangCookie(NextResponse.next(), detectLocaleFromPath(pathname));
  }

  return redirect301(req, buildPath(parts));
}

export const config = {
  matcher: ["/((?!_next|api|favicon.ico).*)"],
};
