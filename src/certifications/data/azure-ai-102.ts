// src/certifications/data/azure-ai-102.ts
// SEO-optimized version – data-only (no JSX/router).

const AZURE_AI_102 = {
  slug: "azure-ai-102-ai-engineer-associate",
  imageUrl: "/images/certifications/azure-ai-102.png",
  officialUrl:
    "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",

  // Verificato il 2026-12-15 (ritiro AI-102, pesi, punteggio 700, durata 100 minuti). Microsoft ha ritirato AI-102 (Azure AI Engineer
  // Associate) il 2026-06-30 e lo ha sostituito con AI-103, sotto la
  // certificazione RINOMINATA "Azure AI Apps and Agents Developer Associate"
  // (più enfasi su agenti AI e Microsoft Foundry). Slug e quizRoute restano
  // invariati per non rompere URL/backlink esistenti.
  examBlueprint: {
    provider: "Microsoft",
    examCode: "AI-103",
    officialSourceName:
      "Microsoft Learn — Study Guide for Exam AI-103 (skills measured as of April 16, 2026)",
    officialSourceUrl:
      "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/ai-103",
    officialExamPageUrl:
      "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
    lastVerifiedAt: "2026-12-15",
    domains: [
      { name: "Plan and manage an Azure AI solution", percentageMin: 25, percentageMax: 30 },
      { name: "Implement generative AI and agentic solutions", percentageMin: 30, percentageMax: 35 },
      { name: "Implement computer vision solutions", percentageMin: 10, percentageMax: 15 },
      { name: "Implement text analysis solutions", percentageMin: 10, percentageMax: 15 },
      { name: "Implement information extraction solutions", percentageMin: 10, percentageMax: 15 },
    ],
  },

  title: {
    it: "Azure AI-103 – Domande di pratica per AI Apps and Agents Developer",
    en: "AI-103 Practice Questions – Azure AI Apps and Agents Developer",
    fr: "Azure AI-103 – Questions d'entraînement AI Apps and Agents Developer",
    es: "Azure AI-103 – Preguntas de práctica AI Apps and Agents Developer",
  },

  practiceName: { it: "AI-103", en: "AI-103", fr: "AI-103", es: "AI-103" },

  level: {
    it: "Intermedio",
    en: "Intermediate",
    fr: "Intermédiaire",
    es: "Intermedio",
  },

  description: {
    it: "Domande di pratica collegate all'esame Microsoft Azure AI-103 (ex AI-102) su servizi Azure AI, generative AI, visione artificiale, analisi del testo ed estrazione di informazioni. Usalo insieme alla guida di studio ufficiale Microsoft.",
    en: "Practice questions related to the Microsoft Azure AI-103 exam (formerly AI-102) on Azure AI services, generative AI, computer vision, text analysis and information extraction. Use it alongside the official Microsoft study guide.",
    fr: "Questions d'entraînement liées à l'examen Microsoft Azure AI-103 (anciennement AI-102) sur les services Azure AI, l'IA générative, la vision par ordinateur, l'analyse de texte et l'extraction d'informations. Utilisez-la avec le guide d'étude officiel de Microsoft.",
    es: "Preguntas de práctica relacionadas con el examen Microsoft Azure AI-103 (antes AI-102) sobre servicios Azure AI, IA generativa, visión artificial, análisis de texto y extracción de información. Úsalo junto con la guía de estudio oficial de Microsoft.",
  },

  metaTitle: {
    it: "AI-103 – Domande di pratica Azure AI Apps and Agents",
    en: "AI-103 Practice Questions – Azure AI Apps and Agents",
    fr: "AI-103 – Questions d'entraînement Azure AI Apps and Agents",
    es: "AI-103 – Preguntas de práctica Azure AI Apps and Agents",
  },

  metaDescription: {
    it: "Domande di pratica per Azure AI-103 (ex AI-102) su servizi Azure AI, generative AI ed estrazione di informazioni. Inizia gratis.",
    en: "Practice questions for Azure AI-103 (formerly AI-102) on Azure AI services, generative AI and information extraction. Start free.",
    fr: "Questions d'entraînement pour Azure AI-103 (anciennement AI-102) : services Azure AI, IA générative, extraction d'informations.",
    es: "Preguntas de práctica para Azure AI-103 (antes AI-102) sobre servicios Azure AI, IA generativa y extracción de información. Empieza gratis.",
  },

  topics: [
    {
      title: {
        it: "Pianificazione e gestione di soluzioni Azure AI",
        en: "Planning and Managing Azure AI Solutions",
        fr: "Planification et gestion des solutions Azure AI",
        es: "Planificación y gestión de soluciones Azure AI",
      },
      slug: {
        it: "pianificazione-e-gestione-di-soluzioni-azure-ai",
        en: "planning-and-managing-azure-ai-solutions",
        fr: "planification-et-gestion-des-solutions-azure-ai",
        es: "planificacion-y-gestion-de-soluciones-azure-ai",
      },
    },
    {
      title: {
        it: "Visione artificiale",
        en: "Computer Vision",
        fr: "Vision par ordinateur",
        es: "Visión artificial",
      },
      slug: {
        it: "visione-artificiale",
        en: "computer-vision",
        fr: "vision-par-ordinateur",
        es: "vision-artificial",
      },
    },
    {
      title: {
        it: "Elaborazione del linguaggio naturale",
        en: "Natural Language Processing",
        fr: "Traitement du langage naturel",
        es: "Procesamiento del lenguaje natural",
      },
      slug: {
        it: "elaborazione-del-linguaggio-naturale",
        en: "natural-language-processing",
        fr: "traitement-du-langage-naturel",
        es: "procesamiento-del-lenguaje-natural",
      },
    },
    {
      title: {
        it: "Speech",
        en: "Speech",
        fr: "Speech",
        es: "Speech",
      },
      slug: {
        it: "speech",
        en: "speech",
        fr: "speech",
        es: "speech",
      },
    },
    {
      title: {
        it: "Knowledge Mining e Document Intelligence",
        en: "Knowledge Mining and Document Intelligence",
        fr: "Knowledge Mining et Document Intelligence",
        es: "Knowledge Mining y Document Intelligence",
      },
      slug: {
        it: "knowledge-mining-e-document-intelligence",
        en: "knowledge-mining-and-document-intelligence",
        fr: "knowledge-mining-et-document-intelligence",
        es: "knowledge-mining-y-document-intelligence",
      },
    },
    {
      title: {
        it: "AI generativa con Azure OpenAI",
        en: "Generative AI with Azure OpenAI",
        fr: "IA générative avec Azure OpenAI",
        es: "IA generativa con Azure OpenAI",
      },
      slug: {
        it: "ai-generativa-con-azure-openai",
        en: "generative-ai-with-azure-openai",
        fr: "ia-generativa-avec-azure-openai",
        es: "ia-generativa-con-azure-openai",
      },
    },
  ],

  extraContent: {
    learn: {
      it: [
        "Pianificare e gestire soluzioni Azure AI: scelta di modelli e servizi Foundry, distribuzione, monitoraggio, sicurezza e AI responsabile.",
        "Implementare soluzioni generative e agentiche: RAG, strumenti, memoria, orchestrazione multi-agente, valutazione e osservabilità.",
        "Lavorare con la visione artificiale: generazione di immagini e video, comprensione multimodale e Azure Content Understanding.",
        "Analizzare testo e voce: estrazione di entità e riepiloghi, traduzione, speech-to-text e text-to-speech per agenti.",
        "Estrarre informazioni: indicizzazione, ricerca semantica, ibrida e vettoriale, OCR e analisi dei documenti.",
      ],
      en: [
        "Plan and manage Azure AI solutions: choosing Foundry models and services, deployment, monitoring, security, and responsible AI.",
        "Implement generative and agentic solutions: RAG, tools, memory, multi-agent orchestration, evaluation, and observability.",
        "Work with computer vision: image and video generation, multimodal understanding, and Azure Content Understanding.",
        "Analyze text and speech: entity extraction and summaries, translation, speech-to-text and text-to-speech for agents.",
        "Extract information: indexing, semantic, hybrid and vector search, OCR, and document analysis.",
      ],
      fr: [
        "Planifier et gérer des solutions Azure AI : choix des modèles et services Foundry, déploiement, supervision, sécurité et IA responsable.",
        "Implémenter des solutions génératives et agentiques : RAG, outils, mémoire, orchestration multi-agent, évaluation et observabilité.",
        "Travailler avec la vision par ordinateur : génération d’images et de vidéos, compréhension multimodale et Azure Content Understanding.",
        "Analyser le texte et la voix : extraction d’entités et résumés, traduction, speech-to-text et text-to-speech pour les agents.",
        "Extraire l’information : indexation, recherche sémantique, hybride et vectorielle, OCR et analyse de documents.",
      ],
      es: [
        "Planificar y gestionar soluciones de Azure AI: elección de modelos y servicios de Foundry, implementación, supervisión, seguridad e IA responsable.",
        "Implementar soluciones generativas y con agentes: RAG, herramientas, memoria, orquestación multiagente, evaluación y observabilidad.",
        "Trabajar con visión artificial: generación de imágenes y vídeo, comprensión multimodal y Azure Content Understanding.",
        "Analizar texto y voz: extracción de entidades y resúmenes, traducción, speech-to-text y text-to-speech para agentes.",
        "Extraer información: indexación, búsqueda semántica, híbrida y vectorial, OCR y análisis de documentos.",
      ],
    },

    examReference: {
      it: [
        {
          text: "Microsoft AI-103: Azure AI Apps and Agents Developer Associate — Pagina ufficiale dell'esame",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
        },
      ],
      en: [
        {
          text: "Microsoft AI-103: Azure AI Apps and Agents Developer Associate — Official exam page",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
        },
      ],
      fr: [
        {
          text: "Microsoft AI-103 : Azure AI Apps and Agents Developer Associate — Page officielle de l'examen",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
        },
      ],
      es: [
        {
          text: "Microsoft AI-103: Azure AI Apps and Agents Developer Associate — Página oficial del examen",
          url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-apps-and-agents-developer-associate/",
        },
      ],
    },

    whyChoose: {
      it: [
        "La certificazione Microsoft di riferimento per chi sviluppa agenti e soluzioni AI su Azure con Microsoft Foundry.",
        "Ottima per ruoli AI Engineer, Cloud Developer e Solution Architect orientati all'AI.",
        "L'esame misura competenze molto richieste: agenti AI, RAG e Microsoft Foundry.",
        "Passo successivo naturale dopo AI-901 Azure AI Fundamentals.",
      ],
      en: [
        "The reference Microsoft certification for building AI agents and solutions on Azure with Microsoft Foundry.",
        "Great for AI engineer, cloud developer, and AI-focused solution architect roles.",
        "The exam measures in-demand skills: AI agents, RAG, and Microsoft Foundry.",
        "The natural next step after AI-901 Azure AI Fundamentals.",
      ],
      fr: [
        "La certification Microsoft de référence pour développer des agents et solutions IA sur Azure avec Microsoft Foundry.",
        "Idéale pour les rôles AI engineer, cloud developer et solution architect orientés IA.",
        "L'examen mesure des compétences très demandées : agents IA, RAG et Microsoft Foundry.",
        "L'étape naturelle après AI-901 Azure AI Fundamentals.",
      ],
      es: [
        "La certificación Microsoft de referencia para desarrollar agentes y soluciones de IA en Azure con Microsoft Foundry.",
        "Ideal para roles de AI engineer, cloud developer y solution architect orientados a la IA.",
        "El examen mide competencias muy demandadas: agentes de IA, RAG y Microsoft Foundry.",
        "El paso natural después de AI-901 Azure AI Fundamentals.",
      ],
    },

    faq: {
      it: [
        {
          q: "AI-103 conviene nel 2026?",
          a: "Sì. È la certificazione Microsoft per gli AI Engineer e copre Microsoft Foundry, agenti AI, RAG, visione artificiale, analisi testo e knowledge mining.",
        },
        {
          q: "AI-103 è la stessa cosa di AI-102?",
          a: "È il suo successore diretto: Microsoft ha ritirato AI-102 (Azure AI Engineer Associate) il 30/06/2026 e lo ha sostituito con AI-103, sotto la certificazione rinominata \"Azure AI Apps and Agents Developer Associate\", con più enfasi su agenti AI e Microsoft Foundry. Il banco di domande AI-103 di CertifyQuiz è organizzato sulle competenze misurate dal 16 aprile 2026: è materiale di pratica indipendente, non contiene domande d'esame ufficiali.",
        },
        {
          q: "Serve prima AI-901?",
          a: "Non è obbligatoria, ma è consigliata se parti da zero. AI-103 è più tecnica e presuppone familiarità con Azure, API, SDK e basi di programmazione.",
        },
        {
          q: "Quali argomenti copre AI-103?",
          a: "Copre pianificazione e gestione di soluzioni Azure AI, generative AI e soluzioni agentic, computer vision, analisi testo e knowledge mining/information extraction. Secondo Microsoft Learn hai 100 minuti e serve un punteggio di almeno 700.",
        },
      ],
      en: [
        {
          q: "Is AI-103 worth it?",
          a: "Yes. It is Microsoft's certification for AI engineers and covers Microsoft Foundry, AI agents, RAG, computer vision, text analysis, and information extraction.",
        },
        {
          q: "Is AI-103 the same as AI-102?",
          a: "It is its direct successor: Microsoft retired AI-102 (Azure AI Engineer Associate) on 2026-06-30 and replaced it with AI-103, under the renamed \"Azure AI Apps and Agents Developer Associate\" certification, with more emphasis on AI agents and Microsoft Foundry. The CertifyQuiz AI-103 question bank is organised around the skills measured as of April 16, 2026: it is independent practice material, not official exam questions.",
        },
        {
          q: "Do I need AI-901 first?",
          a: "It is not mandatory, but recommended if you are starting from scratch. AI-103 is more technical and assumes familiarity with Azure, APIs, SDKs, and programming basics.",
        },
        {
          q: "What topics does AI-103 cover?",
          a: "It covers planning and managing Azure AI solutions, generative AI and agentic solutions, computer vision, text analysis, and information extraction/knowledge mining. According to Microsoft Learn you have 100 minutes and need a score of 700 or greater.",
        },
      ],
      fr: [
        {
          q: "L'AI-103 vaut-elle le coup ?",
          a: "Oui. C'est la certification Microsoft pour les AI engineers et elle couvre Microsoft Foundry, les agents IA, la RAG, la vision par ordinateur, l'analyse de texte et le knowledge mining.",
        },
        {
          q: "L'AI-103 est-elle la même chose que l'AI-102 ?",
          a: "C'est son successeur direct : Microsoft a retiré l'AI-102 (Azure AI Engineer Associate) le 30/06/2026 et l'a remplacée par l'AI-103, sous la certification renommée \"Azure AI Apps and Agents Developer Associate\", avec plus d'accent sur les agents IA et Microsoft Foundry. La banque de questions AI-103 de CertifyQuiz est organisée selon les compétences mesurées au 16 avril 2026 : il s'agit d'un entraînement indépendant, sans questions officielles de l'examen.",
        },
        {
          q: "Faut-il passer AI-901 d'abord ?",
          a: "Ce n'est pas obligatoire, mais recommandé si vous débutez. AI-103 est plus technique et suppose une familiarité avec Azure, les API, les SDK et les bases de programmation.",
        },
        {
          q: "Quels sujets couvre AI-103 ?",
          a: "Elle couvre la planification et la gestion de solutions Azure AI, les solutions generative AI et agentic, la vision par ordinateur, l'analyse de texte et le knowledge mining/information extraction. Selon Microsoft Learn, l'épreuve dure 100 minutes et il faut obtenir au moins 700.",
        },
      ],
      es: [
        {
          q: "¿Vale la pena AI-103?",
          a: "Sí. Es la certificación Microsoft para AI engineers y cubre Microsoft Foundry, agentes de IA, RAG, visión artificial, análisis de texto y knowledge mining.",
        },
        {
          q: "¿AI-103 es lo mismo que AI-102?",
          a: "Es su sucesor directo: Microsoft retiró AI-102 (Azure AI Engineer Associate) el 30/06/2026 y lo reemplazó por AI-103, bajo la certificación renombrada \"Azure AI Apps and Agents Developer Associate\", con más énfasis en agentes de IA y Microsoft Foundry. El banco de preguntas AI-103 de CertifyQuiz está organizado según las aptitudes medidas a 16 de abril de 2026: es material de práctica independiente, no preguntas oficiales del examen.",
        },
        {
          q: "¿Necesito AI-901 primero?",
          a: "No es obligatoria, pero sí recomendable si empiezas de cero. AI-103 es más técnica y presupone familiaridad con Azure, APIs, SDKs y bases de programación.",
        },
        {
          q: "¿Qué temas cubre AI-103?",
          a: "Cubre planificación y gestión de soluciones Azure AI, soluciones generative AI y agentic, visión artificial, análisis de texto y knowledge mining/information extraction. Según Microsoft Learn, dispones de 100 minutos y necesitas al menos 700 puntos.",
        },
      ],
    },
  },

  quizRoute: {
    it: "/it/quiz/azure-ai-102-ai-engineer-associate",
    en: "/en/quiz/azure-ai-102-ai-engineer-associate",
    fr: "/fr/quiz/azure-ai-102-ai-engineer-associate",
    es: "/es/quiz/azure-ai-102-ai-engineer-associate",
  },

  backRoute: {
    it: "/it/certificazioni",
    en: "/certifications",
    fr: "/fr/certifications",
    es: "/es/certifications",
  },
} as const;

export default AZURE_AI_102;