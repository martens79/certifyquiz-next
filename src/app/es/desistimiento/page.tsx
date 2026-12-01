import WithdrawalPage from "@/components/withdrawal/WithdrawalPage";
import { withdrawalMetadata } from "@/lib/withdrawal-metadata";

export const metadata = withdrawalMetadata("es");

export default function Page() {
  return <WithdrawalPage lang="es" />;
}
