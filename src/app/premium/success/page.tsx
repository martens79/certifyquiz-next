"use client";

import Link from "next/link";
import { usePremiumSync } from "@/hooks/usePremiumSync";

export default function PremiumSuccessPage() {
  const sync = usePremiumSync();

  return (
    <div className="max-w-2xl mx-auto py-20 px-6 text-center">
      <h1 className="text-3xl font-bold mb-6">Checkout completed</h1>
      <p className="mb-4 text-lg">
        Checkout completed. Your profile shows your verified subscription status, any free trial and the next charge date.
      </p>
      <p className="mb-6 text-gray-600">
        Premium access is confirmed by Stripe and updated in your profile.
      </p>

      <p className="mb-10 text-sm text-gray-500">
        {sync === "idle" && "Syncing your Premium status..."}
        {sync === "ok" && "Premium status synced ✅"}
        {sync === "fail" && "Activation is still in progress. Reload this page in a moment."}
      </p>

      <div className="flex flex-col gap-4">
        <Link href="/quiz-home" className="bg-black text-white px-6 py-3 rounded-lg">
          Go to quizzes
        </Link>
        <Link href="/" className="border px-6 py-3 rounded-lg">
          Back to home
        </Link>
      </div>
    </div>
  );
}
