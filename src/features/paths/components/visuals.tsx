// src/features/paths/components/visuals.tsx
// Original emblems and resource icons. No vendor logos: those are third-party
// trademarks with their own usage terms.

import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Cable,
  Cloud,
  Compass,
  FileText,
  Layers,
  ListChecks,
  Network,
  Router,
  Share2,
  Shield,
  Terminal,
  Timer,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import type { IconKey, NodeModel, ResourceKey, Tone } from "../types";

export const TONE_COLOR: Record<Tone, string> = {
  foundation: "#34d399",
  vendor: "#38bdf8",
  neutral: "#c084fc",
  core: "#818cf8",
  advanced: "#f472b6",
  tool: "#fbbf24",
  exit: "#94a3b8",
};

const NODE_ICON: Record<IconKey, LucideIcon> = {
  cable: Cable,
  router: Router,
  share: Share2,
  network: Network,
  layers: Layers,
  compass: Compass,
  briefcase: Briefcase,
  shield: Shield,
  cloud: Cloud,
};

export const RESOURCE_ICON: Record<ResourceKey, LucideIcon> = {
  quiz: ListChecks,
  mock: Timer,
  reviews: BookOpen,
  guide: FileText,
  maps: Waypoints,
  labs: Terminal,
};

const HEXAGON = "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)";

/**
 * Certifications are hexagons, study tools are dashed circles, exits are small
 * circles: the shape alone tells the kind of node.
 */
export function Emblem({
  node,
  active,
}: {
  node: Pick<NodeModel, "kind" | "tone" | "icon" | "code" | "availability">;
  active?: boolean;
}) {
  const Icon = NODE_ICON[node.icon];
  const muted =
    node.availability?.state === "no-language" || node.availability?.state === "unknown";
  const color = muted ? "#64748b" : TONE_COLOR[node.tone];
  const glow = active ? `drop-shadow(0 0 10px ${color})` : `drop-shadow(0 0 4px ${color}55)`;

  if (node.kind === "exit") {
    return (
      <span aria-hidden="true" className="flex h-[72px] items-center justify-center">
        <span
          className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed bg-slate-900"
          style={{ borderColor: color, color }}
        >
          <Icon size={22} />
          <ArrowUpRight size={14} className="absolute -right-1 -top-1" />
        </span>
      </span>
    );
  }

  if (node.kind !== "certification") {
    return (
      <span aria-hidden="true" className="flex h-[72px] items-center justify-center">
        <span
          className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed bg-slate-900"
          style={{ borderColor: color, color, filter: glow }}
        >
          <Icon size={22} />
          <span className="mt-0.5 text-[10px] font-extrabold tracking-wide text-white">{node.code}</span>
        </span>
      </span>
    );
  }

  return (
    <span aria-hidden="true" className="relative block h-[72px] w-[66px]" style={{ filter: glow }}>
      <span className="absolute inset-0" style={{ clipPath: HEXAGON, background: color }} />
      <span
        className="absolute inset-[3px] flex flex-col items-center justify-center"
        style={{ clipPath: HEXAGON, background: active ? "#1e293b" : "#0f172a", color }}
      >
        <Icon size={22} />
        <span className="mt-1 text-[10px] font-extrabold tracking-wide text-white">{node.code}</span>
      </span>
    </span>
  );
}

/** Six slots, always in the same order: lit = available. */
export function ResourceStrip({
  present,
  label,
}: {
  present: ResourceKey[];
  label: string;
}) {
  return (
    // Very narrow phones: two rows of three, so the strip never exceeds its column.
    <span className="inline-grid grid-cols-3 items-center gap-px rounded-xl border border-white/10 bg-slate-900/90 p-0.5 min-[360px]:inline-flex min-[360px]:rounded-full">
      <span className="sr-only">{label}</span>
      {(Object.keys(RESOURCE_ICON) as ResourceKey[]).map((key) => {
        const Icon = RESOURCE_ICON[key];
        const on = present.includes(key);
        return (
          <span
            key={key}
            aria-hidden="true"
            data-resource={key}
            data-present={on}
            className={`flex h-4 w-4 items-center justify-center rounded-full ${
              on ? "bg-slate-100 text-slate-900" : "text-slate-600"
            }`}
          >
            <Icon size={10} strokeWidth={2.5} />
          </span>
        );
      })}
    </span>
  );
}
