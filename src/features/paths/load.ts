// src/features/paths/load.ts
// One request per certification and one per job track, all on the server.
// Nothing is requested per node element and nothing is requested by the browser.
// Fetchers are injected so tests can count the calls.

import type { Locale } from "@/lib/paths";
import type { JobTrackInput, PathDefinition, PathLiveInput, ResourcesInput } from "./types";

export type PathFetchers = {
  resources: (certSlug: string, lang: Locale) => Promise<ResourcesInput | null>;
  /** Resolves null only for a real 404; throws on any other failure. */
  jobTrack: (
    lang: Locale,
    slug: string
  ) => Promise<{ track: { title: string; description: string }; labCount: number } | null>;
};

export async function loadPathData(
  definition: PathDefinition,
  lang: Locale,
  fetchers: PathFetchers
): Promise<PathLiveInput> {
  const certSlugs = Array.from(
    new Set(definition.nodes.flatMap((n) => (n.kind === "certification" ? [n.certSlug] : [])))
  );
  const trackSlugs = Array.from(
    new Set(definition.nodes.flatMap((n) => (n.kind === "job-track" ? [n.trackSlug] : [])))
  );

  const [resources, jobTracks] = await Promise.all([
    Promise.all(certSlugs.map((slug) => fetchers.resources(slug, lang).catch(() => null))),
    Promise.all(
      trackSlugs.map(async (slug): Promise<JobTrackInput> => {
        try {
          const data = await fetchers.jobTrack(lang, slug);
          if (!data) return { state: "missing" };
          return {
            state: "ok",
            title: data.track.title,
            description: data.track.description,
            labCount: data.labCount,
          };
        } catch {
          return { state: "unknown" };
        }
      })
    ),
  ]);

  return {
    resources: Object.fromEntries(certSlugs.map((slug, i) => [slug, resources[i]])),
    jobTracks: Object.fromEntries(trackSlugs.map((slug, i) => [slug, jobTracks[i]])),
  };
}
