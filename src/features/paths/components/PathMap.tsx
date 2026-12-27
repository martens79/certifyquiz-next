"use client";

// src/features/paths/components/PathMap.tsx
// Generic path map: level bands, branch connectors, selectable nodes.
// The server renders every node and its details; this component only decides
// which details are visible. Without JavaScript a node link reveals its details
// through :target.

import Link from "next/link";
import { Fragment, useEffect, useState, type MouseEvent } from "react";
import { MousePointerClick } from "lucide-react";
import type { LevelModel, MapModel, NodeModel, PathEdge, ResourceKey } from "../types";
import NodeDetail from "./NodeDetail";
import { Emblem, RESOURCE_ICON, ResourceStrip, TONE_COLOR } from "./visuals";

/** Horizontal centre of a column inside a 300-unit wide connector. */
const columnX = (column: number) => (column - 1) * 100 + 50;

const STROKE: Record<PathEdge["kind"], { width: number; dash?: string }> = {
  suggested: { width: 4 },
  tool: { width: 3, dash: "2 6" },
  exit: { width: 2.5, dash: "8 6" },
};

/** Curves from the previous level down into this one. */
function Branches({ edges, nodes }: { edges: PathEdge[]; nodes: Map<string, NodeModel> }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 64"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full overflow-visible"
    >
      {edges.map((edge) => {
        const a = nodes.get(edge.from)!;
        const b = nodes.get(edge.to)!;
        const [upper, lower] = a.level < b.level ? [a, b] : [b, a];
        const x1 = columnX(upper.column);
        const x2 = columnX(lower.column);
        const stroke = STROKE[edge.kind];
        return (
          <path
            key={`${edge.from}-${edge.to}`}
            data-edge={`${edge.from}-${edge.to}`}
            d={`M ${x1} 0 C ${x1} 38, ${x2} 26, ${x2} 64`}
            fill="none"
            stroke={TONE_COLOR[edge.tone]}
            strokeWidth={stroke.width}
            strokeDasharray={stroke.dash}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

export default function PathMap({ model }: { model: MapModel }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const nodes = new Map(model.nodes.map((n) => [n.id, n]));
  const levelLabel = (level: number) => model.levels.find((l) => l.level === level)?.label ?? "";
  const resourceLabel = (n: number) => model.copy.resourceCountTemplate.replace("{n}", String(n));

  useEffect(() => {
    setReady(true);
    const id = window.location.hash.replace(/^#node-/, "");
    if (window.location.hash.startsWith("#node-") && model.nodes.some((n) => n.id === id)) setSelected(id);
  }, [model.nodes]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSelected(null);
      document.getElementById(`trigger-${selected}`)?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  /** Small screens: keep the node and the details it opened in view. */
  useEffect(() => {
    if (!ready || !selected || typeof window.matchMedia !== "function") return;
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The tapped node goes to the top (below the header): its row stays visible
    // and the details open right under it, above the bottom navigation.
    document
      .getElementById(`trigger-${selected}`)
      ?.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  }, [ready, selected]);

  const toggle = (event: MouseEvent, id: string) => {
    event.preventDefault();
    setHighlight([]);
    setSelected((current) => (current === id ? null : id));
  };

  const close = () => {
    const id = selected;
    setSelected(null);
    if (id && typeof document !== "undefined") document.getElementById(`trigger-${id}`)?.focus();
  };

  const openLevel = (anchor: string) => {
    const target = document.getElementById(anchor);
    if (target) (target as HTMLDetailsElement).open = true;
  };

  const selectedNode = selected ? nodes.get(selected) : undefined;

  return (
    <div className="mt-5" data-path-map>
      <div className="flex flex-wrap items-center gap-2">
        <p className="!m-0 w-full !text-sm !font-bold !leading-6 !text-slate-900 sm:mr-1 sm:w-auto">
          {model.copy.startQuestion}
        </p>
        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
        {model.entryPoints.map((entry) => {
          const on = entry.nodeIds.every((id) => highlight.includes(id));
          return (
            <a
              key={entry.id}
              href={`#trigger-${entry.nodeIds[0]}`}
              data-entry={entry.id}
              aria-current={on ? "true" : undefined}
              onClick={(event) => {
                event.preventDefault();
                setSelected(null);
                setHighlight(entry.nodeIds);
                document.getElementById(`trigger-${entry.nodeIds[0]}`)?.scrollIntoView({ block: "center" });
              }}
              className={`flex min-h-11 items-center justify-center rounded-2xl border px-2 py-1 text-center text-xs font-bold leading-4 no-underline hover:no-underline sm:rounded-full sm:px-4 sm:text-sm ${
                on
                  ? "border-slate-950 bg-slate-950 !text-white"
                  : "border-slate-300 bg-white !text-slate-800 hover:border-slate-500"
              }`}
            >
              {entry.label}
            </a>
          );
        })}
        </div>
        <p className="!m-0 w-full !text-xs !leading-5 !text-slate-500 lg:ml-auto lg:w-auto">{model.copy.orderNote}</p>
      </div>

      <div className="mt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5">
        <div
          role="group"
          aria-label={model.copy.mapLabel}
          className="rounded-3xl bg-slate-950 px-2 py-3 sm:px-4"
          style={{
            backgroundImage: "radial-gradient(rgba(148,163,184,0.16) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          {model.levels.map((band: LevelModel, index) => {
            const inBand = model.nodes.filter((n) => n.level === band.level);
            const branches = model.edges.filter((e) => {
              const levels = [nodes.get(e.from)!.level, nodes.get(e.to)!.level].sort();
              return levels[0] === band.level - 1 && levels[1] === band.level;
            });
            const tools = model.edges.filter(
              (e) => nodes.get(e.from)!.level === band.level && nodes.get(e.to)!.level === band.level
            );
            const pair = model.alternatives.find(([a]) => nodes.get(a)?.level === band.level);
            const color = TONE_COLOR[band.tone];

            return (
              <div key={band.level} role="group" aria-labelledby={`band-${band.level}`} data-level={band.level}>
                <div className={`relative ${index === 0 ? "h-9" : "h-14"}`}>
                  {index > 0 ? <Branches edges={branches} nodes={nodes} /> : null}
                  <p
                    id={`band-${band.level}`}
                    className="absolute left-0 top-1/2 z-10 !m-0 flex -translate-y-1/2 items-center gap-1.5 rounded-full border bg-slate-950 py-0.5 pl-0.5 pr-2.5 !text-[11px] !font-extrabold uppercase !leading-5 tracking-normal !text-white sm:!text-[11px]"
                    style={{ borderColor: color }}
                  >
                    <span className="rounded-full px-1.5 text-slate-950" style={{ background: color }}>
                      L{band.level}
                    </span>
                    {band.label}
                  </p>
                </div>

                <div
                  className="relative grid grid-cols-3 items-start rounded-2xl py-2"
                  style={{ background: `linear-gradient(180deg, ${color}1f, ${color}08)` }}
                >
                  {tools.map((edge) => {
                    const columns = [nodes.get(edge.from)!.column, nodes.get(edge.to)!.column].sort();
                    return (
                      <span
                        key={`${edge.from}-${edge.to}`}
                        aria-hidden="true"
                        data-edge={`${edge.from}-${edge.to}`}
                        className="absolute top-[42px] border-t-[3px] border-dotted"
                        style={{
                          borderColor: TONE_COLOR[edge.tone],
                          left: `calc(${((columns[0] - 0.5) * 100) / 3}% + 38px)`,
                          right: `calc(${100 - ((columns[1] - 0.5) * 100) / 3}% + 38px)`,
                        }}
                      />
                    );
                  })}

                  {pair ? (
                    <span className="col-start-2 row-start-1 mt-6 justify-self-center rounded-full border border-dashed border-slate-500 bg-slate-950 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-200">
                      {model.copy.or}
                    </span>
                  ) : null}

                  {inBand.map((node) => {
                    const active = selected === node.id;
                    const lit = highlight.includes(node.id);
                    const content = (
                      <>
                        <span className={`relative rounded-full ${lit ? "ring-4 ring-white/80 motion-safe:animate-pulse" : ""}`}>
                          <Emblem node={node} active={active || lit} />
                        </span>
                        <span
                          className={`rounded-md px-1.5 text-[12px] font-bold leading-4 sm:text-sm sm:leading-5 ${
                            active ? "bg-white text-slate-950" : "text-slate-100"
                          }`}
                        >
                          {node.name}
                        </span>
                        {node.availability ? (
                          node.availability.state === "unknown" || node.availability.state === "no-language" ? (
                            <span className="text-[11px] leading-4 text-slate-400">{node.statusLabel}</span>
                          ) : (
                            <ResourceStrip
                              present={node.availability.present}
                              label={resourceLabel(node.availability.present.length)}
                            />
                          )
                        ) : null}
                        {node.badge ? (
                          <span className="rounded-full bg-amber-400/15 px-2 text-[11px] font-bold leading-5 text-amber-200">
                            {node.badge}
                          </span>
                        ) : null}
                      </>
                    );
                    const className =
                      "relative z-10 row-start-1 flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 text-center !text-slate-100 no-underline hover:no-underline focus-visible:outline-2 focus-visible:outline-white";
                    const style = { gridColumnStart: node.column };

                    return node.kind === "exit" ? (
                      <Link key={node.id} href={node.href!} prefetch={false} id={`trigger-${node.id}`} data-node={node.id} className={className} style={style}>
                        {content}
                      </Link>
                    ) : (
                      <a
                        key={node.id}
                        id={`trigger-${node.id}`}
                        data-node={node.id}
                        href={`#node-${node.id}`}
                        aria-expanded={ready ? active : undefined}
                        aria-controls={`node-${node.id}`}
                        onClick={(event) => toggle(event, node.id)}
                        className={`${className} scroll-mb-24 scroll-mt-20 lg:scroll-mt-32`}
                        style={style}
                      >
                        {content}
                      </a>
                    );
                  })}
                </div>

                {inBand
                  .filter((n) => n.kind !== "exit")
                  .map((node) => (
                    <div
                      key={node.id}
                      id={`node-${node.id}`}
                      data-detail={node.id}
                      className={`scroll-mt-32 pt-2 ${
                        !ready ? "hidden target:block" : selected === node.id ? "block lg:hidden" : "hidden"
                      }`}
                    >
                      <NodeDetail node={node} levelLabel={levelLabel(node.level)} copy={model.copy} onClose={close} onLevel={openLevel} />
                    </div>
                  ))}
              </div>
            );
          })}

          <div className="mt-4 border-t border-white/10 px-1 pt-3">
            <p className="sr-only">{model.copy.legendTitle}</p>
            <ul className="!m-0 flex !list-none flex-wrap gap-x-4 gap-y-2 !p-0">
              {(Object.keys(RESOURCE_ICON) as ResourceKey[]).map((key) => {
                const Icon = RESOURCE_ICON[key];
                return (
                  <li key={key} className="!m-0 flex items-center gap-1.5 text-xs text-slate-300">
                    <Icon size={14} aria-hidden="true" />
                    {model.copy.resourceNames[key]}
                  </li>
                );
              })}
            </ul>
            <ul className="!m-0 !mt-3 flex !list-none flex-wrap gap-x-4 gap-y-2 !p-0">
              {(
                [
                  ["suggested", model.copy.legendSuggested, "border-t-[3px] border-solid border-sky-400"],
                  ["tool", model.copy.legendTool, "border-t-[3px] border-dotted border-amber-400"],
                  ["exit", model.copy.legendExit, "border-t-2 border-dashed border-slate-400"],
                ] as const
              ).map(([key, label, line]) => (
                <Fragment key={key}>
                  <li className="!m-0 flex items-center gap-1.5 text-xs text-slate-300">
                    <span aria-hidden="true" className={`w-7 ${line}`} />
                    {label}
                  </li>
                </Fragment>
              ))}
            </ul>
          </div>
        </div>

        <aside aria-live="polite" data-panel className="hidden lg:sticky lg:top-32 lg:block lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto">
          {selectedNode ? (
            <NodeDetail node={selectedNode} levelLabel={levelLabel(selectedNode.level)} copy={model.copy} onClose={close} onLevel={openLevel} />
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
              <MousePointerClick size={28} aria-hidden="true" className="mx-auto text-slate-400" />
              <p className="!m-0 !mt-3 !text-sm !leading-6 !text-slate-600">{model.copy.selectHint}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
