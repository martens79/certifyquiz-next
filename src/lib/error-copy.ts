import type { Locale } from "@/lib/paths";

type ErrorCopy = {
  notFoundTitle: string;
  notFoundBody: string;
  home: string;
  certifications: string;
  quizzes: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
};

export const ERROR_COPY: Record<Locale, ErrorCopy> = {
  it: {
    notFoundTitle: "Pagina non trovata",
    notFoundBody: "Il link potrebbe essere cambiato o contenere un errore. Da qui puoi riprendere la preparazione.",
    home: "Torna alla home",
    certifications: "Tutte le certificazioni",
    quizzes: "Vai ai quiz",
    errorTitle: "La pagina non si è caricata",
    errorBody: "Si è verificato un problema da parte nostra. Riprova: se continua, torna tra qualche minuto.",
    retry: "Riprova",
  },
  en: {
    notFoundTitle: "Page not found",
    notFoundBody: "The link may have changed or contain a typo. You can pick up your preparation from here.",
    home: "Back to home",
    certifications: "All certifications",
    quizzes: "Go to quizzes",
    errorTitle: "This page didn't load",
    errorBody: "Something went wrong on our side. Try again: if it keeps happening, come back in a few minutes.",
    retry: "Try again",
  },
  fr: {
    notFoundTitle: "Page introuvable",
    notFoundBody: "Le lien a peut-être changé ou contient une erreur. Vous pouvez reprendre votre préparation ici.",
    home: "Retour à l'accueil",
    certifications: "Toutes les certifications",
    quizzes: "Aller aux quiz",
    errorTitle: "La page ne s'est pas chargée",
    errorBody: "Un problème est survenu de notre côté. Réessayez : si cela continue, revenez dans quelques minutes.",
    retry: "Réessayer",
  },
  es: {
    notFoundTitle: "Página no encontrada",
    notFoundBody: "Es posible que el enlace haya cambiado o tenga un error. Desde aquí puedes retomar tu preparación.",
    home: "Volver al inicio",
    certifications: "Todas las certificaciones",
    quizzes: "Ir a los cuestionarios",
    errorTitle: "La página no se ha cargado",
    errorBody: "Ha ocurrido un problema por nuestra parte. Inténtalo de nuevo: si continúa, vuelve en unos minutos.",
    retry: "Reintentar",
  },
};

export function errorLocale(value: string | null | undefined): Locale {
  return value === "it" || value === "fr" || value === "es" ? value : "en";
}
