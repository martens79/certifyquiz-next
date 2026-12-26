import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const AUTH_PAGES = [
  "src/app/[lang]/login/login-client.tsx",
  "src/app/[lang]/register/register-client.tsx",
  "src/app/[lang]/forgot-password/page.tsx",
  "src/app/[lang]/reset-password/page.tsx",
];

// getLabel ripiega sull'ITALIANO: un'etichetta senza fr/es mostra testo italiano a chi legge in francese o spagnolo.
test("accesso, registrazione e recupero password: ogni etichetta esiste in quattro lingue", () => {
  for (const file of AUTH_PAGES) {
    const labels = [...read(file).matchAll(/getLabel\(\s*\{([\s\S]*?)\}\s*,/g)].map((m) => m[1]);
    assert.ok(labels.length > 0, file);
    for (const label of labels) {
      for (const lang of ["it", "en", "fr", "es"]) assert.match(label, new RegExp(`\\b${lang}\\s*:`), `${file}: manca ${lang} in {${label.trim()}}`);
    }
  }
});

test("Google e' offerto sia in accesso sia in registrazione, con lo stesso pulsante e lo stesso ritorno", () => {
  for (const file of AUTH_PAGES.slice(0, 2)) assert.match(read(file), /<GoogleSignInButton lang=\{lang\} redirect=\{redirectParam\}/, file);
  const button = read("src/components/auth/GoogleSignInButton.tsx");
  for (const text of ["Continua con Google", "Continue with Google", "Continuer avec Google", "Continuar con Google"]) assert.ok(button.includes(text), text);
});

test("la barra mobile montata nel layout e' tradotta", () => {
  assert.match(read("src/components/layout/LayoutShellClient.tsx"), /import BottomNavbar from "@\/components\/BottomNavbar"/);
  const nav = read("src/components/BottomNavbar.tsx");
  for (const text of ["Certificazioni", "Certificaciones", "Profilo", "Profil", "Perfil", "Accueil", "Inicio"]) assert.ok(nav.includes(`"${text}"`), text);
  assert.doesNotMatch(nav, /label: "/);
});
