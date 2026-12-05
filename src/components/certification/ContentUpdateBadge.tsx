// Indicatore grafico dei badge di aggiornamento (dati: lib/content-update-badges.ts).
// Nessun hook: usabile da componenti server e client. L'animazione è in globals.css.

export function ContentUpdateDot() {
  return <span aria-hidden="true" className="cq-update-dot" />;
}

export default function ContentUpdateBadge({
  label,
  /** Solo dove la superficie sotto ha già le varianti `dark:`; le card sempre chiare restano chiare. */
  adaptive = false,
  className = "",
}: {
  label: string;
  adaptive?: boolean;
  className?: string;
}) {
  const dark = adaptive ? "dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200" : "";
  return (
    <span
      data-testid="content-update-badge"
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold leading-5 text-emerald-800 ${dark} ${className}`}
    >
      <ContentUpdateDot />
      <span>{label}</span>
    </span>
  );
}
