// src/certifications/data/index.ts
import type { CertificationData } from "../types";
import { P1_LANDING_OVERRIDES } from "../editorial/p1-landing-overrides";
import { SEO_META } from "../editorial/seo-meta";
import { IDS_BY_SLUG } from "@/lib/cert-ids";
export { IDS_BY_SLUG } from "@/lib/cert-ids";

/* ---------------------------------------------------------------------
 * 📦 Import singoli moduli certificazione
 * -------------------------------------------------------------------*/
import AWSCloudPractitioner from "./AWSCloudPractitioner";
import AWSSolutionsArchitect from "./AWSSolutionsArchitect";
import CCNA from "./CCNA";
import CCST from "./CCST";
import CEH from "./CEH";
import CiscoCCSTNetworking from "./CiscoCCSTNetworking";
import CiscoCCSTSecurity from "./CiscoCCSTSecurity";
import CISSP from "./CISSP";
import CompTIACloudPlus from "./CompTIACloudPlus";
import CompTIA_A_Plus from "./CompTIA_A_Plus";
import CompTIA_ITF_Plus from "./CompTIA_ITF_Plus";
import CSharpCertification from "./CSharpCertification";
import ICDL from "./ICDL";
import EIPASS from "./EIPASS";
import EipassStandard from "./eipass-standard";
import F5 from "./F5";
import GoogleCloud from "./GoogleCloud";
import GoogleTensorFlowDeveloper from "./GoogleTensorFlowDeveloper";
import IBMCloudV5 from "./IBMCloudV5";
import ISC2_CC from "./ISC2_CC";
import JavaScriptDeveloper from "./JavaScriptDeveloper";
import JavaSE from "./JavaSE";
import JNCIE from "./JNCIE";
import MicrosoftAIFundamentals from "./MicrosoftAIFundamentals";
import MicrosoftAzureFundamentals from "./MicrosoftAzureFundamentals";
import MicrosoftSQLServer from "./MicrosoftSQLServer";
import MicrosoftVirtualization from "./MicrosoftVirtualization";
import AzureAI102 from "./azure-ai-102";
import MongoDBDeveloper from "./MongoDBDeveloper";
import MySQLCertification from "./MySQLCertification";
import NetworkPlus from "./NetworkPlus";
import OracleDatabaseSQL from "./OracleDatabaseSQL";
import PEKIT from "./PEKIT";
import PythonDeveloper from "./PythonDeveloper";
import SecurityPlus from "./SecurityPlus";
import PenTestPlus from "./PenTestPlus";
import VMwareVCP from "./VMwareVCP";
import GoogleCloudDigitalLeader from "./google-cloud-digital-leader";
import AWSAIPractitioner from "./aws-ai-practitioner";
import AIFoundations from "./ai-foundations";
import ITIL4Foundation from "./ITIL4Foundation";
import NvidiaGenerativeAI from "./NvidiaGenerativeAI";
import CCNPEnterprise from "./CCNPEnterprise";
import KubernetesKCNA from "./KubernetesKCNA";
import PMP from "./PMP";
import PSMI from "./PSMI";
// 🔽 AGGIUNGI QUESTI IMPORT sotto gli altri import

import NetworkingFoundations from "./networking-foundations";
import CloudFoundations from "./cloud-foundations";
import CybersecurityFoundations from "./cybersecurity-foundations";
import DatabaseFoundations from "./database-foundations";
import ProgrammingFoundations from "./programming-foundations";
import VirtualizationFoundations from "./virtualization-foundations";
import ProjectManagementFoundations from "./project-management-foundations";
import DataAnalyticsFoundations from "./data-analytics-foundations";
import PL300PowerBIDataAnalyst from "./PL300PowerBIDataAnalyst";
import DP900AzureDataFundamentals from "./DP900AzureDataFundamentals";
import AWSDeveloperAssociate from "./aws-developer-associate";
import SalesforcePlatformAdministrator from "./salesforce-platform-administrator";
import AZ802 from "./az-802";
import LFS101 from "./lfs101";
import AppleDeviceSupport from "./apple-device-support";
import PLCFundamentals from "./plc-fundamentals";

/* ---------------------------------------------------------------------
 * 🧩 Registro principale
 * -------------------------------------------------------------------*/

const RAW_CERTS = [
  AWSCloudPractitioner,
  AWSSolutionsArchitect,
  CCNA,
  CCST,
  CEH,
  CiscoCCSTNetworking,
  CiscoCCSTSecurity,          // slug: "cisco-ccst-cybersecurity"
  CISSP,
  CompTIACloudPlus,           // slug: "comptia-cloud-plus"
  CompTIA_A_Plus,             // slug: "comptia-a-plus"
  CompTIA_ITF_Plus,           // slug: "comptia-itf-plus"
  CSharpCertification,        // slug: "csharp"
  ICDL,                       // slug: "icdl"
  EIPASS,                     // slug: "eipass"
  F5,                         // slug: "f5"
  GoogleCloud,                // slug: "google-cloud"
  GoogleTensorFlowDeveloper,  // slug: "tensorflow"
  IBMCloudV5,                 // slug: "ibm-cloud-v5"
  ISC2_CC,                    // slug: "isc2-cc"
  JavaScriptDeveloper,        // slug: "javascript-developer"
  JavaSE,                     // slug: "java-se"
  JNCIE,                      // slug: "jncie"
  MicrosoftAIFundamentals,    // slug: "microsoft-ai-fundamentals"
  MicrosoftAzureFundamentals, // slug: "microsoft-azure-fundamentals"
  MicrosoftSQLServer,         // slug: "microsoft-sql-server"
  MicrosoftVirtualization,    // slug: "microsoft-virtualization"
  AzureAI102,                 // slug: "azure-ai-102-ai-engineer-associate"
  MongoDBDeveloper,           // slug: "mongodb-developer"
  MySQLCertification,         // slug: "mysql"
  NetworkPlus,                // slug: "network-plus"
  OracleDatabaseSQL,          // slug: "oracle-database-sql"
  PEKIT,                      // slug: "pekit"
  PythonDeveloper,            // slug: "python-developer"
  SecurityPlus,
  PenTestPlus,               // slug: "security-plus"
  VMwareVCP,                  // slug: "vmware-vcp"
  GoogleCloudDigitalLeader,   // slug: "google-cloud-digital-leader"
  AWSAIPractitioner,          // slug: "aws-ai-practitioner"
  AIFoundations,              // slug: "ai-foundations"
  ITIL4Foundation,            // slug: "itil-4-foundation"
  NvidiaGenerativeAI,         // slug: "nvidia-generative-ai-llm"
  CCNPEnterprise,             // slug: "ccnp-enterprise"
  KubernetesKCNA,             // slug: "kcna-kubernetes-cloud-native"
  PMP,                        // slug: "pmp"
  PSMI,                       // slug: "psm-i"
  // 🔽 AGGIUNGI QUESTI ELEMENTI in fondo a RAW_CERTS

  NetworkingFoundations,
  CloudFoundations,
  CybersecurityFoundations,
  DatabaseFoundations,
  ProgrammingFoundations,
  VirtualizationFoundations,
  ProjectManagementFoundations,
  DataAnalyticsFoundations,
  PL300PowerBIDataAnalyst,
  DP900AzureDataFundamentals,
  AWSDeveloperAssociate,      // slug: "aws-developer-associate"
  SalesforcePlatformAdministrator,
  AZ802,                      // slug: "az-802" — publicationStatus: "planned"
  LFS101,                     // slug: "lfs101" — publicationStatus: "planned"
  AppleDeviceSupport,         // slug: "apple-device-support" — publicationStatus: "planned"
  PLCFundamentals,            // slug: "plc-fundamentals" — launched in EN/IT (id 75), still ROLLOUT_NOINDEX
  EipassStandard,             // slug: "eipass-standard" — publicationStatus: "planned", IT only, no DB id yet
] as const;

/**
 * Applica l'overlay degli ID (dal DB) agli oggetti certificazione.
 */
export const CERTS: ReadonlyArray<CertificationData> = RAW_CERTS.map((c) => ({
  ...c,
  // Revisione editoriale 2026-10-04: sostituisce i campi indicati (vedi l'overlay).
  ...(P1_LANDING_OVERRIDES[c.slug] ?? {}),
  ...(SEO_META[c.slug] ?? {}),
  id: IDS_BY_SLUG[c.slug] ?? undefined,
}));

/* ---------------------------------------------------------------------
 * 🧭 Utility e lookup
 * -------------------------------------------------------------------*/

export const CERT_SLUGS: ReadonlyArray<string> = CERTS.map((c) => c.slug);

export const CERTS_BY_SLUG: Record<string, CertificationData> =
  Object.fromEntries(CERTS.map((c) => [c.slug, c]));

// Alias slug DB → slug registry
CERTS_BY_SLUG["microsoft-csharp"] = CERTS_BY_SLUG["csharp"];


/** Mini check anti-duplicati + id mancanti (solo in dev) */
if (process.env.NODE_ENV !== "production") {
  const seen = new Set<string>();
  for (const s of CERT_SLUGS) {
    if (seen.has(s)) {
      console.warn(`[certs] Duplicate slug found: ${s}`);
    }
    seen.add(s);
  }
  for (const c of CERTS) {
    if (typeof c.id !== "number") {
      console.warn(`[certs] Missing DB id for slug: "${c.slug}"`);
    }
  }
}

export default CERTS;
