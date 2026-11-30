// src/app/reset-password/page.tsx
// EN = root: il middleware porta /en/reset-password qui, conservando la query.
import { Suspense } from "react";
import ResetPasswordPage from "@/app/[lang]/reset-password/page";

export default function ResetPasswordEN() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordPage />
    </Suspense>
  );
}
