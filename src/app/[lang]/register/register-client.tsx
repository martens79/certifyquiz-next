// src/app/[lang]/register/register-client.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { Locale } from '@/lib/i18n';
import { langFromPathname, getLabel, withLang } from '@/lib/i18n';
import { acceptLoginToken, backendUrl } from '@/lib/auth';
import { authGeneration, assertAuthGeneration } from '@/lib/auth-session';
import { trackEvent, trackEventOnce, trackFunnelEventOnce } from '@/lib/analytics';
import { readConversionContext, withConversionContext } from '@/lib/conversion-context';
import GoogleSignInButton from '@/components/auth/GoogleSignInButton';
import { CHECKOUT_SOURCE, checkoutAuthBanner } from '@/lib/checkout-intent';

type FormDataState = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  website: string;
};

type RegisterSuccess = {
  success?: boolean;
  token?: string;
  user?: {
    id: number;
    email: string;
    username?: string;
  };
};

type RegisterError = {
  error?: string;
  message?: string;
};

function getErrorMessage(err: unknown, fallback = 'Error'): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err && typeof (err as any).message === 'string') {
    return (err as { message: string }).message;
  }
  return fallback;
}

async function safeJson<T = unknown>(res: Response): Promise<T | null> {
  try {
    // Prova a leggere JSON solo se il server lo dichiara
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.toLowerCase().includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default function RegisterPageClient() {
  const pathname = usePathname() ?? '/it';
  const lang = useMemo<Locale>(() => langFromPathname(pathname), [pathname]);
  const router = useRouter();
  const sp = useSearchParams();
  const conversion = useMemo(() => readConversionContext(sp), [sp]);

  // ?redirect=/it/pricing (solo path interni, stesso pattern della pagina di login)
  const redirectParam = useMemo(() => {
    return conversion.redirect ?? null;
  }, [conversion.redirect]);

  const [formData, setFormData] = useState<FormDataState>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    website: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileKey, setTurnstileKey] = useState(0);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

  useEffect(() => {
    trackEventOnce(`registration_started:${pathname}:${redirectParam ?? ""}`, "registration_started", {
      language: lang,
      user_state: "anonymous",
      source_page: redirectParam ? "conversion_redirect" : "registration",
      conversion_source: conversion.source,
      certification_slug: conversion.certificationSlug,
      topic_slug: conversion.topicSlug,
      assessment_score: conversion.score,
    });
  }, [pathname, redirectParam, lang, conversion]);

  function resetTurnstile() {
    setTurnstileToken('');
    setTurnstileKey((current) => current + 1);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError('');
    setMessage('');
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!formData.username.trim()) {
      setError(String(getLabel({ it: 'Inserisci un username', en: 'Enter a username', fr: 'Saisissez un nom d’utilisateur', es: 'Introduce un nombre de usuario' }, lang)));
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError(String(getLabel({ it: 'Le password non corrispondono', en: 'Passwords do not match', fr: 'Les mots de passe ne correspondent pas', es: 'Las contraseñas no coinciden' }, lang)));
      return;
    }
    if (formData.password.length < 8 || !/[A-Za-z]/.test(formData.password) || !/\d/.test(formData.password)) {
      setError(
        String(
          getLabel(
            {
              it: 'La password deve contenere almeno 8 caratteri, una lettera e un numero.',
              en: 'The password must contain at least 8 characters, one letter, and one number.',
              fr: 'Le mot de passe doit contenir au moins 8 caractères, une lettre et un chiffre.',
              es: 'La contraseña debe tener al menos 8 caracteres, una letra y un número.',
            },
            lang
          )
        )
      );
      return;
    }

    // Honeypot anti-bot: gli utenti reali non vedono né compilano questo campo.
    if (formData.website.trim()) {
      setError(
        String(
          getLabel(
            {
              it: 'Verifica anti-bot non riuscita.',
              en: 'Anti-bot verification failed.',
              fr: 'La vérification anti-robot a échoué.',
              es: 'La verificación antibots ha fallado.',
            },
            lang
          )
        )
      );
      resetTurnstile();
      return;
    }

    if (!turnstileSiteKey) {
      setError(
        String(
          getLabel(
            {
              it: 'Protezione anti-bot non configurata. Riprova più tardi.',
              en: 'Anti-bot protection is not configured. Please try again later.',
              fr: 'La protection anti-robot n’est pas configurée. Réessayez plus tard.',
              es: 'La protección antibots no está configurada. Inténtalo más tarde.',
            },
            lang
          )
        )
      );
      return;
    }

    if (!turnstileToken) {
      setError(
        String(
          getLabel(
            { it: 'Completa la verifica anti-bot.', en: 'Complete the anti-bot verification.', fr: 'Effectuez la vérification anti-robot.', es: 'Completa la verificación antibots.' },
            lang
          )
        )
      );
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');
    const generation = authGeneration();

    try {
      const res = await fetch(backendUrl('/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          website: formData.website,
          turnstileToken,
        }),
      });

      const data = await safeJson<RegisterSuccess & RegisterError>(res);
      assertAuthGeneration(generation, true);

      if (!res.ok) {
        const status = res.status;
        const backendErr = (data?.error || data?.message) ?? undefined;

        let friendly =
          backendErr ||
          String(getLabel({ it: 'Errore nella registrazione', en: 'Registration error', fr: 'Erreur lors de l’inscription', es: 'Error en el registro' }, lang));

        if (status === 409) {
          friendly =
            backendErr ||
            String(
              getLabel(
                { it: 'Email o username già registrati.', en: 'Email or username already registered.', fr: 'Adresse e-mail ou nom d’utilisateur déjà utilisé.', es: 'El correo o el nombre de usuario ya están registrados.' },
                lang
              )
            );
        } else if (status === 400) {
          friendly =
            backendErr ||
            String(getLabel({ it: 'Dati mancanti o non validi.', en: 'Missing or invalid data.', fr: 'Données manquantes ou non valides.', es: 'Faltan datos o no son válidos.' }, lang));
        }

        throw new Error(friendly);
      }

      // Se il backend restituisce user+token → login diretto
      if (data?.token && data?.user) {
        trackEvent("registration_completed", {
          language: lang,
          user_state: "free",
          source_page: redirectParam ? "conversion_redirect" : "registration",
          conversion_source: conversion.source,
          certification_slug: conversion.certificationSlug,
          topic_slug: conversion.topicSlug,
          assessment_score: conversion.score,
        });
        acceptLoginToken(data.token, true, generation);
        trackFunnelEventOnce('registration_completed', {
          event: 'registration_completed', cert_slug: conversion.certificationSlug,
          topic_slug: conversion.topicSlug, lang,
        });
        router.replace(redirectParam || `/${lang}/profile`);
        return;
      }

      if (data?.success !== true) {
        throw new Error(
          String(getLabel({ it: 'Errore nella registrazione', en: 'Registration error', fr: 'Erreur lors de l’inscription', es: 'Error en el registro' }, lang))
        );
      }

      // Altrimenti messaggio di conferma e redirect al login (porta con sé il redirect)
      setMessage(
        String(
          getLabel(
            {
              it: 'Registrazione completata! Ora puoi accedere.',
              en: 'Registration successful! You can now log in.',
              fr: 'Inscription réussie ! Vous pouvez maintenant vous connecter.',
              es: '¡Registro completado! Ya puedes iniciar sesión.',
            },
            lang
          )
        )
      );
      trackEvent("registration_completed", {
        language: lang,
        user_state: "free",
        source_page: redirectParam ? "conversion_redirect" : "registration",
        conversion_source: conversion.source,
        certification_slug: conversion.certificationSlug,
        topic_slug: conversion.topicSlug,
        assessment_score: conversion.score,
      });
        trackFunnelEventOnce('registration_completed', {
          event: 'registration_completed', cert_slug: conversion.certificationSlug,
          topic_slug: conversion.topicSlug, lang,
        });
      const loginHref = withConversionContext(withLang(lang, '/login'), conversion);
      setTimeout(() => router.replace(loginHref), 1200);
    } catch (err: unknown) {
      resetTurnstile();
      setError(
        getErrorMessage(
          err,
          String(getLabel({ it: 'Errore', en: 'Error', fr: 'Erreur', es: 'Error' }, lang))
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-800 to-blue-600 px-4">
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-blue-600 flex items-center gap-2 mb-6">
          🔐 {String(getLabel({ it: 'Registrati', en: 'Register', fr: 'S’inscrire', es: 'Registrarse' }, lang))}
        </h1>

        {conversion.source === CHECKOUT_SOURCE && (
          <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900" data-testid="checkout-auth-banner">
            {checkoutAuthBanner(lang)}
          </p>
        )}

        <GoogleSignInButton lang={lang} redirect={redirectParam} />

        <div className="relative my-4" aria-hidden="true">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-2 text-gray-600">
              {String(getLabel({ it: 'oppure', en: 'or', fr: 'ou', es: 'o' }, lang))}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Honeypot anti-bot: non rimuovere. */}
          <div
            aria-hidden="true"
            className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden"
          >
            <label htmlFor="website">Website</label>
            <input
              id="website"
              type="text"
              name="website"
              value={formData.website}
              onChange={handleChange}
              autoComplete="off"
              tabIndex={-1}
            />
          </div>

          <div>
            <label htmlFor="username" className="block font-medium text-gray-700 mb-1">
              📛 {String(getLabel({ it: 'Nome utente', en: 'Username', fr: 'Nom d’utilisateur', es: 'Nombre de usuario' }, lang))}
            </label>
            <input
              id="username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              autoComplete="username"
              className="w-full px-4 py-2 border border-gray-300 rounded-md bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="email" className="block font-medium text-gray-700 mb-1">📧 Email</label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              autoComplete="email"
              className="w-full px-4 py-2 border border-gray-300 rounded-md bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="password" className="block font-medium text-gray-700 mb-1">
              🔒 {String(getLabel({ it: 'Password', en: 'Password', fr: 'Mot de passe', es: 'Contraseña' }, lang))}
            </label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              autoComplete="new-password"
              className="w-full px-4 py-2 border border-gray-300 rounded-md bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block font-medium text-gray-700 mb-1">
              🔁 {String(getLabel({ it: 'Conferma Password', en: 'Confirm Password', fr: 'Confirmer le mot de passe', es: 'Confirmar contraseña' }, lang))}
            </label>
            <input
              id="confirmPassword"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
              className="w-full px-4 py-2 border border-gray-300 rounded-md bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex min-h-[65px] items-center justify-center">
            {turnstileSiteKey ? (
              <Turnstile
                key={turnstileKey}
                siteKey={turnstileSiteKey}
                options={{ theme: 'light', size: 'flexible' }}
                onSuccess={(token) => {
                  setTurnstileToken(token);
                  setError('');
                }}
                onExpire={resetTurnstile}
                onError={resetTurnstile}
              />
            ) : (
              <p className="text-red-500 text-sm text-center">
                {String(
                  getLabel(
                    {
                      it: 'Turnstile non configurato: manca NEXT_PUBLIC_TURNSTILE_SITE_KEY.',
                      en: 'Turnstile is not configured: NEXT_PUBLIC_TURNSTILE_SITE_KEY is missing.',
                      fr: 'Turnstile n’est pas configuré : NEXT_PUBLIC_TURNSTILE_SITE_KEY est manquante.',
                      es: 'Turnstile no está configurado: falta NEXT_PUBLIC_TURNSTILE_SITE_KEY.',
                    },
                    lang
                  )
                )}
              </p>
            )}
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}
          {message && <p className="text-green-600 text-sm">{message}</p>}

          <button
            type="submit"
            disabled={submitting || !turnstileToken || !turnstileSiteKey}
            className={`w-full text-white font-semibold py-2 rounded-md transition ${
              submitting || !turnstileToken || !turnstileSiteKey
                ? 'bg-blue-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {submitting ? '…' : '🚀'} {String(getLabel({ it: 'Registrati', en: 'Register', fr: 'S’inscrire', es: 'Registrarse' }, lang))}
          </button>
        </form>

        <p className="text-sm mt-4 text-center text-gray-700">
          {String(getLabel({ it: 'Hai già un account?', en: 'Already have an account?', fr: 'Vous avez déjà un compte ?', es: '¿Ya tienes una cuenta?' }, lang))}{' '}
          <Link href={withConversionContext(withLang(lang, '/login'), conversion)} className="text-blue-600 hover:underline font-semibold">
            {String(getLabel({ it: 'Accedi', en: 'Login', fr: 'Se connecter', es: 'Iniciar sesión' }, lang))}
          </Link>
        </p>
      </div>
    </div>
  );
}
