// src/features/paths/NetworkingPathView.tsx
// The page: map first, then the published editorial text (moved, not rewritten).

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { CONTENT, PATH_SUMMARY } from "@/components/roadmaps/NetworkingRoadmapPage";
import { defaultPreparationTime } from "@/components/roadmaps/RoadmapStepCard";
import { categoryPath, certPath, type Locale } from "@/lib/paths";
import PathMap from "./components/PathMap";
import type { MapModel } from "./types";
import { PATH_UI } from "./ui-copy";

/** Level titles carry a coloured-circle prefix in the published copy. */
const cleanTitle = (title: string) => title.replace(/^\p{Extended_Pictographic}️?\s*/u, "");

function Block({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <details id={id} className="group scroll-mt-32 rounded-2xl border border-slate-200 bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
        <h2 className="!m-0 !text-base !font-bold !leading-6 !text-slate-950 sm:!text-lg">{title}</h2>
        <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100 px-4 py-4 text-sm leading-6 text-slate-700">{children}</div>
    </details>
  );
}

function Bullets({ label, items }: { label: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3">
      <p className="!m-0 !text-sm !font-bold !text-slate-900">{label}</p>
      <ul className="!mb-0 mt-1 list-disc pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

const primaryButton =
  "flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 text-center text-sm font-bold !text-white no-underline hover:bg-blue-700 hover:no-underline";
const secondaryButton =
  "flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-center text-sm font-bold !text-slate-800 no-underline hover:bg-slate-50 hover:no-underline";

export default function NetworkingPathView({ lang, model }: { lang: Locale; model: MapModel }) {
  const t = CONTENT[lang];
  const ui = PATH_UI[lang];
  const summary = PATH_SUMMARY[lang];
  const startQuiz = `/${lang}/quiz/comptia-network-plus`;
  const category = categoryPath(lang, "reti");

  return (
    <main id="main" className="mx-auto max-w-6xl px-3 py-6 sm:px-4">
      <header>
        <h1 className="!m-0 !text-2xl !font-extrabold !leading-tight tracking-tight !text-slate-950 sm:!text-4xl">{t.title}</h1>
        <p className="!m-0 !mt-1 !text-sm !leading-6 !text-slate-600 sm:!text-base">{t.subtitle}</p>
      </header>

      <PathMap model={model} />

      <section aria-label={ui.editorialTitle} className="mx-auto mt-10 max-w-3xl space-y-3">
        <p className="!m-0 !text-base !leading-7 !text-slate-700">{t.intro}</p>

        <nav aria-label={summary.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="!m-0 !text-sm !font-bold !text-slate-900">{summary.label}</p>
          <ol className="!m-0 mt-2 flex !list-none flex-wrap items-center gap-x-2 gap-y-1 !p-0 text-sm">
            {summary.steps.map((step, index) => (
              <li key={step.slug} className="!m-0 flex items-center gap-2">
                {index > 0 && <span aria-hidden="true" className="text-slate-400">→</span>}
                <Link href={certPath(lang, step.slug)} prefetch={false} className="font-semibold !text-blue-700 hover:underline">
                  {step.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        {t.levels.map((level, index) => (
          <Block key={level.title} id={`level-${index}`} title={cleanTitle(level.title)}>
            <p className="!m-0 !text-sm !leading-6 !text-slate-700">{level.body}</p>
            {level.recommended?.length ? (
              <>
                <Bullets label={ui.recommended} items={level.recommended.slice(0, 1)} />
                <Bullets label={ui.alternativesLabel} items={level.recommended.slice(1)} />
              </>
            ) : null}
            <p className="!m-0 !mt-3 !text-sm !text-slate-700">
              <strong>{ui.preparationTime}:</strong> {defaultPreparationTime(index, lang)}
            </p>
            {level.goal ? (
              <p className="!m-0 !mt-3 !text-sm !text-slate-700">
                <strong>{t.goalLabel}</strong> {level.goal}
              </p>
            ) : null}
            {level.reality ? (
              <p className="!m-0 !mt-3 !text-sm !text-slate-700">
                <strong>{ui.reality}:</strong> {level.reality}
              </p>
            ) : null}
            <Bullets label={ui.commonMistakes} items={level.mistakes} />
            <Bullets label={ui.outcomes} items={level.outcomes} />
            {level.ctaQuizSlug && level.ctaCertSlug ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Link href={`/${lang}/quiz/${level.ctaQuizSlug}`} prefetch={false} className={primaryButton}>
                  {level.ctaPrimaryText ?? t.practiceCta}
                </Link>
                <Link href={certPath(lang, level.ctaCertSlug)} prefetch={false} className={secondaryButton}>
                  {level.ctaSecondaryText ?? t.certCta}
                </Link>
              </div>
            ) : null}
          </Block>
        ))}

        <Block title={t.salaryTitle}>
          <p className="!m-0 !text-sm !leading-6 !text-slate-700">{t.salaryIntro}</p>
          <dl className="mt-3 grid gap-2 sm:grid-cols-3">
            {t.salaryRanges.map((range) => (
              <div key={range.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <dt className="font-bold">{range.label}</dt>
                <dd>{range.range}</dd>
              </div>
            ))}
          </dl>
          <p className="!m-0 !mt-3 !text-xs !text-slate-500">{t.salaryDisclaimer}</p>
        </Block>

        <Block title={t.compareTitle}>
          <p className="!m-0 !text-sm !leading-6 !text-slate-700">{t.compareIntro}</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th />
                  <th className="p-1.5">{t.compareLeftTitle}</th>
                  <th className="p-1.5">{t.compareRightTitle}</th>
                </tr>
              </thead>
              <tbody>
                {t.compareRows.map((row) => (
                  <tr key={row.label} className="border-t border-slate-100 align-top">
                    <th scope="row" className="p-1.5 font-semibold">{row.label}</th>
                    <td className="p-1.5">{row.left}</td>
                    <td className="p-1.5">{row.right}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="!m-0 !mt-3 !text-sm !text-slate-700">
            <strong>{t.compareRecommendationTitle}.</strong> {t.compareRecommendationBody}
          </p>
        </Block>

        <Block title={t.faqTitle}>
          <div className="space-y-4">
            {t.faq.map((item) => (
              <div key={item.q}>
                <p className="!m-0 !text-sm !font-bold !text-slate-900">{item.q}</p>
                <p className="!m-0 !mt-1 !text-sm !leading-6 !text-slate-700">{item.a}</p>
              </div>
            ))}
          </div>
        </Block>

        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <h2 className="!m-0 !text-lg !font-extrabold !leading-7 !text-slate-900">{t.finalCtaTitle}</h2>
          <p className="!m-0 !mt-1 !text-sm !leading-6 !text-slate-700">{t.finalCtaBody}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Link href={startQuiz} prefetch={false} className={primaryButton}>{t.ctaPrimary}</Link>
            <Link href={category} prefetch={false} className={secondaryButton}>{t.ctaSecondary}</Link>
          </div>
        </div>

        <p className="!m-0 !text-xs !leading-5 !text-slate-500">{ui.disclaimer}</p>
      </section>
    </main>
  );
}
