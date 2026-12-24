import type { CertificationData } from "../types";

/**
 * Title e description di ricerca per le certificazioni che non li avevano nel registry
 * (la pagina ricadeva sulla descrizione breve della card, da 42 a 223 caratteri) o che
 * usavano il testo inglese in un'altra lingua. Audit 24/12/2026.
 *
 * Regole: title entro 65 caratteri, description tra 110 e 160, nessun numero di domande.
 */
export type SeoMeta = Pick<Required<CertificationData>, "metaTitle" | "metaDescription">;

export const SEO_META: Readonly<Record<string, SeoMeta>> = {
  "microsoft-azure-fundamentals": {
    metaTitle: {
      it: "AZ-900: quiz e simulazione Azure Fundamentals | CertifyQuiz",
      en: "AZ-900 Practice Test: Azure Fundamentals Quiz | CertifyQuiz",
      fr: "AZ-900 : quiz et examen blanc Azure Fundamentals | CertifyQuiz",
      es: "AZ-900: test y simulacro Azure Fundamentals | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati all'esame Microsoft AZ-900 con quiz spiegati su concetti cloud, architettura e servizi Azure, gestione e governance. Inizia gratis.",
      en: "Prepare for the Microsoft AZ-900 exam with explained questions on cloud concepts, Azure architecture and services, management and governance. Start free.",
      fr: "Préparez l'examen Microsoft AZ-900 avec des quiz expliqués : concepts cloud, architecture et services Azure, gestion et gouvernance. Commencez gratuitement.",
      es: "Prepara el examen Microsoft AZ-900 con preguntas explicadas sobre conceptos cloud, arquitectura y servicios de Azure, gestión y gobernanza. Empieza gratis.",
    },
  },
  "java-se": {
    metaTitle: {
      it: "Certificazione Java SE: quiz e simulazione d'esame | CertifyQuiz",
      en: "Java SE Certification Practice Test and Quiz | CertifyQuiz",
      fr: "Certification Java SE : quiz et examen blanc | CertifyQuiz",
      es: "Certificación Java SE: test y simulacro de examen | CertifyQuiz",
    },
    metaDescription: {
      it: "Allenati per la certificazione Java SE con quiz spiegati su sintassi, oggetti, collezioni, eccezioni e programmazione funzionale. Inizia gratis.",
      en: "Practice for the Java SE certification with explained questions on syntax, objects, collections, exceptions and functional programming. Start free.",
      fr: "Entraînez-vous pour la certification Java SE avec des quiz expliqués : syntaxe, objets, collections, exceptions et programmation fonctionnelle. Essai gratuit.",
      es: "Practica para la certificación Java SE con preguntas explicadas sobre sintaxis, objetos, colecciones, excepciones y programación funcional. Empieza gratis.",
    },
  },
  "comptia-a-plus": {
    metaTitle: {
      it: "CompTIA A+ 220-1201 e 220-1202: quiz e simulazione | CertifyQuiz",
      en: "CompTIA A+ Practice Test: 220-1201 & 220-1202 | CertifyQuiz",
      fr: "CompTIA A+ 220-1201 et 220-1202 : quiz et examen | CertifyQuiz",
      es: "CompTIA A+ 220-1201 y 220-1202: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati a CompTIA A+ Core 1 e Core 2 con quiz spiegati su hardware, reti, sistemi operativi, sicurezza e risoluzione dei problemi. Inizia gratis.",
      en: "Prepare for CompTIA A+ Core 1 and Core 2 with explained questions on hardware, networking, operating systems, security and troubleshooting. Start free.",
      fr: "Préparez CompTIA A+ Core 1 et Core 2 avec des quiz expliqués : matériel, réseaux, systèmes d'exploitation, sécurité et dépannage. Commencez gratuitement.",
      es: "Prepara CompTIA A+ Core 1 y Core 2 con preguntas explicadas sobre hardware, redes, sistemas operativos, seguridad y resolución de problemas. Empieza gratis.",
    },
  },
  f5: {
    metaTitle: {
      it: "F5 BIG-IP Administrator: quiz di preparazione | CertifyQuiz",
      en: "F5 BIG-IP Administrator Practice Quiz | CertifyQuiz",
      fr: "F5 BIG-IP Administrator : quiz de préparation | CertifyQuiz",
      es: "F5 BIG-IP Administrator: test de preparación | CertifyQuiz",
    },
    metaDescription: {
      it: "Ripassa i fondamenti di F5 BIG-IP con quiz spiegati su distribuzione delle applicazioni, bilanciamento del carico, amministrazione e risoluzione dei problemi.",
      en: "Review F5 BIG-IP fundamentals with explained questions on application delivery, load balancing, administration and troubleshooting. Start free.",
      fr: "Révisez les fondamentaux de F5 BIG-IP avec des quiz expliqués : livraison applicative, équilibrage de charge, administration et dépannage. Essai gratuit.",
      es: "Repasa los fundamentos de F5 BIG-IP con preguntas explicadas sobre entrega de aplicaciones, balanceo de carga, administración y resolución de problemas.",
    },
  },
  mysql: {
    metaTitle: {
      it: "Certificazione MySQL: quiz e simulazione d'esame | CertifyQuiz",
      en: "MySQL Certification Practice Test and Quiz | CertifyQuiz",
      fr: "Certification MySQL : quiz et examen blanc | CertifyQuiz",
      es: "Certificación MySQL: test y simulacro de examen | CertifyQuiz",
    },
    metaDescription: {
      it: "Allenati su MySQL con quiz spiegati su query SQL, indici, transazioni, sicurezza, backup e amministrazione del server. Inizia gratis.",
      en: "Practice MySQL with explained questions on SQL queries, indexes, transactions, security, backup and server administration. Start free.",
      fr: "Entraînez-vous sur MySQL avec des quiz expliqués : requêtes SQL, index, transactions, sécurité, sauvegarde et administration du serveur. Essai gratuit.",
      es: "Practica MySQL con preguntas explicadas sobre consultas SQL, índices, transacciones, seguridad, copias de seguridad y administración. Empieza gratis.",
    },
  },
  "aws-cloud-practitioner": {
    metaTitle: {
      it: "AWS Cloud Practitioner CLF-C02: quiz ed esame | CertifyQuiz",
      en: "AWS Cloud Practitioner Practice Test (CLF-C02) | CertifyQuiz",
      fr: "AWS Cloud Practitioner CLF-C02 : quiz et examen | CertifyQuiz",
      es: "AWS Cloud Practitioner CLF-C02: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati all'esame AWS CLF-C02 con quiz spiegati su concetti cloud, sicurezza e conformità, servizi AWS, fatturazione e prezzi. Inizia gratis.",
      en: "Prepare for the AWS CLF-C02 exam with explained questions on cloud concepts, security and compliance, AWS services, billing and pricing. Start free.",
      fr: "Préparez l'examen AWS CLF-C02 avec des quiz expliqués : concepts cloud, sécurité et conformité, services AWS, facturation et tarifs. Commencez gratuitement.",
      es: "Prepara el examen AWS CLF-C02 con preguntas explicadas sobre conceptos cloud, seguridad y cumplimiento, servicios AWS, facturación y precios. Empieza gratis.",
    },
  },
  "aws-solutions-architect": {
    metaTitle: {
      it: "AWS Solutions Architect SAA-C03: quiz ed esame | CertifyQuiz",
      en: "AWS Solutions Architect Practice Test (SAA-C03) | CertifyQuiz",
      fr: "AWS Solutions Architect SAA-C03 : quiz et examen | CertifyQuiz",
      es: "AWS Solutions Architect SAA-C03: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Allenati per AWS SAA-C03 con quiz spiegati su architetture sicure, resilienti, performanti e ottimizzate nei costi. Simulazione a tempo inclusa.",
      en: "Practice for AWS SAA-C03 with explained questions on secure, resilient, high-performing and cost-optimized architectures. Timed simulation included.",
      fr: "Entraînez-vous pour AWS SAA-C03 avec des quiz expliqués : architectures sécurisées, résilientes, performantes et optimisées en coûts. Examen chronométré inclus.",
      es: "Practica para AWS SAA-C03 con preguntas explicadas sobre arquitecturas seguras, resilientes, de alto rendimiento y optimizadas en costes. Incluye simulacro.",
    },
  },
  "comptia-cloud-plus": {
    metaTitle: {
      it: "CompTIA Cloud+ CV0-004: quiz e simulazione | CertifyQuiz",
      en: "CompTIA Cloud+ Practice Test (CV0-004) | CertifyQuiz",
      fr: "CompTIA Cloud+ CV0-004 : quiz et examen blanc | CertifyQuiz",
      es: "CompTIA Cloud+ CV0-004: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati a CompTIA Cloud+ CV0-004 con quiz spiegati su architettura cloud, distribuzione, operazioni, sicurezza, DevOps e risoluzione dei problemi.",
      en: "Prepare for CompTIA Cloud+ CV0-004 with explained questions on cloud architecture, deployment, operations, security, DevOps and troubleshooting.",
      fr: "Préparez CompTIA Cloud+ CV0-004 avec des quiz expliqués : architecture cloud, déploiement, opérations, sécurité, DevOps et dépannage. Essai gratuit.",
      es: "Prepara CompTIA Cloud+ CV0-004 con preguntas explicadas sobre arquitectura cloud, despliegue, operaciones, seguridad, DevOps y resolución de problemas.",
    },
  },
  "comptia-itf-plus": {
    metaTitle: {
      it: "CompTIA Tech+ FC0-U71 (ex ITF+): quiz ed esame | CertifyQuiz",
      en: "CompTIA Tech+ Practice Test (FC0-U71, formerly ITF+)",
      fr: "CompTIA Tech+ FC0-U71 (ex-ITF+) : quiz et examen | CertifyQuiz",
      es: "CompTIA Tech+ FC0-U71 (antes ITF+): test gratis | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati a CompTIA Tech+ FC0-U71, l'esame che ha sostituito ITF+: quiz spiegati su infrastruttura, applicazioni, dati, sviluppo e sicurezza.",
      en: "Prepare for CompTIA Tech+ FC0-U71, the exam that replaced ITF+: explained questions on infrastructure, applications, data, development and security.",
      fr: "Préparez CompTIA Tech+ FC0-U71, l'examen qui a remplacé ITF+ : quiz expliqués sur l'infrastructure, les applications, les données et la sécurité.",
      es: "Prepara CompTIA Tech+ FC0-U71, el examen que sustituyó a ITF+: preguntas explicadas sobre infraestructura, aplicaciones, datos, desarrollo y seguridad.",
    },
  },
  "python-developer": {
    metaTitle: {
      it: "Quiz Python: preparazione alla certificazione | CertifyQuiz",
      en: "Python Certification Practice Test and Quiz | CertifyQuiz",
      fr: "Quiz Python : préparation à la certification | CertifyQuiz",
      es: "Test de Python: prepara la certificación | CertifyQuiz",
    },
    metaDescription: {
      it: "Metti alla prova il tuo Python con quiz spiegati su sintassi, strutture dati, funzioni, oggetti ed eccezioni. Utili per le certificazioni di base.",
      en: "Test your Python with explained questions on syntax, data structures, functions, objects and exceptions. Useful for entry-level certifications.",
      fr: "Testez votre niveau en Python avec des quiz expliqués : syntaxe, structures de données, fonctions, objets et exceptions. Utile pour les certifications de base.",
      es: "Pon a prueba tu Python con preguntas explicadas sobre sintaxis, estructuras de datos, funciones, objetos y excepciones. Útil para certificaciones iniciales.",
    },
  },
  "security-plus": {
    metaTitle: {
      it: "CompTIA Security+ SY0-701: quiz e simulazione | CertifyQuiz",
      en: "CompTIA Security+ Practice Test (SY0-701) | CertifyQuiz",
      fr: "CompTIA Security+ SY0-701 : quiz et examen blanc | CertifyQuiz",
      es: "CompTIA Security+ SY0-701: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Allenati per CompTIA Security+ SY0-701 con quiz spiegati su minacce, architettura, operazioni e governance, più una simulazione a tempo. Inizia gratis.",
      en: "Practice for CompTIA Security+ SY0-701 with explained questions on threats, architecture, operations and governance, plus a timed simulation. Start free.",
      fr: "Entraînez-vous pour CompTIA Security+ SY0-701 avec des quiz expliqués : menaces, architecture, opérations et gouvernance, plus un examen chronométré.",
      es: "Practica para CompTIA Security+ SY0-701 con preguntas explicadas sobre amenazas, arquitectura, operaciones y gobernanza, más un simulacro cronometrado.",
    },
  },
  "psm-i": {
    metaTitle: {
      it: "PSM I: quiz e simulazione Scrum Master | CertifyQuiz",
      en: "PSM I Practice Test: Professional Scrum Master | CertifyQuiz",
      fr: "PSM I : quiz et examen blanc Scrum Master | CertifyQuiz",
      es: "PSM I: test y simulacro de Scrum Master | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati a Professional Scrum Master I con quiz spiegati su framework Scrum, team, eventi, artefatti e gestione del prodotto. Inizia gratis.",
      en: "Prepare for Professional Scrum Master I with explained questions on the Scrum framework, teams, events, artifacts and product management. Start free.",
      fr: "Préparez Professional Scrum Master I avec des quiz expliqués : cadre Scrum, équipes, événements, artefacts et gestion du produit. Essai gratuit.",
      es: "Prepara Professional Scrum Master I con preguntas explicadas sobre el marco Scrum, equipos, eventos, artefactos y gestión del producto. Empieza gratis.",
    },
  },
  "microsoft-ai": {
    metaTitle: {
      it: "AI-901: quiz e simulazione Azure AI Fundamentals | CertifyQuiz",
      en: "AI-901 Practice Test: Azure AI Fundamentals | CertifyQuiz",
      fr: "AI-901 : quiz et examen blanc Azure AI | CertifyQuiz",
      es: "AI-901: test y simulacro Azure AI Fundamentals | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati all'esame Microsoft AI-901, che ha sostituito AI-900, con quiz spiegati su concetti AI, AI responsabile e AI generativa. Inizia gratis.",
      en: "Prepare for Microsoft AI-901, the exam that replaced AI-900, with explained questions on AI concepts, responsible AI and generative AI. Start free.",
      fr: "Préparez l'examen Microsoft AI-901, qui remplace l'AI-900 : quiz expliqués sur les concepts d'IA, l'IA responsable et l'IA générative. Essai gratuit.",
      es: "Prepara el examen Microsoft AI-901, que sustituye a AI-900, con preguntas explicadas sobre conceptos de IA, IA responsable e IA generativa. Empieza gratis.",
    },
  },
  "aws-ai-practitioner": {
    metaTitle: {
      it: "AWS AI Practitioner AIF-C01: quiz ed esame | CertifyQuiz",
      en: "AWS AI Practitioner Practice Test (AIF-C01) | CertifyQuiz",
      fr: "AWS AI Practitioner AIF-C01 : quiz et examen | CertifyQuiz",
      es: "AWS AI Practitioner AIF-C01: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Allenati per AWS Certified AI Practitioner AIF-C01 con quiz spiegati su AI, machine learning, AI generativa, Amazon Bedrock e sicurezza. Inizia gratis.",
      en: "Practice for AWS Certified AI Practitioner AIF-C01 with explained questions on AI, ML, generative AI, Amazon Bedrock and security. Start free.",
      fr: "Entraînez-vous pour AWS Certified AI Practitioner AIF-C01 : quiz expliqués sur l'IA, le machine learning, Amazon Bedrock et la sécurité. Essai gratuit.",
      es: "Practica para AWS Certified AI Practitioner AIF-C01 con preguntas explicadas sobre IA, machine learning, Amazon Bedrock y seguridad. Empieza gratis.",
    },
  },
  "aws-developer-associate": {
    metaTitle: {
      it: "AWS Developer Associate: quiz e simulazione | CertifyQuiz",
      en: "AWS Developer Associate Practice Test | CertifyQuiz",
      fr: "AWS Developer Associate : quiz et examen blanc | CertifyQuiz",
      es: "AWS Developer Associate: test y simulacro | CertifyQuiz",
    },
    metaDescription: {
      it: "Quiz spiegati per AWS Certified Developer – Associate: sviluppo, sicurezza, CI/CD e risoluzione dei problemi. Con le differenze tra DVA-C02 e DVA-C03.",
      en: "Explained questions for AWS Certified Developer – Associate: development, security, CI/CD and troubleshooting. Includes what changed from DVA-C02 to DVA-C03.",
      fr: "Quiz expliqués pour AWS Certified Developer – Associate : développement, sécurité, CI/CD et dépannage. Avec les différences entre DVA-C02 et DVA-C03.",
      es: "Preguntas explicadas para AWS Certified Developer – Associate: desarrollo, seguridad, CI/CD y diagnóstico. Con las diferencias entre DVA-C02 y DVA-C03.",
    },
  },
  ceh: {
    metaTitle: {
      it: "CEH 312-50: quiz e simulazione da 125 domande | CertifyQuiz",
      en: "CEH Practice Exam: 312-50 Quiz and Simulation | CertifyQuiz",
      fr: "CEH 312-50 : quiz et examen blanc de 125 questions | CertifyQuiz",
      es: "CEH 312-50: test y simulacro de 125 preguntas | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati al CEH con quiz spiegati e una simulazione a tempo: ricognizione, attacchi di rete e web, malware, cloud e contromisure. Inizia gratis.",
      en: "Prepare for the CEH with explained questions and a timed simulation: recon, network and web attacks, malware, cloud and countermeasures. Start free.",
      fr: "Préparez le CEH avec des quiz expliqués et un examen chronométré : reconnaissance, attaques réseau et web, malwares, cloud et défenses. Essai gratuit.",
      es: "Prepara el CEH con preguntas explicadas y un simulacro con tiempo: reconocimiento, ataques de red y web, malware, cloud y defensas. Empieza gratis.",
    },
  },
  "nvidia-generative-ai-llm": {
    metaTitle: {
      it: "NVIDIA NCA-GENL: quiz su AI generativa e LLM | CertifyQuiz",
      en: "NVIDIA NCA-GENL Practice Test: Generative AI | CertifyQuiz",
      fr: "NVIDIA NCA-GENL : quiz IA générative et LLM | CertifyQuiz",
      es: "NVIDIA NCA-GENL: test de IA generativa y LLM | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati all'esame NVIDIA NCA-GENL con quiz spiegati su modelli linguistici, prompt engineering, RAG, fine-tuning ed etica dell'AI. Inizia gratis.",
      en: "Prepare for the NVIDIA NCA-GENL exam with explained questions on LLMs, prompt engineering, RAG, fine-tuning and AI ethics. Start free.",
      fr: "Préparez l'examen NVIDIA NCA-GENL avec des quiz expliqués sur les LLM, le prompt engineering, le RAG, le fine-tuning et l'éthique de l'IA. Essai gratuit.",
      es: "Prepara el examen NVIDIA NCA-GENL con preguntas explicadas sobre LLM, ingeniería de prompts, RAG, ajuste fino y ética de la IA. Empieza gratis.",
    },
  },
  pmp: {
    metaTitle: {
      it: "Esame PMP: quiz spiegati e simulazione | CertifyQuiz",
      en: "PMP Practice Test: Exam Questions Explained | CertifyQuiz",
      fr: "Examen PMP : quiz expliqués et entraînement | CertifyQuiz",
      es: "Examen PMP: test y preguntas en español | CertifyQuiz",
    },
    metaDescription: {
      it: "Allenati per la certificazione PMP con quiz spiegati su persone, processi, ambiente di business, approcci agili e ibridi, rischi e governance.",
      en: "Practice for the PMP certification with explained questions on people, process, business environment, agile and hybrid approaches, risk and governance.",
      fr: "Entraînez-vous pour la certification PMP avec des quiz expliqués : personnes, processus, environnement métier, approches agiles, risques et gouvernance.",
      es: "Prepara el examen PMP de PMI con preguntas explicadas en español: personas, procesos, entorno empresarial, enfoques ágiles e híbridos, riesgos y gobernanza.",
    },
  },
  icdl: {
    metaTitle: {
      it: "ICDL (ex ECDL): quiz e simulazioni per modulo | CertifyQuiz",
      en: "ICDL (ECDL) Practice Tests and Quizzes | CertifyQuiz",
      fr: "ICDL (ex-PCIE) : tests et QCM gratuits | CertifyQuiz",
      es: "ICDL (antes ECDL): tests y simulacros | CertifyQuiz",
    },
    metaDescription: {
      it: "Preparati alla ICDL, l'ex ECDL, con quiz spiegati su computer, documenti, fogli di calcolo, presentazioni, collaborazione online e sicurezza. Inizia gratis.",
      en: "Prepare for ICDL (formerly ECDL) with explained questions on computer basics, documents, spreadsheets, presentations and IT security. Start free.",
      fr: "Préparez la certification ICDL (ex-PCIE) avec des QCM expliqués : traitement de texte, tableur, présentation, web et sécurité. Commencez gratuitement.",
      es: "Prepara la certificación ICDL (antes ECDL) con preguntas explicadas sobre documentos, hojas de cálculo, presentaciones, web y seguridad. Empieza gratis.",
    },
  },
  "cybersecurity-foundations": {
    metaTitle: {
      it: "Cybersecurity Foundations: basi e quiz | CertifyQuiz",
      en: "Cybersecurity Foundations: Basics Quiz | CertifyQuiz",
      fr: "Cybersecurity Foundations : bases et quiz | CertifyQuiz",
      es: "Cybersecurity Foundations: bases y test | CertifyQuiz",
    },
    metaDescription: {
      it: "Impara le basi della cybersecurity con quiz spiegati su phishing, malware, password, protezione dei dati e reti. Per chi parte da zero.",
      en: "Learn cybersecurity basics with explained questions on phishing, malware, passwords, data protection and networks. For complete beginners. Start free.",
      fr: "Apprenez les bases de la cybersécurité avec des quiz expliqués : phishing, malwares, mots de passe, données et réseaux. Pour débutants.",
      es: "Aprende las bases de la ciberseguridad con preguntas explicadas sobre phishing, malware, contraseñas, datos y redes. Para empezar de cero.",
    },
  },
  "networking-foundations": {
    metaTitle: {
      it: "Networking Foundations: basi e quiz | CertifyQuiz",
      en: "Networking Foundations: Basics Quiz | CertifyQuiz",
      fr: "Networking Foundations : bases et quiz | CertifyQuiz",
      es: "Networking Foundations: bases y test | CertifyQuiz",
    },
    metaDescription: {
      it: "Impara le basi delle reti con quiz spiegati su indirizzi IP, modello OSI, router, switch, Wi-Fi e diagnosi. Per chi parte da zero.",
      en: "Learn networking basics with explained questions on IP addressing, the OSI model, routers, switches and Wi-Fi. For complete beginners. Start free.",
      fr: "Apprenez les bases des réseaux avec des quiz expliqués : adressage IP, modèle OSI, routeurs, commutateurs et Wi-Fi. Pour débutants.",
      es: "Aprende las bases de las redes con preguntas explicadas sobre direcciones IP, modelo OSI, routers, switches y Wi-Fi. Para empezar de cero.",
    },
  },
  "virtualization-foundations": {
    metaTitle: {
      it: "Virtualization Foundations: basi e quiz | CertifyQuiz",
      en: "Virtualization Foundations: Basics Quiz | CertifyQuiz",
      fr: "Virtualization Foundations : bases et quiz | CertifyQuiz",
      es: "Virtualization Foundations: bases y test | CertifyQuiz",
    },
    metaDescription: {
      it: "Impara le basi della virtualizzazione con quiz spiegati su macchine virtuali, hypervisor, snapshot e storage. Per chi parte da zero.",
      en: "Learn virtualization basics with explained questions on virtual machines, hypervisors, snapshots and storage. For complete beginners. Start free.",
      fr: "Apprenez les bases de la virtualisation avec des quiz expliqués : machines virtuelles, hyperviseurs, snapshots et stockage. Pour débutants.",
      es: "Aprende las bases de la virtualización con preguntas explicadas sobre máquinas virtuales, hipervisores, snapshots y almacenamiento. Para empezar de cero.",
    },
  },
  "data-analytics-foundations": {
    metaTitle: {
      it: "Data Analytics Foundations: basi e quiz | CertifyQuiz",
      en: "Data Analytics Foundations: Basics Quiz | CertifyQuiz",
      fr: "Data Analytics Foundations : bases et quiz | CertifyQuiz",
      es: "Data Analytics Foundations: bases y test | CertifyQuiz",
    },
    metaDescription: {
      it: "Impara le basi dell'analisi dei dati con quiz spiegati su KPI, dashboard, SQL, Power BI e visualizzazione. Per chi parte da zero.",
      en: "Learn data analytics basics with explained questions on KPIs, dashboards, SQL, Power BI and visualization. For complete beginners. Start free.",
      fr: "Apprenez les bases de l'analyse de données avec des quiz expliqués : KPI, tableaux de bord, SQL, Power BI et visualisation. Pour débutants.",
      es: "Aprende las bases del análisis de datos con preguntas explicadas sobre KPI, dashboards, SQL, Power BI y visualización. Para empezar de cero.",
    },
  },
  "programming-foundations": {
    metaTitle: {
      it: "Programming Foundations: basi e quiz | CertifyQuiz",
      en: "Programming Foundations: Basics Quiz | CertifyQuiz",
      fr: "Programming Foundations : bases et quiz | CertifyQuiz",
      es: "Programming Foundations: bases y test | CertifyQuiz",
    },
    metaDescription: {
      it: "Impara le basi della programmazione con quiz spiegati su variabili, condizioni, cicli, funzioni e logica. Per chi parte da zero.",
      en: "Learn programming basics with explained questions on variables, conditions, loops, functions and logic. For complete beginners. Start free.",
      fr: "Apprenez les bases de la programmation avec des quiz expliqués : variables, conditions, boucles, fonctions et logique. Pour débutants.",
      es: "Aprende las bases de la programación con preguntas explicadas sobre variables, condiciones, bucles, funciones y lógica. Para empezar de cero.",
    },
  },
  "project-management-foundations": {
    metaTitle: {
      it: "Project Management Foundations: quiz | CertifyQuiz",
      en: "Project Management Foundations: Quiz Basics | CertifyQuiz",
      fr: "Project Management Foundations : quiz de base | CertifyQuiz",
      es: "Project Management Foundations: test básico | CertifyQuiz",
    },
    metaDescription: {
      it: "Impara le basi del project management con quiz spiegati su ambito, tempi, costi, rischi, stakeholder e Agile. Per chi parte da zero.",
      en: "Learn project management basics with explained questions on scope, time, cost, risk, stakeholders and Agile. For complete beginners. Start free.",
      fr: "Apprenez les bases de la gestion de projet avec des quiz expliqués : périmètre, délais, coûts, risques et Agile. Pour débutants.",
      es: "Aprende las bases de la gestión de proyectos con preguntas explicadas sobre alcance, plazos, costes, riesgos y Agile. Para empezar de cero.",
    },
  },
};
