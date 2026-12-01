"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ANOMALY_LABELS, salesFetch } from "@/lib/admin-sales";
import s from "./sales.module.css";

/** Carica un endpoint vendite (no-store); ricarica quando cambiano path/token o su richiesta esplicita. */
export function useSales<T>(path: string | null, token: string | null | undefined) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);
  const seq = useRef(0);
  useEffect(() => {
    if (!path || !token) return;
    const id = ++seq.current;
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    salesFetch<T>(path, token, { signal: ctrl.signal })
      .then((d) => { if (id === seq.current) setData(d); })
      .catch((e: unknown) => {
        if (id !== seq.current || (e as { name?: string })?.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Errore di caricamento");
      })
      .finally(() => { if (id === seq.current) setLoading(false); });
    return () => ctrl.abort();
  }, [path, token, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload };
}

export function Kpi({ label, value, sub, strong }: { label: string; value: ReactNode; sub?: ReactNode; strong?: boolean }) {
  return (
    <div className={`${s.kpi} ${strong ? s.kpiStrong : ""}`}>
      <div className={s.kpiLabel}>{label}</div>
      <div className={s.kpiValue}>{value}</div>
      {sub ? <div className={s.kpiSub}>{sub}</div> : null}
    </div>
  );
}

export function Badge({ tone, children }: { tone?: "ok" | "info" | "warn" | "bad"; children: ReactNode }) {
  return <span className={`${s.badge} ${tone ? s[tone] : ""}`}>{children}</span>;
}

const ANOMALY_TONE: Record<string, "warn" | "bad" | "info"> = {
  PAID_WITHOUT_ACCESS: "bad", REFUNDED_WITH_ACCESS: "bad", FULL_REFUND_ORDER_STILL_PAID: "bad", SUB_ACTIVE_PREMIUM_OFF: "bad",
  PREMIUM_ON_SUB_NOT_ACTIVE: "bad", DISPUTE: "bad", SUB_NOT_LINKED_TO_USER: "warn", REFUNDED_GUIDE_STILL_ACCESSIBLE: "warn",
  PARTIAL_REFUND: "info", NO_VERIFIED_RECEIPT: "info", TEST_PAYMENT: "info",
};

export function Anomalies({ list }: { list: string[] }) {
  if (!list.length) return <span>—</span>;
  return <>{list.map((a) => <Badge key={a} tone={ANOMALY_TONE[a] || "warn"}>{ANOMALY_LABELS[a] || a}</Badge>)}</>;
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className={s.pager}>
      <span>{total} risultati · pagina {page} di {pages}</span>
      <button className={s.button} disabled={page <= 1} onClick={() => onPage(page - 1)}>← Precedente</button>
      <button className={s.button} disabled={page >= pages} onClick={() => onPage(page + 1)}>Successiva →</button>
    </div>
  );
}

export function ErrorBox({ error }: { error: string }) {
  return error ? <div className={s.alert} role="alert">{error}</div> : null;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className={s.field}>{label}{children}</label>;
}

/** Ricerca con debounce: evita una richiesta per ogni carattere digitato. */
export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export { s as styles };
