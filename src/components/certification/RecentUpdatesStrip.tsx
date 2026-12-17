// Striscia "Aggiornati di recente", condivisa da homepage e home quiz. Nessun hook.
import Link from "next/link";
import { ContentUpdateDot } from "@/components/certification/ContentUpdateBadge";
import { RECENT_UPDATES_HEADING, type ActiveContentBadge } from "@/lib/content-update-badges";
import type { Locale } from "@/lib/i18n";
import { certPath } from "@/lib/paths";

export default function RecentUpdatesStrip({
  lang,
  updates,
  className = "",
}: {
  lang: Locale;
  updates: ReadonlyArray<ActiveContentBadge>;
  className?: string;
}) {
  if (!updates.length) return null;
  return (
    <section
      aria-label={RECENT_UPDATES_HEADING[lang]}
      data-testid="recent-content-updates"
      className={`flex flex-wrap items-center gap-2 text-xs ${className}`}
    >
      <p className="font-semibold text-slate-600">{RECENT_UPDATES_HEADING[lang]}</p>
      <ul className="contents">
        {updates.slice(0, 3).map((u) => (
          <li key={u.slug} className="max-w-full">
            <Link
              href={certPath(lang, u.slug)}
              prefetch={false}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-800 hover:bg-emerald-100"
            >
              <ContentUpdateDot />
              <span>
                <strong className="font-semibold">{u.name}</strong> · {u.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
