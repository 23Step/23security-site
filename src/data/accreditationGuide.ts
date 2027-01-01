import profilesCatalogRaw from "./profiles-catalog.json";
import type { TestingProfileCatalogEntry } from "../types";

export type StackLayerId =
  | "client"
  | "apiAuth"
  | "logicAi"
  | "dataCrypto"
  | "supplyChain";

export type StackIntensity = 0 | 1 | 2 | 3;

export interface StackLayerMeta {
  id: StackLayerId;
  label: string;
  shortLabel: string;
  description: string;
  examples: string;
}

export const STACK_LAYERS: readonly StackLayerMeta[] = [
  {
    id: "client",
    label: "Client, Browser & Edge UI",
    shortLabel: "Client / UI",
    description: "Browser scripts, CSRF/XSS defenses, security headers, client token handling, and front-end trust boundaries.",
    examples: "CSP, CORS, XSS/CSRF, script integrity, cookie flags",
  },
  {
    id: "apiAuth",
    label: "API Gateway, Auth & Access Control",
    shortLabel: "API & Auth",
    description: "Authentication strength, MFA/OIDC federation, RBAC/ABAC, object-level authorization (BOLA/BFLA), and webhook verification.",
    examples: "JWT/OIDC, RBAC, IDOR/BOLA, step-up MFA, rate limits",
  },
  {
    id: "logicAi",
    label: "Business Logic & AI / Agentic Runtime",
    shortLabel: "Logic & AI",
    description: "Transaction invariants, race conditions, dual-control workflows, fail-closed error paths, prompt injection, and MCP/tool permissions.",
    examples: "TOCTOU races, fail-closed paths, prompt injection, MCP sandboxes",
  },
  {
    id: "dataCrypto",
    label: "Data, Cryptography & Audit Logs",
    shortLabel: "Data & Crypto",
    description: "Encryption algorithms, FIPS/key hygiene, tenant data isolation, zero-leakage of PAN/ePHI/secrets, and tamper-evident audit trails.",
    examples: "AEAD/FIPS crypto, PII/PAN/ePHI redaction, tenant isolation, audit logs",
  },
  {
    id: "supplyChain",
    label: "Supply Chain, CI/CD & Network Boundaries",
    shortLabel: "Supply Chain",
    description: "Dependency pinning, third-party integration trust, SSRF/cloud metadata pivots, egress containment, and hardened defaults.",
    examples: "Pinned deps, CI/CD injection, SSRF guards, segmentation",
  },
] as const;

export const INTENSITY_LABELS: Readonly<
  Record<StackIntensity, { label: string; short: string; color: string; bg: string; border: string }>
> = {
  0: {
    label: "Indirect / Minimal",
    short: "Indirect",
    color: "#64748b",
    bg: "rgba(148, 163, 184, 0.06)",
    border: "rgba(148, 163, 184, 0.14)",
  },
  1: {
    label: "Supporting Check",
    short: "Supporting",
    color: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.11)",
    border: "rgba(56, 189, 248, 0.28)",
  },
  2: {
    label: "High Scrutiny",
    short: "High",
    color: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.14)",
    border: "rgba(245, 158, 11, 0.35)",
  },
  3: {
    label: "Primary Focus",
    short: "Primary",
    color: "#10b981",
    bg: "rgba(16, 185, 129, 0.18)",
    border: "rgba(16, 185, 129, 0.45)",
  },
};

export interface LayerCoverageDetail {
  intensity: StackIntensity;
  checks: string;
}

export interface AccreditationGuideEntry {
  id: string;
  fullName: string;
  shortSubtitle: string;
  governingBody: string;
  jurisdiction: "Global" | "United States" | "United Kingdom" | "European Union" | "Hong Kong / APAC";
  rigorTier: "Baseline & Governance" | "Regulated & Deep Technical" | "Adversarial Threat-Led (TLPT)";
  whoAsksForIt: readonly string[];
  buyerSummary: string;
  riskPrevented: string;
  codeVerifiedScope: readonly string[];
  humanAssessorScope: readonly string[];
  pairsWellWith: readonly { id: string; note: string }[];
  stackCoverage: Record<StackLayerId, LayerCoverageDetail>;
}

export const ACCREDITATION_GUIDE: Readonly<Record<string, AccreditationGuideEntry>> = {
  crest: {
    id: "crest",
    fullName: "CREST Technical Security Assurance (OWASP + PTES)",
    shortSubtitle: "Broad web, API, authentication, and injection penetration-testing baseline",
    governingBody: "CREST International",
    jurisdiction: "Global",
    rigorTier: "Baseline & Governance",
    whoAsksForIt: ["Enterprise Security Teams", "Cyber Insurers", "B2B SaaS Buyers", "UK & Global Procurement"],
    buyerSummary:
      "Demonstrates broad, practical penetration-testing rigor across web endpoints, APIs, login flows, and cryptographic hygiene—the standard baseline most buyers expect before onboarding a SaaS vendor.",
    riskPrevented:
      "Catches bread-and-butter exploitable bugs such as SQL/NoSQL/OS injection, broken session handling, XSS/CSRF, SSRF, and exposed secrets.",
    codeVerifiedScope: [
      "Web & API injection sinks (SQL, NoSQL, OS command, SSRF, XSS, CSRF)",
      "Authentication, session lifecycle, and authorization boundary enforcement",
      "Cryptographic primitives, secret hygiene, error handling, and security headers",
    ],
    humanAssessorScope: [
      "Live production network probing and manual exploit chaining by a CREST-certified tester",
      "Social engineering, physical facility security, and formal CREST-stamped attestation letters",
    ],
    pairsWellWith: [
      { id: "soc2-type2", note: "Adds enterprise Trust Services operational controls" },
      { id: "owasp-asvs", note: "Deepens route-by-route verification rigor" },
    ],
    stackCoverage: {
      client: { intensity: 3, checks: "XSS/CSRF defenses, output encoding, cookies, and HTTP security headers" },
      apiAuth: { intensity: 3, checks: "Auth flows, session invalidation, RBAC/IDOR checks, and injection sinks" },
      logicAi: { intensity: 1, checks: "Basic workflow authorization bypasses and error-handling leaks" },
      dataCrypto: { intensity: 2, checks: "Cryptographic primitives, password hashing, and hardcoded secret detection" },
      supplyChain: { intensity: 1, checks: "SSRF sinks and obvious exposed admin/debug endpoints" },
    },
  },

  "fedramp-3pao": {
    id: "fedramp-3pao",
    fullName: "FedRAMP 3PAO (NIST SP 800-53 Rev 5 Cloud Controls)",
    shortSubtitle: "US federal cloud boundary isolation, FIPS crypto, and strict access controls",
    governingBody: "US GSA FedRAMP / NIST",
    jurisdiction: "United States",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["US Federal Agencies", "Defense & GovTech Primes", "Public-Sector Cloud Buyers"],
    buyerSummary:
      "Evaluates whether a cloud codebase enforces US federal security expectations—strict tenant boundary isolation, FIPS 140-3 aligned cryptography, least privilege, and tamper-evident audit logging.",
    riskPrevented:
      "Prevents cross-tenant data bleed, non-FIPS weak crypto usage, unlogged privileged actions, and compromised third-party build dependencies.",
    codeVerifiedScope: [
      "AC/IA least-privilege RBAC/ABAC and phishing-resistant multi-factor auth flows",
      "SC boundary isolation, TLS enforcement, and FIPS-approved cryptography hygiene",
      "AU tamper-evident audit logging without credential leakage and SI dependency integrity",
    ],
    humanAssessorScope: [
      "Accredited 3PAO Readiness Assessment Report (RAR) and Security Assessment Report (SAR)",
      "Continuous monitoring (ConMon), US-person operational controls, and Agency/JAB ATO authorization",
    ],
    pairsWellWith: [
      { id: "nist-sp-800-115", note: "Adds structured federal technical testing methodology" },
      { id: "soc2-type2", note: "Bridges commercial enterprise SaaS reviews alongside federal deals" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "Strict TLS transport hygiene and authenticated session boundaries" },
      apiAuth: { intensity: 3, checks: "AC/IA least-privilege RBAC/ABAC, MFA enforcement, and privilege separation" },
      logicAi: { intensity: 2, checks: "Fail-closed authorization invariants and boundary isolation between tenants" },
      dataCrypto: { intensity: 3, checks: "FIPS 140-3 approved algorithms, key hygiene, and tamper-evident AU audit logs" },
      supplyChain: { intensity: 3, checks: "SI software/dependency integrity, SBOM hygiene, and strict boundary isolation" },
    },
  },

  "ncsc-check": {
    id: "ncsc-check",
    fullName: "UK NCSC CHECK IT Health Check Baseline",
    shortSubtitle: "UK public-sector privilege escalation, hardening, and data segregation baseline",
    governingBody: "UK National Cyber Security Centre (NCSC)",
    jurisdiction: "United Kingdom",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["UK Central & Local Government", "NHS & Public Bodies", "UK Defense Suppliers"],
    buyerSummary:
      "Tests technical code hygiene against UK government IT Health Check expectations—focusing on lateral movement, privilege escalation, secure defaults, and protective monitoring.",
    riskPrevented:
      "Catches insecure default configs, exploitable privilege escalation paths, public API over-exposure, and missing protective telemetry.",
    codeVerifiedScope: [
      "Privilege escalation paths, lateral-movement vectors, and public API exposure",
      "Hardened secure-by-default configurations, TLS baselines, and sensitive data segregation",
      "Protective monitoring instrumentation and security event logging coverage",
    ],
    humanAssessorScope: [
      "Formal IT Health Check (ITHC) executed by an NCSC CHECK-approved Green/Amber company",
      "On-premise infrastructure testing and UK security-cleared personnel vetting",
    ],
    pairsWellWith: [
      { id: "cbest", note: "Adds UK financial sector adversarial red-team scenarios" },
      { id: "iso-27001", note: "Commonly required together in UK public-sector tenders" },
    ],
    stackCoverage: {
      client: { intensity: 2, checks: "Public-facing exposure hygiene, TLS enforcement, and browser security defaults" },
      apiAuth: { intensity: 3, checks: "Privilege escalation guards, lateral-movement paths, and admin API isolation" },
      logicAi: { intensity: 2, checks: "Insecure defaults, multi-role boundary transitions, and authorization edge cases" },
      dataCrypto: { intensity: 3, checks: "Data classification segregation, crypto baselines, and protective monitoring logs" },
      supplyChain: { intensity: 2, checks: "Hardened runtime defaults and internal/external service boundary segregation" },
    },
  },

  "nist-sp-800-115": {
    id: "nist-sp-800-115",
    fullName: "NIST SP 800-115 Technical Security Testing & Assessment",
    shortSubtitle: "Systematic US government technical attack-surface and vulnerability verification",
    governingBody: "NIST (US Dept. of Commerce)",
    jurisdiction: "United States",
    rigorTier: "Baseline & Governance",
    whoAsksForIt: ["US Enterprise & GovTech Buyers", "Federal Contractors", "Internal AppSec Teams"],
    buyerSummary:
      "Follows NIST’s canonical technical security testing methodology to systematically examine exposed attack surfaces, credential handling, unsafe deserialization, and administrative interfaces.",
    riskPrevented:
      "Uncovers hidden admin routes, unsafe deserialization, broken trust boundaries between internal services, and vulnerable third-party components.",
    codeVerifiedScope: [
      "Code-level attack surface mapping and exposed administrative interface checks",
      "Authentication, authorization, input validation, and unsafe deserialization flaws",
      "Credential/secret management, service trust boundaries, and dependency risk",
    ],
    humanAssessorScope: [
      "Live network discovery, wireless/physical testing, and social-engineering exercises",
      "Formal agency assessment reports signed by an independent assessor",
    ],
    pairsWellWith: [
      { id: "fedramp-3pao", note: "Adds federal cloud control families (NIST 800-53)" },
      { id: "owasp-asvs", note: "Adds deep L1/L2/L3 application-layer verification rules" },
    ],
    stackCoverage: {
      client: { intensity: 2, checks: "Input validation bypasses and exposed client-reachable attack surfaces" },
      apiAuth: { intensity: 3, checks: "Authentication/authorization defects and exposed administrative interfaces" },
      logicAi: { intensity: 2, checks: "Unsafe deserialization and target vulnerability verification paths" },
      dataCrypto: { intensity: 2, checks: "Credential handling, secret management, and sensitive storage hygiene" },
      supplyChain: { intensity: 3, checks: "Dependency vulnerabilities and inter-service network trust boundaries" },
    },
  },

  "tiber-eu": {
    id: "tiber-eu",
    fullName: "TIBER-EU Threat Intelligence-Based Ethical Red Teaming",
    shortSubtitle: "EU central-bank intelligence-led red teaming of critical financial functions",
    governingBody: "European Central Bank (ECB)",
    jurisdiction: "European Union",
    rigorTier: "Adversarial Threat-Led (TLPT)",
    whoAsksForIt: ["EU Banks & Payment Rails", "Central Counterparties & Clearing Houses", "Financial Market Infrastructures"],
    buyerSummary:
      "Simulates sophisticated nation-state and organized-crime threat actors attempting to chain bugs across identity, SSRF, webhooks, and settlement logic to compromise critical financial functions.",
    riskPrevented:
      "Exposes multi-step chained attack paths, identity federation takeovers, covert persistence hooks, and telemetry blind spots in settlement code.",
    codeVerifiedScope: [
      "Multi-step chained attack paths across auth, SSRF/cloud metadata, and webhooks",
      "Payment and settlement state-integrity controls and identity federation hardening",
      "Blast-radius containment, segmentation, and detection/telemetry blind spots",
    ],
    humanAssessorScope: [
      "Live intelligence-led red-team operations by accredited TI + RT providers against live systems",
      "TIBER Cyber Team (TCT) oversight, purple-team replay, and formal ECB/NCA attestation",
    ],
    pairsWellWith: [
      { id: "dora-tlpt", note: "DORA operationalizes TIBER-EU into binding EU law" },
      { id: "pci-dss-qsa", note: "Adds cardholder data environment (CDE) specific checks" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "Client-side federation redirects and session hijacking entry vectors" },
      apiAuth: { intensity: 3, checks: "Identity/federation compromise chains, webhook spoofing, and privilege pivots" },
      logicAi: { intensity: 3, checks: "Chained critical-function attack paths and settlement manipulation vectors" },
      dataCrypto: { intensity: 2, checks: "Telemetry blind spots, detection evasion gaps, and settlement signing" },
      supplyChain: { intensity: 3, checks: "SSRF/cloud metadata pivot paths, CI/CD spoofing, and blast-radius isolation" },
    },
  },

  "dora-tlpt": {
    id: "dora-tlpt",
    fullName: "EU DORA Threat-Led Penetration Testing & ICT Resilience",
    shortSubtitle: "EU Digital Operational Resilience Act threat-led testing and fail-closed ICT controls",
    governingBody: "EU ESAs (EBA, ESMA, EIOPA)",
    jurisdiction: "European Union",
    rigorTier: "Adversarial Threat-Led (TLPT)",
    whoAsksForIt: ["EU Financial Entities (Banks, Insurers, FinTechs)", "Critical ICT Third-Party Providers (CTPPs)", "EU Financial Supervisors"],
    buyerSummary:
      "Assesses whether critical ICT software fails closed under adversarial pressure, guards third-party integration trust boundaries, and maintains tamper-evident operational resilience logging under EU DORA.",
    riskPrevented:
      "Stops fail-open auth/error paths, missing circuit breakers, forged third-party webhooks, and unrecoverable ICT disruption vectors.",
    codeVerifiedScope: [
      "Fail-closed error paths, rate limiting, circuit breakers, and ICT continuity safeguards",
      "Third-party integration trust, webhook/API forgery, and supply-chain dependency risk",
      "Adversarial exploitation chains, non-repudiation, and tamper-evident incident hooks",
    ],
    humanAssessorScope: [
      "Mandatory 3-year live TLPT by accredited external testers under EU national competent authorities",
      "ICT governance, disaster-recovery drills, vendor register filings, and regulatory incident reporting",
    ],
    pairsWellWith: [
      { id: "tiber-eu", note: "Shares EU intelligence-led red-team methodology" },
      { id: "nis2", note: "Extends supply-chain and vulnerability handling across non-financial EU entities" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "Client-triggered availability exhaustion and API abuse entry points" },
      apiAuth: { intensity: 2, checks: "Webhook/API forgery defenses, rate limiting, and strong partner auth" },
      logicAi: { intensity: 3, checks: "Fail-closed error paths, circuit breakers, and adversarial exploitation chains" },
      dataCrypto: { intensity: 3, checks: "Data integrity, non-repudiation, and tamper-evident incident logging hooks" },
      supplyChain: { intensity: 3, checks: "Third-party ICT dependency risk, integration trust flaws, and recovery hooks" },
    },
  },

  cbest: {
    id: "cbest",
    fullName: "CBEST Intelligence-Led Adversarial Simulation",
    shortSubtitle: "UK Bank of England / FCA crown-jewel and financial ledger red-team simulation",
    governingBody: "Bank of England & FCA",
    jurisdiction: "United Kingdom",
    rigorTier: "Adversarial Threat-Led (TLPT)",
    whoAsksForIt: ["UK Systemically Important Banks", "UK Financial Market Infrastructures", "PRA / FCA Regulated FinTechs"],
    buyerSummary:
      "Models advanced persistent threat objectives against UK financial systems—scrutinizing crown-jewel data paths, dual-control enforcement, financial ledger integrity, and covert exfiltration channels.",
    riskPrevented:
      "Catches single-actor bypasses of dual-approval rules, weak cryptographic binding on financial state changes, and unmonitored egress/exfiltration sinks.",
    codeVerifiedScope: [
      "Crown-jewel data paths and single-actor bypasses of privileged dual control",
      "Cryptographic binding and tamper resistance on financial messaging and ledgers",
      "Covert egress/exfiltration channels and defensive monitoring fidelity",
    ],
    humanAssessorScope: [
      "CREST-accredited Threat Intelligence and Penetration Testing execution overseen by Bank of England / FCA",
      "Live blue-team detection/response evaluation and board-level remediation sign-off",
    ],
    pairsWellWith: [
      { id: "star-fs", note: "Deepens financial business-logic and race-condition testing" },
      { id: "ncsc-check", note: "Adds UK public-sector hardening baseline" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "Privileged operator session boundaries and client-side token exposure" },
      apiAuth: { intensity: 3, checks: "Privileged access controls and single-actor dual-control bypasses" },
      logicAi: { intensity: 3, checks: "Financial state-transition integrity, adversarial chokepoints, and ledger invariants" },
      dataCrypto: { intensity: 3, checks: "Crown-jewel protection, cryptographic ledger binding, and monitoring fidelity" },
      supplyChain: { intensity: 2, checks: "Covert egress/exfiltration sinks and third-party messaging boundaries" },
    },
  },

  "pci-dss-qsa": {
    id: "pci-dss-qsa",
    fullName: "PCI DSS v4.0.1 / QSA Technical Payment Review",
    shortSubtitle: "Cardholder data environment (CDE) isolation, payment integrity, and Req 6/11.4",
    governingBody: "PCI Security Standards Council",
    jurisdiction: "Global",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["Acquiring Banks & Card Networks", "Payment Processors & Checkout Platforms", "Enterprise E-Commerce Buyers"],
    buyerSummary:
      "Verifies that payment code isolates cardholder data (CDE), never logs or stores PAN/CVV/SAD, cryptographically verifies payment webhooks, and protects client-side checkout scripts under PCI DSS v4.0.1.",
    riskPrevented:
      "Prevents accidental PAN/CVV logging, checkout price/amount tampering, forged payment webhooks, weak key handling, and Magecart-style script injection.",
    codeVerifiedScope: [
      "CDE boundary isolation and zero-leakage of PAN, CVV, or sensitive auth data in logs/DBs",
      "Signed payment webhooks, price/amount tamper prevention, and Req 6.4.3 / 11.6.1 script integrity",
      "Strong encryption & key lifecycle (Req 3/4) plus access and audit trail protection (Req 7/8/10)",
    ],
    humanAssessorScope: [
      "Formal Report on Compliance (ROC) or Attestation of Compliance (AOC) by a QSA",
      "ASV external vulnerability scans, network segmentation penetration tests, and physical POS checks",
    ],
    pairsWellWith: [
      { id: "star-fs", note: "Catches multi-step balance/credit race conditions" },
      { id: "soc2-type2", note: "Covers non-CDE enterprise SaaS infrastructure controls" },
    ],
    stackCoverage: {
      client: { intensity: 3, checks: "Req 6.4.3 / 11.6.1 payment page script integrity and client-side skimming guards" },
      apiAuth: { intensity: 2, checks: "Signed payment webhooks, Req 7/8 access controls, and checkout auth" },
      logicAi: { intensity: 2, checks: "Price/currency/amount tampering and payment workflow integrity" },
      dataCrypto: { intensity: 3, checks: "Zero PAN/CVV persistence/logging, Req 3/4 crypto/keys, and Req 10 audit trails" },
      supplyChain: { intensity: 2, checks: "CDE network/service segmentation and third-party checkout script trust" },
    },
  },

  icast: {
    id: "icast",
    fullName: "HKMA iCAST Intelligence-Led Cyber Attack Simulation",
    shortSubtitle: "Hong Kong financial sector anti-replay, API authorization, and exfiltration testing",
    governingBody: "Hong Kong Monetary Authority (HKMA)",
    jurisdiction: "Hong Kong / APAC",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["Hong Kong Licensed Banks & Virtual Banks", "APAC Wealth & Trading Platforms", "HKMA-Regulated Payment Firms"],
    buyerSummary:
      "Evaluates financial applications under HKMA Cyber Resilience Assessment Framework (C-RAF) attack scenarios—targeting transaction replay, weak step-up MFA, mobile/API authorization flaws, and bulk export leaks.",
    riskPrevented:
      "Blocks high-value transaction replay or parameter manipulation, BOLA/BFLA API bypasses, credential stuffing, and unmonitored bulk customer data exports.",
    codeVerifiedScope: [
      "High-value transaction authorization, anti-replay nonces, and step-up MFA binding",
      "API gateway and mobile/web client trust boundaries (BOLA/BFLA, token leakage)",
      "Credential-stuffing/session-hijacking defenses and bulk data exfiltration controls",
    ],
    humanAssessorScope: [
      "Formal HKMA iCAST exercise delivered by CREST/accredited threat-intelligence and simulation assessors",
      "Full C-RAF Inherent Risk & Maturity Assessment submitted to HKMA",
    ],
    pairsWellWith: [
      { id: "star-fs", note: "Complements HKMA scenarios with global financial business-logic rigor" },
      { id: "pci-dss-qsa", note: "Adds card-payment CDE isolation where card data is handled" },
    ],
    stackCoverage: {
      client: { intensity: 2, checks: "Mobile/web client trust boundaries, token storage, and session hijacking defenses" },
      apiAuth: { intensity: 3, checks: "API BOLA/BFLA authorization, step-up MFA binding, and credential-stuffing defenses" },
      logicAi: { intensity: 3, checks: "High-value transaction anti-replay and parameter manipulation resistance" },
      dataCrypto: { intensity: 2, checks: "Unmonitored bulk data export prevention and sensitive token/data protection" },
      supplyChain: { intensity: 1, checks: "API gateway ingress boundaries and external integration hygiene" },
    },
  },

  "star-fs": {
    id: "star-fs",
    fullName: "CREST STAR-FS Financial Services Threat-Led Testing",
    shortSubtitle: "Financial business logic, race conditions, OAuth/OIDC hardening, and ledger invariants",
    governingBody: "CREST Financial Services",
    jurisdiction: "Global",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["Global Banks & Brokerages", "Fintech Infrastructure & Wallet APIs", "Institutional Financial Buyers"],
    buyerSummary:
      "Targets complex financial business-logic flaws that standard scanners miss—such as TOCTOU balance race conditions, OAuth/OIDC claim spoofing, broken ledger invariants, and multi-stage exploitation chains.",
    riskPrevented:
      "Prevents double-spend race conditions on balances/credits, forged federated identity claims, cross-tenant financial leakage, and unsigned API callbacks.",
    codeVerifiedScope: [
      "TOCTOU / race conditions on balance, credit, settlement, and ledger updates",
      "OAuth/OIDC identity federation claim verification and cryptographic signature checks",
      "Multi-stage business-logic chaining, audit non-repudiation, and third-party webhook trust",
    ],
    humanAssessorScope: [
      "Accredited CREST STAR-FS live threat-led penetration test and intelligence-driven red team",
      "Organizational incident-response validation and formal CREST STAR-FS sign-off",
    ],
    pairsWellWith: [
      { id: "cbest", note: "Extends into UK regulatory adversarial red-team objectives" },
      { id: "pci-dss-qsa", note: "Pairs business-logic hardening with cardholder data compliance" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "OAuth/OIDC client redirect integrity and session fixation boundaries" },
      apiAuth: { intensity: 3, checks: "OAuth/OIDC claim spoofing, third-party API/webhook trust, and tenant boundaries" },
      logicAi: { intensity: 3, checks: "TOCTOU/race conditions on balances/credits and multi-step business-logic attacks" },
      dataCrypto: { intensity: 3, checks: "Cryptographic signatures, audit non-repudiation, and ledger invariants" },
      supplyChain: { intensity: 2, checks: "Third-party financial API trust boundaries and callback verification" },
    },
  },

  "soc2-type2": {
    id: "soc2-type2",
    fullName: "AICPA SOC 2 Type II (Trust Services Criteria)",
    shortSubtitle: "Enterprise SaaS security, tenant isolation, availability, and confidentiality controls",
    governingBody: "AICPA",
    jurisdiction: "United States",
    rigorTier: "Baseline & Governance",
    whoAsksForIt: ["US & Global Enterprise CISOs", "SaaS Procurement Teams", "Vendor Risk Management (VRM)"],
    buyerSummary:
      "Checks the technical code foundations behind SOC 2’s Security (CC6/CC7/CC8), Availability (A1), and Confidentiality (C1) criteria—proving route-level RBAC, tenant isolation, secret hygiene, and DoS safeguards.",
    riskPrevented:
      "Catches missing authorization on internal/customer routes, cross-tenant data leakage, missing audit logs, unredacted confidential fields, and resource-exhaustion DoS flaws.",
    codeVerifiedScope: [
      "CC6 logical access, RBAC/least privilege on every route, and strict tenant isolation",
      "CC7/CC8 security event monitoring, secret hygiene, and dependency/change integrity",
      "A1 availability/DoS safeguards and C1 encryption plus confidential data redaction",
    ],
    humanAssessorScope: [
      "Licensed CPA firm examination over a 3–12 month observation window (Type II opinion)",
      "HR onboarding/offboarding, vendor management policies, physical office controls, and ticketing evidence",
    ],
    pairsWellWith: [
      { id: "iso-27001", note: "Adds international ISMS control alignment for EU/UK/APAC deals" },
      { id: "owasp-asvs", note: "Deepens code-level input validation and cryptographic scrutiny" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "Secure transport headers and confidential data exposure checks" },
      apiAuth: { intensity: 3, checks: "CC6 route-level RBAC, least privilege, and multi-tenant authorization isolation" },
      logicAi: { intensity: 2, checks: "A1 resource exhaustion / DoS safeguards and business-boundary enforcement" },
      dataCrypto: { intensity: 3, checks: "C1 confidentiality/redaction, encryption hygiene, and CC7 security audit logging" },
      supplyChain: { intensity: 2, checks: "CC8 dependency integrity, change controls, and secret hygiene" },
    },
  },

  "iso-27001": {
    id: "iso-27001",
    fullName: "ISO/IEC 27001:2022 Annex A Technical Controls",
    shortSubtitle: "International information security standard for secure SDLC, access, and crypto",
    governingBody: "ISO / IEC",
    jurisdiction: "Global",
    rigorTier: "Baseline & Governance",
    whoAsksForIt: ["European, UK & APAC Enterprises", "Global Procurement Teams", "Regulated B2B Buyers"],
    buyerSummary:
      "Audits alignment with ISO/IEC 27001:2022 Annex A technological controls—covering privileged access restriction, cryptographic key lifecycles, secure coding (A.8.25–A.8.28), logging integrity, and service segregation.",
    riskPrevented:
      "Reduces systemic engineering risk from weak cryptography, unvalidated inputs, unsafe defaults, missing privileged-access checks, and non-auditable logs.",
    codeVerifiedScope: [
      "A.8.2/A.8.3 privileged access controls and strict information access restriction",
      "A.8.24 cryptographic algorithm & key lifecycle plus A.8.15 tamper-resistant logging",
      "A.8.25–A.8.28 secure SDLC/coding practices and A.8.20/A.8.22 service segregation",
    ],
    humanAssessorScope: [
      "Stage 1 & Stage 2 certification audit by an accredited registrar (e.g., BSI, TÜV, Schellman)",
      "ISMS governance, Statement of Applicability, risk registers, management reviews, and physical security",
    ],
    pairsWellWith: [
      { id: "soc2-type2", note: "Covers US enterprise buyers expecting AICPA SOC 2 terminology" },
      { id: "nis2", note: "Addresses EU Directive vulnerability & supply-chain mandates" },
    ],
    stackCoverage: {
      client: { intensity: 2, checks: "A.8.28 output sanitization, secure defaults, and input validation boundaries" },
      apiAuth: { intensity: 2, checks: "A.8.2/A.8.3 privileged operation authorization and access restriction" },
      logicAi: { intensity: 2, checks: "A.8.25–A.8.28 secure coding practices and error-handling integrity" },
      dataCrypto: { intensity: 3, checks: "A.8.24 cryptographic controls/key lifecycle and A.8.15 event logging integrity" },
      supplyChain: { intensity: 2, checks: "A.8.20/A.8.22 network & service segregation and secure SDLC artifacts" },
    },
  },

  hipaa: {
    id: "hipaa",
    fullName: "HIPAA Security Rule Technical Safeguards (§164.312)",
    shortSubtitle: "US healthcare ePHI isolation, zero-leakage logging, encryption, and access audits",
    governingBody: "US HHS Office for Civil Rights",
    jurisdiction: "United States",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["Hospitals & Health Systems", "Digital Health / Telehealth Platforms", "Business Associate Agreement (BAA) Sign-Off"],
    buyerSummary:
      "Focuses relentlessly on electronic Protected Health Information (ePHI)—verifying minimum-necessary object authorization, zero ePHI leakage in logs/URLs/errors/caches, encryption, session timeouts, and access accountability.",
    riskPrevented:
      "Prevents IDOR patient-record leaks, accidental ePHI written to application logs or URL query strings, unencrypted caches, and missing patient-access audit trails.",
    codeVerifiedScope: [
      "Minimum-necessary object-level authorization (IDOR/BOLA prevention) on ePHI routes",
      "Zero ePHI leakage in application logs, error payloads, URLs, or unencrypted caches",
      "Encryption at rest/in transit (§164.312(a)/(e)), session timeouts, and access audit trails (§164.312(b))",
    ],
    humanAssessorScope: [
      "HIPAA Administrative & Physical Safeguards, workforce training, and formal Risk Analysis",
      "Signed Business Associate Agreements (BAAs) and breach-notification governance procedures",
    ],
    pairsWellWith: [
      { id: "soc2-type2", note: "Standard pair requested by US health systems alongside BAA reviews" },
      { id: "owasp-asvs", note: "Hardens authentication, session invalidation, and API validation" },
    ],
    stackCoverage: {
      client: { intensity: 2, checks: "Prevents ePHI in URLs, browser caches, and leaky client error messages" },
      apiAuth: { intensity: 3, checks: "Minimum-necessary ePHI object authorization (IDOR/BOLA) and session timeouts" },
      logicAi: { intensity: 2, checks: "Patient/provider access scoping and minimum-necessary data workflow checks" },
      dataCrypto: { intensity: 3, checks: "Zero ePHI in logs/errors, §164.312 encryption, and full ePHI access audit logs" },
      supplyChain: { intensity: 1, checks: "Third-party telemetry/analytics sinks that could inadvertently receive ePHI" },
    },
  },

  nis2: {
    id: "nis2",
    fullName: "EU NIS2 Directive (Article 21 Cybersecurity Controls)",
    shortSubtitle: "EU essential/important entity supply-chain security, CI/CD, and vulnerability handling",
    governingBody: "European Union (NIS2 Directive)",
    jurisdiction: "European Union",
    rigorTier: "Baseline & Governance",
    whoAsksForIt: ["EU Critical Infrastructure Operators", "Cloud, SaaS & Managed Service Providers in EU", "European Supply-Chain Buyers"],
    buyerSummary:
      "Verifies technical readiness for EU NIS2 Article 21—emphasizing software supply-chain security, dependency pinning, CI/CD script-injection resistance, fail-safe design, MFA/crypto hygiene, and forensic readiness.",
    riskPrevented:
      "Catches unpinned/vulnerable dependencies, GitHub Actions/CI script injection, exposed internal services, weak auth/crypto, and insufficient incident telemetry.",
    codeVerifiedScope: [
      "Supply-chain dependency pinning, lockfile integrity, and CI/CD script-injection checks",
      "Fail-safe vulnerability handling, exposed internal services, and network boundary defenses",
      "Cryptographic/MFA hygiene and forensic-ready security event telemetry",
    ],
    humanAssessorScope: [
      "24-hour / 72-hour CSIRT regulatory incident-reporting processes and executive board liability training",
      "National member-state supervisory registrations and physical/business-continuity audits",
    ],
    pairsWellWith: [
      { id: "iso-27001", note: "Provides the structured management system underpinning NIS2 compliance" },
      { id: "dora-tlpt", note: "Required specifically for EU financial-sector entities" },
    ],
    stackCoverage: {
      client: { intensity: 1, checks: "Secure error handling and transport hardening on external surfaces" },
      apiAuth: { intensity: 2, checks: "MFA hygiene, boundary defenses, and exposed internal service detection" },
      logicAi: { intensity: 2, checks: "Fail-safe architecture and defensive error-handling design" },
      dataCrypto: { intensity: 2, checks: "Cryptographic hygiene and forensic-ready incident telemetry" },
      supplyChain: { intensity: 3, checks: "Unpinned/vulnerable dependencies, CI/CD script injection, and supply-chain security" },
    },
  },

  "owasp-asvs": {
    id: "owasp-asvs",
    fullName: "OWASP Application Security Verification Standard (ASVS L1/L2/L3)",
    shortSubtitle: "Deep code-level verification of auth, sessions, validation, AEAD crypto, and APIs",
    governingBody: "OWASP Foundation",
    jurisdiction: "Global",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["AppSec & Engineering Leaders", "Security-Conscious Enterprise Buyers", "DevSecOps Teams"],
    buyerSummary:
      "The gold-standard deep engineering verification checklist—inspecting constant-time crypto comparisons, session fixation protection, parameterized queries, AEAD encryption, SSRF defenses, and safe file handling.",
    riskPrevented:
      "Eliminates subtle application-layer bugs like timing side-channels, session fixation, path traversal, unsafe file uploads, SSRF, and missing CSRF/CORS protections.",
    codeVerifiedScope: [
      "V2/V3/V4 auth strength, constant-time checks, session invalidation, BOLA/BFLA, CORS/CSRF",
      "V5/V6/V7 parameterized queries, output encoding, AEAD cryptography, and log sanitization",
      "V12/V13 safe file upload/path handling, API contract validation, and SSRF defenses",
    ],
    humanAssessorScope: [
      "Dynamic runtime penetration testing (DAST/manual) verifying live WAF/infrastructure controls",
      "Formal third-party ASVS attestation report for contractual certification claims",
    ],
    pairsWellWith: [
      { id: "owasp-llm-agentic", note: "Adds AI/LLM and MCP/tool-use security coverage" },
      { id: "crest", note: "Pairs deep verification standards with attacker-minded pentest checks" },
    ],
    stackCoverage: {
      client: { intensity: 3, checks: "V4/V5 output encoding, CORS/CSRF protections, and safe browser session cookies" },
      apiAuth: { intensity: 3, checks: "V2/V3/V4 auth strength, constant-time checks, session fixation, and BOLA/BFLA" },
      logicAi: { intensity: 2, checks: "V5/V12 strict input validation, file upload/path traversal, and state checks" },
      dataCrypto: { intensity: 3, checks: "V6/V7 stored AEAD cryptography, secret handling, and sanitized error/log outputs" },
      supplyChain: { intensity: 2, checks: "V13 API boundary protections and SSRF / outbound request allowlisting" },
    },
  },

  "owasp-llm-agentic": {
    id: "owasp-llm-agentic",
    fullName: "OWASP Top 10 for LLM Applications & Agentic Security (ASI)",
    shortSubtitle: "Prompt injection, tool/MCP abuse, RAG tenant isolation, and agentic safety controls",
    governingBody: "OWASP GenAI & Agentic Security Initiative",
    jurisdiction: "Global",
    rigorTier: "Regulated & Deep Technical",
    whoAsksForIt: ["AI Product Buyers & CISOs", "Enterprise AI Governance Boards", "Platform & MCP Integrators"],
    buyerSummary:
      "Specifically built for AI apps, copilots, RAG systems, and autonomous agents—auditing prompt-injection boundaries, excessive tool/MCP agency, confused-deputy execution, cross-tenant RAG leakage, and unbounded token DoS.",
    riskPrevented:
      "Stops untrusted user/web content from hijacking system prompts, invoking privileged MCP/shell/SQL tools without policy approval, leaking other tenants’ RAG data, or triggering runaway token loops.",
    codeVerifiedScope: [
      "LLM01 direct & indirect prompt-injection sinks where untrusted data enters system prompts",
      "ASI excessive agency, confused-deputy tool/MCP calls without policy/human approval, and sandbox isolation",
      "LLM02/06 cross-tenant RAG leakage, unsafe execution of unvalidated LLM outputs, and token/loop DoS caps",
    ],
    humanAssessorScope: [
      "Live adversarial red-teaming against deployed frontier models, embeddings, and runtime guardrails",
      "Model-provider data-retention agreements, AI governance policies, and EU AI Act legal conformity",
    ],
    pairsWellWith: [
      { id: "owasp-asvs", note: "Secures the traditional web/API/auth layer surrounding the AI agent" },
      { id: "soc2-type2", note: "Covers enterprise tenant isolation and operational trust controls" },
    ],
    stackCoverage: {
      client: { intensity: 2, checks: "Markdown/HTML XSS from untrusted model outputs and indirect prompt sources" },
      apiAuth: { intensity: 2, checks: "Per-user/tenant tool authorization and confused-deputy privilege checks" },
      logicAi: { intensity: 3, checks: "LLM01 prompt injection, ASI excessive agency, MCP approval gates, and loop/token caps" },
      dataCrypto: { intensity: 3, checks: "LLM02/06 sensitive data disclosure, system-prompt leaks, and cross-tenant RAG isolation" },
      supplyChain: { intensity: 3, checks: "MCP/plugin trust boundaries, tool SSRF guards, and sandbox isolation" },
    },
  },
};

export interface ComplianceStarterPack {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  idealFor: string;
  profiles: readonly string[];
  accentColor: string;
}

export const STARTER_PACKS: readonly ComplianceStarterPack[] = [
  {
    id: "b2b-saas-baseline",
    name: "B2B SaaS Baseline",
    badge: "Most Popular",
    tagline: "Fastest path through enterprise security questionnaires and baseline web/API assurance.",
    idealFor: "SaaS startups, developer tools, and B2B cloud products",
    profiles: ["crest", "soc2-type2", "owasp-asvs"],
    accentColor: "#38bdf8",
  },
  {
    id: "ai-agentic-product",
    name: "AI & Agentic Product",
    badge: "AI / MCP",
    tagline: "Hardens prompt boundaries, MCP/tool permissions, RAG tenant isolation, and core web APIs.",
    idealFor: "LLM apps, AI copilots, RAG platforms, and MCP/agentic builders",
    profiles: ["owasp-llm-agentic", "owasp-asvs", "soc2-type2"],
    accentColor: "#a78bfa",
  },
  {
    id: "eu-regulated-fintech",
    name: "EU Regulated Fintech",
    badge: "EU Finance",
    tagline: "Covers EU operational resilience, intelligence-led red teaming, supply chain, and payments.",
    idealFor: "EU banks, payment processors, and critical ICT financial vendors",
    profiles: ["dora-tlpt", "tiber-eu", "nis2", "pci-dss-qsa"],
    accentColor: "#f59e0b",
  },
  {
    id: "uk-gov-finance",
    name: "UK Gov & Financial",
    badge: "UK Sector",
    tagline: "Aligns with UK public-sector IT health checks, Bank of England red teaming, and ISO controls.",
    idealFor: "UK GovTech, NHS/public suppliers, and FCA/PRA-regulated firms",
    profiles: ["ncsc-check", "cbest", "crest", "iso-27001"],
    accentColor: "#10b981",
  },
  {
    id: "us-federal-health",
    name: "US Federal & HealthTech",
    badge: "US Regulated",
    tagline: "Targets US federal cloud controls, NIST testing rigor, ePHI safeguards, and SOC 2.",
    idealFor: "US GovCloud vendors, federal contractors, and HIPAA clinical platforms",
    profiles: ["fedramp-3pao", "nist-sp-800-115", "hipaa", "soc2-type2"],
    accentColor: "#34d399",
  },
  {
    id: "global-apac-payments",
    name: "Global & APAC Financial",
    badge: "Payments / APAC",
    tagline: "Covers cardholder isolation, HKMA cyber resilience, financial race conditions, and ISO 27001.",
    idealFor: "Cross-border payment rails, Hong Kong / APAC banks, and trading wallets",
    profiles: ["pci-dss-qsa", "icast", "star-fs", "iso-27001"],
    accentColor: "#fb7185",
  },
] as const;

export type WizardIndustry =
  | "saas"
  | "ai"
  | "fintech"
  | "healthcare"
  | "govtech"
  | "critical_infra";

export type WizardRegion = "global" | "us" | "eu" | "uk" | "apac";

export type WizardGoal =
  | "enterprise_deals"
  | "regulatory"
  | "adversarial"
  | "appsec_launch"
  | "payments_data";

export interface WizardCountryOption {
  code: string;
  name: string;
  region: WizardRegion;
  hkma?: boolean;
  aliases?: readonly string[];
  regNote: string;
}

export const WIZARD_COUNTRIES: readonly WizardCountryOption[] = [
  { code: "US", name: "United States", region: "us", aliases: ["usa", "america", "u.s.", "u.s.a."], regNote: "SOC 2 · HIPAA · FedRAMP · NIST" },
  { code: "GB", name: "United Kingdom", region: "uk", aliases: ["uk", "u.k.", "britain", "england", "scotland", "wales"], regNote: "NCSC CHECK · CBEST · CREST" },
  { code: "DE", name: "Germany", region: "eu", aliases: ["deutschland"], regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "FR", name: "France", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "NL", name: "Netherlands", region: "eu", aliases: ["holland"], regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "IE", name: "Ireland", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "AU", name: "Australia", region: "global", aliases: ["aus"], regNote: "ISO 27001 · CREST · STAR-FS" },
  { code: "SG", name: "Singapore", region: "global", regNote: "ISO 27001 · CREST · STAR-FS" },
  { code: "HK", name: "Hong Kong", region: "apac", hkma: true, regNote: "HKMA iCAST · ISO 27001" },
  { code: "CA", name: "Canada", region: "global", regNote: "SOC 2 · ISO 27001 · OWASP" },
  { code: "CH", name: "Switzerland", region: "global", regNote: "ISO 27001 · CREST · STAR-FS" },
  { code: "JP", name: "Japan", region: "global", regNote: "ISO 27001 · PCI DSS · OWASP" },
  { code: "ES", name: "Spain", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "IT", name: "Italy", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "SE", name: "Sweden", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "PL", name: "Poland", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "BE", name: "Belgium", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "AT", name: "Austria", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "DK", name: "Denmark", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "FI", name: "Finland", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "PT", name: "Portugal", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "LU", name: "Luxembourg", region: "eu", regNote: "EU DORA · TIBER-EU · NIS2" },
  { code: "CZ", name: "Czechia", region: "eu", aliases: ["czech republic"], regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "EE", name: "Estonia", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "GR", name: "Greece", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "RO", name: "Romania", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "HU", name: "Hungary", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "BG", name: "Bulgaria", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "HR", name: "Croatia", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "SK", name: "Slovakia", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "SI", name: "Slovenia", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "LT", name: "Lithuania", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "LV", name: "Latvia", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "CY", name: "Cyprus", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "MT", name: "Malta", region: "eu", regNote: "EU DORA · NIS2 · ISO 27001" },
  { code: "NO", name: "Norway", region: "eu", regNote: "EEA · DORA / NIS2 · ISO 27001" },
  { code: "NZ", name: "New Zealand", region: "global", regNote: "ISO 27001 · CREST · OWASP" },
  { code: "KR", name: "South Korea", region: "global", aliases: ["korea"], regNote: "ISO 27001 · PCI DSS · OWASP" },
  { code: "IN", name: "India", region: "global", regNote: "ISO 27001 · PCI DSS · SOC 2" },
  { code: "AE", name: "United Arab Emirates", region: "global", aliases: ["uae", "dubai"], regNote: "ISO 27001 · PCI DSS · CREST" },
  { code: "IL", name: "Israel", region: "global", regNote: "ISO 27001 · SOC 2 · OWASP" },
  { code: "BR", name: "Brazil", region: "global", regNote: "ISO 27001 · PCI DSS · OWASP" },
  { code: "MX", name: "Mexico", region: "global", regNote: "ISO 27001 · PCI DSS · SOC 2" },
] as const;

export const POPULAR_WIZARD_COUNTRY_CODES: readonly string[] = [
  "US",
  "GB",
  "DE",
  "FR",
  "NL",
  "IE",
  "AU",
  "SG",
  "HK",
  "CA",
  "CH",
  "JP",
];

export function matchWizardCountry(input: string): WizardCountryOption | undefined {
  const norm = input.trim().toLowerCase();
  if (!norm) return undefined;
  return WIZARD_COUNTRIES.find(
    (c) =>
      c.name.toLowerCase() === norm ||
      c.code.toLowerCase() === norm ||
      Boolean(c.aliases?.some((a) => a.toLowerCase() === norm)),
  );
}

export function resolveCountryRegulatoryTag(countryInput: string): {
  label: string;
  code: string;
  region: WizardRegion;
  hkma: boolean;
} {
  const match = matchWizardCountry(countryInput);
  if (match) {
    return {
      label: match.name,
      code: match.code,
      region: match.region,
      hkma: Boolean(match.hkma),
    };
  }
  const clean = countryInput.trim();
  return {
    label: clean,
    code: "INTL",
    region: "global",
    hkma: false,
  };
}

export interface WizardAnswers {
  industry: WizardIndustry;
  region: WizardRegion;
  countries?: readonly string[];
  goal: WizardGoal;
}

export interface WizardRecommendationItem {
  profileId: string;
  priority: "essential" | "recommended";
  reason: string;
}

export interface WizardRecommendationResult {
  items: WizardRecommendationItem[];
  summary: string;
  closestPackId: string;
}

export const WIZARD_OPTIONS = {
  industries: [
    { id: "saas", label: "B2B SaaS / DevTools", hint: "Multi-tenant web apps, APIs, and cloud products" },
    { id: "ai", label: "AI / LLM / Agents", hint: "Copilots, RAG pipelines, MCP servers, and tool-using agents" },
    { id: "fintech", label: "Fintech & Payments", hint: "Wallets, ledgers, card checkout, banking, or trading" },
    { id: "healthcare", label: "HealthTech / Clinical", hint: "Patient records, telehealth, or any ePHI workflows" },
    { id: "govtech", label: "GovTech & Public Sector", hint: "Federal, defense, sovereign cloud, or government portals" },
    { id: "critical_infra", label: "Enterprise / Critical ICT", hint: "Infrastructure, data rooms, identity, or managed platforms" },
  ] as const,
  regions: [
    { id: "global", label: "Global / Multi-Region", hint: "Selling internationally across US, EU, UK, and APAC" },
    { id: "us", label: "United States", hint: "US enterprise, federal, or healthcare customers" },
    { id: "eu", label: "European Union", hint: "EU-regulated buyers under DORA, NIS2, or ECB oversight" },
    { id: "uk", label: "United Kingdom", hint: "UK public-sector tenders or PRA/FCA financial institutions" },
    { id: "apac", label: "Hong Kong / APAC", hint: "HKMA financial institutions and APAC cross-border buyers" },
  ] as const,
  goals: [
    { id: "enterprise_deals", label: "Unblock Enterprise Deals", hint: "Answer CISO security questionnaires and vendor reviews fast" },
    { id: "regulatory", label: "Regulator / Audit Readiness", hint: "Pre-audit technical verification before human certification" },
    { id: "adversarial", label: "Adversarial Red Teaming", hint: "Simulate threat-led attack chains against critical functions" },
    { id: "appsec_launch", label: "Pre-Launch Code Hardening", hint: "Deep engineering check across auth, crypto, and injection sinks" },
    { id: "payments_data", label: "Protect Regulated / Payment Data", hint: "Prevent PAN, ePHI, or sensitive customer data leakage" },
  ] as const,
} as const;

function formatNameList(names: readonly string[]): string {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0]!;
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, 2).join(", ")} + ${names.length - 2} more`;
}

export function recommendAccreditations(answers: WizardAnswers): WizardRecommendationResult {
  const map = new Map<string, WizardRecommendationItem>();

  const add = (profileId: string, priority: "essential" | "recommended", reason: string) => {
    const existing = map.get(profileId);
    if (!existing) {
      map.set(profileId, { profileId, priority, reason });
    } else if (priority === "essential" && existing.priority !== "essential") {
      map.set(profileId, { profileId, priority, reason });
    }
  };

  // Resolve specific countries (if any) into active regulatory scopes
  const cleanedCountries = Array.from(
    new Set((answers.countries ?? []).map((c) => c.trim()).filter(Boolean)),
  );
  const resolvedCountries = cleanedCountries.map((c) => resolveCountryRegulatoryTag(c));
  const hasSpecificCountries = resolvedCountries.length > 0;

  const euCountries = resolvedCountries.filter((c) => c.region === "eu").map((c) => c.label);
  const intlCountries = resolvedCountries.filter((c) => c.region === "global").map((c) => c.label);

  const hasUS = hasSpecificCountries
    ? resolvedCountries.some((c) => c.region === "us")
    : answers.region === "us";
  const hasEU = hasSpecificCountries
    ? euCountries.length > 0
    : answers.region === "eu";
  const hasUK = hasSpecificCountries
    ? resolvedCountries.some((c) => c.region === "uk")
    : answers.region === "uk";
  const hasHK = hasSpecificCountries
    ? resolvedCountries.some((c) => c.hkma)
    : answers.region === "apac";
  const hasGlobal = hasSpecificCountries
    ? intlCountries.length > 0
    : answers.region === "global";

  const euCtx = euCountries.length > 0 ? ` (${formatNameList(euCountries)})` : "";
  const intlCtx = intlCountries.length > 0 ? ` in ${formatNameList(intlCountries)}` : "";

  // 1. Industry drivers
  switch (answers.industry) {
    case "saas":
      add("crest", "essential", "Establishes a practical web, API, and authentication pentest baseline for SaaS codebases.");
      add("owasp-asvs", "recommended", "Verifies deep application-layer auth, session, and validation controls.");
      break;
    case "ai":
      add("owasp-llm-agentic", "essential", "Directly audits prompt injection, MCP/tool-use abuse, and cross-tenant RAG leakage.");
      add("owasp-asvs", "essential", "Secures the surrounding APIs, auth flows, and SSRF boundaries around your AI stack.");
      break;
    case "fintech":
      add("pci-dss-qsa", "essential", "Audits cardholder isolation, webhook verification, and payment tampering safeguards.");
      add("star-fs", "recommended", "Catches financial race conditions (TOCTOU), ledger flaws, and OAuth/OIDC spoofing.");
      break;
    case "healthcare":
      add("hipaa", "essential", "Checks ePHI object-level authorization, zero-leakage logs/errors, encryption, and audit trails.");
      add("soc2-type2", "essential", "Standard trust framework requested alongside HIPAA BAAs by healthcare buyers.");
      break;
    case "govtech":
      if (hasUK) {
        add("ncsc-check", "essential", "Aligns with UK government IT Health Check privilege escalation and hardening baselines.");
      }
      if (hasEU) {
        add("nis2", "essential", `Covers EU essential-entity supply-chain, dependency pinning, and vulnerability handling${euCtx}.`);
        add("iso-27001", "essential", `Standard international Annex A baseline expected in European public-sector tenders${euCtx}.`);
      }
      if (hasUS || (!hasUK && !hasEU)) {
        add("fedramp-3pao", "essential", "Evaluates US federal cloud boundary isolation, FIPS 140-3 crypto, and AC/AU/IA controls.");
        add("nist-sp-800-115", "essential", "Applies NIST’s systematic federal technical testing methodology across your attack surface.");
      }
      break;
    case "critical_infra":
      add("iso-27001", "essential", "Covers international Annex A cryptographic, logging, and secure SDLC controls.");
      add("nis2", "recommended", "Hardens dependency pinning, CI/CD pipelines, and critical service boundaries.");
      break;
  }

  // 2. Country / jurisdiction drivers (supports multi-country combinations)
  if (hasUS) {
    add("soc2-type2", "essential", "The default trust framework requested by United States enterprise procurement and CISOs.");
    if (answers.industry === "govtech") {
      add("fedramp-3pao", "essential", "Required technical lens for US federal cloud workloads.");
    }
  }
  if (hasEU) {
    if (answers.industry === "fintech" || answers.goal === "adversarial") {
      add("dora-tlpt", "essential", `Maps directly to EU DORA threat-led testing and fail-closed ICT resilience rules${euCtx}.`);
      add("tiber-eu", "recommended", `Models ECB intelligence-led attack chains targeting critical EU financial functions${euCtx}.`);
    } else {
      add("nis2", "essential", `Addresses EU NIS2 Article 21 supply-chain and vulnerability handling controls${euCtx}.`);
      add("iso-27001", "recommended", `Most widely recognized technical security standard across European enterprises${euCtx}.`);
    }
  }
  if (hasUK) {
    if (answers.industry === "fintech" || answers.goal === "adversarial") {
      add("cbest", "essential", "Simulates Bank of England / FCA crown-jewel and dual-control adversarial scenarios for the United Kingdom.");
    } else {
      add("ncsc-check", "essential", "Matches United Kingdom public-sector and regulated enterprise technical health check baselines.");
    }
    add("iso-27001", "recommended", "Widely required by UK enterprise procurement alongside CREST/NCSC assurance.");
  }
  if (hasHK) {
    if (answers.industry === "fintech" || answers.goal === "adversarial" || answers.goal === "payments_data") {
      add("icast", "essential", "Tests HKMA cyber resilience scenarios for Hong Kong: transaction anti-replay, API BOLA/BFLA, and bulk export guards.");
    }
    add("iso-27001", "essential", "Primary cross-border enterprise security framework across Hong Kong and APAC.");
  }
  if (hasGlobal) {
    add(
      "iso-27001",
      intlCountries.length > 0 ? "essential" : "recommended",
      intlCountries.length > 0
        ? `Primary internationally recognized Annex A security baseline for enterprise buyers${intlCtx}.`
        : "Covers international Annex A expectations across EU, UK, and APAC.",
    );
    if (!hasUS) {
      add("soc2-type2", "recommended", "Covers US & global enterprise buyers expecting Trust Services tenant isolation.");
    }
  }

  // 3. Goal drivers
  switch (answers.goal) {
    case "enterprise_deals":
      add("soc2-type2", "essential", "Directly answers the #1 trust standard in enterprise vendor questionnaires.");
      if (!hasUS || hasEU || hasUK || hasHK || hasGlobal) {
        add("iso-27001", "recommended", "Strengthens international vendor reviews alongside SOC 2.");
      }
      break;
    case "regulatory":
      if (hasEU && answers.industry === "fintech") {
        add("dora-tlpt", "essential", `Prepares code paths ahead of formal EU DORA ICT resilience reviews${euCtx}.`);
      } else if (answers.industry === "healthcare") {
        add("hipaa", "essential", "Verifies §164.312 technical safeguards ahead of HIPAA reviews.");
      } else if (answers.industry === "govtech" && hasUS) {
        add("fedramp-3pao", "essential", "Checks NIST 800-53 Rev 5 cloud technical controls before 3PAO engagement.");
      } else {
        add("iso-27001", "recommended", "Establishes clean Annex A technical evidence prior to external audits.");
      }
      break;
    case "adversarial":
      if (hasUK) {
        add("cbest", "essential", "Highest-rigor (1.2×) UK threat-led adversarial simulation lens.");
      }
      if (hasEU) {
        add("tiber-eu", "essential", `Highest-rigor (1.2×) EU intelligence-led chained attack-path simulation${euCtx}.`);
      }
      if (hasHK) {
        add("icast", "essential", "Adversarial simulation tailored for HKMA / Hong Kong threat scenarios.");
      }
      if (!hasUK && !hasEU && !hasHK) {
        add("star-fs", "essential", "Focuses on multi-stage exploitation chaining and business-logic abuse.");
      }
      break;
    case "appsec_launch":
      add("owasp-asvs", "essential", "Provides deep L1/L2/L3 code verification across auth, crypto, and input handling.");
      add("crest", "recommended", "Adds attacker-minded OWASP/PTES web & API pentest checks before launch.");
      break;
    case "payments_data":
      if (answers.industry === "healthcare") {
        add("hipaa", "essential", "Strictly prevents ePHI leakage across logs, caches, URLs, and APIs.");
      } else {
        add("pci-dss-qsa", "essential", "Strictly audits payment flows, CDE segmentation, and PAN/CVV zero-leakage.");
      }
      add("owasp-asvs", "recommended", "Ensures strong AEAD cryptography and strict access boundaries on sensitive data.");
      break;
  }

  // Sort: essential first, then higher rigorWeight from catalog
  const catalogById = new Map(
    (profilesCatalogRaw as TestingProfileCatalogEntry[]).map((p) => [p.id, p]),
  );

  const activeRegionCount = [hasUS, hasEU, hasUK, hasHK].filter(Boolean).length;
  const maxItems = activeRegionCount > 1 ? 6 : 5;

  const items = Array.from(map.values())
    .filter((item) => catalogById.has(item.profileId))
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority === "essential" ? -1 : 1;
      const wa = catalogById.get(a.profileId)?.rigorWeight ?? 1;
      const wb = catalogById.get(b.profileId)?.rigorWeight ?? 1;
      return wb - wa;
    })
    .slice(0, maxItems);

  // Determine closest Starter Pack by overlap
  const recIds = new Set(items.map((i) => i.profileId));
  let closestPackId = STARTER_PACKS[0]!.id;
  let bestOverlap = -1;
  for (const pack of STARTER_PACKS) {
    const overlap = pack.profiles.filter((pid) => recIds.has(pid)).length;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      closestPackId = pack.id;
    }
  }

  const indLabel = WIZARD_OPTIONS.industries.find((x) => x.id === answers.industry)?.label ?? answers.industry;
  const marketLabel = hasSpecificCountries
    ? formatNameList(resolvedCountries.map((c) => c.label))
    : (WIZARD_OPTIONS.regions.find((x) => x.id === answers.region)?.label ?? answers.region);
  const goalLabel = WIZARD_OPTIONS.goals.find((x) => x.id === answers.goal)?.label ?? answers.goal;

  const summary = `Tailored ${items.length}-profile set for ${indLabel} operating in ${marketLabel} focused on ${goalLabel}.`;

  return { items, summary, closestPackId };
}

export function computeCombinedStackCoverage(profileIds: readonly string[]): Record<
  StackLayerId,
  {
    maxIntensity: StackIntensity;
    averageIntensity: number;
    coveredByCount: number;
    topProfiles: string[];
  }
> {
  const valid = profileIds.filter((id) => Boolean(ACCREDITATION_GUIDE[id]));
  const result = {} as Record<
    StackLayerId,
    {
      maxIntensity: StackIntensity;
      averageIntensity: number;
      coveredByCount: number;
      topProfiles: string[];
    }
  >;

  for (const layer of STACK_LAYERS) {
    if (valid.length === 0) {
      result[layer.id] = {
        maxIntensity: 0,
        averageIntensity: 0,
        coveredByCount: 0,
        topProfiles: [],
      };
      continue;
    }
    let maxInt: StackIntensity = 0;
    let sum = 0;
    let strongCount = 0;
    const topProfiles: string[] = [];

    for (const pid of valid) {
      const cov = ACCREDITATION_GUIDE[pid]!.stackCoverage[layer.id];
      if (cov.intensity > maxInt) maxInt = cov.intensity;
      sum += cov.intensity;
      if (cov.intensity >= 2) {
        strongCount += 1;
        topProfiles.push(pid);
      }
    }

    result[layer.id] = {
      maxIntensity: maxInt,
      averageIntensity: Number((sum / valid.length).toFixed(2)),
      coveredByCount: strongCount,
      topProfiles,
    };
  }

  return result;
}
