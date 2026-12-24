// src/app/page.tsx
import { getActiveContentBadges } from "@/lib/content-update-badges";
import { getContentUpdates } from "@/lib/server/content-updates";
import type { Metadata } from "next";
import HomeWithAuth from "@/components/home/HomeWithAuth";
import { isIndustrialAutomationPublic } from "@/lib/industrial-automation";
import { getHomeFinderCerts, getHomeStats } from "@/lib/server/home-data";

const SITE =
  (process.env.NEXT_PUBLIC_SITE_URL || "https://www.certifyquiz.com").replace(
    /\/+$/,
    ""
  );

const HOME_TITLE = "CertifyQuiz — IT Certification Practice Tests & Quizzes";
const HOME_DESCRIPTION =
  "Open doors you can't knock on yet. Free practice tests, exam simulations and labs for AWS, CCNA, Security+, Azure, CompTIA and 50+ IT certifications.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: `${SITE}/`,
    languages: {
      en: `${SITE}/`,
      it: `${SITE}/it`,
      es: `${SITE}/es`,
      fr: `${SITE}/fr`,
      "x-default": `${SITE}/`,
    },
  },
  openGraph: {
    url: `${SITE}/`,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    siteName: "CertifyQuiz",
    locale: "en_US",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default async function HomeRootEN() {
  // Metriche e lista certificazioni lette lato server (cache dati: 1h / 5 min).
  // In caso di errore restano null: la home usa i fallback (metriche client, soli chip).
  const [stats, finderCerts] = await Promise.all([getHomeStats(), getHomeFinderCerts("en")]);
  return (
    <HomeWithAuth
      lang="en"
      showIndustrialAutomation={isIndustrialAutomationPublic("en")}
      initialStats={stats}
      finderCerts={finderCerts}
      updates={getActiveContentBadges("en", new Date(), await getContentUpdates())}
    />
  );
}

