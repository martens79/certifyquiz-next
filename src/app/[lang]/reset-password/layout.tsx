import type { Metadata } from "next";

// Pagina personale, raggiunta dal link ricevuto via email: non va indicizzata
// e il suo indirizzo non deve viaggiare come referrer.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
