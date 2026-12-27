// src/certifications/data/ITIL4Foundation.ts

const ITIL_4_FOUNDATION = {
  slug: "itil-4-foundation",
  imageUrl: "/images/certifications/itil-4-foundation.png",
  officialUrl:
    "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",

  // Verificato il 2026-08-20 sulla pagina ufficiale PeopleCert.
  // AXELOS pubblica i punti per singolo criterio di valutazione, non un peso
  // percentuale per dominio: elenco i 7 Learning Outcome senza inventare %.
  examBlueprint: {
    examName: "ITIL 4 Foundation",
    provider: "PeopleCert",
    officialSourceName: "PeopleCert — ITIL 4 Foundation",
    officialSourceUrl:
      "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
    officialExamPageUrl:
      "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
    lastVerifiedAt: "2026-08-20",
    note: {
      it: "PeopleCert ha pubblicato ITIL (Version 5) nel 2026. ITIL 4 Foundation resta disponibile: il piano attuale prevede il ritiro dei moduli ITIL 4 il 31 dicembre 2027.",
      en: "PeopleCert released ITIL (Version 5) in 2026. ITIL 4 Foundation is still available: the current plan is to retire the ITIL 4 modules on December 31, 2027.",
      fr: "PeopleCert a publié ITIL (Version 5) en 2026. ITIL 4 Foundation reste disponible : le plan actuel prévoit le retrait des modules ITIL 4 le 31 décembre 2027.",
      es: "PeopleCert publicó ITIL (Version 5) en 2026. ITIL 4 Foundation sigue disponible: el plan actual prevé la retirada de los módulos de ITIL 4 el 31 de diciembre de 2027.",
    },
    domains: [
      { name: "Understand the key concepts of service management" },
      { name: "Understand how the ITIL guiding principles can help an organization adopt and adapt service management" },
      { name: "Understand the four dimensions of service management" },
      { name: "Understand the purpose and components of the ITIL service value system" },
      { name: "Understand the activities of the service value chain, and how they interconnect" },
      { name: "Know the purpose and key terms of 15 ITIL practices" },
      { name: "Understand 7 ITIL practices" },
    ],
  },

  title: {
    it: "ITIL 4 Foundation",
    en: "ITIL 4 Foundation",
    fr: "ITIL 4 Foundation",
    es: "ITIL 4 Foundation",
  },

  level: {
    it: "Base",
    en: "Foundation",
    fr: "Fondation",
    es: "Fundación",
  },

  description: {
    it: "La certificazione ITIL 4 Foundation introduce i concetti chiave dell'IT Service Management moderno: valore, servizi, Service Value System, Service Value Chain, principi guida, quattro dimensioni e pratiche ITIL fondamentali.",
    en: "The ITIL 4 Foundation certification introduces the key concepts of modern IT Service Management: value, services, the Service Value System, the Service Value Chain, guiding principles, four dimensions and core ITIL practices.",
    fr: "La certification ITIL 4 Foundation présente les concepts clés du management moderne des services IT : valeur, services, Service Value System, Service Value Chain, principes directeurs, quatre dimensions et pratiques ITIL essentielles.",
    es: "La certificación ITIL 4 Foundation introduce los conceptos clave de la gestión moderna de servicios de TI: valor, servicios, Service Value System, Service Value Chain, principios guía, cuatro dimensiones y prácticas ITIL esenciales.",
  },

  metaTitle: {
    it: "Certificazione ITIL 4 Foundation — Quiz e Simulazione Esame 2026",
    en: "ITIL 4 Foundation Certification — Free Practice Quiz & Exam Prep 2026",
    fr: "Certification ITIL 4 Foundation — Quiz et Examen Blanc 2026",
    es: "Certificación ITIL 4 Foundation — Quiz y Examen de Práctica 2026",
  },

  metaDescription: {
    it: "Preparati all'esame ITIL 4 Foundation con quiz su Service Value System, Service Value Chain, principi guida, quattro dimensioni e pratiche ITIL.",
    en: "Prepare for the ITIL 4 Foundation exam with practice questions on the Service Value System, Service Value Chain, guiding principles, four dimensions and ITIL practices.",
    fr: "Préparez l'examen ITIL 4 Foundation avec des quiz sur le Service Value System, la Service Value Chain, les principes directeurs, les quatre dimensions et les pratiques ITIL.",
    es: "Prepárate para el examen ITIL 4 Foundation con preguntas sobre Service Value System, Service Value Chain, principios guía, cuatro dimensiones y prácticas ITIL.",
  },

  topics: [
    {
      title: {
        it: "Introduzione e concetti chiave",
        en: "Overview and Key Concepts",
        fr: "Introduction et concepts clés",
        es: "Introducción y conceptos clave",
      },
      slug: {
        it: "itil-introduzione-concetti",
        en: "itil-overview-key-concepts",
        fr: "itil-introduction-concepts-cles",
        es: "itil-introduccion-conceptos-clave",
      },
    },
    {
      title: {
        it: "Le quattro dimensioni",
        en: "The Four Dimensions",
        fr: "Les quatre dimensions",
        es: "Las cuatro dimensiones",
      },
      slug: {
        it: "itil-quattro-dimensioni",
        en: "itil-four-dimensions",
        fr: "itil-quatre-dimensions",
        es: "itil-cuatro-dimensiones",
      },
    },
    {
      title: {
        it: "Service Value System",
        en: "Service Value System",
        fr: "Service Value System",
        es: "Service Value System",
      },
      slug: {
        it: "itil-service-value-system",
        en: "itil-service-value-system",
        fr: "itil-service-value-system",
        es: "itil-service-value-system",
      },
    },
    {
      title: {
        it: "Service Value Chain",
        en: "Service Value Chain",
        fr: "Service Value Chain",
        es: "Service Value Chain",
      },
      slug: {
        it: "itil-service-value-chain",
        en: "itil-service-value-chain",
        fr: "itil-service-value-chain",
        es: "itil-service-value-chain",
      },
    },
    {
      title: {
        it: "Principi guida",
        en: "Guiding Principles",
        fr: "Principes directeurs",
        es: "Principios guía",
      },
      slug: {
        it: "itil-principi-guida",
        en: "itil-guiding-principles",
        fr: "itil-principes-directeurs",
        es: "itil-principios-guia",
      },
    },
    {
      title: {
        it: "Panoramica delle pratiche",
        en: "Practices Overview",
        fr: "Aperçu des pratiques",
        es: "Visión general de las prácticas",
      },
      slug: {
        it: "itil-panoramica-pratiche",
        en: "itil-practices-overview",
        fr: "itil-apercu-pratiques",
        es: "itil-vision-general-practicas",
      },
    },
    {
      title: {
        it: "Pratiche chiave",
        en: "Key Practices",
        fr: "Pratiques clés",
        es: "Prácticas clave",
      },
      slug: {
        it: "itil-pratiche-chiave",
        en: "itil-key-practices",
        fr: "itil-pratiques-cles",
        es: "itil-practicas-clave",
      },
    },
    {
      title: {
        it: "Miglioramento continuo",
        en: "Continual Improvement",
        fr: "Amélioration continue",
        es: "Mejora continua",
      },
      slug: {
        it: "itil-miglioramento-continuo",
        en: "itil-continual-improvement",
        fr: "itil-amelioration-continue",
        es: "itil-mejora-continua",
      },
    },
  ],

  extraContent: {
    learn: {
      it: [
        "Comprendere valore, servizi, clienti, utenti e stakeholder secondo ITIL 4.",
        "Studiare il Service Value System e il modo in cui crea valore attraverso i servizi IT.",
        "Capire la Service Value Chain e le sue attività principali.",
        "Applicare i 7 principi guida ITIL nei contesti reali di service management.",
        "Conoscere le quattro dimensioni del service management.",
        "Familiarizzare con le pratiche ITIL più importanti per supporto, delivery e miglioramento continuo.",
      ],
      en: [
        "Understand value, services, customers, users and stakeholders according to ITIL 4.",
        "Study the Service Value System and how it creates value through IT services.",
        "Understand the Service Value Chain and its main activities.",
        "Apply the 7 ITIL guiding principles in real service management scenarios.",
        "Know the four dimensions of service management.",
        "Become familiar with the most important ITIL practices for support, delivery and continual improvement.",
      ],
      fr: [
        "Comprendre la valeur, les services, les clients, les utilisateurs et les parties prenantes selon ITIL 4.",
        "Étudier le Service Value System et la façon dont il crée de la valeur grâce aux services IT.",
        "Comprendre la Service Value Chain et ses principales activités.",
        "Appliquer les 7 principes directeurs ITIL dans des situations réelles de gestion des services.",
        "Connaître les quatre dimensions du management des services.",
        "Se familiariser avec les pratiques ITIL les plus importantes pour le support, la livraison et l'amélioration continue.",
      ],
      es: [
        "Comprender el valor, los servicios, los clientes, los usuarios y las partes interesadas según ITIL 4.",
        "Estudiar el Service Value System y cómo crea valor mediante los servicios de TI.",
        "Comprender la Service Value Chain y sus actividades principales.",
        "Aplicar los 7 principios guía de ITIL en escenarios reales de gestión de servicios.",
        "Conocer las cuatro dimensiones de la gestión de servicios.",
        "Familiarizarse con las prácticas ITIL más importantes para soporte, entrega y mejora continua.",
      ],
    },

    examReference: {
      it: [
        {
          text: "ITIL 4 Foundation — Pagina ufficiale PeopleCert",
          url: "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
        },
      ],
      en: [
        {
          text: "ITIL 4 Foundation — Official PeopleCert page",
          url: "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
        },
      ],
      fr: [
        {
          text: "ITIL 4 Foundation — Page officielle PeopleCert",
          url: "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
        },
      ],
      es: [
        {
          text: "ITIL 4 Foundation — Página oficial PeopleCert",
          url: "https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1/itil-4-foundation-2565",
        },
      ],
    },

    whyChoose: {
      it: [
        "È una certificazione riconosciuta a livello internazionale nell'IT Service Management.",
        "È utile per ruoli IT, help desk, service desk, operations, supporto tecnico e gestione servizi.",
        "Aiuta a capire come collegare tecnologia, processi, persone e valore di business.",
        "È una buona base per percorsi ITIL più avanzati.",
        "È adatta sia a profili tecnici sia a profili gestionali.",
      ],
      en: [
        "It is an internationally recognized certification in IT Service Management.",
        "It is useful for IT, help desk, service desk, operations, technical support and service management roles.",
        "It helps connect technology, processes, people and business value.",
        "It is a strong foundation for more advanced ITIL paths.",
        "It is suitable for both technical and management profiles.",
      ],
      fr: [
        "C'est une certification reconnue internationalement dans l'IT Service Management.",
        "Elle est utile pour les rôles IT, help desk, service desk, opérations, support technique et gestion des services.",
        "Elle aide à relier technologie, processus, personnes et valeur business.",
        "Elle constitue une base solide pour des parcours ITIL plus avancés.",
        "Elle convient aussi bien aux profils techniques qu'aux profils de management.",
      ],
      es: [
        "Es una certificación reconocida internacionalmente en IT Service Management.",
        "Es útil para roles de IT, help desk, service desk, operaciones, soporte técnico y gestión de servicios.",
        "Ayuda a conectar tecnología, procesos, personas y valor de negocio.",
        "Es una buena base para rutas ITIL más avanzadas.",
        "Es adecuada tanto para perfiles técnicos como de gestión.",
      ],
    },

    faq: {
      it: [
        {
          q: "ITIL 4 Foundation richiede esperienza tecnica?",
          a: "No. È una certificazione introduttiva adatta anche a chi non ha un forte background tecnico.",
        },
        {
          q: "Quante domande ha l'esame ITIL 4 Foundation?",
          a: "L'esame prevede 40 domande a risposta multipla in 60 minuti.",
        },
        {
          q: "Qual è il punteggio minimo per superare l'esame?",
          a: "Servono 26 risposte corrette su 40, cioè il 65%.",
        },
        {
          q: "Come posso prepararmi?",
          a: "Studia i concetti ufficiali ITIL 4 e usa quiz pratici per verificare Service Value System, principi guida, pratiche e miglioramento continuo.",
        },
      ],
      en: [
        {
          q: "Does ITIL 4 Foundation require technical experience?",
          a: "No. It is an introductory certification suitable even without a strong technical background.",
        },
        {
          q: "How many questions are in the ITIL 4 Foundation exam?",
          a: "The exam includes 40 multiple-choice questions in 60 minutes.",
        },
        {
          q: "What is the passing score?",
          a: "You need 26 correct answers out of 40, which is 65%.",
        },
        {
          q: "How can I prepare?",
          a: "Study the official ITIL 4 concepts and use practice quizzes to review the Service Value System, guiding principles, practices and continual improvement.",
        },
      ],
      fr: [
        {
          q: "ITIL 4 Foundation nécessite-t-elle une expérience technique ?",
          a: "Non. C'est une certification introductive adaptée même sans solide expérience technique.",
        },
        {
          q: "Combien de questions comporte l'examen ITIL 4 Foundation ?",
          a: "L'examen comprend 40 questions à choix multiple en 60 minutes.",
        },
        {
          q: "Quel est le score minimum pour réussir ?",
          a: "Il faut 26 bonnes réponses sur 40, soit 65 %.",
        },
        {
          q: "Comment se préparer ?",
          a: "Étudiez les concepts officiels ITIL 4 et utilisez des quiz pratiques pour réviser le Service Value System, les principes directeurs, les pratiques et l'amélioration continue.",
        },
      ],
      es: [
        {
          q: "¿ITIL 4 Foundation requiere experiencia técnica?",
          a: "No. Es una certificación introductoria adecuada incluso sin una base técnica sólida.",
        },
        {
          q: "¿Cuántas preguntas tiene el examen ITIL 4 Foundation?",
          a: "El examen incluye 40 preguntas de opción múltiple en 60 minutos.",
        },
        {
          q: "¿Cuál es la puntuación mínima para aprobar?",
          a: "Se necesitan 26 respuestas correctas de 40, es decir, el 65%.",
        },
        {
          q: "¿Cómo puedo prepararme?",
          a: "Estudia los conceptos oficiales de ITIL 4 y usa cuestionarios prácticos para repasar el Service Value System, los principios guía, las prácticas y la mejora continua.",
        },
      ],
    },
  },

  quizRoute: {
    it: "/it/quiz/itil-4-foundation",
    en: "/en/quiz/itil-4-foundation",
    fr: "/fr/quiz/itil-4-foundation",
    es: "/es/quiz/itil-4-foundation",
  },

  backRoute: {
    it: "/it/certificazioni",
    en: "/certifications",
    fr: "/fr/certifications",
    es: "/es/certificaciones",
  },
} as const;

export default ITIL_4_FOUNDATION;
