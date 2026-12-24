import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ERROR_COPY, errorLocale } from "@/lib/error-copy";
import { certificationsPath, quizHomePath } from "@/lib/paths";

// Stessa fonte della lingua del layout: il cookie impostato dal middleware in base all'URL.
async function currentLang() {
  return errorLocale((await cookies()).get("cq_lang")?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${ERROR_COPY[await currentLang()].notFoundTitle} | CertifyQuiz` };
}

export default async function NotFound() {
  const lang = await currentLang();
  const t = ERROR_COPY[lang];
  const links = [
    { href: certificationsPath(lang), label: t.certifications },
    { href: quizHomePath(lang), label: t.quizzes },
    { href: lang === "en" ? "/" : `/${lang}`, label: t.home },
  ];
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col justify-center px-4 py-16">
      <h1 className="text-3xl font-bold text-slate-900">{t.notFoundTitle}</h1>
      <p className="mt-3 text-base text-slate-700">{t.notFoundBody}</p>
      <ul className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {links.map((link, i) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={`inline-flex min-h-12 w-full items-center justify-center rounded-xl px-5 py-2 text-sm font-semibold sm:w-auto ${
                i === 0 ? "bg-blue-700 text-white! hover:bg-blue-800" : "border border-slate-300 bg-white text-slate-900 hover:border-slate-500"
              }`}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
