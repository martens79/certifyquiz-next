// src/features/paths/definitions/networking.ts
// Networking path: data only. Certification availability is NOT declared here.

import type { PathDefinition } from "../types";

export const NETWORKING_JOB_TRACK = "junior-network-technician";

export const NETWORKING_PATH: PathDefinition = {
  id: "networking",
  levels: [
    { level: 0, tone: "foundation" },
    { level: 1, tone: "vendor" },
    { level: 2, tone: "core" },
    { level: 3, tone: "advanced" },
  ],
  nodes: [
    { id: "nf", kind: "certification", certSlug: "networking-foundations", name: "Networking Foundations", code: "NF", icon: "cable", tone: "foundation", level: 0, column: 2 },
    { id: "ccst", kind: "certification", certSlug: "cisco-ccst-networking", name: "CCST Networking", code: "CCST", icon: "router", tone: "vendor", level: 1, column: 1 },
    { id: "nplus", kind: "certification", certSlug: "comptia-network-plus", name: "Network+", code: "N+", icon: "share", tone: "neutral", level: 1, column: 3 },
    { id: "job", kind: "job-track", trackSlug: NETWORKING_JOB_TRACK, fallbackName: "Junior Network Technician", code: "JOB", icon: "briefcase", tone: "tool", level: 2, column: 1 },
    { id: "ccna", kind: "certification", certSlug: "ccna", name: "CCNA", code: "CCNA", icon: "network", tone: "core", level: 2, column: 2 },
    { id: "study", kind: "study-path", certSlug: "ccna", code: "TEST", icon: "compass", tone: "tool", level: 2, column: 3 },
    {
      id: "cyber", kind: "exit", name: "Cybersecurity", code: "SEC", icon: "shield", tone: "exit", level: 3, column: 1,
      hrefByLang: { it: "/it/roadmap-cybersecurity", en: "/roadmap-cybersecurity", fr: "/fr/roadmap-cybersecurity", es: "/es/roadmap-cybersecurity" },
    },
    { id: "ccnp", kind: "certification", certSlug: "ccnp-enterprise", name: "CCNP Enterprise", code: "CCNP", icon: "layers", tone: "advanced", level: 3, column: 2 },
    {
      id: "cloud", kind: "exit", name: "Cloud", code: "CLD", icon: "cloud", tone: "exit", level: 3, column: 3,
      hrefByLang: { it: "/it/roadmap-cloud", en: "/roadmap-cloud", fr: "/fr/roadmap-cloud", es: "/es/roadmap-cloud" },
    },
  ],
  edges: [
    { from: "nf", to: "ccst", kind: "suggested", tone: "vendor" },
    { from: "nf", to: "nplus", kind: "suggested", tone: "neutral" },
    { from: "ccst", to: "ccna", kind: "suggested", tone: "vendor" },
    { from: "nplus", to: "ccna", kind: "suggested", tone: "neutral" },
    { from: "ccst", to: "job", kind: "tool", tone: "tool" },
    { from: "job", to: "ccna", kind: "tool", tone: "tool" },
    { from: "ccna", to: "study", kind: "tool", tone: "tool" },
    { from: "ccna", to: "ccnp", kind: "suggested", tone: "advanced" },
    { from: "ccna", to: "cyber", kind: "exit", tone: "exit" },
    { from: "ccna", to: "cloud", kind: "exit", tone: "exit" },
  ],
  alternatives: [["ccst", "nplus"]],
  entryPoints: [
    { id: "zero", nodeIds: ["nf"] },
    { id: "basics", nodeIds: ["ccst", "nplus"] },
    { id: "ccna", nodeIds: ["study", "ccna"] },
  ],
};

export const NETWORKING_ENTRY_LABELS = {
  it: { zero: "Parto da zero", basics: "Conosco le basi", ccna: "Punto al CCNA" },
  en: { zero: "Starting from zero", basics: "I know the basics", ccna: "Aiming for CCNA" },
  fr: { zero: "Je pars de zéro", basics: "Je connais les bases", ccna: "Je vise le CCNA" },
  es: { zero: "Empiezo de cero", basics: "Conozco las bases", ccna: "Voy a por el CCNA" },
} as const;

/** Short level names shown on the map bands. */
export const NETWORKING_LEVEL_LABELS = {
  it: ["Basi", "Ingresso", "Operatività", "Specializzazione"],
  en: ["Basics", "Entry", "Operations", "Specialisation"],
  fr: ["Bases", "Entrée", "Opérationnel", "Spécialisation"],
  es: ["Bases", "Entrada", "Operativo", "Especialización"],
} as const;
