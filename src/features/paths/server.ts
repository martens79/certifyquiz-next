// src/features/paths/server.ts
// Existing server-side readers only: no new API.
// getCertificationResources is cached for an hour and carries the internal
// rate-limit header; the job track endpoint is not covered by that bypass, so a
// failure there only turns its node into "unknown".

import "server-only";

import { getCertificationResources } from "@/lib/data";
import { getJobTrack } from "@/lib/server/jobTracks";
import type { PathFetchers } from "./load";

const JOB_TRACK_TIMEOUT_MS = 3000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

export const serverFetchers: PathFetchers = {
  resources: (certSlug, lang) => getCertificationResources(certSlug, lang),
  jobTrack: (lang, slug) => withTimeout(getJobTrack(lang, slug), JOB_TRACK_TIMEOUT_MS),
};
