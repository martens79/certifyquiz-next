import WithdrawalPage from "@/components/withdrawal/WithdrawalPage";
import { withdrawalMetadata } from "@/lib/withdrawal-metadata";

export const metadata = withdrawalMetadata("fr");

export default function Page() {
  return <WithdrawalPage lang="fr" />;
}
