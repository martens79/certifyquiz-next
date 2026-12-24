// src/components/Header.tsx
"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  Suspense,
} from "react";
import { usePathname } from "next/navigation";

import { dict, type Locale, withLang } from "@/lib/i18n";
import LocaleSwitcher from "./LocaleSwitcher";

import HeaderAuthSlot from "@/components/layout/HeaderAuthSlot";
import { certificationsPath, pricingPath, quizHomePath, guidesPath, mapsPath, gamesPath, interactiveLabsPath } from "@/lib/paths";
import { getUser, onUserChange, type MinimalUser } from "@/lib/auth";
import { trackFunnelEvent } from "@/lib/analytics";
import { premiumClickMetadata } from "@/lib/commercial-origin";
/* ------------------------------------------------------------------ */
/* UI labels                                                           */
/* ------------------------------------------------------------------ */

const UI: Record<
  Locale,
  {
    home: string;
    certifications: string;
    paths: string;
    blog: string;
    pricing: string;
    business: string;
    quiz: string;
    suggested: string;
    reviews: string;
    scenarios: string;
    guides: string;
    maps: string;
    games: string;
    interactiveLabs: string;
    profile: string;
    login: string;
    logout: string;
    start: string;
    quick: string;
    skip: string;
    openMenu: string;
    closeMenu: string;
    secondaryNav: string;
  }
> = {
  it: {
    home: "Home",
    certifications: "Certificazioni",
    paths: "Percorsi",
    blog: "Blog",
    pricing: "Premium",
    business: "Aziende",
    quiz: "Quiz",
    suggested: "Suggeriti",
    profile: "Profilo",
    login: "Accedi",
    logout: "Esci",
    reviews: "Ripassi",
    scenarios: "Scenari",
    guides: "Guide",
    maps: "Mappe",
    games: "Giochi",
    interactiveLabs: "Laboratori interattivi",
    start: "Inizia",
    quick: "Azioni rapide",
    skip: "Salta al contenuto",
    openMenu: "Apri menu",
    closeMenu: "Chiudi menu",
    secondaryNav: "Menu",
  },
  en: {
    home: "Home",
    certifications: "Certifications",
    paths: "Paths",
    blog: "Blog",
    pricing: "Premium",
    business: "Business",
    quiz: "Quizzes",
    suggested: "Suggested",
    profile: "Profile",
    login: "Log in",
    logout: "Log out",
    reviews: "Reviews",
    scenarios: "Scenarios",
    guides: "Guides",
    maps: "Maps",
    games: "Games",
    interactiveLabs: "Interactive Labs",
    start: "Start",
    quick: "Quick actions",
    skip: "Skip to content",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    secondaryNav: "Menu",
  },
  fr: {
    home: "Accueil",
    certifications: "Certifications",
    paths: "Parcours",
    blog: "Blog",
    pricing: "Premium",
    business: "Entreprises",
    quiz: "Quiz",
    suggested: "Suggérés",
    profile: "Profil",
    login: "Connexion",
    logout: "Déconnexion",
    reviews: "Révisions",
    scenarios: "Scénarios",
    guides: "Guides",
    maps: "Cartes",
    games: "Jeux",
    interactiveLabs: "Laboratoires interactifs",
    start: "Commencer",
    quick: "Actions rapides",
    skip: "Aller au contenu",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    secondaryNav: "Menu",
  },
  es: {
    home: "Inicio",
    certifications: "Certificaciones",
    paths: "Rutas",
    blog: "Blog",
    pricing: "Premium",
    business: "Empresas",
    quiz: "Cuestionarios",
    suggested: "Sugeridos",
    profile: "Perfil",
    login: "Acceder",
    logout: "Cerrar sesión",
    reviews: "Repasos",
    scenarios: "Escenarios",
    guides: "Guías",
    maps: "Mapas",
    games: "Juegos",
    interactiveLabs: "Laboratorios interactivos",
    start: "Empezar",
    quick: "Acciones rápidas",
    skip: "Saltar al contenido",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    secondaryNav: "Menú",
  },
};

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function IconHome() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 9.75L12 4l9 5.75v8.25A2.25 2.25 0 0 1 18.75 21H5.25A2.25 2.25 0 0 1 3 18V9.75z"
      />
    </svg>
  );
}
function IconCerts() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 6.75A2.25 2.25 0 0 1 6.25 4.5h11.5A2.25 2.25 0 0 1 20 6.75v10.5A2.25 2.25 0 0 1 17.75 19.5H6.25A2.25 2.25 0 0 1 4 17.25V6.75z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 8h8M8 12h8M8 16h5"
      />
    </svg>
  );
}
function IconBlog() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 6.75A2.25 2.25 0 0 1 6.25 4.5h9.5A4.75 4.75 0 0 1 20.5 9.25v10.25A2.25 2.25 0 0 1 18.25 21H6.25A2.25 2.25 0 0 1 4 18.75V6.75z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 8.5h8M8 12h8M8 15.5h6"
      />
    </svg>
  );
}
function IconPricing() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6v12m0-12c-2.5 0-4.5 1.25-4.5 2.75S9.5 11.5 12 11.5s4.5 1.25 4.5 2.75S14.5 17 12 17m0-11c2.5 0 4.5 1.25 4.5 2.75"
      />
    </svg>
  );
}
function IconBusiness() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 21V5.25A1.5 1.5 0 0 1 5.5 3.75h6A1.5 1.5 0 0 1 13 5.25V21M4 21h16M13 21V10.5a1 1 0 0 1 1-1h4.5A1.5 1.5 0 0 1 20 11v10M7.5 7.5h2M7.5 11h2M7.5 14.5h2M15.5 13.5h2M15.5 16.5h2"
      />
    </svg>
  );
}
function IconQuiz() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 3.75h-9A2.25 2.25 0 0 0 5.25 6v12A2.25 2.25 0 0 0 7.5 20.25h9a2.25 2.25 0 0 0 2.25-2.25V6A2.25 2.25 0 0 0 16.5 3.75z"
      />
    </svg>
  );
}
function IconSuggested() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3a9 9 0 1 0 9 9"
      />
    </svg>
  );
}
function IconGuides() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.75 4.5h7.5l3 3v11.25a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.5-1.5V6a1.5 1.5 0 0 1 1.5-1.5z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 4.5v3h3M9 13h6M9 16.5h6" />
    </svg>
  );
}
function IconMaps() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {/* mappa concettuale: nodo centrale con tre diramazioni */}
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.75 12h4.5M12 9.75V6.75M12 14.25v3"
      />
      <circle cx="12" cy="4.5" r="2.25" />
      <circle cx="12" cy="19.5" r="2.25" />
      <circle cx="6" cy="12" r="2.25" />
      <circle cx="18" cy="12" r="2.25" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function IconReviews() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 5.25A2.25 2.25 0 0 1 6.75 3h10.5a2.25 2.25 0 0 1 2.25 2.25v13.5A2.25 2.25 0 0 1 17.25 21H6.75a2.25 2.25 0 0 1-2.25-2.25V5.25z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 7.5h8M8 11.5h8M8 15.5h5"
      />
    </svg>
  );
}
/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type Props = {
  lang: Locale;
};

type QuickItem = { href: string; label: string; icon: ReactNode; onClick?: () => void };

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const SEARCH_LABEL: Record<Locale, string> = {
  it: "Cerca certificazioni",
  en: "Search certifications",
  fr: "Rechercher une certification",
  es: "Buscar certificaciones",
};

export default function Header({ lang }: Props) {
  const t = dict[lang];
  const ui = UI[lang];

  const pathname =
    usePathname() || (lang === "en" ? "/" : withLang(lang, "/"));
  const pathNoQuery = pathname.split("?")[0].split("#")[0];

  const H = useMemo(() => {
    return (path: string) => (lang === "en" ? path : withLang(lang, path));
  }, [lang]);

  const homeHref = H("/");
  const blogHref = H("/blog");
  const pricingHref = pricingPath(lang);
  const certsHref = certificationsPath(lang);
  const quizHomeHref = quizHomePath(lang);
  const pathsHref =
  lang === "en"
    ? "/paths"
    : lang === "fr"
    ? "/fr/parcours"
    : lang === "es"
    ? "/es/rutas"
    : "/it/percorsi";

  const businessHref =
  lang === "en"
    ? "/business"
    : lang === "fr"
    ? "/fr/entreprises"
    : lang === "es"
    ? "/es/empresas"
    : "/it/aziende";

  const suggestedHref =
    lang === "en" ? "/suggested" : withLang(lang, "/quiz-suggeriti");

    const reviewsHref =
  lang === "en"
    ? "/reviews"
    : lang === "fr"
    ? "/fr/revisions"
    : lang === "es"
    ? "/es/repasos"
    : "/it/ripassi";

    const scenariosHref =
  lang === "en"
    ? "/scenarios"
    : lang === "fr"
    ? "/fr/scenarios"
    : lang === "es"
    ? "/es/escenarios"
    : "/it/scenari";

    const guidesHref = guidesPath(lang);
    const mapsHref = mapsPath(lang);
    const gamesHref = gamesPath(lang);
    const labsHref = interactiveLabsPath(lang);

  const aboutHref =
    lang === "it"
      ? "/it/chi-sono"
      : lang === "fr"
      ? "/fr/a-propos"
      : lang === "es"
      ? "/es/sobre-mi"
      : "/about";
  const aboutLabel =
    lang === "it"
      ? "Chi sono"
      : lang === "fr"
      ? "À propos"
      : lang === "es"
      ? "Sobre mí"
      : "About";

  const profilePath = H("/profile");
  const isProfile = pathNoQuery === profilePath;

  const [openDrawer, setOpenDrawer] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  const quick = useMemo<QuickItem[]>(() => {
  return [
    { href: homeHref, label: ui.home, icon: <IconHome /> },

    {
      href: certsHref,
      label: t.certifications ?? ui.certifications,
      icon: <IconCerts />,
    },

    // 🔥 NUOVA VOCE PERCORSI
    {
      href: pathsHref,
      label: ui.paths,
      icon: <IconSuggested />,
    },


    { href: blogHref, label: t.blog ?? ui.blog, icon: <IconBlog /> },

    {
      href: pricingHref,
      label: t.pricing ?? ui.pricing,
      icon: <IconPricing />,
      // ✅ Tracking click Premium nel funnel (DB). Prima mancava del tutto:
      // la voce "Pricing" e' sempre visibile in ogni pagina del sito e non
      // contribuiva mai a funnel_events.
      onClick: () =>
        trackFunnelEvent({
          event: "premium_clicked",
          cert_slug: null,
          topic_slug: null,
          lang,
          metadata: premiumClickMetadata("header_pricing"),
        }),
    },

    { href: businessHref, label: ui.business, icon: <IconBusiness /> },

   { href: quizHomeHref, label: ui.quiz, icon: <IconQuiz /> },

{ href: reviewsHref, label: ui.reviews, icon: <IconReviews /> },

{ href: scenariosHref, label: `⭐ ${ui.scenarios}`, icon: <IconReviews /> },

{ href: guidesHref, label: ui.guides, icon: <IconGuides /> },

{ href: mapsHref, label: ui.maps, icon: <IconMaps /> },

{ href: gamesHref, label: ui.games, icon: <IconQuiz /> },

{ href: labsHref, label: ui.interactiveLabs, icon: <IconSuggested /> },

{ href: suggestedHref, label: ui.suggested, icon: <IconSuggested /> },
  ];
}, [
  blogHref,
  businessHref,
  certsHref,
  homeHref,
  lang,
  pathsHref,   // 👈 IMPORTANTISSIMO
  pricingHref,
  quizHomeHref,
  reviewsHref,
  scenariosHref,
  guidesHref,
  mapsHref,
  gamesHref,
  labsHref,

  suggestedHref,
  t.blog,
  t.certifications,
  t.pricing,
  ui.blog,
  ui.business,
  ui.certifications,
  ui.home,
  ui.paths,    // 👈 IMPORTANTISSIMO
  ui.pricing,
  ui.quiz,
  ui.suggested,
  ui.scenarios,
  ui.guides,
  ui.maps,
  ui.games,
  ui.interactiveLabs,
  ui.reviews,
]);
const groupLabels = {
  it: { learn: "Impara", practice: "Esercitati", explore: "Esplora" },
  en: { learn: "Learn", practice: "Practice", explore: "Explore" },
  fr: { learn: "Apprendre", practice: "S’entraîner", explore: "Explorer" },
  es: { learn: "Aprende", practice: "Practica", explore: "Explora" },
}[lang];
const groups = [
  { key: "learn", label: groupLabels.learn, hrefs: [pathsHref, reviewsHref, guidesHref, mapsHref] },
  { key: "practice", label: groupLabels.practice, hrefs: [quizHomeHref, scenariosHref, labsHref, gamesHref] },
  { key: "explore", label: groupLabels.explore, hrefs: [certsHref, blogHref, suggestedHref] },
];
useEffect(() => {
  setOpenGroup(null);
}, [pathname]);
useEffect(() => {
  if (!openGroup) return;
  const closeOutside = (event: MouseEvent) => {
    if (!desktopNavRef.current?.contains(event.target as Node)) setOpenGroup(null);
  };
  const closeEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      desktopNavRef.current?.querySelector<HTMLButtonElement>(`button[data-group="${openGroup}"]`)?.focus();
      setOpenGroup(null);
    }
  };
  document.addEventListener("mousedown", closeOutside);
  document.addEventListener("keydown", closeEscape);
  return () => {
    document.removeEventListener("mousedown", closeOutside);
    document.removeEventListener("keydown", closeEscape);
  };
}, [openGroup]);
const [isAdminLocal, setIsAdminLocal] = useState(false);

useEffect(() => {
  const u = getUser();
  setIsAdminLocal(u?.role === "admin");

  const off = onUserChange((nu: MinimalUser | null) => {
    setIsAdminLocal(nu?.role === "admin");
  });

  return off;
}, []);
  useEffect(() => {
    setOpenDrawer(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenDrawer(false);
    }

    function onClick(e: MouseEvent) {
      const target = e.target as Node;
      if (
        openDrawer &&
        drawerRef.current &&
        !drawerRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setOpenDrawer(false);
      }
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);

    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;

    if (openDrawer) {
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, [openDrawer]);

  const isActive = (href: string) => pathNoQuery === href;

  return (
    <header
      className={`top-0 z-40 w-full border-b ${
        // Menu aperto: sfondo pieno e nessun backdrop-blur, altrimenti
        // bg-white/80 + blur lasciano trasparire la pagina sotto.
        openDrawer
          ? "fixed inset-0 h-screen h-[100dvh] overflow-hidden bg-white"
          : "sticky bg-white/80 backdrop-blur supports-backdrop-filter:bg-white/60"
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-gray-900 focus:px-3 focus:py-2 focus:text-white"
      >
        {ui.skip}
      </a>

      <div
        className={`mx-auto max-w-6xl px-4 ${
          openDrawer ? "flex h-full flex-col" : ""
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between">
          <Link
            href={homeHref}
            className="flex items-center gap-2"
            aria-label="CertifyQuiz – Home"
            onClick={() => setOpenDrawer(false)}
          >
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-gray-900 text-xs font-bold text-white">
              CQ
            </div>
            <span className="font-semibold">CertifyQuiz</span>
          </Link>

          {/* Right desktop */}
          <div className="hidden items-center gap-3 md:flex">
            <Suspense fallback={null}>
              <LocaleSwitcher current={lang} />
            </Suspense>

            <Link
              href={certsHref}
              aria-label={SEARCH_LABEL[lang]}
              title={SEARCH_LABEL[lang]}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 bg-white hover:bg-gray-50"
              onClick={() => setOpenDrawer(false)}
            >
              <IconSearch />
            </Link>

            <HeaderAuthSlot lang={lang} ui={ui} isProfile={isProfile} />
          </div>

          {/* Right mobile */}
          <div className="flex items-center gap-2 md:hidden">
            <Suspense fallback={null}>
              <LocaleSwitcher current={lang} />
            </Suspense>

            <Link
              href={certsHref}
              aria-label={SEARCH_LABEL[lang]}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 bg-white hover:bg-gray-50"
              onClick={() => setOpenDrawer(false)}
            >
              <IconSearch />
            </Link>

            <button
              ref={btnRef}
              className="inline-flex items-center justify-center rounded-md border px-2.5 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
              onClick={() => setOpenDrawer((v) => !v)}
              aria-label={openDrawer ? ui.closeMenu : ui.openMenu}
              aria-expanded={openDrawer}
              aria-controls="mobile-drawer"
            >
              <span aria-hidden>{openDrawer ? "✕" : "☰"}</span>
            </button>
          </div>
        </div>

        {/* Quick actions desktop */}
        <div className="hidden items-center justify-between py-1.5 text-sm text-gray-800 md:flex">
          <nav ref={desktopNavRef} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpenGroup(null); }} className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label={ui.quick}>
            <Link href={homeHref} className="flex min-h-11 items-center gap-1" aria-current={isActive(homeHref) ? "page" : undefined}><IconHome />{ui.home}</Link>
            {groups.map((group) => (
              <div key={group.key} className="relative">
                <button type="button" data-group={group.key} className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-gray-900" aria-expanded={openGroup === group.key} aria-controls={`desktop-${group.key}`} onClick={() => setOpenGroup(openGroup === group.key ? null : group.key)}>{group.label}<span aria-hidden>⌄</span></button>
                <div id={`desktop-${group.key}`} hidden={openGroup !== group.key} className="absolute left-0 top-full z-50 w-64 rounded-xl border bg-white p-2 shadow-lg">
                  {quick.filter((q) => group.hrefs.includes(q.href)).map((q) => (
                    <Link key={q.href} href={q.href} className="flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-gray-900" aria-current={isActive(q.href) ? "page" : undefined} onClick={() => { q.onClick?.(); setOpenGroup(null); }}>{q.icon}{q.label}</Link>
                  ))}
                </div>
              </div>
            ))}
            {quick.filter((q) => q.href === pricingHref || q.href === businessHref).map((q) => <Link key={q.href} href={q.href} onClick={q.onClick} className="flex min-h-11 items-center gap-1" aria-current={isActive(q.href) ? "page" : undefined}>{q.icon}{q.label}</Link>)}
          </nav>
        </div>

        {/* Mobile drawer */}
        <div
          id="mobile-drawer"
          ref={drawerRef}
          className={`md:hidden overflow-hidden transition-[max-height] duration-200 ease-in-out ${
            openDrawer ? "flex min-h-0 flex-1 flex-col border-t" : "max-h-0"
          }`}
          aria-hidden={!openDrawer}
          inert={!openDrawer}
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-3 pb-[calc(18rem+env(safe-area-inset-bottom))] [-webkit-overflow-scrolling:touch]">
            <nav className="flex flex-col gap-1" aria-label={ui.secondaryNav}>
              {quick.filter((q) => [homeHref, pricingHref, businessHref].includes(q.href)).map((q) => (
                <Link key={q.href} href={q.href} className="flex min-h-11 items-center rounded-md px-3 py-2 text-sm hover:bg-gray-100" onClick={() => { q.onClick?.(); setOpenDrawer(false); }}>{q.label}</Link>
              ))}
              {groups.map((group) => (
                <div key={group.key} className="mt-2 border-t pt-3">
                  <p className="px-3 text-xs font-bold uppercase tracking-wide text-slate-500">{group.label}</p>
                  {quick.filter((q) => group.hrefs.includes(q.href)).map((q) => (
                    <Link key={q.href} href={q.href} className="flex min-h-11 items-center rounded-md px-3 py-2 text-sm hover:bg-gray-100" onClick={() => { q.onClick?.(); setOpenDrawer(false); }}>{q.label}</Link>
                  ))}
                </div>
              ))}

                {isAdminLocal && (
    <Link
      href="/admin"
      className="rounded-md px-3 py-2 text-sm hover:bg-gray-100"
      onClick={() => setOpenDrawer(false)}
    >
      Admin · Feedback
    </Link>
  )}
              <Link
                href={aboutHref}
                className="rounded-md px-3 py-2 text-sm hover:bg-gray-100"
                onClick={() => setOpenDrawer(false)}
              >
                {aboutLabel}
              </Link>
            </nav>

            <div className="mt-3 border-t pt-3 px-3">
              <HeaderAuthSlot
                lang={lang}
                ui={ui}
                isProfile={isProfile}
                variant="drawer"
                onNavigate={() => setOpenDrawer(false)}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
