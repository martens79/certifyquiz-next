// src/features/paths/components/NodeDetail.tsx
// Details of one node: used inline under its level (small screens) and in the
// side panel (large screens).

import Link from "next/link";
import { ArrowRight, ChevronRight, X } from "lucide-react";
import type { MapCopy, NodeModel } from "../types";
import { Emblem, RESOURCE_ICON } from "./visuals";

export default function NodeDetail({
  node,
  levelLabel,
  copy,
  onClose,
  onLevel,
}: {
  node: NodeModel;
  levelLabel: string;
  copy: MapCopy;
  onClose: () => void;
  onLevel: (anchor: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-900 shadow-xl">
      <div className="flex items-start gap-3">
        <span className="shrink-0 rounded-xl bg-slate-950 p-1.5">
          <span className="block origin-center">
            <Emblem node={node} />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="!m-0 !text-[11px] !font-bold uppercase !leading-4 tracking-wide !text-slate-500">
            L{node.level} · {levelLabel}
          </p>
          <p className="!m-0 !mt-0.5 !text-lg !font-extrabold !leading-6 !text-slate-950">{node.name}</p>
          {node.statusLabel ? (
            <p className="!m-0 !mt-1.5 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 !text-xs !font-bold !leading-5 !text-slate-700">
              {node.statusLabel}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {node.relation ? (
        <p className="!m-0 !mt-3 !text-xs !font-bold !leading-5 !text-indigo-700">{node.relation}</p>
      ) : null}
      {node.description ? (
        <p className="!m-0 !mt-2 !text-sm !leading-6 !text-slate-600">{node.description}</p>
      ) : null}

      {node.resources.length > 0 ? (
        <>
          <p className="!m-0 !mt-4 !text-[11px] !font-bold uppercase !leading-4 tracking-wide !text-slate-500">
            {copy.resourcesTitle}
          </p>
          <ul className="!m-0 mt-1 !list-none !p-0">
            {node.resources.map((resource) => {
              const Icon = RESOURCE_ICON[resource.key];
              const body = (
                <>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      resource.present ? "bg-slate-900 text-white" : "border border-dashed border-slate-300 text-slate-400"
                    }`}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-bold leading-5 ${resource.present ? "text-slate-900" : "text-slate-500"}`}>
                      {resource.label}
                    </span>
                    <span className="block text-xs leading-4 text-slate-500">
                      {resource.present
                        ? [resource.meta, resource.access].filter(Boolean).join(" · ")
                        : copy.unavailable}
                    </span>
                  </span>
                  {resource.href ? <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-slate-400" /> : null}
                </>
              );
              return (
                <li key={resource.key} data-resource-row={resource.key} className="!m-0 border-b border-slate-100 last:border-0">
                  {resource.href ? (
                    <Link
                      href={resource.href}
                      prefetch={false}
                      className="flex min-h-11 items-center gap-3 rounded-lg py-1.5 !text-slate-900 no-underline hover:bg-slate-50 hover:no-underline"
                    >
                      {body}
                    </Link>
                  ) : (
                    <span className="flex min-h-11 items-center gap-3 py-1.5">{body}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {node.links.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2">
          {node.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              prefetch={false}
              className={
                link.primary
                  ? "flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-center text-sm font-bold !text-white no-underline hover:bg-blue-700 hover:no-underline"
                  : "flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 text-center text-sm font-bold !text-slate-800 no-underline hover:bg-slate-50 hover:no-underline"
              }
            >
              {link.label}
              {link.primary ? <ArrowRight size={16} aria-hidden="true" /> : null}
            </Link>
          ))}
        </div>
      ) : null}

      {node.levelAnchor ? (
        <a
          href={`#${node.levelAnchor}`}
          onClick={() => onLevel(node.levelAnchor as string)}
          className="mt-2 flex min-h-11 items-center justify-center text-sm font-bold !text-blue-700 underline-offset-2 hover:underline"
        >
          {copy.moreAboutLevel}
        </a>
      ) : null}
    </div>
  );
}
