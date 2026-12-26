// src/app/[lang]/forgot-password/page.tsx
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { langFromPathname, getLabel, withLang, type Locale } from '@/lib/i18n';
import { backendUrl } from '@/lib/auth';

const isEmail = (v: string) =>
  typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function ForgotPasswordPage() {
  const pathname = usePathname() ?? '/';
  const lang = useMemo<Locale>(() => langFromPathname(pathname), [pathname]);

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [googleOnly, setGoogleOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSent(false);
    setGoogleOnly(false);

    const normalized = email.trim().toLowerCase();
    if (!isEmail(normalized)) {
      setErr(
        String(
          getLabel(
            { it: "Inserisci un'email valida", en: 'Please enter a valid email', fr: 'Saisissez une adresse e-mail valide', es: 'Introduce un correo electrónico válido' },
            lang
          )
        )
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(backendUrl('/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized, lang }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        // ignore JSON parse errors
      }

      if (!res.ok && res.status === 429) {
        setErr(
          String(
            getLabel(
              {
                it: 'Hai richiesto troppi reset in poco tempo. Riprova più tardi.',
                en: 'Too many reset requests. Please try again later.',
                fr: 'Trop de demandes de réinitialisation. Réessayez plus tard.',
                es: 'Demasiadas solicitudes de restablecimiento. Inténtalo más tarde.',
              },
              lang
            )
          )
        );
        setSent(false);
        return;
      }

      if (data?.code === 'GOOGLE_ONLY') {
        setGoogleOnly(true);
        setSent(false);
        return;
      }

      setSent(true);
    } catch {
      setErr(
        String(
          getLabel(
            { it: 'Errore invio email. Riprova.', en: 'Failed to send email. Please try again.', fr: 'L’e-mail n’a pas pu être envoyé. Réessayez.', es: 'No se pudo enviar el correo. Inténtalo de nuevo.' },
            lang
          )
        )
      );
    } finally {
      setLoading(false);
    }
  }

  const emailValid = isEmail(email);

  return (
    <div className="min-h-screen grid place-items-center p-4 bg-gradient-to-b from-blue-800 to-blue-600">
      <form
        onSubmit={onSubmit}
        className="bg-white p-6 rounded-xl shadow w-full max-w-md space-y-4"
      >
        <h1 className="text-xl font-semibold text-blue-700">
          {String(getLabel({ it: 'Password dimenticata', en: 'Forgot password', fr: 'Mot de passe oublié', es: 'Contraseña olvidada' }, lang))}
        </h1>

        {googleOnly ? (
          <>
            <p className="text-sm text-slate-700">
              {String(
                getLabel(
                  {
                    it: 'Questo account utilizza l’accesso con Google. Accedi con Google.',
                    en: 'This account uses Google sign-in. Please continue with Google.',
                    fr: 'Ce compte utilise la connexion Google. Connectez-vous avec Google.',
                    es: 'Esta cuenta usa el inicio de sesión con Google. Continúa con Google.',
                  },
                  lang
                )
              )}
            </p>

            <Link
              href={withLang(lang, '/login')}
              className="inline-block mt-3 px-4 py-2 border rounded text-slate-700 hover:bg-slate-50"
            >
              {String(getLabel({ it: 'Vai al login', en: 'Go to login', fr: 'Aller à la connexion', es: 'Ir a iniciar sesión' }, lang))}
            </Link>
          </>
        ) : sent ? (
          <>
            <p className="text-sm text-slate-700">
              {String(
                getLabel(
                  {
                    it: 'Se l’email esiste, riceverai un messaggio con le istruzioni entro pochi minuti.',
                    en: "If the email exists, you'll receive reset instructions shortly.",
                    fr: 'Si l’adresse existe, vous recevrez les instructions d’ici quelques minutes.',
                    es: 'Si el correo existe, recibirás las instrucciones en unos minutos.',
                  },
                  lang
                )
              )}
            </p>
            <Link
              href={withLang(lang, '/login')}
              className="inline-block mt-3 px-4 py-2 border rounded text-slate-700 hover:bg-slate-50"
            >
              {String(getLabel({ it: 'Torna al login', en: 'Back to login', fr: 'Retour à la connexion', es: 'Volver a iniciar sesión' }, lang))}
            </Link>
          </>
        ) : (
          <>
            {err && <p className="text-sm text-red-600">{err}</p>}

            <label className="block text-sm font-medium mb-1">
              {String(getLabel({ it: 'Email', en: 'Email', fr: 'E-mail', es: 'Correo electrónico' }, lang))}
            </label>
            <input
              type="email"
              className="w-full border rounded px-3 py-2 bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (err) setErr(null);
              }}
              required
              autoFocus
              disabled={loading}
            />
            <p className="text-xs text-slate-500">
              {String(
                getLabel(
                  {
                    it: 'Ti invieremo un link per reimpostare la password.',
                    en: "We'll send you a link to reset your password.",
                    fr: 'Nous vous enverrons un lien pour réinitialiser votre mot de passe.',
                    es: 'Te enviaremos un enlace para restablecer tu contraseña.',
                  },
                  lang
                )
              )}
            </p>

            <button
              className="w-full px-4 py-2 bg-blue-600 text-white rounded font-semibold disabled:opacity-60"
              disabled={loading || !emailValid}
            >
              {loading
                ? String(getLabel({ it: 'Invio…', en: 'Sending…', fr: 'Envoi…', es: 'Enviando…' }, lang))
                : String(getLabel({ it: 'Invia link di reset', en: 'Send reset link', fr: 'Envoyer le lien', es: 'Enviar enlace' }, lang))}
            </button>

            <div className="text-center">
              <Link
                href={withLang(lang, '/login')}
                className="inline-block mt-3 text-sm text-slate-600 hover:underline"
              >
                {String(getLabel({ it: 'Ricordi la password? Accedi', en: 'Remember it? Log in', fr: 'Vous vous en souvenez ? Connectez-vous', es: '¿La recuerdas? Inicia sesión' }, lang))}
              </Link>
            </div>
          </>
        )}
      </form>
    </div>
  );
}