// src/certifications/data/google-cloud-digital-leader.ts
// 🔥 SEO-optimized Google Cloud Digital Leader – data-only.
// ✅ Certificazione ufficiale Google Cloud.
// ✅ Slug topic allineati ai topic reali della pagina quiz.
// ✅ Evita vecchi 404 da slug legacy/localizzati.

const GoogleCloudDigitalLeader = {
  slug: "google-cloud-digital-leader",
  imageUrl: "/images/certifications/google-cloud-digital-leader.png",
  officialUrl: "https://cloud.google.com/learn/certification/cloud-digital-leader",

  levelOrder: 3,

  // Verificato il 2026-12-23 sull'exam guide ufficiale (versione in vigore dal 2026-08-12) e sulla pagina
  // della certificazione. Le sezioni 3 e 4 hanno un topic dedicato "in preparazione": src/certifications/upcoming-topics.ts
  examBlueprint: {
    examName: "Cloud Digital Leader",
    examVersion: "2026-08-12",
    provider: "Google Cloud",
    officialSourceName: "Google Cloud — Cloud Digital Leader Certification Exam Guide",
    officialSourceUrl:
      "https://services.google.com/fh/files/misc/cloud_digital_leader_exam_guide_english.pdf",
    officialExamPageUrl: "https://cloud.google.com/learn/certification/cloud-digital-leader",
    lastVerifiedAt: "2026-12-23",
    domains: [
      { name: "Digital Transformation with Google Cloud", percentage: 18 },
      { name: "Exploring Data Transformation with Google Cloud", percentage: 18 },
      { name: "Innovating with Google Cloud Artificial Intelligence", percentage: 18 },
      { name: "Modernize Infrastructure and Applications with Google Cloud", percentage: 18 },
      { name: "Trust and Security with Google Cloud", percentage: 18 },
      { name: "Scaling with Google Cloud Operations", percentage: 10 },
    ],
  },

  title: {
    it: "Google Cloud Digital Leader – Simulazione Esame 2026",
    en: "Google Cloud Digital Leader – Practice Test 2026",
    fr: "Google Cloud Digital Leader – Simulation Examen 2026",
    es: "Google Cloud Digital Leader – Simulacro Examen 2026",
  },

  level: {
    it: "Base",
    en: "Foundational",
    fr: "Fondamental",
    es: "Fundacional",
  },

  description: {
    it: "Preparati a Google Cloud Digital Leader con quiz su trasformazione digitale, dati, sicurezza e operazioni, e consulta il programma ufficiale in vigore dal 12 agosto 2026 con i pesi delle sei sezioni.",
    en: "Prepare for Google Cloud Digital Leader with quizzes on digital transformation, data, security and operations, and check the official exam guide in force since August 12, 2026, with the weight of all six sections.",
    fr: "Préparez Google Cloud Digital Leader avec des quiz sur la transformation numérique, les données, la sécurité et les opérations, et consultez le programme officiel en vigueur depuis le 12 août 2026 avec le poids des six sections.",
    es: "Prepárate para Google Cloud Digital Leader con cuestionarios sobre transformación digital, datos, seguridad y operaciones, y consulta el programa oficial vigente desde el 12 de agosto de 2026 con el peso de las seis secciones.",
  },

  // ─── SEO ────────────────────────────────────────────────────────────────────

  metaTitle: {
    it: "Google Cloud Digital Leader – Quiz e Simulazione Esame 2026 | CertifyQuiz",
    en: "Google Cloud Digital Leader – Practice Test & Exam Simulation 2026 | CertifyQuiz",
    fr: "Google Cloud Digital Leader – Quiz et Simulation Examen 2026 | CertifyQuiz",
    es: "Google Cloud Digital Leader – Quiz y Simulacro Examen 2026 | CertifyQuiz",
  },

  metaDescription: {
    it: "Quiz Google Cloud Digital Leader con spiegazioni, programma ufficiale di agosto 2026, pesi delle sei sezioni, durata, formato dell'esame e consigli di studio.",
    en: "Google Cloud Digital Leader practice quizzes with explanations, the August 2026 exam guide, all six section weights, exam length, format and study tips.",
    fr: "Quiz Google Cloud Digital Leader avec explications, programme officiel d'août 2026, poids des six sections, durée, format de l'examen et conseils d'étude.",
    es: "Cuestionarios de Google Cloud Digital Leader con explicaciones, programa oficial de agosto de 2026, peso de las seis secciones, duración, formato y consejos.",
  },

  // ─── TOPICS ─────────────────────────────────────────────────────────────────
  // ✅ IMPORTANTISSIMO:
  // Questi slug devono combaciare con gli slug reali delle topic pages.
  // Li teniamo uguali in tutte le lingue per evitare vecchi 404 localizzati.

  topics: [
  {
    title: {
      it: "Trasformazione digitale con Google Cloud",
      en: "Digital transformation with Google Cloud",
      fr: "Transformation numérique avec Google Cloud",
      es: "Transformación digital con Google Cloud",
    },
    slug: {
      it: "trasformazione-digitale-con-google-cloud",
      en: "digital-transformation-with-google-cloud",
      fr: "transformation-numerique-avec-google-cloud",
      es: "transformacion-digital-con-google-cloud",
    },
  },
  {
    title: {
      it: "Innovazione con i dati e Google Cloud",
      en: "Innovation with data and Google Cloud",
      fr: "Innovation avec les données et Google Cloud",
      es: "Innovación con datos y Google Cloud",
    },
    slug: {
      it: "innovazione-con-i-dati-e-google-cloud",
      en: "innovation-with-data-and-google-cloud",
      fr: "innovation-avec-les-donnees-et-google-cloud",
      es: "innovacion-con-datos-y-google-cloud",
    },
  },

  {
    title: {
      it: "Sicurezza e operazioni con Google Cloud",
      en: "Security and operations with Google Cloud",
      fr: "Sécurité et opérations avec Google Cloud",
      es: "Seguridad y operaciones con Google Cloud",
    },
    slug: {
      it: "sicurezza-e-operazioni-con-google-cloud",
      en: "security-and-operations-with-google-cloud",
      fr: "securite-et-operations-avec-google-cloud",
      es: "seguridad-y-operaciones-con-google-cloud",
    },
  },
],

  // ─── EXTRA CONTENT ──────────────────────────────────────────────────────────

  extraContent: {
    learn: {
      it: [
        "Spiegare perché e come il cloud trasforma un'azienda, distinguendo IaaS, PaaS e SaaS.",
        "Riconoscere il valore dei dati e scegliere tra database, data warehouse e data lake.",
        "Collegare i principali prodotti Google Cloud al problema aziendale che risolvono.",
        "Capire la responsabilità condivisa, il modello zero trust e il controllo degli accessi.",
        "Ragionare su costi, affidabilità e sostenibilità delle operazioni nel cloud.",
      ],
      en: [
        "Explain why and how the cloud transforms a business, and tell IaaS, PaaS and SaaS apart.",
        "Recognize the value of data and choose between a database, a data warehouse and a data lake.",
        "Match the main Google Cloud products to the business problem they solve.",
        "Understand shared responsibility, the zero trust model and access control.",
        "Reason about cost, reliability and sustainability in cloud operations.",
      ],
      fr: [
        "Expliquer pourquoi et comment le cloud transforme une entreprise, et distinguer IaaS, PaaS et SaaS.",
        "Reconnaître la valeur des données et choisir entre base de données, data warehouse et data lake.",
        "Associer les principaux produits Google Cloud au problème métier qu'ils résolvent.",
        "Comprendre la responsabilité partagée, le modèle zero trust et le contrôle des accès.",
        "Raisonner sur les coûts, la fiabilité et la durabilité des opérations dans le cloud.",
      ],
      es: [
        "Explicar por qué y cómo la nube transforma una empresa, y distinguir IaaS, PaaS y SaaS.",
        "Reconocer el valor de los datos y elegir entre base de datos, data warehouse y data lake.",
        "Relacionar los principales productos de Google Cloud con el problema de negocio que resuelven.",
        "Comprender la responsabilidad compartida, el modelo zero trust y el control de acceso.",
        "Razonar sobre costes, fiabilidad y sostenibilidad de las operaciones en la nube.",
      ],
    },

    guideSections: {
      it: [
        {
          title: "Cosa è cambiato nell'esame di agosto 2026",
          paragraphs: ["Dal 12 agosto 2026 è in vigore una nuova guida ufficiale. Le sezioni restano sei, ma cambiano pesi e contenuti."],
          items: [
            "Le prime cinque sezioni valgono circa il 18% ciascuna; le operazioni scendono a circa il 10%.",
            "Entrano l'AI agentica, Gemini Enterprise Agent Platform e AI Hypercomputer.",
            "La sicurezza include ora la protezione dei sistemi di AI, per esempio con Model Armor.",
          ],
        },
        {
          title: "Come prepararsi",
          items: [
            "Parti dalla guida ufficiale e segna gli obiettivi che non sapresti spiegare a un collega.",
            "Studia i prodotti per problema risolto, non come elenco di nomi.",
            "Fai un quiz per argomento, rileggi le spiegazioni degli errori e ripeti dopo qualche giorno.",
            "Completa la preparazione con le domande di esempio pubblicate da Google.",
          ],
        },
      ],
      en: [
        {
          title: "What changed in the August 2026 exam",
          paragraphs: ["A new official exam guide has been in force since August 12, 2026. There are still six sections, with different weights and content."],
          items: [
            "The first five sections count for about 18% each; operations drops to about 10%.",
            "Agentic AI, the Gemini Enterprise Agent Platform and AI Hypercomputer are now included.",
            "Security now covers protecting AI systems, for example with Model Armor.",
          ],
        },
        {
          title: "How to prepare",
          items: [
            "Start from the official guide and mark the objectives you could not explain to a colleague.",
            "Study products by the problem they solve, not as a list of names.",
            "Take one quiz per topic, read the explanations for your mistakes and repeat after a few days.",
            "Round off your preparation with the sample questions published by Google.",
          ],
        },
      ],
      fr: [
        {
          title: "Ce qui a changé dans l'examen d'août 2026",
          paragraphs: ["Un nouveau guide officiel est en vigueur depuis le 12 août 2026. Les sections restent au nombre de six, avec des poids et des contenus différents."],
          items: [
            "Les cinq premières sections comptent pour environ 18 % chacune ; les opérations passent à environ 10 %.",
            "L'IA agentique, Gemini Enterprise Agent Platform et AI Hypercomputer font leur entrée.",
            "La sécurité couvre désormais la protection des systèmes d'IA, par exemple avec Model Armor.",
          ],
        },
        {
          title: "Comment se préparer",
          items: [
            "Partez du guide officiel et notez les objectifs que vous ne sauriez pas expliquer à un collègue.",
            "Étudiez les produits selon le problème résolu, pas comme une liste de noms.",
            "Faites un quiz par sujet, relisez les explications de vos erreurs et recommencez quelques jours plus tard.",
            "Complétez votre préparation avec les exemples de questions publiés par Google.",
          ],
        },
      ],
      es: [
        {
          title: "Qué ha cambiado en el examen de agosto de 2026",
          paragraphs: ["Desde el 12 de agosto de 2026 está vigente una nueva guía oficial. Siguen siendo seis secciones, con pesos y contenidos distintos."],
          items: [
            "Las cinco primeras secciones valen alrededor del 18 % cada una; operaciones baja a cerca del 10 %.",
            "Se incorporan la IA agéntica, Gemini Enterprise Agent Platform y AI Hypercomputer.",
            "La seguridad abarca ahora la protección de los sistemas de IA, por ejemplo con Model Armor.",
          ],
        },
        {
          title: "Cómo prepararse",
          items: [
            "Parte de la guía oficial y marca los objetivos que no sabrías explicar a un compañero.",
            "Estudia los productos por el problema que resuelven, no como una lista de nombres.",
            "Haz un cuestionario por tema, relee las explicaciones de tus errores y repite a los pocos días.",
            "Completa la preparación con las preguntas de ejemplo publicadas por Google.",
          ],
        },
      ],
    },

    examReference: {
      it: [
        {
          text: "Google Cloud Digital Leader — Pagina ufficiale della certificazione",
          url: "https://cloud.google.com/learn/certification/cloud-digital-leader",
        },
      ],
      en: [
        {
          text: "Google Cloud Digital Leader — Official certification page",
          url: "https://cloud.google.com/learn/certification/cloud-digital-leader",
        },
      ],
      fr: [
        {
          text: "Google Cloud Digital Leader — Page officielle de la certification",
          url: "https://cloud.google.com/learn/certification/cloud-digital-leader",
        },
      ],
      es: [
        {
          text: "Google Cloud Digital Leader — Página oficial de la certificación",
          url: "https://cloud.google.com/learn/certification/cloud-digital-leader",
        },
      ],
    },

    whyChoose: {
      it: [
        "È la certificazione Google Cloud più adatta a ruoli non tecnici, manageriali e business-tech.",
        "Collega cloud, dati, AI e machine learning al valore aziendale, non solo alla tecnologia.",
        "È un ottimo step dopo Google Cloud Foundations by CertifyQuiz.",
        "Aiuta a capire prodotti chiave come BigQuery, Cloud Run, Google Kubernetes Engine e Gemini.",
        "È una base utile prima di percorsi più tecnici come Associate Cloud Engineer o Professional Data Engineer.",
      ],
      en: [
        "It is the most suitable Google Cloud certification for non-technical, management, and business-tech roles.",
        "It connects cloud, data, AI, and machine learning to business value, not just technology.",
        "It is a strong next step after Google Cloud Foundations by CertifyQuiz.",
        "It helps you understand key products such as BigQuery, Cloud Run, Google Kubernetes Engine, and Gemini.",
        "It is a useful foundation before technical paths like Associate Cloud Engineer or Professional Data Engineer.",
      ],
      fr: [
        "C'est la certification Google Cloud la plus adaptée aux rôles non techniques, managériaux et business-tech.",
        "Elle relie cloud, données, IA et machine learning à la valeur métier, pas seulement à la technologie.",
        "C'est une excellente étape après Google Cloud Foundations by CertifyQuiz.",
        "Elle aide à comprendre des produits clés comme BigQuery, Cloud Run, Google Kubernetes Engine et Gemini.",
        "C'est une base utile avant des parcours plus techniques comme Associate Cloud Engineer ou Professional Data Engineer.",
      ],
      es: [
        "Es la certificación Google Cloud más adecuada para roles no técnicos, de gestión y business-tech.",
        "Conecta cloud, datos, IA y machine learning con valor empresarial, no solo con tecnología.",
        "Es un excelente siguiente paso después de Google Cloud Foundations by CertifyQuiz.",
        "Ayuda a entender productos clave como BigQuery, Cloud Run, Google Kubernetes Engine y Gemini.",
        "Es una base útil antes de rutas técnicas como Associate Cloud Engineer o Professional Data Engineer.",
      ],
    },

    faq: {
      it: [
        {
          q: "Quanto dura l'esame e quante domande ha?",
          a: "L'esame standard dura 90 minuti e ha da 50 a 60 domande a scelta singola o multipla. La certificazione vale 3 anni.",
        },
        {
          q: "In quali lingue si può sostenere?",
          a: "Google indica inglese, giapponese, spagnolo, portoghese e francese. L'italiano non è tra le lingue disponibili: conviene allenarsi anche con i termini in inglese.",
        },
        {
          q: "Google Cloud Digital Leader è una certificazione ufficiale Google?",
          a: "Sì. Google Cloud Digital Leader è una certificazione ufficiale Google Cloud pensata per validare la comprensione del cloud, dei prodotti Google Cloud e del valore business.",
        },
        {
          q: "È una certificazione tecnica?",
          a: "È foundational, quindi non richiede configurare infrastrutture o scrivere codice. Però richiede capire cloud, dati, AI, sicurezza, governance e valore aziendale.",
        },
        {
          q: "Serve esperienza con Google Cloud?",
          a: "Non è obbligatoria. È adatta anche a chi si avvicina a Google Cloud per la prima volta, soprattutto da ruoli business o manageriali.",
        },
        {
          q: "Quanto tempo ci vuole per prepararsi?",
          a: "Molti candidati si preparano in 3–6 settimane con studio regolare e quiz pratici, ma dipende dalla familiarità con cloud e tecnologia.",
        },
      ],
      en: [
        {
          q: "How long is the exam and how many questions does it have?",
          a: "The standard exam lasts 90 minutes and has 50 to 60 multiple choice and multiple select questions. The certification is valid for 3 years.",
        },
        {
          q: "Which languages is it available in?",
          a: "Google lists English, Japanese, Spanish, Portuguese and French.",
        },
        {
          q: "Is Google Cloud Digital Leader an official Google certification?",
          a: "Yes. Google Cloud Digital Leader is an official Google Cloud certification designed to validate understanding of cloud, Google Cloud products, and business value.",
        },
        {
          q: "Is it a technical certification?",
          a: "It is foundational, so it does not require configuring infrastructure or writing code. However, it does require understanding cloud, data, AI, security, governance, and business value.",
        },
        {
          q: "Do I need Google Cloud experience?",
          a: "No. It is suitable for learners approaching Google Cloud for the first time, especially from business or management roles.",
        },
        {
          q: "How long does preparation take?",
          a: "Many candidates prepare in 3–6 weeks with regular study and practice quizzes, depending on their familiarity with cloud and technology.",
        },
      ],
      fr: [
        {
          q: "Combien de temps dure l'examen et combien de questions comporte-t-il ?",
          a: "L'examen standard dure 90 minutes et comporte de 50 à 60 questions à choix unique ou multiple. La certification est valable 3 ans.",
        },
        {
          q: "Dans quelles langues peut-on le passer ?",
          a: "Google indique l'anglais, le japonais, l'espagnol, le portugais et le français.",
        },
        {
          q: "Google Cloud Digital Leader est-elle une certification officielle Google ?",
          a: "Oui. Google Cloud Digital Leader est une certification officielle Google Cloud qui valide la compréhension du cloud, des produits Google Cloud et de la valeur métier.",
        },
        {
          q: "Est-ce une certification technique ?",
          a: "Elle est fondamentale : elle ne demande pas de configurer des infrastructures ni d'écrire du code. Elle exige toutefois de comprendre le cloud, les données, l'IA, la sécurité, la gouvernance et la valeur métier.",
        },
        {
          q: "Faut-il de l'expérience avec Google Cloud ?",
          a: "Non. Elle convient aussi aux personnes qui découvrent Google Cloud, notamment depuis des rôles business ou managériaux.",
        },
        {
          q: "Combien de temps faut-il pour se préparer ?",
          a: "Beaucoup de candidats se préparent en 3 à 6 semaines avec des sessions régulières de cours et de quiz, selon leur familiarité avec le cloud et la technologie.",
        },
      ],
      es: [
        {
          q: "¿Cuánto dura el examen y cuántas preguntas tiene?",
          a: "El examen estándar dura 90 minutos y tiene entre 50 y 60 preguntas de opción única o múltiple. La certificación es válida durante 3 años.",
        },
        {
          q: "¿En qué idiomas se puede realizar?",
          a: "Google indica inglés, japonés, español, portugués y francés.",
        },
        {
          q: "¿Google Cloud Digital Leader es una certificación oficial de Google?",
          a: "Sí. Google Cloud Digital Leader es una certificación oficial de Google Cloud diseñada para validar la comprensión del cloud, los productos Google Cloud y el valor empresarial.",
        },
        {
          q: "¿Es una certificación técnica?",
          a: "Es fundacional, por lo que no requiere configurar infraestructura ni escribir código. Pero sí exige comprender cloud, datos, IA, seguridad, gobernanza y valor empresarial.",
        },
        {
          q: "¿Necesito experiencia con Google Cloud?",
          a: "No. Es adecuada para quienes se acercan a Google Cloud por primera vez, especialmente desde roles de negocio o gestión.",
        },
        {
          q: "¿Cuánto tiempo lleva prepararse?",
          a: "Muchos candidatos se preparan en 3–6 semanas con estudio regular y quizzes prácticos, según su familiaridad con cloud y tecnología.",
        },
      ],
    },
  },

  // ─── ROUTES ─────────────────────────────────────────────────────────────────

  quizRoute: {
    it: "/it/quiz/google-cloud-digital-leader",
    en: "/en/quiz/google-cloud-digital-leader",
    fr: "/fr/quiz/google-cloud-digital-leader",
    es: "/es/quiz/google-cloud-digital-leader",
  },

  backRoute: {
    it: "/it/certificazioni",
    en: "/certifications",
    fr: "/fr/certifications",
    es: "/es/certificaciones",
  },
} as const;

export default GoogleCloudDigitalLeader;
