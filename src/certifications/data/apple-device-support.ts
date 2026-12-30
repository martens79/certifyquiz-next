// iOS 27 / macOS 27 edition. Apple's sup020 and sup030 pages re-read live on 2026-12-23:
// exam based on iOS/iPadOS/macOS 27, about 80 questions, 120 minutes, 75% to pass
// (localised editions announced by Apple for 2027-01-28). Production identity: certification 74, topics 499–507.
// No exam code is asserted and no question count is hardcoded here: counts come from the API.
// Indexing requires verified inventory in each locale.

import type { CertificationData } from "../types";

const AppleDeviceSupport: CertificationData = {
  slug: "apple-device-support",
  publicationStatus: "published",
  imageUrl: "/images/certifications/apple-device-support.svg",
  officialUrl: "https://it-training.apple.com/support/tutorials/course/",
  lifecycleStatus: "active",

  title: {
    it: "Apple Device Support (ACSP)",
    en: "Apple Device Support (ACSP)",
    fr: "Apple Device Support (ACSP)",
    es: "Apple Device Support (ACSP)",
  },
  level: { it: "Help desk livello 1 e 2", en: "Level 1 and 2 help desk", fr: "Help desk niveaux 1 et 2", es: "Help desk niveles 1 y 2" },
  metaTitle: {
    it: "Apple Device Support (ACSP): quiz e simulazione iOS 27",
    en: "Apple Device Support (ACSP): practice quiz and mock exam",
    fr: "Apple Device Support (ACSP) : quiz et examen blanc iOS 27",
    es: "Apple Device Support (ACSP): quiz y simulacro iOS 27",
  },
  metaDescription: {
    it: "Preparati ad Apple Device Support su iOS 27 e macOS 27: quiz con spiegazioni, ripassi per argomento e simulazione da 120 minuti. Materiale originale.",
    en: "Prepare for Apple Device Support on iOS 27 and macOS 27: quizzes with explanations, topic reviews and a 120-minute mock exam. Original material.",
    fr: "Préparez Apple Device Support sur iOS 27 et macOS 27 : quiz avec explications, révisions par sujet et examen blanc de 120 minutes. Contenu original.",
    es: "Prepara Apple Device Support con iOS 27 y macOS 27: quizzes con explicaciones, repasos por tema y simulacro de 120 minutos. Material original.",
  },
  description: {
    it: "Preparazione indipendente ad Apple Device Support su iOS 27, iPadOS 27 e macOS 27: domande originali nei nove argomenti del corso, spiegazioni, ripassi e simulazione d'esame in italiano, inglese, francese e spagnolo. Integra il corso Apple e la pratica sui dispositivi.",
    en: "Independent preparation for Apple Device Support on iOS 27, iPadOS 27 and macOS 27: original questions across the nine course topics, explanations, study reviews and a mock exam in English, Italian, French and Spanish. Use it alongside Apple's course and hands-on practice.",
    fr: "Préparation indépendante à Apple Device Support sur iOS 27, iPadOS 27 et macOS 27 : questions originales sur les neuf sujets du cours, explications, révisions et examen blanc en français, anglais, italien et espagnol. À utiliser avec le cours Apple et la pratique.",
    es: "Preparación independiente para Apple Device Support con iOS 27, iPadOS 27 y macOS 27: preguntas originales de los nueve temas del curso, explicaciones, repasos y simulacro de examen en español, inglés, italiano y francés. Complementa el curso de Apple y la práctica.",
  },
  examBlueprint: {
    examName: "Apple Device Support Exam",
    provider: "Apple",
    officialSourceName: "Apple Professional Training — Preparing for the Exam",
    officialSourceUrl: "https://it-training.apple.com/support/tutorials/course/sup020/",
    officialExamPageUrl: "https://it-training.apple.com/support/tutorials/course/sup030/",
    lastVerifiedAt: "2026-12-23",
    domains: [],
  },

  topics: [
    {
      title: {
        it: "Come iniziare e prepararsi all'esame",
        en: "Getting Started",
        fr: "Bien démarrer",
        es: "Primeros pasos",
      },
      slug: {
        it: "come-iniziare-prepararsi-esame",
        en: "getting-started",
        fr: "bien-demarrer",
        es: "primeros-pasos",
      },
    },
    {
      title: {
        it: "Fondamenti delle piattaforme Apple",
        en: "Apple Platform Fundamentals",
        fr: "Fondamentaux des plateformes Apple",
        es: "Fundamentos de las plataformas Apple",
      },
      slug: {
        it: "fondamenti-piattaforme-apple",
        en: "apple-platform-fundamentals",
        fr: "fondamentaux-plateformes-apple",
        es: "fundamentos-plataformas-apple",
      },
    },
    {
      title: {
        it: "Gestione dei dispositivi, Managed Apple Account e iCloud",
        en: "Device Management, Managed Apple Accounts, and iCloud",
        fr: "Gestion des appareils, comptes Apple gérés et iCloud",
        es: "Gestión de dispositivos, Cuentas de Apple gestionadas e iCloud",
      },
      slug: {
        it: "gestione-dispositivi-managed-apple-account-icloud",
        en: "device-management-managed-apple-accounts-icloud",
        fr: "gestion-appareils-comptes-apple-geres-icloud",
        es: "gestion-dispositivos-cuentas-apple-gestionadas-icloud",
      },
    },
    {
      title: {
        it: "Configurazione, backup e ripristino di iPhone o iPad",
        en: "Setup, Backup, and Recovery for iPhone or iPad",
        fr: "Configuration, sauvegarde et récupération d'iPhone ou iPad",
        es: "Configuración, copia de seguridad y recuperación de iPhone o iPad",
      },
      slug: {
        it: "configurazione-backup-ripristino-iphone-ipad",
        en: "setup-backup-recovery-iphone-ipad",
        fr: "configuration-sauvegarde-recuperation-iphone-ipad",
        es: "configuracion-copia-seguridad-recuperacion-iphone-ipad",
      },
    },
    {
      title: {
        it: "Configurazione, backup e ripristino del Mac",
        en: "Setup, Backup, and Recovery for Mac",
        fr: "Configuration, sauvegarde et récupération du Mac",
        es: "Configuración, copia de seguridad y recuperación de Mac",
      },
      slug: {
        it: "configurazione-backup-ripristino-mac",
        en: "setup-backup-recovery-mac",
        fr: "configuration-sauvegarde-recuperation-mac",
        es: "configuracion-copia-seguridad-recuperacion-mac",
      },
    },
    {
      title: {
        it: "Aggiornamenti software, spazio di archiviazione e Continuity",
        en: "Software Updates, Device Storage, and Continuity",
        fr: "Mises à jour logicielles, stockage et Continuity",
        es: "Actualizaciones de software, almacenamiento y Continuity",
      },
      slug: {
        it: "aggiornamenti-software-spazio-archiviazione-continuity",
        en: "software-updates-device-storage-continuity",
        fr: "mises-a-jour-logicielles-stockage-continuity",
        es: "actualizaciones-software-almacenamiento-continuity",
      },
    },
    {
      title: {
        it: "Configurazioni e connessioni di rete",
        en: "Network Configurations and Connections",
        fr: "Configurations et connexions réseau",
        es: "Configuraciones y conexiones de red",
      },
      slug: {
        it: "configurazioni-connessioni-rete",
        en: "network-configurations-connections",
        fr: "configurations-connexions-reseau",
        es: "configuraciones-conexiones-red",
      },
    },
    {
      title: {
        it: "Privacy e sicurezza",
        en: "Privacy and Security",
        fr: "Confidentialité et sécurité",
        es: "Privacidad y seguridad",
      },
      slug: {
        it: "privacy-sicurezza",
        en: "privacy-security",
        fr: "confidentialite-securite",
        es: "privacidad-seguridad",
      },
    },
    {
      title: {
        it: "Strumenti diagnostici",
        en: "Diagnostic Tools",
        fr: "Outils de diagnostic",
        es: "Herramientas de diagnóstico",
      },
      slug: {
        it: "strumenti-diagnostici",
        en: "diagnostic-tools",
        fr: "outils-diagnostic",
        es: "herramientas-diagnostico",
      },
    },
  ],

  extraContent: {
    guideSections: {
      en: [
        { title: "Who this is for and prerequisites", paragraphs: ["For help desk technicians supporting Apple devices in an organisation. Start with basic iPhone, iPad and Mac use and IT knowledge. Practise on authorised devices; verify backups before recovery exercises."] },
        { title: "What you will find", paragraphs: ["Nine topics follow the current Apple course: foundations; management and identities; iPhone/iPad and Mac recovery; updates, storage and Continuity; networks; privacy and security; diagnostics. Each topic has original single-answer questions with four options, explanations and a study review in all four languages. A mock exam and a short initial assessment covering all nine topics help you see where you stand. The quiz card shows the current number of available questions. Access follows CertifyQuiz's existing free and premium rules."] },
        { title: "How to study", paragraphs: ["Start with the initial assessment, read the review of your weakest topics, perform the practical workflow and answer their quizzes. Use mixed training to connect topics, then take the mock exam and revisit errors and official resources."] },
        { title: "Current official exam", paragraphs: ["The exam is based on iOS 27, iPadOS 27 and macOS 27. According to Apple it has about 80 scored questions, lasts 120 minutes and requires 75 percent to pass; it uses both single-select and multiple-select questions, while ours are single-answer. The course and exam are available in English, and Apple has announced localised versions for 28 January 2027: until then, some interface names in our translations may differ from Apple's final wording. Passing the Apple Device Support Exam earns the Apple Certified Support Professional badge. This is original material, not an exam dump. Check Apple's current objectives and registration information before booking."] },
      ],
      it: [
        { title: "Destinatari e prerequisiti", paragraphs: ["Per tecnici help desk che assistono dispositivi Apple in un'organizzazione. Parti dall'uso di base di iPhone, iPad e Mac e da conoscenze IT. Esercitati su dispositivi autorizzati e verifica i backup prima degli esercizi di recupero."] },
        { title: "Che cosa trovi", paragraphs: ["Nove argomenti seguono il corso Apple attuale: fondamenti; gestione e identità; recupero iPhone/iPad e Mac; aggiornamenti, spazio e Continuity; reti; privacy e sicurezza; diagnostica. Ogni argomento ha domande originali a risposta singola con quattro opzioni, spiegazioni e un ripasso nelle quattro lingue. Una simulazione d'esame e un breve assessment iniziale su tutti e nove gli argomenti ti aiutano a capire a che punto sei. La scheda quiz mostra il numero attuale di domande disponibili. L'accesso segue le regole gratuite e premium esistenti di CertifyQuiz."] },
        { title: "Modalità di studio", paragraphs: ["Parti dall'assessment iniziale, leggi il ripasso degli argomenti più deboli, esegui la procedura pratica e affronta i relativi quiz. Usa l'allenamento misto per collegare gli argomenti, poi prova la simulazione e rivedi errori e fonti ufficiali."] },
        { title: "Esame ufficiale attuale", paragraphs: ["L'esame si basa su iOS 27, iPadOS 27 e macOS 27. Secondo Apple ha circa 80 domande valutate, dura 120 minuti e richiede il 75%; usa domande a risposta singola e a risposta multipla, mentre le nostre sono a risposta singola. Corso ed esame sono disponibili in inglese e Apple ha annunciato le versioni localizzate per il 28 gennaio 2027: fino ad allora alcuni nomi dell'interfaccia nelle nostre traduzioni potrebbero differire da quelli definitivi. Superare Apple Device Support Exam assegna il badge Apple Certified Support Professional. Il materiale è originale, non è un dump d'esame. Verifica obiettivi e registrazione ufficiali prima di prenotare."] },
      ],
      fr: [
        { title: "Public et prérequis", paragraphs: ["Pour les techniciens help desk qui assistent des appareils Apple en organisation. Commencez avec l'usage de base d'iPhone, d'iPad et de Mac et des connaissances IT. Pratiquez sur des appareils autorisés et vérifiez les sauvegardes avant récupération."] },
        { title: "Ce que vous trouverez", paragraphs: ["Neuf sujets suivent le cours Apple actuel : fondamentaux ; gestion et identités ; récupération iPhone/iPad et Mac ; mises à jour, stockage et Continuity ; réseaux ; confidentialité et sécurité ; diagnostic. Chaque sujet propose des questions originales à réponse unique, quatre options, des explications et une révision dans les quatre langues. Un examen blanc et une courte évaluation initiale sur les neuf sujets vous aident à situer votre niveau. La fiche du quiz indique le nombre actuel de questions disponibles. L'accès suit les règles gratuites et premium existantes de CertifyQuiz."] },
        { title: "Méthode d'étude", paragraphs: ["Commencez par l'évaluation initiale, lisez la révision de vos sujets les plus faibles, réalisez la procédure puis répondez aux quiz correspondants. Reliez les sujets avec l'entraînement mixte, passez l'examen blanc et revoyez erreurs et sources officielles."] },
        { title: "Examen officiel actuel", paragraphs: ["L'examen est basé sur iOS 27, iPadOS 27 et macOS 27. Selon Apple, il compte environ 80 questions notées, dure 120 minutes et exige 75 % ; il utilise des questions à réponse unique et à réponses multiples, alors que les nôtres sont à réponse unique. Le cours et l'examen sont disponibles en anglais et Apple a annoncé des versions localisées pour le 28 janvier 2027 : d'ici là, certains noms d'interface de nos traductions peuvent différer de la version définitive. Réussir Apple Device Support Exam attribue le badge Apple Certified Support Professional. Ce contenu est original, ce n'est pas un dump d'examen. Vérifiez objectifs et inscription officiels avant réservation."] },
      ],
      es: [
        { title: "Destinatarios y requisitos previos", paragraphs: ["Para técnicos help desk que asisten dispositivos Apple en organizaciones. Parte del uso básico de iPhone, iPad y Mac y conocimientos IT. Practica en dispositivos autorizados y verifica copias antes de ejercicios de recuperación."] },
        { title: "Qué encontrarás", paragraphs: ["Nueve temas siguen el curso Apple actual: fundamentos; gestión e identidades; recuperación iPhone/iPad y Mac; actualizaciones, espacio y Continuity; redes; privacidad y seguridad; diagnóstico. Cada tema tiene preguntas originales de respuesta única con cuatro opciones, explicaciones y un repaso en los cuatro idiomas. Un simulacro de examen y una breve evaluación inicial sobre los nueve temas te ayudan a saber en qué punto estás. La tarjeta del quiz muestra el número actual de preguntas disponibles. El acceso sigue las reglas gratuitas y premium existentes de CertifyQuiz."] },
        { title: "Cómo estudiar", paragraphs: ["Empieza por la evaluación inicial, lee el repaso de tus temas más débiles, realiza el procedimiento y responde a sus quizzes. Relaciona temas con el entrenamiento mixto, haz el simulacro y revisa errores y fuentes oficiales."] },
        { title: "Examen oficial actual", paragraphs: ["El examen se basa en iOS 27, iPadOS 27 y macOS 27. Según Apple, tiene unas 80 preguntas puntuadas, dura 120 minutos y exige un 75 %; usa preguntas de respuesta única y múltiple, mientras que las nuestras son de respuesta única. El curso y el examen están disponibles en inglés y Apple ha anunciado versiones localizadas para el 28 de enero de 2027: hasta entonces, algunos nombres de la interfaz en nuestras traducciones pueden diferir de los definitivos. Aprobar Apple Device Support Exam otorga la insignia Apple Certified Support Professional. El material es original, no es un dump de examen. Comprueba objetivos e inscripción oficiales antes de reservar."] },
      ],
    },
    faq: {
      it: [
        { q: "A chi serve Apple Device Support?", a: "A tecnici di supporto e help desk che assistono utenti di iPhone, iPad e Mac, inclusi Apple Account, iCloud e gestione dei dispositivi." },
        { q: "Com'è fatto l'esame ufficiale?", a: "Apple indica circa 80 domande valutate, 120 minuti e una soglia minima del 75%. Apple non pubblica i pesi per area." },
        { q: "Sono domande reali dell'esame?", a: "No. Sono domande originali basate sugli obiettivi pubblici del corso Apple. CertifyQuiz non è affiliato né approvato da Apple Inc." },
      ],
      en: [
        { q: "Who is Apple Device Support for?", a: "Help desk and support technicians who assist iPhone, iPad and Mac users, including Apple Accounts, iCloud and device management." },
        { q: "What does the official exam look like?", a: "Apple states about 80 scored questions, 120 minutes and a minimum passing score of 75 percent. Apple does not publish weights by area." },
        { q: "Are these real exam questions?", a: "No. They are original questions based on the public objectives of Apple's course. CertifyQuiz is not affiliated with or endorsed by Apple Inc." },
      ],
      fr: [
        { q: "À qui s'adresse Apple Device Support ?", a: "Aux techniciens de support et d'assistance qui aident les utilisateurs d'iPhone, d'iPad et de Mac, y compris les comptes Apple, iCloud et la gestion des appareils." },
        { q: "À quoi ressemble l'examen officiel ?", a: "Apple indique environ 80 questions notées, 120 minutes et un seuil minimal de 75 %. Apple ne publie pas de pondération par domaine." },
        { q: "S'agit-il de vraies questions d'examen ?", a: "Non. Ce sont des questions originales fondées sur les objectifs publics du cours Apple. CertifyQuiz n'est ni affilié à Apple Inc. ni approuvé par elle." },
      ],
      es: [
        { q: "¿A quién va dirigido Apple Device Support?", a: "A técnicos de soporte y help desk que asisten a usuarios de iPhone, iPad y Mac, incluidas las cuentas de Apple, iCloud y la gestión de dispositivos." },
        { q: "¿Cómo es el examen oficial?", a: "Apple indica unas 80 preguntas puntuadas, 120 minutos y una puntuación mínima del 75 %. Apple no publica pesos por área." },
        { q: "¿Son preguntas reales del examen?", a: "No. Son preguntas originales basadas en los objetivos públicos del curso de Apple. CertifyQuiz no está afiliado a Apple Inc. ni cuenta con su aprobación." },
      ],
    },
    examReference: Object.fromEntries(["en", "it", "fr", "es"].map(lang => [lang, [
      { text: "Apple Device Support", url: "https://it-training.apple.com/support/tutorials/course/" },
      { text: "Apple: Preparing for the Exam", url: "https://it-training.apple.com/support/tutorials/course/sup020/" },
      { text: "Apple: Taking the Exam", url: "https://it-training.apple.com/support/tutorials/course/sup030/" },
    ]])) as Record<"en" | "it" | "fr" | "es", { text: string; url: string }[]>,
  },
  quizRoute: {
    it: "/it/quiz/apple-device-support",
    en: "/en/quiz/apple-device-support",
    fr: "/fr/quiz/apple-device-support",
    es: "/es/quiz/apple-device-support",
  },

  backRoute: {
    it: "/it/certificazioni",
    en: "/certifications",
    fr: "/fr/certifications",
    es: "/es/certificaciones",
  },
};

export default AppleDeviceSupport;
