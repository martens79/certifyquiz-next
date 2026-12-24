// src/app/[lang]/register/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";
import RegisterPageClient from "./register-client";

const REGISTER_TITLE: Record<Locale, string> = {
  it: "Crea un account gratuito | CertifyQuiz",
  en: "Create a free account | CertifyQuiz",
  fr: "Créer un compte gratuit | CertifyQuiz",
  es: "Crear una cuenta gratis | CertifyQuiz",
};

// Come il login: pagina di servizio, con un titolo ma fuori dall'indice.
export async function generateMetadata(props: { params: Promise<{ lang: Locale }> }): Promise<Metadata> {
  const { lang } = await props.params;
  return { title: REGISTER_TITLE[lang] ?? REGISTER_TITLE.en, robots: { index: false, follow: true } };
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-800 to-blue-600 text-white text-lg">
          ⏳ ...
        </div>
      }
    >
      <RegisterPageClient />
    </Suspense>
  );
}
