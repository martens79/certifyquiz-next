import AdminClient from "../AdminClient";

// Collegamento diretto usato dagli avvisi email: apre il pannello sulla sezione Recessi.
export default function Page() {
  return <AdminClient initialSection="withdrawals" />;
}
