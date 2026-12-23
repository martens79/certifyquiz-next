// src/features/paths/types.ts
// Types of the learning-path map engine. A path is data (a PathDefinition);
// the engine turns it, plus live API data, into a serializable view model.
// No runtime imports on purpose: tests load these modules directly with node.

import type { Locale } from "@/lib/paths";

export type Tone = "foundation" | "vendor" | "neutral" | "core" | "advanced" | "tool" | "exit";

export type IconKey =
  | "cable"
  | "router"
  | "share"
  | "network"
  | "layers"
  | "compass"
  | "briefcase"
  | "shield"
  | "cloud";

export const RESOURCE_KEYS = ["quiz", "mock", "reviews", "guide", "maps", "labs"] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

export type Column = 1 | 2 | 3;

type BaseNode = {
  id: string;
  level: number;
  column: Column;
  tone: Tone;
  icon: IconKey;
  /** Short mark inside the emblem (brand-neutral, never a vendor logo). */
  code: string;
};

export type PathNodeDefinition =
  | (BaseNode & { kind: "certification"; certSlug: string; name: string })
  | (BaseNode & { kind: "study-path"; certSlug: "ccna" })
  | (BaseNode & { kind: "job-track"; trackSlug: string; fallbackName: string })
  | (BaseNode & { kind: "exit"; name: string; hrefByLang: Record<Locale, string> });

/**
 * suggested  recommended order, never a prerequisite
 * tool       a study tool attached to a certification
 * exit       optional direction towards another path
 */
export type EdgeKind = "suggested" | "tool" | "exit";

export type PathEdge = { from: string; to: string; kind: EdgeKind; tone: Tone };

export type PathDefinition = {
  id: string;
  levels: { level: number; tone: Tone }[];
  nodes: PathNodeDefinition[];
  edges: PathEdge[];
  /** Pairs shown as equivalent alternatives ("or") on the same level. */
  alternatives: [string, string][];
  entryPoints: { id: string; nodeIds: string[] }[];
};

/* ----------------------------- live data ----------------------------- */

/** Subset of GET /certifications/:slug/resources the map needs. */
export type ResourcesInput = {
  quiz: { questionCount: number };
  reviews: { count: number };
  labs?: { count: number };
  guide: { available: boolean; slug: string | null };
  maps: { available: boolean; mapCount: number | null };
};

export type JobTrackInput =
  | { state: "ok"; title: string; description: string; labCount: number }
  | { state: "missing" }
  | { state: "unknown" };

export type PathLiveInput = {
  /** null = the request failed: counts are unknown, not zero. */
  resources: Record<string, ResourcesInput | null>;
  jobTracks: Record<string, JobTrackInput>;
};

/* ----------------------------- view model ----------------------------- */

export type AvailabilityState =
  | "complete"
  | "available"
  | "quiz-only"
  | "no-language"
  | "unknown";

export type Availability = {
  state: AvailabilityState;
  present: ResourceKey[];
};

export type ResourceModel = {
  key: ResourceKey;
  present: boolean;
  label: string;
  /** Count or format shown next to the label. */
  meta: string | null;
  access: string | null;
  href: string | null;
};

export type NodeLink = { label: string; href: string; primary: boolean };

export type NodeModel = {
  id: string;
  kind: PathNodeDefinition["kind"];
  level: number;
  column: Column;
  tone: Tone;
  icon: IconKey;
  code: string;
  name: string;
  /** One line under the emblem for tools (e.g. "28 lab"). */
  badge: string | null;
  availability: Availability | null;
  statusLabel: string | null;
  description: string | null;
  relation: string | null;
  resources: ResourceModel[];
  links: NodeLink[];
  /** Exit nodes navigate straight away. */
  href: string | null;
  levelAnchor: string | null;
};

export type LevelModel = { level: number; tone: Tone; label: string };

export type MapCopy = {
  mapLabel: string;
  startQuestion: string;
  selectHint: string;
  close: string;
  or: string;
  resourcesTitle: string;
  unavailable: string;
  moreAboutLevel: string;
  resourceCountTemplate: string;
  legendTitle: string;
  legendSuggested: string;
  legendTool: string;
  legendExit: string;
  orderNote: string;
  resourceNames: Record<ResourceKey, string>;
};

export type MapModel = {
  levels: LevelModel[];
  nodes: NodeModel[];
  edges: PathEdge[];
  alternatives: [string, string][];
  entryPoints: { id: string; label: string; nodeIds: string[] }[];
  copy: MapCopy;
};
