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
};
