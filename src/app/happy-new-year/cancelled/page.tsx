import NewYearCancelled from "@/components/promo/NewYearCancelled";

export const metadata = { robots: { index: false, follow: false } };
// Nessun gate sul kill switch: chi ha gia' pagato deve vedere sempre il proprio stato.
export default function Page() {
  return <NewYearCancelled lang="en" />;
}
