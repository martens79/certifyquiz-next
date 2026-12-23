// src/features/paths/NetworkingPathPage.tsx
// Server entry of /roadmap-networking and /{it,fr,es}/roadmap-networking.

import type { Locale } from "@/lib/paths";
import { NETWORKING_PATH } from "./definitions/networking";
import { loadPathData } from "./load";
import { buildNetworkingModel } from "./networking-model";
import NetworkingPathView from "./NetworkingPathView";
import { serverFetchers } from "./server";

export default async function NetworkingPathPage({ lang }: { lang: Locale }) {
  const live = await loadPathData(NETWORKING_PATH, lang, serverFetchers);
  return <NetworkingPathView lang={lang} model={buildNetworkingModel(lang, live)} />;
}
