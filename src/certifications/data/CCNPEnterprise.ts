// src/certifications/data/CCNPEnterprise.ts

const CCNP_ENTERPRISE = {
  slug: "ccnp-enterprise",
  imageUrl: "/images/certifications/ccnp-enterprise.png",
  officialUrl: "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html",

  // Verificato il 2026-08-04 sul documento ufficiale Cisco (Exam Topics v1.2).
  // CCNP Enterprise richiede l'esame Core (uguale per tutti, qui documentato)
  // PIÙ un esame di concentrazione a scelta: non esiste una coppia fissa, quindi
  // non viene rappresentato come per CompTIA A+.
  examBlueprint: {
    examName: "Implementing Cisco Enterprise Network Core Technologies (ENCOR)",
    examCode: "350-401",
    examVersion: "v1.2",
    provider: "Cisco",
    officialSourceName: "ENCOR 350-401 v1.2 — Exam Topics",
    officialSourceUrl:
      "https://learningcontent.cisco.com/documents/marketing/exam-topics/350-401-ENCORE-v1.2.pdf",
    officialExamPageUrl:
      "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html",
    lastVerifiedAt: "2026-08-04",
    note: {
      it: "La certificazione CCNP Enterprise richiede anche il superamento di un esame di concentrazione a scelta tra ENARSI, ENSDWI, ENSLD, ENAUTO, ENCC ed ENNA. Gli esami wireless ENWLSD ed ENWLSI non fanno più parte del percorso.",
      en: "CCNP Enterprise also requires one concentration exam of your choice: ENARSI, ENSDWI, ENSLD, ENAUTO, ENCC or ENNA. The wireless exams ENWLSD and ENWLSI are no longer part of this track.",
      fr: "La certification CCNP Enterprise exige aussi un examen de concentration au choix : ENARSI, ENSDWI, ENSLD, ENAUTO, ENCC ou ENNA. Les examens sans fil ENWLSD et ENWLSI ne font plus partie de ce parcours.",
      es: "La certificación CCNP Enterprise exige además un examen de concentración a elegir entre ENARSI, ENSDWI, ENSLD, ENAUTO, ENCC y ENNA. Los exámenes inalámbricos ENWLSD y ENWLSI ya no forman parte de esta ruta.",
    },
    domains: [
      { name: "Architecture", percentage: 15 },
      { name: "Virtualization", percentage: 10 },
      { name: "Infrastructure", percentage: 30 },
      { name: "Network Assurance", percentage: 10 },
      { name: "Security", percentage: 20 },
      { name: "Automation and Artificial Intelligence", percentage: 15 },
    ],
  },

  title: {
    it: "CCNP Enterprise",
    en: "CCNP Enterprise",
    fr: "CCNP Enterprise",
    es: "CCNP Enterprise",
  },
  level: { it: "Avanzato", en: "Advanced", fr: "Avancé", es: "Avanzado" },
  description: {
    it: "La certificazione Cisco CCNP Enterprise valida competenze avanzate nella progettazione, implementazione e gestione di reti enterprise, incluse architetture SD-WAN, automazione e troubleshooting.",
    en: "The Cisco CCNP Enterprise certification validates advanced skills in designing, implementing and managing enterprise networks, including SD-WAN architectures, automation and troubleshooting.",
    fr: "La certification Cisco CCNP Enterprise valide des compétences avancées dans la conception, l'implémentation et la gestion de réseaux d'entreprise, incluant SD-WAN, automatisation et dépannage.",
    es: "La certificación Cisco CCNP Enterprise valida habilidades avanzadas en diseño, implementación y gestión de redes empresariales, incluyendo SD-WAN, automatización y resolución de problemas.",
  },
  metaTitle: {
    en: "CCNP Enterprise — Practice Test & Exam Prep 2026 | CertifyQuiz",
    it: "CCNP Enterprise in Italiano — Quiz e Simulazione Esame 2026",
    fr: "Cisco CCNP Enterprise : QCM et préparation à l’examen",
    es: "CCNP Enterprise en Español — Quiz y Examen de Práctica 2026",
  },
  metaDescription: {
    en: "Prepare for CCNP Enterprise with practice questions on advanced routing, switching, SD-WAN, automation and network security. Start free!",
    it: "Preparati al CCNP Enterprise con domande su routing avanzato, switching, SD-WAN, automazione e sicurezza di rete. Inizia gratis!",
    fr: "Entraînez-vous au CCNP Enterprise avec des QCM en français sur le routage, la commutation, le SD-WAN, l’automatisation et la sécurité réseau.",
    es: "Prepárate para el CCNP Enterprise con preguntas sobre routing avanzado, switching, SD-WAN, automatización y seguridad de red. ¡Empieza gratis!",
  },
  topics: [
    {
      title: { it: "Architettura di rete enterprise", en: "Enterprise Network Architecture", fr: "Architecture réseau d'entreprise", es: "Arquitectura de red empresarial" },
      slug: { it: "ccnp-architettura", en: "ccnp-enterprise-architecture", fr: "ccnp-architecture-reseau", es: "ccnp-arquitectura-red" },
    },
    {
      title: { it: "Routing avanzato", en: "Advanced Routing", fr: "Routage avancé", es: "Routing avanzado" },
      slug: { it: "ccnp-routing-avanzato", en: "ccnp-advanced-routing", fr: "ccnp-routage-avance", es: "ccnp-routing-avanzado" },
    },
    {
      title: { it: "Switching e VLAN", en: "Switching & VLAN", fr: "Switching et VLAN", es: "Switching y VLAN" },
      slug: { it: "ccnp-switching-vlan", en: "ccnp-switching-vlan", fr: "ccnp-switching-vlan", es: "ccnp-switching-vlan" },
    },
    {
      title: { it: "Sicurezza di rete", en: "Network Security", fr: "Sécurité réseau", es: "Seguridad de red" },
      slug: { it: "ccnp-sicurezza", en: "ccnp-network-security", fr: "ccnp-securite-reseau", es: "ccnp-seguridad-red" },
    },
    {
      title: { it: "Servizi infrastrutturali", en: "Infrastructure Services", fr: "Services d'infrastructure", es: "Servicios de infraestructura" },
      slug: { it: "ccnp-servizi", en: "ccnp-infrastructure-services", fr: "ccnp-services-infrastructure", es: "ccnp-servicios-infraestructura" },
    },
    {
      title: { it: "Automazione di rete", en: "Network Automation", fr: "Automatisation réseau", es: "Automatización de red" },
      slug: { it: "ccnp-automazione", en: "ccnp-automation", fr: "ccnp-automatisation", es: "ccnp-automatizacion" },
    },
    {
      title: { it: "Troubleshooting", en: "Troubleshooting", fr: "Dépannage", es: "Resolución de problemas" },
      slug: { it: "ccnp-troubleshooting", en: "ccnp-troubleshooting", fr: "ccnp-depannage", es: "ccnp-troubleshooting-redes" },
    },
    {
      title: { it: "SD-WAN", en: "SD-WAN", fr: "SD-WAN", es: "SD-WAN" },
      slug: { it: "ccnp-sdwan", en: "ccnp-sdwan", fr: "ccnp-sdwan", es: "ccnp-sdwan" },
    },
  ],

  extraContent: {
    learn: {
      it: [
        "Progettare e implementare reti enterprise complesse.",
        "Configurare routing avanzato con OSPF, EIGRP e BGP.",
        "Gestire architetture SD-WAN e overlay networks.",
        "Automatizzare la rete con Python e Ansible.",
        "Diagnosticare e risolvere problemi di rete avanzati.",
      ],
      en: [
        "Design and implement complex enterprise networks.",
        "Configure advanced routing with OSPF, EIGRP and BGP.",
        "Manage SD-WAN architectures and overlay networks.",
        "Automate networking with Python and Ansible.",
        "Diagnose and resolve advanced network issues.",
      ],
      fr: [
        "Concevoir et implémenter des réseaux d'entreprise complexes.",
        "Configurer le routage avancé avec OSPF, EIGRP et BGP.",
        "Gérer les architectures SD-WAN.",
        "Automatiser le réseau avec Python et Ansible.",
        "Diagnostiquer et résoudre des problèmes réseau avancés.",
      ],
      es: [
        "Diseñar e implementar redes empresariales complejas.",
        "Configurar routing avanzado con OSPF, EIGRP y BGP.",
        "Gestionar arquitecturas SD-WAN.",
        "Automatizar la red con Python y Ansible.",
        "Diagnosticar y resolver problemas de red avanzados.",
      ],
    },
    examReference: {
      it: [{ text: "ENCOR 350-401 — Pagina ufficiale Cisco", url: "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html" }],
      en: [{ text: "ENCOR 350-401 — Official Cisco page", url: "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html" }],
      fr: [{ text: "ENCOR 350-401 — Page officielle Cisco", url: "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html" }],
      es: [{ text: "ENCOR 350-401 — Página oficial Cisco", url: "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccnp-enterprise/index.html" }],
    },
    whyChoose: {
      it: [
        "Certificazione Cisco di livello professional molto richiesta.",
        "Apre porte a ruoli da network engineer senior.",
        "Prerequisito per percorsi verso CCIE.",
        "Copre tecnologie moderne: SD-WAN, automazione, cloud networking.",
        "Riconosciuta globalmente da grandi aziende e system integrator.",
      ],
      en: [
        "Highly sought-after Cisco professional-level certification.",
        "Opens doors to senior network engineer roles.",
        "Prerequisite for paths toward CCIE.",
        "Covers modern technologies: SD-WAN, automation, cloud networking.",
        "Globally recognized by large enterprises and system integrators.",
      ],
      fr: [
        "Certification Cisco de niveau professionnel très demandée.",
        "Ouvre des portes à des rôles d'ingénieur réseau senior.",
        "Prérequis pour le parcours CCIE.",
        "Couvre les technologies modernes : SD-WAN, automatisation.",
        "Reconnue mondialement par les grandes entreprises.",
      ],
      es: [
        "Certificación Cisco de nivel profesional muy demandada.",
        "Abre puertas a roles de ingeniero de red senior.",
        "Prerrequisito para el camino hacia CCIE.",
        "Cubre tecnologías modernas: SD-WAN, automatización.",
        "Reconocida globalmente por grandes empresas.",
      ],
    },
    faq: {
      it: [
        { q: "Serve il CCNA per fare il CCNP?", a: "Non è obbligatorio ma è fortemente consigliato." },
        { q: "Quanti esami servono?", a: "Un esame core (ENCOR) più un esame concentration a scelta." },
        { q: "Come preparo l'esame?", a: "Studia con Cisco NetAcad e pratica con i quiz di CertifyQuiz." },
      ],
      en: [
        { q: "Is CCNA required for CCNP?", a: "Not mandatory but strongly recommended." },
        { q: "How many exams are needed?", a: "One core exam (ENCOR) plus one concentration exam of your choice." },
        { q: "How to prepare?", a: "Study with Cisco NetAcad and practice with CertifyQuiz quizzes." },
      ],
      fr: [
        { q: "Le CCNA est-il requis ?", a: "Pas obligatoire mais fortement recommandé." },
        { q: "Combien d'examens ?", a: "Un examen core (ENCOR) + un examen de concentration." },
        { q: "Comment préparer ?", a: "Cisco NetAcad + quiz CertifyQuiz." },
      ],
      es: [
        { q: "¿Se requiere el CCNA?", a: "No es obligatorio pero sí muy recomendable." },
        { q: "¿Cuántos exámenes se necesitan?", a: "Un examen core (ENCOR) más uno de concentración." },
        { q: "¿Cómo prepararse?", a: "Cisco NetAcad + cuestionarios de CertifyQuiz." },
      ],
    },
  },

  quizRoute: {
    it: "/it/quiz/ccnp-enterprise",
    en: "/en/quiz/ccnp-enterprise",
    fr: "/fr/quiz/ccnp-enterprise",
    es: "/es/quiz/ccnp-enterprise",
  },
  backRoute: {
    it: "/it/certificazioni",
    en: "/certifications",
    fr: "/fr/certifications",
    es: "/es/certificaciones",
  },
} as const;

export default CCNP_ENTERPRISE;
