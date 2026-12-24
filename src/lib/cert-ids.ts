// Lightweight DB identifier registry. Do not import certification editorial content here.
// This table is the same source of truth used by certifications/data/index.ts.
// Keep deliberately unmapped certifications on their existing API fallback.
export const IDS_BY_SLUG: Record<string, number> = {
  "comptia-itf-plus": 1,
  "comptia-a-plus": 2,
  "eipass": 3,
  "ecdl": 4,  // opzionale: compat vecchio slug
  "icdl": 4,  // ✅ nuovo slug canonical
  "pekit": 5,
  "security-plus": 6,
  "pentest-plus": 77,
  "cissp": 7,
  "isc2-cc": 8,
  "ceh": 9,
  "ccna": 10,
  "comptia-network-plus": 11,
"network-plus": 11, // alias legacy opzionale
  "ccst": 12,
  "comptia-cloud-plus": 13,
  "ibm-cloud-v5": 14,
  "aws-solutions-architect": 15,
  "microsoft-azure-fundamentals": 16,
  "oracle-database-sql": 17,
  "csharp": 18,
  "microsoft-csharp": 18, // alias
  "python-developer": 19,
  "java-se": 20,
  "javascript-developer": 21,
  "vmware-vcp": 22,
  "microsoft-virtualization": 23,
  "microsoft-ai-fundamentals": 24, // slug legacy
  "microsoft-ai": 24,
  "azure-ai-102-ai-engineer-associate": 55,
  "google-tensorflow": 25,
  "mongodb-developer": 26,
  "mysql": 27,
  "jncie": 28,
  "f5": 29,
  "microsoft-sql-server": 30,
  "google-cloud": 31,
"google-cloud-digital-leader": 35,
  "aws-cloud-practitioner": 32,
  "cisco-ccst-networking": 33,
  "cisco-ccst-cybersecurity": 34,
  "cisco-ccst-security": 34, // alias legacy
  "aws-ai-practitioner": 36,
  "ai-foundations": 37,
  "itil-4-foundation": 38,
  "nvidia-generative-ai-llm": 39,
  "ccnp-enterprise": 40,
  "kcna-kubernetes-cloud-native": 41,
  "pmp": 42,
  "psm-i": 53,
  "networking-foundations": 43,
  "cloud-foundations": 44,
  "cybersecurity-foundations": 45,
  "database-foundations": 46,
  "programming-foundations": 47,
  "virtualization-foundations": 48,
  "project-management-foundations": 49,
  "data-analytics-foundations": 50,
  "pl-300-power-bi-data-analyst": 51,
  "dp-900-azure-data-fundamentals": 52,
  "aws-developer-associate": 71,
  "az-802": 72,
  "lfs101": 73,
  "apple-device-support": 74,
  "plc-fundamentals": 75, // real production id (imported 2026-10-03, topics hidden); still planned + noindex
};

// These five keys exist in the DB-ID overlay for compatibility, but are not
// canonical registry slugs. Keep the quiz map's historical fallback semantics.
const OVERLAY_ONLY_ALIASES = new Set([
  "ecdl", "network-plus", "microsoft-csharp",
  "microsoft-ai-fundamentals", "cisco-ccst-security",
]);
const canonicalEntries = Object.entries(IDS_BY_SLUG).filter(([slug]) => !OVERLAY_ONLY_ALIASES.has(slug));

export const CERT_SLUG_BY_ID: Record<number, string> = Object.fromEntries(
  canonicalEntries.map(([slug, id]) => [id, slug])
) as Record<number, string>;

export const CERT_ID_BY_SLUG: Record<string, number> = Object.fromEntries(canonicalEntries);
// Historical public quiz alias, as in lib/certs.ts.
if (CERT_ID_BY_SLUG["security-plus"] != null) {
  CERT_ID_BY_SLUG["comptia-security-plus"] = CERT_ID_BY_SLUG["security-plus"];
}
if (CERT_ID_BY_SLUG["cisco-ccst-security"] != null) {
  CERT_ID_BY_SLUG["cisco-ccst-cybersecurity"] = CERT_ID_BY_SLUG["cisco-ccst-security"];
}

/**
 * Alias con una rotta quiz canonica nota che restano volutamente fuori da
 * CERT_ID_BY_SLUG per preservare il fallback storico delle altre certificazioni
 * overlay-only. La risoluzione è confinata alle pagine quiz runtime: le mappe
 * canoniche (CERT_ID_BY_SLUG / CERT_SLUG_BY_ID) non cambiano.
 */
const QUIZ_SLUG_ALIASES: Record<string, string> = {
  "network-plus": "comptia-network-plus",
};

/** Slug canonico per una rotta quiz; lascia invariati gli slug non alias. */
export function resolveQuizCertSlug(slug: string): string {
  const key = (slug || "").trim().toLowerCase();
  return QUIZ_SLUG_ALIASES[key] ?? key;
}

/** ID certificazione per una rotta quiz, risolvendo gli alias quiz espliciti. */
export function getQuizCertId(slug: string): number | undefined {
  return CERT_ID_BY_SLUG[resolveQuizCertSlug(slug)];
}

export const getCertSlugById = (id: number): string | null => CERT_SLUG_BY_ID[id] ?? null;
