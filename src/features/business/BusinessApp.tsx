"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  GraduationCap,
  ArrowRight,
  Check,
  Users,
  ShieldCheck,
  Layers,
  Mail,
  LayoutDashboard,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { withLang, type Locale } from "@/lib/i18n";
import { businessText } from "./copy";
import {
  businessRequest as api,
  BusinessError,
  money,
  safeCheckoutUrl,
  safePaymentRecoveryUrl,
  type Quote,
  type Organization,
  type Dashboard,
  type Invitation,
  type Member,
  type Learning,
} from "./api";
import "./business.css";
import BusinessStudyPanel from "./BusinessStudyPanel";
type Plan = { amount: number; days: number | null; interval: string | null };
type Catalog = { plans: Record<string, Plan> };
type Draft = {
  type: "business" | "education";
  name: string;
  quantity: number;
  planCode: string;
  emails: string;
  later: boolean;
  orgId?: string;
  orderId?: string;
  requestKey?: string;
  requestFingerprint?: string;
  ownerId?: number;
  operationStorageKey?: string;
};
const initial: Draft = {
  type: "business",
  name: "",
  quantity: 5,
  planCode: "one_30",
  emails: "",
  later: true,
};
const DRAFT = "cq:business:draft:v1";
const endpoint = (id: string) => "/orgs/" + encodeURIComponent(id);
export default function BusinessApp({
  lang = "en",
  section = "home",
  defaultType,
}: {
  lang?: Locale;
  section?: string;
  defaultType?: "education";
}) {
  const t = businessText(lang),
    auth = useAuth(),
    [draft, setDraft] = useState<Draft>({
      ...initial,
      type: defaultType || "business",
    }),
    [ready, setReady] = useState(false),
    [dark, setDark] = useState(false),
    [catalog, setCatalog] = useState<Catalog | null>(null),
    [quote, setQuote] = useState<Quote | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [quoteLoading, setQuoteLoading] = useState(false),
    [checkoutEnabled, setCheckoutEnabled] = useState(false),
    [selectedSubscription, setSelectedSubscription] = useState("");
  const [organizations, setOrganizations] = useState<Organization[]>([]),
    [orgId, setOrgId] = useState(""),
    [dash, setDash] = useState<Dashboard | null>(null),
    [invitations, setInvitations] = useState<Invitation[]>([]),
    [invitationCursor, setInvitationCursor] = useState<number | null>(null),
    [members, setMembers] = useState<Member[]>([]),
    [learning, setLearning] = useState<Learning | null>(null),
    [inviteEmails, setInviteEmails] = useState(""),
    [token, setToken] = useState(""),
    [invitation, setInvitation] = useState<{
      organization: { name: string; type: string };
      roles: string[];
      expiresAt: string;
    } | null>(null),
    [accepted, setAccepted] = useState(false),
    [order, setOrder] = useState<{
      status: string;
      quantity: number;
      amountMinor: number;
    } | null>(null),
    [cancelled, setCancelled] = useState(false),
    [addQuantity, setAddQuantity] = useState(1),
    [preview, setPreview] = useState<{
      operationId: string;
      amountMinor?: number;
      expectedAmountMinor?: number;
      url?: string;
      [key: string]: unknown;
    } | null>(null);
  const originalDark = useRef<boolean | null>(null);
  const inviteTokenRef = useRef("");
  const activeOrgRef = useRef(orgId);
  activeOrgRef.current = orgId;
  useEffect(() => {
    originalDark.current = document.documentElement.classList.contains("dark");
    setDark(
      sessionStorage.getItem("cq:business:theme") === "dark" ||
        (sessionStorage.getItem("cq:business:theme") === null &&
          matchMedia("(prefers-color-scheme: dark)").matches),
    );
    return () => {
      document.documentElement.classList.toggle(
        "dark",
        originalDark.current || false,
      );
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    sessionStorage.setItem("cq:business:theme", dark ? "dark" : "light");
  }, [dark]);
  const actor = useRef(auth.user?.id);
  actor.current = auth.user?.id;
  const path = (value = "") => withLang(lang, "/business" + value),
    format = (n: number) => money(n, lang),
    date = (v: string | null | undefined) =>
      v
        ? new Intl.DateTimeFormat(lang, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(
            new Date(
              v.endsWith("Z") || v.includes("+")
                ? v
                : v.replace(" ", "T") + "Z",
            ),
          )
        : "—";
  function message(e: unknown) {
    const code = e instanceof BusinessError ? e.code : "";
    if (code === "EDUCATION_SUPERVISOR_REQUIRED") return t("lastSupervisor");
    if (code === "LAST_OWNER_REQUIRED") return t("lastOwner");
    if (code === "NO_AVAILABLE_SEAT") return t("noSeats");
    if (code === "MINIMUM_FIVE_LICENCES") return t("minimum");
    if (code === "FORBIDDEN" || code === "ROLE_ESCALATION_FORBIDDEN")
      return t("noPermission");
    if (code === "EMAIL_MISMATCH") return t("mismatch");
    if (code === "INVITATION_ALREADY_USED") return t("used");
    if (code === "INVITATION_REVOKED") return t("revoked");
    if (code.includes("EXPIRED")) return t("expired");
    if (code === "INVALID_TOKEN") return t("invalid");
    if (code === "EMAIL_VERIFICATION_REQUIRED") return t("verification");
    if (code === "BUSINESS_UNAVAILABLE") return t("unavailable");
    if (e instanceof BusinessError && e.status === 401) return t("login");
    return t("error");
  }
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function update(value: Partial<Draft>) {
    setDraft((d) => ({
      ...d,
      ...value,
      ...(auth.user ? { ownerId: auth.user.id } : {}),
    }));
    if (value.quantity !== undefined || value.planCode !== undefined)
      setQuote(null);
  }
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT) || "null");
      if (saved && ["business", "education"].includes(saved.type))
        setDraft({
          ...initial,
          ...saved,
          ...(defaultType && saved.type !== defaultType
            ? {
                type: defaultType,
                orgId: undefined,
                orderId: undefined,
                requestKey: undefined,
                requestFingerprint: undefined,
              }
            : {}),
        });
    } catch {}
    setReady(true);
    api<{ checkoutEnabled: boolean }>("/capabilities")
      .then((c) => setCheckoutEnabled(c.checkoutEnabled))
      .catch(() => setCheckoutEnabled(false));
    api<Catalog>("/catalog")
      .then(setCatalog)
      .catch((e) => setError(message(e)));
    const search = new URLSearchParams(location.search);
    setOrgId(search.get("org") || "");
    setCancelled(search.get("cancelled") === "1");
    if (["invite", "verify-email"].includes(section)) {
      const storage = "cq:business:" + section;
      const readToken = () => {
        const fromUrl = new URLSearchParams(location.hash.slice(1)).get(
          "token",
        );
        if (fromUrl) {
          if (/^[A-Za-z0-9_-]{43}$/.test(fromUrl))
            sessionStorage.setItem(storage, fromUrl);
          else sessionStorage.removeItem(storage);
          history.replaceState(null, "", location.pathname + location.search);
        }
        const nextToken = sessionStorage.getItem(storage) || "";
        if (inviteTokenRef.current !== nextToken) {
          inviteTokenRef.current = nextToken;
          setInvitation(null);
          setError("");
          setToken(nextToken);
        }
      };
      readToken();
      window.addEventListener("hashchange", readToken);
      return () => window.removeEventListener("hashchange", readToken);
    }
    // initialization is per route and language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);
  useEffect(() => {
    if (ready) sessionStorage.setItem(DRAFT, JSON.stringify(draft));
  }, [draft, ready]);
  useEffect(() => {
    if (!ready || !catalog || (section !== "home" && section !== "configure"))
      return;
    const controller = new AbortController();
    setQuote(null);
    if (!Number.isSafeInteger(draft.quantity) || draft.quantity < 5) return;
    setQuoteLoading(true);
    const timer = setTimeout(() => {
      api<Quote>(
        "/quote",
        { planCode: draft.planCode, quantity: draft.quantity },
        "POST",
        controller.signal,
      )
        .then((q) => {
          if (!controller.signal.aborted) {
            setQuote(q);
            setError("");
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(message(e));
        })
        .finally(() => {
          if (!controller.signal.aborted) setQuoteLoading(false);
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [draft.quantity, draft.planCode, ready, catalog, section]);
  useEffect(() => {
    setOrganizations([]);
    setDash(null);
    setMembers([]);
    setInvitations([]);
    setLearning(null);
    setOrder(null);
    if (!auth.user || auth.loading) return;
    const id = auth.user.id;
    if (draft.ownerId && draft.ownerId !== id) {
      persist({
        ...initial,
        quantity: draft.quantity,
        planCode: draft.planCode,
      });
    }
    api<{ organizations: Organization[] }>("/me/organizations")
      .then((r) => {
        if (actor.current !== id) return;
        setOrganizations(r.organizations);
        if (!orgId && r.organizations.length && section === "dashboard")
          setOrgId(r.organizations[0].organizationId);
      })
      .catch((e) => setError(message(e)));
  }, [auth.user?.id, auth.loading, section]);
  async function loadDashboard(id: string) {
    const userId = auth.user?.id;
    if (!id || !userId) return;
    const d = await api<Dashboard>(endpoint(id) + "/dashboard");
    if (actor.current !== userId || activeOrgRef.current !== id) return;
    setDash(d);
    setMembers([]);
    setInvitations([]);
    setLearning(null);
    if (d.canManage) {
      const [m, i] = await Promise.all([
        api<Member[]>(endpoint(id) + "/members"),
        api<{ invitations: Invitation[]; nextCursor: number | null }>(
          endpoint(id) + "/invitations",
        ),
      ]);
      if (actor.current !== userId || activeOrgRef.current !== id) return;
      setMembers(m);
      setInvitations(i.invitations);
      setInvitationCursor(i.nextCursor);
    }
    if (d.canMonitor) {
      const data = await api<Learning>(endpoint(id) + "/learning");
      if (actor.current === userId && activeOrgRef.current === id)
        setLearning(data);
    }
  }
  useEffect(() => {
    if (section === "dashboard" && orgId && auth.user) {
      setDash(null);
      setMembers([]);
      setInvitations([]);
      setLearning(null);
      loadDashboard(orgId).catch((e) => {
        if (activeOrgRef.current === orgId) setError(message(e));
      });
    }
  }, [orgId, section, auth.user?.id]);
  useEffect(() => {
    if (section !== "invite" || !token) return;
    api<typeof invitation>("/invitations/lookup", { token })
      .then(setInvitation)
      .catch((e) => setError(message(e)));
  }, [section, token]);
  useEffect(() => {
    if (section !== "result" || !ready || !auth.user) return;
    const orderId =
        new URLSearchParams(location.search).get("order") || draft.orderId,
      organization = draft.orgId;
    if (!orderId || !organization) {
      setError(t("invalid"));
      return;
    }
    let live = true;
    async function refresh() {
      try {
        const data = await api<NonNullable<typeof order>>(
          endpoint(organization!) + "/orders/" + encodeURIComponent(orderId!),
        );
        if (live) setOrder(data);
      } catch (e) {
        if (live) setError(message(e));
      }
    }
    refresh();
    const timer = setInterval(refresh, 3500);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [section, ready, auth.user?.id, draft.orgId, draft.orderId]);
  const autoInviting = useRef("");
  useEffect(() => {
    if (
      section !== "result" ||
      order?.status !== "paid" ||
      draft.later ||
      !draft.emails ||
      !draft.orgId ||
      !draft.orderId ||
      !auth.user
    )
      return;
    const key = "cq:business:sent:" + draft.orderId;
    if (sessionStorage.getItem(key) || autoInviting.current === key) return;
    autoInviting.current = key;
    api<{ invalid: string[] }>(endpoint(draft.orgId) + "/invitations", {
      emails: draft.emails,
    })
      .then((r) => {
        if (r.invalid.length) setError(t("invalid"));
        else {
          sessionStorage.setItem(key, "1");
          setNotice(t("successAction"));
        }
      })
      .catch((e) => {
        autoInviting.current = "";
        setError(message(e));
      });
  }, [
    section,
    order?.status,
    draft.later,
    draft.emails,
    draft.orgId,
    draft.orderId,
    auth.user?.id,
  ]);
  useEffect(() => {
    if (section === "result" && order?.status === "paid") {
      if (draft.operationStorageKey)
        sessionStorage.removeItem(draft.operationStorageKey);
      if (draft.requestKey)
        setDraft((d) => ({
          ...d,
          requestKey: undefined,
          requestFingerprint: undefined,
        }));
    }
  }, [section, order?.status, draft.requestKey]);
  function persist(next: Draft) {
    sessionStorage.setItem(DRAFT, JSON.stringify(next));
    setDraft(next);
  }
  async function checkout() {
    if (!quote || !auth.user || !draft.name.trim()) return;
    const fingerprint = JSON.stringify([
      auth.user.id,
      draft.type,
      draft.name,
      draft.quantity,
      draft.planCode,
    ]);
    let next = { ...draft, ownerId: auth.user.id };
    if (!next.orgId) {
      const created = await api<{ id: string }>("/organizations", {
        name: draft.name,
        type: draft.type,
      });
      next.orgId = created.id;
    }
    if (next.requestFingerprint !== fingerprint) {
      next.requestKey = crypto.randomUUID();
      next.requestFingerprint = fingerprint;
    }
    persist(next);
    const response = await api<{ orderId: string; url: string }>(
      endpoint(next.orgId!) + "/checkout",
      {
        planCode: next.planCode,
        quantity: next.quantity,
        idempotencyKey: next.requestKey,
      },
    );
    next = { ...next, orderId: response.orderId };
    persist(next);
    location.assign(safeCheckoutUrl(response.url));
  }
  const authLinks = (target: string) => (
    <div className="b-auth">
      <Link
        className="b-button"
        href={
          withLang(lang, "/login") + "?redirect=" + encodeURIComponent(target)
        }
      >
        {t("login")} <ArrowRight size={17} />
      </Link>
      <Link
        className="b-button b-secondary"
        href={
          withLang(lang, "/register") +
          "?redirect=" +
          encodeURIComponent(target)
        }
      >
        {t("register")}
      </Link>
      <Link
        className="b-google"
        href={
          withLang(lang, "/login") + "?redirect=" + encodeURIComponent(target)
        }
      >
        {t("google")}
      </Link>
    </div>
  );
  const planLabel = (code: string) =>
    code === "sub_month"
      ? t("monthly")
      : code === "sub_year"
        ? t("annual")
        : (catalog?.plans[code]?.days || code.replace("one_", "")) +
          " " +
          t("days");
  const statusLabel = (value: string) =>
    ({
      paid: t("paid"),
      pending: t("pendingStatus"),
      checkout_created: t("pendingStatus"),
      failed: t("failed"),
      cancelled: t("cancelledStatus"),
      canceled: t("cancelledStatus"),
      expired: t("expiredStatus"),
      revoked: t("revokedStatus"),
      accepted: t("acceptedStatus"),
      active: t("activeStatus"),
      open: t("pendingStatus"),
      creating: t("pendingStatus"),
      refunded: t("refundedStatus"),
      disputed: t("disputedStatus"),
      suspended: t("suspendedStatus"),
      ended: t("expiredStatus"),
      past_due: t("paymentRequired"),
      unpaid: t("paymentRequired"),
      incomplete: t("paymentRequired"),
      none: t("noData"),
    })[value] || t("unavailable");
  return (
    <div className="business-app" data-business-page={section}>
      <div className="b-container">
        <div className="b-top">
          <span className="b-badge">
            <ShieldCheck size={14} />
            {t("sandbox")}
          </span>
          <nav aria-label="Business">
            <button className="b-theme" onClick={() => setDark((d) => !d)}>
              {t(dark ? "light" : "dark")}
            </button>
            <Link href={path()}>
              {t("business")} & {t("education")}
            </Link>
            <Link
              href={
                {
                  en: "/education",
                  it: "/it/scuole",
                  fr: "/fr/ecoles",
                  es: "/es/escuelas",
                }[lang]
              }
            >
              {t("education")}
            </Link>
            <Link href={path("/dashboard")}>
              <LayoutDashboard size={16} />
              {t("dashboard")}
            </Link>
          </nav>
        </div>
        {error && (
          <div role="alert" className="b-alert">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="b-notice">
            {notice}
          </div>
        )}
        {(section === "home" || section === "configure") && (
          <>
            <section className="b-hero">
              <div>
                <p className="b-eyebrow">CERTIFYQUIZ · BUSINESS & EDUCATION</p>
                <h1>{t("title")}</h1>
                <p className="b-lead">{t("subtitle")}</p>
                <a className="b-button" href="#configure">
                  {t("start")}
                  <ArrowRight size={18} />
                </a>
                <p className="b-caption">
                  <Check size={15} />
                  {t("selfservice")}
                </p>
              </div>
              <div className="b-paths">
                {(["business", "education"] as const).map((type) => (
                  <button
                    key={type}
                    className={
                      "b-path " + (draft.type === type ? "selected" : "")
                    }
                    onClick={() => update({ type, orgId: undefined })}
                    aria-pressed={draft.type === type}
                  >
                    {type === "business" ? (
                      <Building2 size={30} />
                    ) : (
                      <GraduationCap size={30} />
                    )}
                    <strong>{t(type)}</strong>
                    <span>{t(type + "Body")}</span>
                    <span className="b-path-arrow">
                      <ArrowRight size={20} />
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <section className="b-benefits">
              <h2>{t("advantages")}</h2>
              <div>
                {[Users, Layers, Mail, ShieldCheck].map((Icon, n) => (
                  <article key={n}>
                    <Icon size={22} />
                    <h3>{t("benefit" + (n + 1))}</h3>
                  </article>
                ))}
              </div>
              <p>{t("individual")}</p>
            </section>
            <section id="configure" className="b-config">
              <div className="b-panel">
                <p className="b-eyebrow">01 — {t("configure")}</p>
                <h2>{t(draft.type)}</h2>
                <div className="b-segments">
                  {(["business", "education"] as const).map((type) => (
                    <button
                      key={type}
                      aria-pressed={draft.type === type}
                      onClick={() => update({ type, orgId: undefined })}
                    >
                      {t(type)}
                    </button>
                  ))}
                </div>
                <label>
                  {t("orgName")}
                  <input
                    value={draft.name}
                    maxLength={255}
                    onChange={(e) =>
                      update({ name: e.target.value, orgId: undefined })
                    }
                    autoComplete="organization"
                  />
                </label>
                {draft.type === "education" && (
                  <p className="b-caption">{t("supervisor")}</p>
                )}
                <label>
                  {t("licences")}
                  <input
                    type="number"
                    min="5"
                    max="1000000"
                    value={draft.quantity}
                    onChange={(e) =>
                      update({ quantity: Number(e.target.value) })
                    }
                  />
                </label>
                <p className="b-caption">{t("minimum")}</p>
                <div className="b-segments">
                  {[false, true].map((rec) => (
                    <button
                      key={String(rec)}
                      aria-pressed={draft.planCode.startsWith("sub_") === rec}
                      onClick={() =>
                        update({ planCode: rec ? "sub_month" : "one_30" })
                      }
                    >
                      {t(rec ? "recurring" : "once")}
                    </button>
                  ))}
                </div>
                <label>
                  {t("duration")}
                  <select
                    value={draft.planCode}
                    onChange={(e) => update({ planCode: e.target.value })}
                  >
                    {Object.keys(catalog?.plans || {})
                      .filter((code) =>
                        code.startsWith(
                          draft.planCode.startsWith("sub_") ? "sub_" : "one_",
                        ),
                      )
                      .map((code) => (
                        <option key={code} value={code}>
                          {planLabel(code)}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="b-check">
                  <input
                    type="checkbox"
                    checked={draft.later}
                    onChange={(e) => update({ later: e.target.checked })}
                  />
                  {t("later")}
                </label>
                {!draft.later && (
                  <label>
                    {t("emails")}
                    <textarea
                      value={draft.emails}
                      onChange={(e) => update({ emails: e.target.value })}
                      rows={5}
                      maxLength={100000}
                    />
                  </label>
                )}
              </div>
              <aside
                className="b-panel b-summary"
                aria-live="polite"
                aria-busy={quoteLoading}
              >
                <p className="b-eyebrow">02 — {t("summary")}</p>
                <h2>
                  {draft.quantity} {t("licences").toLowerCase()}
                </h2>
                <p>
                  {planLabel(draft.planCode)} ·{" "}
                  {t(draft.planCode.startsWith("sub_") ? "recurring" : "once")}
                </p>
                {quote ? (
                  <>
                    <dl>
                      <div>
                        <dt>{t("basePrice")}</dt>
                        <dd>{format(quote.baseUnitAmountMinor)}</dd>
                      </div>
                      <div>
                        <dt>{t("average")}</dt>
                        <dd>
                          {format(
                            Math.round(quote.amountMinor / quote.quantity),
                          )}
                        </dd>
                      </div>
                      <div className="b-saving">
                        <dt>{t("savings")}</dt>
                        <dd>−{format(quote.discountMinor)}</dd>
                      </div>
                    </dl>
                    <div className="b-total">
                      <span>{t("total")}</span>
                      <strong>{format(quote.amountMinor)}</strong>
                    </div>
                    <details>
                      <summary>{t("marginal")}</summary>
                      <ul>
                        {quote.breakdown.map((b) => (
                          <li key={b.from}>
                            {b.quantity} × {format(b.unitAmountMinor)} · −
                            {b.discountBp / 100}%
                          </li>
                        ))}
                      </ul>
                    </details>
                  </>
                ) : (
                  <p>{quoteLoading ? t("loading") : t("minimum")}</p>
                )}
                <p className="b-tax">{t("tax")}</p>
                {!checkoutEnabled && <p role="status">{t("unavailable")}</p>}
                {auth.user ? (
                  <>
                    <button
                      className="b-button b-wide"
                      disabled={
                        busy || !quote || !draft.name.trim() || !checkoutEnabled
                      }
                      onClick={() => action(checkout)}
                    >
                      {busy ? t("loading") : t("checkout")}
                      <ArrowRight size={18} />
                    </button>
                    <button
                      className="b-textbutton"
                      disabled={busy}
                      onClick={() =>
                        action(async () => {
                          const r = await api<{ alreadyVerified: boolean }>(
                            "/me/email-verification",
                            {},
                          );
                          setNotice(
                            t(
                              r.alreadyVerified
                                ? "emailVerified"
                                : "verification",
                            ),
                          );
                        })
                      }
                    >
                      {t("verify")}
                    </button>
                  </>
                ) : (
                  authLinks(path("/configure"))
                )}
                <p className="b-caption">
                  <ShieldCheck size={16} />
                  {t("individual")}
                </p>
              </aside>
            </section>
          </>
        )}
        {section === "result" && (
          <section className="b-result b-panel">
            <ShieldCheck size={48} />
            <p className="b-eyebrow">STRIPE · SANDBOX</p>
            <h1>
              {order?.status === "paid"
                ? t("paid")
                : cancelled
                  ? t("cancelled")
                  : order &&
                      ["failed", "expired", "refunded"].includes(order.status)
                    ? t("failed")
                    : t("pending")}
            </h1>
            <p>{t("resultBody")}</p>
            {!auth.user ? (
              authLinks(path("/result") + locationSearch())
            ) : (
              <>
                <p>
                  {order
                    ? `${order.quantity} ${t("licences")} · ${format(order.amountMinor)}`
                    : t("loading")}
                </p>
                {order?.status === "paid" ? (
                  <>
                    <Link
                      className="b-button"
                      href={path("/dashboard") + "?org=" + draft.orgId}
                    >
                      {t("openDashboard")}
                      <ArrowRight size={18} />
                    </Link>
                    {!draft.later && draft.emails && (
                      <button
                        className="b-button b-secondary"
                        disabled={busy}
                        onClick={() =>
                          action(async () => {
                            const r = await api<{
                              invalid: string[];
                              results: { status: string }[];
                            }>(endpoint(draft.orgId!) + "/invitations", {
                              emails: draft.emails,
                            });
                            if (
                              r.invalid.length ||
                              r.results.some(
                                (i) =>
                                  ![
                                    "pending",
                                    "already_invited",
                                    "already_member",
                                  ].includes(i.status),
                              )
                            )
                              throw new Error("invitations");
                            setNotice(t("successAction"));
                          })
                        }
                      >
                        {t("send")}
                      </button>
                    )}
                  </>
                ) : (
                  <Link
                    className="b-button b-secondary"
                    href={path("/configure")}
                  >
                    {t("back")}
                  </Link>
                )}
              </>
            )}
          </section>
        )}
        {["invite", "verify-email"].includes(section) && (
          <section className="b-result b-panel">
            <Mail size={44} />
            <h1>
              {accepted
                ? t(section === "invite" ? "accepted" : "emailVerified")
                : t(section === "invite" ? "invite" : "verify")}
            </h1>
            {accepted ? (
              <>
                <p>{t("individual")}</p>
                <Link className="b-button" href={withLang(lang, "/quiz-home")}>
                  {t("study")}
                  <BookOpen size={18} />
                </Link>
                <Link
                  className="b-textbutton"
                  href={path(
                    section === "invite" ? "/dashboard" : "/configure",
                  )}
                >
                  {t(section === "invite" ? "dashboard" : "back")}
                </Link>
              </>
            ) : (
              <>
                {invitation && (
                  <>
                    <h2>{invitation.organization.name}</h2>
                    <p>
                      {t(invitation.organization.type)} ·{" "}
                      {date(invitation.expiresAt)}
                    </p>
                  </>
                )}
                <p>{t("individual")}</p>
                {!token ? (
                  <p>{t("invalid")}</p>
                ) : auth.user ? (
                  <>
                    <p>{auth.user.email}</p>
                    <button
                      className="b-button"
                      disabled={busy || (section === "invite" && !invitation)}
                      onClick={() =>
                        action(async () => {
                          await api(
                            section === "invite"
                              ? "/invitations/accept"
                              : "/me/email-verification/confirm",
                            { token },
                          );
                          sessionStorage.removeItem("cq:business:" + section);
                          setAccepted(true);
                          await auth.refreshMe();
                        })
                      }
                    >
                      {t(section === "invite" ? "accept" : "confirm")}
                    </button>
                  </>
                ) : (
                  authLinks(path("/" + section))
                )}
              </>
            )}
          </section>
        )}
        {section === "dashboard" && (
          <>
            <header className="b-dashhead">
              <div>
                <p className="b-eyebrow">BUSINESS & EDUCATION</p>
                <h1>{dash?.organization.name || t("allOrganizations")}</h1>
              </div>
              <Link className="b-button b-secondary" href={path("/configure")}>
                {t("configure")}
                <ArrowRight size={17} />
              </Link>
            </header>
            {!auth.user ? (
              authLinks(path("/dashboard"))
            ) : (
              <>
                <label>
                  {t("allOrganizations")}
                  <select
                    value={orgId}
                    onChange={(e) => setOrgId(e.target.value)}
                  >
                    <option value="">—</option>
                    {organizations.map((o) => (
                      <option key={o.organizationId} value={o.organizationId}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
                {!organizations.length && <p>{t("noData")}</p>}
                {dash && (
                  <>
                    <p className="b-caption">
                      {dash.roles.join(" · ")} · {t(dash.organization.type)}
                    </p>
                    {dash.licences && (
                      <div className="b-stats">
                        {(
                          [
                            "purchased",
                            "assigned",
                            "available",
                            "reserved",
                          ] as const
                        ).map((key) => (
                          <article key={key}>
                            <span>{t(key)}</span>
                            <strong>{dash.licences![key]}</strong>
                          </article>
                        ))}
                      </div>
                    )}
                    <div className="b-dashboard-grid">
                      <section className="b-panel">
                        <h2>{t("plans")}</h2>
                        {dash.pools.length ? (
                          dash.pools.map((p, n) => (
                            <div className="b-row" key={n}>
                              <div>
                                <strong>{planLabel(p.planCode)}</strong>
                                <p>
                                  {p.quantity} {t("licences")} ·{" "}
                                  {date(p.endsAt)}
                                </p>
                              </div>
                              <span className="b-chip">
                                {statusLabel(p.status)}
                              </span>
                            </div>
                          ))
                        ) : (
                          <p>{t("noData")}</p>
                        )}
                        {dash.canBill && (
                          <>
                            <h3>{t("add")}</h3>
                            <label>
                              {t("duration")}
                              <select
                                value={selectedSubscription}
                                onChange={(e) => {
                                  setSelectedSubscription(e.target.value);
                                  setPreview(null);
                                }}
                              >
                                <option value="">{t("once")}</option>
                                {dash.subscriptions
                                  .filter((s) => s.status === "active")
                                  .map((s) => (
                                    <option
                                      key={s.subscriptionId}
                                      value={s.subscriptionId}
                                    >
                                      {planLabel(s.planCode)} · {s.quantity}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            <label>
                              {t("licences")}
                              <input
                                type="number"
                                min="1"
                                value={addQuantity}
                                onChange={(e) =>
                                  setAddQuantity(Number(e.target.value))
                                }
                              />
                            </label>
                            <button
                              className="b-button"
                              disabled={
                                busy ||
                                !Number.isSafeInteger(addQuantity) ||
                                addQuantity < 1
                              }
                              onClick={() =>
                                action(async () => {
                                  const subscription = dash.subscriptions.find(
                                    (s) =>
                                      s.subscriptionId ===
                                        selectedSubscription &&
                                      s.status === "active",
                                  );
                                  if (subscription) {
                                    setPreview(
                                      await api(
                                        endpoint(orgId) +
                                          "/subscriptions/" +
                                          subscription.subscriptionId +
                                          "/quantity/preview",
                                        {
                                          quantity: addQuantity,
                                          idempotencyKey: operationKey(
                                            orgId,
                                            subscription.subscriptionId +
                                              "-" +
                                              subscription.quantity,
                                            addQuantity,
                                          ),
                                        },
                                      ),
                                    );
                                  } else {
                                    const plan =
                                      dash.pools.find(
                                        (p) => p.status === "active",
                                      )?.planCode || "one_30";
                                    const r = await api<{
                                      orderId: string;
                                      url: string;
                                    }>(endpoint(orgId) + "/checkout", {
                                      quantity: addQuantity,
                                      planCode: plan,
                                      idempotencyKey: operationKey(
                                        orgId,
                                        plan,
                                        addQuantity,
                                      ),
                                    });
                                    persist({
                                      ...draft,
                                      orgId,
                                      orderId: r.orderId,
                                      ownerId: auth.user?.id,
                                      operationStorageKey:
                                        "cq:business:operation:" +
                                        orgId +
                                        ":" +
                                        plan +
                                        ":" +
                                        addQuantity,
                                    });
                                    location.assign(safeCheckoutUrl(r.url));
                                  }
                                })
                              }
                            >
                              {t("add")}
                            </button>
                            {preview && (
                              <div className="b-notice">
                                <h3>{t("prorata")}</h3>
                                <p>
                                  {typeof preview.amountMinor === "number" &&
                                  Number.isFinite(preview.amountMinor)
                                    ? format(preview.amountMinor)
                                    : t("unavailable")}
                                </p>
                                <button
                                  className="b-button"
                                  disabled={busy}
                                  onClick={() =>
                                    action(async () => {
                                      const r = await api<{ url?: string }>(
                                        endpoint(orgId) +
                                          "/operations/" +
                                          preview.operationId +
                                          "/confirm",
                                        {},
                                      );
                                      if (r.url)
                                        location.assign(safeCheckoutUrl(r.url));
                                      else {
                                        setNotice(t("pending"));
                                        await loadDashboard(orgId);
                                      }
                                      setPreview(null);
                                    })
                                  }
                                >
                                  {t("confirm")}
                                </button>
                              </div>
                            )}
                            {dash.subscriptions.map((s) => (
                              <div className="b-row" key={s.subscriptionId}>
                                <div>
                                  {planLabel(s.planCode)} · {s.quantity}
                                  <button
                                    className="b-textbutton"
                                    disabled={busy}
                                    onClick={() =>
                                      action(async () => {
                                        const r = await api<{
                                          status: string;
                                          url: string | null;
                                        }>(
                                          endpoint(orgId) +
                                            "/subscriptions/" +
                                            s.subscriptionId +
                                            "/payment-link",
                                          {},
                                        );
                                        if (r.url)
                                          location.assign(
                                            safePaymentRecoveryUrl(r.url),
                                          );
                                        else setNotice(statusLabel(r.status));
                                      })
                                    }
                                  >
                                    {t("completePayment")}
                                  </button>
                                  <p>
                                    {date(s.periodEnd)} ·{" "}
                                    {statusLabel(s.status)}
                                  </p>
                                </div>
                                {!s.cancelAtPeriodEnd && (
                                  <button
                                    className="b-textbutton"
                                    disabled={busy}
                                    onClick={() => {
                                      if (confirm(t("confirmDestructive")))
                                        action(async () => {
                                          await api(
                                            endpoint(orgId) +
                                              "/subscriptions/" +
                                              s.subscriptionId +
                                              "/cancel",
                                            { atPeriodEnd: true },
                                          );
                                          await loadDashboard(orgId);
                                        });
                                    }}
                                  >
                                    {t("cancelSub")}
                                  </button>
                                )}
                              </div>
                            ))}
                          </>
                        )}
                      </section>
                      <section className="b-panel">
                        <h2>{t("monitor")}</h2>
                        <p>{t("monitorNotice")}</p>
                        {!dash.organization.monitoringEnabled && (
                          <p className="b-chip">{t("monitorOff")}</p>
                        )}
                        {dash.roles.includes("OWNER") && (
                          <button
                            className="b-button b-secondary"
                            disabled={busy}
                            onClick={() =>
                              action(async () => {
                                await api(
                                  endpoint(orgId) + "/monitoring",
                                  {
                                    enabled:
                                      !dash.organization.monitoringEnabled,
                                  },
                                  "PATCH",
                                );
                                await loadDashboard(orgId);
                              })
                            }
                          >
                            {t(
                              dash.organization.monitoringEnabled
                                ? "disableMonitor"
                                : "enableMonitor",
                            )}
                          </button>
                        )}
                        {(dash.organization.monitoringEnabled ||
                          dash.sharing) && (
                          <button
                            className="b-textbutton"
                            disabled={busy}
                            onClick={() => {
                              if (dash.sharing || confirm(t("monitorNotice")))
                                action(async () => {
                                  await api(endpoint(orgId) + "/sharing", {
                                    enabled: !dash.sharing,
                                    noticeVersion: dash.noticeVersion,
                                  });
                                  await loadDashboard(orgId);
                                });
                            }}
                          >
                            {t(dash.sharing ? "stopShare" : "share")}
                          </button>
                        )}
                      </section>
                    </div>
                    {auth.user?.id && <BusinessStudyPanel key={orgId} orgId={orgId} userId={auth.user.id} lang={lang} />}
                    {dash.canManage && (
                      <>
                        <section className="b-panel">
                          <h2>{t("invitations")}</h2>
                          <label>
                            {t("emails")}
                            <textarea
                              rows={3}
                              value={inviteEmails}
                              onChange={(e) => setInviteEmails(e.target.value)}
                              maxLength={100000}
                            />
                          </label>
                          <button
                            className="b-button"
                            disabled={busy || !inviteEmails.trim()}
                            onClick={() =>
                              action(async () => {
                                const r = await api<{
                                  invalid: string[];
                                  duplicates: string[];
                                  results: { email: string; status: string }[];
                                }>(endpoint(orgId) + "/invitations", {
                                  emails: inviteEmails,
                                });
                                setNotice(
                                  r.invalid.length
                                    ? `${t("invalid")} ${r.invalid.join(", ")}`
                                    : t("successAction"),
                                );
                                setInviteEmails("");
                                await loadDashboard(orgId);
                              })
                            }
                          >
                            {t("send")}
                          </button>
                          <div className="b-tablewrap">
                            <table>
                              <thead>
                                <tr>
                                  <th>Email</th>
                                  <th>{t("role")}</th>
                                  <th>{t("recent")}</th>
                                  <th>{t("invitations")}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {invitations.map((i) => (
                                  <tr key={i.invitationId}>
                                    <td>
                                      {i.email}
                                      <small>{statusLabel(i.status)}</small>
                                    </td>
                                    <td>{i.roles.join(" · ")}</td>
                                    <td>{date(i.expiresAt)}</td>
                                    <td>
                                      {["pending", "expired"].includes(
                                        i.status,
                                      ) && (
                                        <>
                                          <button
                                            className="b-textbutton"
                                            disabled={busy}
                                            onClick={() =>
                                              action(async () => {
                                                await api(
                                                  endpoint(orgId) +
                                                    "/invitations/" +
                                                    i.invitationId +
                                                    "/resend",
                                                  {},
                                                );
                                                await loadDashboard(orgId);
                                              })
                                            }
                                          >
                                            {t("resend")}
                                          </button>
                                          <button
                                            className="b-textbutton"
                                            disabled={busy}
                                            onClick={() =>
                                              action(async () => {
                                                await api(
                                                  endpoint(orgId) +
                                                    "/invitations/" +
                                                    i.invitationId +
                                                    "/revoke",
                                                  {},
                                                );
                                                await loadDashboard(orgId);
                                              })
                                            }
                                          >
                                            {t("revoke")}
                                          </button>
                                        </>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {invitationCursor && (
                            <button
                              className="b-textbutton"
                              disabled={busy}
                              onClick={() =>
                                action(async () => {
                                  const r = await api<{
                                    invitations: Invitation[];
                                    nextCursor: number | null;
                                  }>(
                                    endpoint(orgId) +
                                      "/invitations?after=" +
                                      invitationCursor,
                                  );
                                  setInvitations((current) => [
                                    ...current,
                                    ...r.invitations,
                                  ]);
                                  setInvitationCursor(r.nextCursor);
                                })
                              }
                            >
                              {t("moreInvitations")}
                            </button>
                          )}
                        </section>
                        <section className="b-panel">
                          <h2>{t("members")}</h2>
                          {members.map((m) => (
                            <MemberRow
                              key={m.membershipId + ":" + m.roles.join(",")}
                              member={m}
                              licenceAction={() =>
                                action(async () => {
                                  const assignment = dash.assignments.find(
                                    (a) => a.membershipId === m.membershipId,
                                  );
                                  if (assignment)
                                    await api(
                                      endpoint(orgId) +
                                        "/assignments/" +
                                        assignment.assignmentId +
                                        "/release",
                                      {},
                                    );
                                  else
                                    await api(
                                      endpoint(orgId) + "/licences/assign",
                                      { membershipId: m.membershipId },
                                    );
                                  await loadDashboard(orgId);
                                })
                              }
                              licensed={dash.assignments.some(
                                (a) => a.membershipId === m.membershipId,
                              )}
                              owner={dash.roles.includes("OWNER")}
                              disabled={busy}
                              t={t}
                              save={(roles, billing) =>
                                action(async () => {
                                  await api(
                                    endpoint(orgId) +
                                      "/members/" +
                                      m.membershipId +
                                      "/roles",
                                    { roles, canManageBilling: billing },
                                    "PATCH",
                                  );
                                  await loadDashboard(orgId);
                                })
                              }
                              remove={() => {
                                if (confirm(t("confirmDestructive")))
                                  action(async () => {
                                    await api(
                                      endpoint(orgId) +
                                        "/members/" +
                                        m.membershipId,
                                      undefined,
                                      "DELETE",
                                    );
                                    await loadDashboard(orgId);
                                  });
                              }}
                            />
                          ))}
                        </section>
                      </>
                    )}
                    {dash.canBill && (
                      <section className="b-panel">
                        <h2>{t("orders")}</h2>
                        <div className="b-tablewrap">
                          <table>
                            <thead>
                              <tr>
                                <th>{t("duration")}</th>
                                <th>{t("licences")}</th>
                                <th>{t("total")}</th>
                                <th>{t("recent")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dash.orders.map((o) => (
                                <tr key={o.orderId}>
                                  <td>
                                    {planLabel(o.planCode)}
                                    <small>{statusLabel(o.status)}</small>
                                  </td>
                                  <td>{o.quantity}</td>
                                  <td>{format(o.amountMinor)}</td>
                                  <td>{date(o.createdAt)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p className="b-caption">{t("tax")}</p>
                        {dash.payments.map((p, n) => (
                          <p key={n}>
                            {date(p.updatedAt)} · {format(p.paidMinor)} · −
                            {format(p.refundedMinor)}
                          </p>
                        ))}
                      </section>
                    )}
                    {dash.canMonitor && (
                      <section className="b-panel">
                        <h2>{t("monitor")}</h2>
                        <p>{t("progress")}</p>
                        {!learning?.students.length ? (
                          <p>{t("consentEmpty")}</p>
                        ) : (
                          <div className="b-tablewrap">
                            <table>
                              <thead>
                                <tr>
                                  {[
                                    "student",
                                    "certification",
                                    "quizzes",
                                    "exams",
                                    "success",
                                    "recent",
                                  ].map((k) => (
                                    <th key={k}>{t(k)}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {learning.students.map((s, n) => (
                                  <tr key={n}>
                                    <td>{s.name}</td>
                                    <td>
                                      {(lang === "fr"
                                        ? s.nameFr
                                        : lang === "es"
                                          ? s.nameEs
                                          : lang === "en"
                                            ? s.nameEn
                                            : s.certification) ||
                                        s.certification ||
                                        "—"}
                                    </td>
                                    <td>{s.attempts - s.exams}</td>
                                    <td>
                                      {s.exams}
                                      <small>
                                        {s.examSuccessRate === null
                                          ? "—"
                                          : s.examSuccessRate + "%"}
                                      </small>
                                    </td>
                                    <td>
                                      {s.successRate === null
                                        ? "—"
                                        : s.successRate + "%"}
                                    </td>
                                    <td>{date(s.lastActivity)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </section>
                    )}
                    <div className="b-actions">
                      <button
                        className="b-button b-secondary"
                        disabled={busy}
                        onClick={() => action(() => loadDashboard(orgId))}
                      >
                        {t("refresh")}
                      </button>
                      <Link
                        className="b-button"
                        href={withLang(lang, "/quiz-home")}
                      >
                        {t("study")}
                        <BookOpen size={18} />
                      </Link>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
function operationKey(org: string, plan: string, quantity: number) {
  const key = "cq:business:operation:" + org + ":" + plan + ":" + quantity;
  const value = sessionStorage.getItem(key) || crypto.randomUUID();
  sessionStorage.setItem(key, value);
  return value;
}
function locationSearch() {
  return typeof window === "undefined" ? "" : window.location.search;
}
function MemberRow({
  member,
  owner,
  disabled,
  t,
  save,
  remove,
  licenceAction,
  licensed,
}: {
  licenceAction: () => void;
  licensed: boolean;
  member: Member;
  owner: boolean;
  disabled: boolean;
  t: (k: string) => string;
  save: (roles: string[], billing: boolean) => void;
  remove: () => void;
}) {
  const [roles, setRoles] = useState(member.roles),
    [billing, setBilling] = useState(member.canManageBilling);
  const protectedMember =
    !owner && member.roles.some((r) => ["OWNER", "ADMIN"].includes(r));
  return (
    <div className="b-member">
      <div>
        <strong>{member.username}</strong>
        <p>{member.email}</p>
      </div>
      <fieldset disabled={disabled || protectedMember}>
        <legend>{t("role")}</legend>
        {(owner
          ? ["OWNER", "ADMIN", "SUPERVISOR", "MEMBER"]
          : ["SUPERVISOR", "MEMBER"]
        ).map((role) => (
          <label className="b-check" key={role}>
            <input
              type="checkbox"
              checked={roles.includes(role)}
              onChange={(e) =>
                setRoles(
                  e.target.checked
                    ? [...roles, role]
                    : roles.filter((r) => r !== role),
                )
              }
            />
            {role}
          </label>
        ))}
        {owner && (
          <label className="b-check">
            <input
              type="checkbox"
              checked={billing}
              onChange={(e) => setBilling(e.target.checked)}
            />
            {t("billing")}
          </label>
        )}
      </fieldset>
      <div>
        <button
          className="b-textbutton"
          disabled={disabled}
          onClick={licenceAction}
        >
          {t(licensed ? "release" : "assign")}
        </button>
        <button
          className="b-textbutton"
          disabled={disabled || protectedMember || !roles.length}
          onClick={() => save(roles, billing)}
        >
          {t("save")}
        </button>
        <button
          className="b-textbutton"
          disabled={disabled || protectedMember}
          onClick={remove}
        >
          {t("remove")}
        </button>
      </div>
    </div>
  );
}
