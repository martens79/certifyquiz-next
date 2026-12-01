import WithdrawalPage from "@/components/withdrawal/WithdrawalPage";
import { withdrawalMetadata } from "@/lib/withdrawal-metadata";

export const metadata = withdrawalMetadata("en");

export default function Page() {
  return <WithdrawalPage lang="en" />;
}
