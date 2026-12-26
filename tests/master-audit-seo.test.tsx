import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import Module from "node:module";
import path from "node:path";
import test from "node:test";

import { CERTS, CERTS_BY_SLUG } from "../src/certifications/registry";
import { isCatalogListed } from "../src/certifications/publication";
import { SEO_META } from "../src/certifications/editorial/seo-meta";
import { legalPath } from "../src/lib/i18n";
import { blogIndexPath, certPath, quizHomePath, ROADMAP_AREAS, roadmapPath, type Locale } from "../src/lib/paths";
import { QUIZ_LOADING_COPY } from "../src/lib/quiz-loading-copy";
import { buildRoadmapMetadata } from "../src/lib/roadmap-metadata";
import { buildHubMetadata, HUBS } from "../src/lib/seo/hub-metadata";

const LANGS: readonly Locale[] = ["it", "en", "fr", "es"];
const root = process.cwd();
const read = (p: string) => readFileSync(path.join(root, p), "utf8");

test("roadmap: ogni area ha canonical su se stessa e lo stesso cluster hreflang in tutte le lingue", () => {
  for (const area of ROADMAP_AREAS) {
    const clusters = LANGS.map((lang) => {
      const m = buildRoadmapMetadata({ lang, area, title: "t", description: "d" });
      assert.ok(String(m.alternates?.canonical).endsWith(roadmapPath(lang, area)), `${area} ${lang}`);
      return JSON.stringify(m.alternates?.languages);
    });
    assert.equal(new Set(clusters).size, 1, `${area}: cluster reciproco`);
    assert.equal(Object.keys(JSON.parse(clusters[0])).length, 5, `${area}: 4 lingue + x-default`);
  }
});

test("roadmap: tutte le route esistenti passano da buildRoadmapMetadata", () => {
  for (const area of ROADMAP_AREAS) {
    const files = [
      `src/app/roadmap-${area}/page.tsx`,
      `src/app/[lang]/roadmap-${area}/page.tsx`,
      ...["it", "fr", "es"].map((l) => `src/app/${l}/roadmap-${area}/page.tsx`),
    ].filter((f) => existsSync(path.join(root, f)));
    assert.ok(files.length >= 2, area);
    for (const f of files) assert.match(read(f), new RegExp(`buildRoadmapMetadata\\(\\{[\\s\\S]*area: "${area}"`), f);
  }
});

test("pagine indice: title, description, canonical e hreflang in quattro lingue", () => {
  for (const hub of Object.keys(HUBS) as Array<keyof typeof HUBS>) {
    for (const lang of LANGS) {
      const m = buildHubMetadata(hub, lang);
      const title = String(m.title);
      const description = String(m.description);
      assert.ok(title.length >= 30 && title.length <= 65, `${hub} ${lang} title ${title.length}`);
      assert.ok(description.length >= 100 && description.length <= 165, `${hub} ${lang} description ${description.length}`);
      assert.ok(String(m.alternates?.canonical).endsWith(HUBS[hub].paths[lang]));
      assert.equal(Object.keys(m.alternates?.languages ?? {}).length, 5);
    }
  }
});

test("categorie: le route per lingua espongono i metadata della pagina condivisa", () => {
  for (const f of [
    "src/app/categories/[slug]/page.tsx",
    "src/app/it/categorie/[cat]/page.tsx",
    "src/app/fr/categories/[cat]/page.tsx",
    "src/app/es/categorias/[cat]/page.tsx",
  ]) assert.match(read(f), /export async function generateMetadata/, f);
});

test("SEO_META: lunghezze entro i limiti, lingue distinte, slug esistenti e applicati al registry", () => {
  for (const [slug, meta] of Object.entries(SEO_META)) {
    const cert = (CERTS_BY_SLUG as Record<string, (typeof CERTS)[number] | undefined>)[slug];
    assert.ok(cert, slug);
    assert.equal(cert.metaTitle, meta.metaTitle, slug);
    for (const lang of LANGS) {
      const t = meta.metaTitle[lang];
      const d = meta.metaDescription[lang];
      assert.ok(t.length >= 30 && t.length <= 65, `${slug} ${lang} title ${t.length}: ${t}`);
      assert.ok(d.length >= 110 && d.length <= 160, `${slug} ${lang} description ${d.length}: ${d}`);
    }
    assert.equal(new Set(LANGS.map((l) => meta.metaTitle[l])).size, 4, `${slug}: titoli tradotti`);
    assert.equal(new Set(LANGS.map((l) => meta.metaDescription[l])).size, 4, `${slug}: description tradotte`);
  }
});

test("note del programma d'esame: localizzate, nessuna nota redazionale interna", () => {
  for (const cert of CERTS) {
    const note = cert.examBlueprint?.note;
    if (!note || cert.slug === "salesforce-platform-administrator") continue; // senza riga DB: noindex
    assert.equal(typeof note, "object", `${cert.slug}: nota in una sola lingua`);
    if (typeof note === "object") assert.equal(new Set(LANGS.map((l) => note[l])).size, 4, cert.slug);
  }
  const ccnp = CERTS_BY_SLUG["ccnp-enterprise"].examBlueprint?.note;
  assert.ok(typeof ccnp === "object" && ccnp && /no longer part/.test(ccnp.en));
});

test("link interni EN: percorsi finali, senza redirect /en/...", () => {
  for (const key of ["privacy", "terms", "cookies", "contact"] as const) assert.equal(legalPath("en", key), `/${key}`);
  assert.equal(legalPath("it", "privacy"), "/it/privacy");
  assert.equal(quizHomePath("en"), "/quiz-home");
  assert.equal(quizHomePath("es"), "/es/quiz-home");
  assert.equal(blogIndexPath("en"), "/blog");
  assert.equal(blogIndexPath("fr"), "/fr/blog");
  assert.equal(certPath("en", "network-plus"), "/certifications/comptia-network-plus");
});

test("catalogo: una certificazione non offerta in una lingua non viene elencata (404)", () => {
  assert.equal(isCatalogListed("plc-fundamentals", CERTS_BY_SLUG, "it"), true);
  assert.equal(isCatalogListed("plc-fundamentals", CERTS_BY_SLUG, "en"), true);
  assert.equal(isCatalogListed("plc-fundamentals", CERTS_BY_SLUG, "fr"), false);
  assert.equal(isCatalogListed("plc-fundamentals", CERTS_BY_SLUG, "es"), false);
  for (const lang of LANGS) assert.equal(isCatalogListed("ccna", CERTS_BY_SLUG, lang), true);
});

test("quiz: attesa tradotta e nessuna promessa di condizioni d'esame reali", () => {
  assert.equal(new Set(LANGS.map((l) => QUIZ_LOADING_COPY[l])).size, 4);
  for (const f of ["src/app/[lang]/quiz/[slug]/mixed/page.tsx", "src/app/[lang]/quiz/[slug]/mock-exam/page.tsx"]) {
    assert.doesNotMatch(read(f), /Caricamento quiz/, f);
    assert.doesNotMatch(read(f), /real conditions|condizioni reali|conditions réelles|condiciones reales/, f);
  }
});

test("sitemap: roadmap e pagine indice presenti una sola volta, nessun duplicato", async () => {
  const req = Module.createRequire(path.resolve(root, "package.json"));
  const stub = (id: string, exports: unknown) => { req.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
  stub(req.resolve("server-only"), {});
  stub(path.resolve(root, "src/lib/sanity.server.ts"), { sanityServerClient: { fetch: async () => [] } });
  process.env.API_BASE_URL = "https://api.example.test/api";
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const p = new URL(String(input)).pathname;
    return new Response(JSON.stringify(/certifications$|topic-reviews$/.test(p) ? [] : {}), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const urls = (await (await import("../src/app/sitemap")).default()).map((e) => new URL(e.url).pathname);
  assert.equal(new Set(urls).size, urls.length);
  for (const lang of LANGS) {
    for (const area of ROADMAP_AREAS) assert.equal(urls.filter((u) => u === roadmapPath(lang, area)).length, 1, `${lang} ${area}`);
    for (const p of [HUBS.learningPaths.paths[lang], quizHomePath(lang)]) assert.ok(urls.includes(p), p);
  }
});

test("accessibilita': etichette tradotte e bersagli di almeno 24px nel carosello", () => {
  const header = read("src/components/Header.tsx");
  const nav = read("src/components/layout/MobileBottomNav.tsx");
  assert.doesNotMatch(header, /aria-label="Search certifications"/);
  assert.doesNotMatch(nav, /aria-label="Bottom navigation"/);
  assert.match(read("src/components/home/HomeFeatureCarousel.tsx"), /className="flex h-6 min-w-6/);
  assert.match(read("src/components/blog/PortableTextComponents.tsx"), /h1: \(\{ children \}\) => \(\s*<h2/);
});

test("pagine 404 e di errore: testi completi e diversi nelle quattro lingue", async () => {
  const { ERROR_COPY, errorLocale } = await import("../src/lib/error-copy");
  const langs = ["it", "en", "fr", "es"] as const;
  for (const key of Object.keys(ERROR_COPY.en) as (keyof typeof ERROR_COPY.en)[]) {
    const values = langs.map((l) => ERROR_COPY[l][key]);
    assert.ok(values.every((v) => v.trim().length > 0), key);
    assert.equal(new Set(values).size, 4, key);
  }
  assert.equal(errorLocale("es"), "es");
  assert.equal(errorLocale("certifications"), "en");
  assert.equal(errorLocale(undefined), "en");
});
