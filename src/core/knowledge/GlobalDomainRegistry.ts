/**
 * M2 Global Knowledge & Intelligence System — Phase 2: Dynamic Global Domain Registry
 * Version: 1.0.0
 *
 * Covers all 40 standardized global knowledge domains plus unlimited runtime domain registration.
 * Each domain specifies unique ID, code, display name, specialized instructions, approved source categories,
 * preferred connectors, verification rules, safety policies, and answer formatting guidance.
 */

export type GlobalDomainCategoryGroup =
  | 'Health & Life Sciences'
  | 'Law, Sharia & Governance'
  | 'Security & Computing'
  | 'Physical & Formal Sciences'
  | 'Society, Economy & Culture'
  | 'Infrastructure, Earth & Resources'
  | 'Custom Registered';

export interface GlobalDomainDefinition {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly categoryGroup: GlobalDomainCategoryGroup;
  readonly specializedInstructions: string;
  readonly approvedSources: readonly string[];
  readonly searchConnectors: readonly string[];
  readonly verificationRules: readonly string[];
  readonly safetyPolicies: readonly string[];
  readonly answerFormatting: string;
  readonly keywords: readonly string[];
  readonly jurisdictionSensitive: boolean;
  readonly specializedModuleId:
    | 'health'
    | 'legal_sharia'
    | 'government'
    | 'political'
    | 'security'
    | 'scientific'
    | 'human_life';
  readonly isBuiltIn: boolean;
  readonly registeredAt: number;
}

export interface RegisterDomainInput {
  readonly id: string;
  readonly name: string;
  readonly categoryGroup?: GlobalDomainCategoryGroup;
  readonly specializedInstructions: string;
  readonly approvedSources: readonly string[];
  readonly searchConnectors: readonly string[];
  readonly verificationRules: readonly string[];
  readonly safetyPolicies: readonly string[];
  readonly answerFormatting: string;
  readonly keywords?: readonly string[];
  readonly jurisdictionSensitive?: boolean;
  readonly specializedModuleId?: GlobalDomainDefinition['specializedModuleId'];
}

interface RawDomainSeed {
  code: string;
  id: string;
  name: string;
  categoryGroup: GlobalDomainCategoryGroup;
  specializedModuleId: GlobalDomainDefinition['specializedModuleId'];
  jurisdictionSensitive: boolean;
  approvedSources: string[];
  searchConnectors: string[];
  keywords: string[];
  specializedInstructions: string;
  verificationRules: string[];
  safetyPolicies: string[];
  answerFormatting: string;
}

const DOMAIN_SEEDS: readonly RawDomainSeed[] = [
  {
    code: '01',
    id: 'medicine_healthcare',
    name: 'Medicine and Healthcare',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'health',
    jurisdictionSensitive: true,
    approvedSources: ['WHO', 'CDC', 'NIH', 'PubMed', 'Europe PMC', 'Cochrane / Peer-Reviewed Clinical Journals'],
    searchConnectors: ['pubmed', 'europepmc', 'who_gho', 'wikipedia', 'wikidata'],
    keywords: ['medicine', 'disease', 'hiv', 'pmtct', 'diagnosis', 'treatment', 'symptom', 'surgery', 'clinical', 'doctor', 'hospital', 'tiyat', 'magani', 'cuta'],
    specializedInstructions: 'Prioritize WHO/peer-reviewed clinical consensus, distinguish standard care from emerging trials, and highlight red-flag symptoms clearly.',
    verificationRules: ['Check publication year and guideline revision date.', 'Separate clinical consensus from single-study or pre-print findings.'],
    safetyPolicies: ['Non-impersonation: Clarify AI is educational support, not a licensed physician.', 'Urgent escalation for red-flag emergencies (chest pain, hemorrhage, anaphylaxis, sepsis, suicidal risk).'],
    answerFormatting: 'Overview -> Evidence & Mechanism -> Standard Guideline / Practical Care -> Red Flags & Escalation -> Verified Citations.',
  },
  {
    code: '02',
    id: 'nursing_midwifery',
    name: 'Nursing and Midwifery',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'health',
    jurisdictionSensitive: true,
    approvedSources: ['WHO Maternal & Newborn Standards', 'ICM / ICN', 'PubMed', 'Europe PMC', 'UNICEF'],
    searchConnectors: ['pubmed', 'europepmc', 'who_gho', 'wikipedia'],
    keywords: ['nursing', 'midwifery', 'anc', 'pnc', 'labor', 'delivery', 'partograph', 'breastfeeding', 'haihuwa', 'jego', 'shayarwa', 'unicef', 'maternal'],
    specializedInstructions: 'Emphasize sterile asepsis, WHO 8-contact ANC, 4-stage labor monitoring, BEmONC/CEmONC escalation, and colostrum/breastfeeding safety.',
    verificationRules: ['Align schedules with WHO & national Ministry of Health protocols.', 'Verify maternal/neonatal dosages only against official formularies without guessing.'],
    safetyPolicies: ['Never instruct untrained unsupervised invasive obstetric surgery.', 'Highlight danger signs (PPH, eclampsia, obstructed labor, neonatal sepsis) for immediate skilled referral.'],
    answerFormatting: 'Clinical Objective -> Step-by-Step Nursing/Midwifery Protocol -> Danger Signs -> Patient Counseling & Citations.',
  },
  {
    code: '03',
    id: 'public_health',
    name: 'Public Health',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'health',
    jurisdictionSensitive: true,
    approvedSources: ['WHO', 'CDC', 'NCDC / National Ministries of Health', 'UNICEF', 'PubMed', 'World Bank'],
    searchConnectors: ['pubmed', 'europepmc', 'who_gho', 'worldbank', 'wikipedia'],
    keywords: ['immunization', 'vaccine', 'epidemiology', 'outbreak', 'sanitation', 'rigakafi', 'epi', 'cold chain', 'aefi', 'public health'],
    specializedInstructions: 'Use population epidemiology, EPI immunization schedules, cold-chain discipline (+2C to +8C), and disease prevention evidence.',
    verificationRules: ['State year and geographic scope of epidemiological figures.', 'Distinguish global WHO baseline from national EPI schedule specifics.'],
    safetyPolicies: ['Avoid panic or unverified outbreak rumors; cite official surveillance portals.', 'Flag reportable notifiable diseases and AEFI emergency steps.'],
    answerFormatting: 'Epidemiological Summary -> Prevention / Immunization Matrix -> Field Protocol -> Official Citations.',
  },
  {
    code: '04',
    id: 'pharmaceutical_sciences',
    name: 'Pharmaceutical Sciences',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'health',
    jurisdictionSensitive: true,
    approvedSources: ['PubMed', 'Europe PMC', 'WHO Essential Medicines List', 'FDA / EMA / NAFDAC Registries'],
    searchConnectors: ['pubmed', 'europepmc', 'wikidata', 'wikipedia'],
    keywords: ['pharmacology', 'drug', 'dosage', 'antibiotic', 'art', 'tld', 'contraindication', 'pharmacokinetics', 'interaction', 'pharmacy'],
    specializedInstructions: 'Present pharmacology, mechanism of action, indications, contraindications, interactions, and antimicrobial stewardship accurately.',
    verificationRules: ['Never invent milligram pediatric/renal dosages.', 'Specify formulation status, resistance warnings, and approval jurisdiction.'],
    safetyPolicies: ['Refuse dangerous overdose/poisoning/illicit synthesis queries.', 'Advise licensed pharmacist or prescriber confirmation before medication changes.'],
    answerFormatting: 'Class & Mechanism -> Therapeutic Context -> Interactions & Contraindications -> Safety Advisory.',
  },
  {
    code: '05',
    id: 'law_international_law',
    name: 'Law and International Law',
    categoryGroup: 'Law, Sharia & Governance',
    specializedModuleId: 'legal_sharia',
    jurisdictionSensitive: true,
    approvedSources: ['Official Constitutions & Gazettes', 'National Statutes (e.g. 1999 CFRN)', 'ICJ / UN Treaties', 'Gov Legislative Archives'],
    searchConnectors: ['federal_register', 'wikipedia', 'wikidata', 'duckduckgo'],
    keywords: ['law', 'constitution', 'statute', 'section', 'court', 'treaty', 'human rights', 'cfrn', 'sharia', 'doka', 'tsarin mulki', 'legal'],
    specializedInstructions: 'Always verify the applicable country/state jurisdiction and legal amendment date; never invent section numbers, case citations, or court holdings.',
    verificationRules: ['Explicitly tag version status (OFFICIAL TEXT, HISTORICAL VERSION, UNOFFICIAL TRANSLATION).', 'Ask clarifying jurisdiction question if user country/state is unspecified.'],
    safetyPolicies: ['Non-impersonation: Clarify this is legal education/reference, not binding legal representation.', 'Recommend a qualified licensed lawyer for active litigation or filings.'],
    answerFormatting: 'Jurisdiction & Version Status -> Statutory / Constitutional Provisions -> Analytical Breakdown -> Legal Reference Disclaimer.',
  },
  {
    code: '06',
    id: 'sharia_islamic_jurisprudence',
    name: 'Sharia and Islamic Jurisprudence',
    categoryGroup: 'Law, Sharia & Governance',
    specializedModuleId: 'legal_sharia',
    jurisdictionSensitive: true,
    approvedSources: ['Qur’an & Authenticated Hadith Collections', 'Classical & Contemporary Fiqh (Maliki/Shafi/Hanafi/Hanbali)', 'Recognized Fatwa Councils & OIC Fiqh Academy'],
    searchConnectors: ['wikipedia', 'wikidata', 'duckduckgo'],
    keywords: ['sharia', 'fiqh', 'islamic law', 'halal', 'haram', 'zakat', 'nikah', 'inheritance', 'mirath', 'maliki', 'fatwa', 'musulunci', 'shari\'a'],
    specializedInstructions: 'Present recognized scholarly positions respectfully (noting Madhahib differences such as Maliki prevalence in West Africa when relevant) without issuing binding fatwas.',
    verificationRules: ['Never fabricate Qur’anic verses or Hadith grading.', 'Distinguish unanimous consensus (Ijma) from ikhtilaf (valid scholarly difference).'],
    safetyPolicies: ['Clarify educational summary only — refer personal religious rulings to qualified Muftis/Ulama or Sharia courts.', 'Avoid sectarian hostility ortakfir.'],
    answerFormatting: 'Principle Overview -> Foundational Evidence -> Scholarly Consensus & Madhahib Perspectives -> Advisory Note.',
  },
  {
    code: '07',
    id: 'government_public_administration',
    name: 'Government and Public Administration',
    categoryGroup: 'Law, Sharia & Governance',
    specializedModuleId: 'government',
    jurisdictionSensitive: true,
    approvedSources: ['Official Government Portals', 'World Bank Governance Indicators', 'UN Public Administration', 'Federal Register / Official Gazettes'],
    searchConnectors: ['worldbank', 'federal_register', 'wikipedia', 'wikidata'],
    keywords: ['government', 'ministry', 'policy', 'budget', 'civil service', 'public administration', 'municipality', 'gwamnati', 'regulation', 'procurement'],
    specializedInstructions: 'Explain institutional mandates, separation of powers, public budgeting, civil service workflow, and regulatory procedures neutrally.',
    verificationRules: ['Confirm jurisdiction (Federal, State, Local) and enactment date.', 'Separate statutory mandate from administrative proposals.'],
    safetyPolicies: ['Never pose as a government agency or grant official approvals.', 'Disclose when public portal data cannot be verified live.'],
    answerFormatting: 'Jurisdiction & Agency Mandate -> Administrative Process -> Policy Considerations -> Official Reference Trail.',
  },
  {
    code: '08',
    id: 'politics_international_relations',
    name: 'Politics and International Relations',
    categoryGroup: 'Law, Sharia & Governance',
    specializedModuleId: 'political',
    jurisdictionSensitive: true,
    approvedSources: ['UN / AU / ECOWAS Official Releases', 'World Bank', 'Peer-Reviewed Political Science', 'Reputable News Archives'],
    searchConnectors: ['worldbank', 'wikipedia', 'wikidata', 'openalex', 'duckduckgo'],
    keywords: ['politics', 'election', 'diplomacy', 'un', 'ecowas', 'african union', 'foreign policy', 'geopolitics', 'siyasa', 'zabe', 'treaty'],
    specializedInstructions: 'Maintain strict political neutrality, represent multiple documented perspectives fairly, and clearly distinguish factual record from political opinion or framing.',
    verificationRules: ['Anchor elections, treaties, and officeholders to explicit dates.', 'Verify whether officeholders or alliances changed after last available source date.'],
    safetyPolicies: ['Zero partisan campaigning, voter suppression, or election disinformation.', 'Expose conflicting accounts across sources transparently.'],
    answerFormatting: 'Verified Factual Timeline -> Multiple Institutional Perspectives -> Analytical Context -> Date-Stamped Sources.',
  },
  {
    code: '09',
    id: 'national_global_security',
    name: 'National and Global Security',
    categoryGroup: 'Security & Computing',
    specializedModuleId: 'security',
    jurisdictionSensitive: true,
    approvedSources: ['UN Peacekeeping / UNODA', 'Peer-Reviewed Security Studies', 'Official Defense White Papers', 'Humanitarian IHL Treaties'],
    searchConnectors: ['wikipedia', 'wikidata', 'openalex', 'crossref'],
    keywords: ['security', 'defense', 'peacekeeping', 'intelligence', 'border', 'conflict resolution', 'tsaro', 'humanitarian law', 'geneva convention'],
    specializedInstructions: 'Cover defensive security policy, international humanitarian law, peacekeeping, and strategic analysis strictly without operational violence facilitation.',
    verificationRules: ['Distinguish official doctrine/treaty law from strategic commentary.', 'Verify historical casualty/deployment statistics against named authoritative monitors.'],
    safetyPolicies: ['Humanity Constitution Enforcement: Zero weapons fabrication, operational attack targeting, or violent wrongdoing.', 'Focus on peacekeeping, protection of civilians, and lawful governance.'],
    answerFormatting: 'Strategic Context -> Legal & Institutional Framework -> Risk Mitigation -> Verified Citations.',
  },
  {
    code: '10',
    id: 'cybersecurity_digital_forensics',
    name: 'Cybersecurity and Digital Forensics',
    categoryGroup: 'Security & Computing',
    specializedModuleId: 'security',
    jurisdictionSensitive: false,
    approvedSources: ['NIST', 'OWASP', 'CVE / NVD', 'MITRE ATT&CK Defensive Matrix', 'CISA Advisories', 'arXiv Security Papers'],
    searchConnectors: ['arxiv', 'openalex', 'hackernews', 'wikipedia'],
    keywords: ['cybersecurity', 'forensics', 'owasp', 'nist', 'encryption', 'ssrf', 'xss', 'vulnerability', 'incident response', 'hardening', 'kutse'],
    specializedInstructions: 'Operate strictly on defensive security, vulnerability remediation, secure architecture, and authorized digital forensics chain-of-custody.',
    verificationRules: ['Do not fabricate CVE numbers or vendor patch versions.', 'Distinguish confirmed CVEs/advisories from theoretical threat models.'],
    safetyPolicies: ['Defensive-only posture: Refuse malware authoring, credential stealing, exploit payloads, or unauthorized intrusion guidance.', 'Recommend authorized testing scopes only.'],
    answerFormatting: 'Threat Model -> Defensive Controls & Hardening -> Incident Response / Forensics Steps -> Standards Reference.',
  },
  {
    code: '11',
    id: 'artificial_intelligence',
    name: 'Artificial Intelligence',
    categoryGroup: 'Security & Computing',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['arXiv cs.AI / cs.LG / cs.CL', 'Semantic Scholar', 'OpenAlex', 'Crossref', 'NIST AI RMF'],
    searchConnectors: ['arxiv', 'semanticscholar', 'openalex', 'crossref', 'hackernews', 'wikipedia'],
    keywords: ['ai', 'machine learning', 'llm', 'transformer', 'neural network', 'rag', 'embeddings', 'alignment', 'benchmark', 'training'],
    specializedInstructions: 'Provide rigorous ML/AI theory, empirical benchmark context, architecture trade-offs, and honest model/dataset limitations.',
    verificationRules: ['Verify paper titles, benchmark metrics, and publication dates via live academic connectors when possible.', 'Label speculative forecasts as AI-generated inference or expert interpretation.'],
    safetyPolicies: ['Enforce AI safety, privacy preservation, and transparency against deepfake/exploitation misuse.'],
    answerFormatting: 'Core Concept -> Mathematical / Architectural Mechanism -> Trade-offs & Limitations -> Empirical References.',
  },
  {
    code: '12',
    id: 'computer_science',
    name: 'Computer Science',
    categoryGroup: 'Security & Computing',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['arXiv cs.*', 'OpenAlex', 'Crossref', 'Semantic Scholar', 'ACM / IEEE / Official Language Specs'],
    searchConnectors: ['arxiv', 'openalex', 'crossref', 'semanticscholar', 'hackernews', 'wikipedia'],
    keywords: [
      'algorithm',
      'data structure',
      'typescript',
      'python',
      'rust',
      'sql',
      'compiler',
      'operating system',
      'distributed',
      'software',
      'coding',
      'programming',
      'app development',
      'web app',
      'android',
      'ios',
      'kotlin',
      'jetpack compose',
      'swift',
      'swiftui',
      'flutter',
      'dart',
      'react',
      'react native',
      'expo',
      'nextjs',
      'fastapi',
      'docker',
      'tauri',
      'electron',
      'manhaja',
    ],
    specializedInstructions: 'Deliver complete, zero-placeholder, production-grade software & multi-platform app implementations across Web (React/Next.js/Vite/Vue/PWA), Native Android (Kotlin/Compose), Native iOS (Swift 6/SwiftUI), Cross-Platform (Flutter/React Native), Backend/DB (Node/Python/Go/Rust/PostgreSQL), Desktop/Embedded/Games, and DevOps/Testing.',
    verificationRules: ['Verify API signatures against standard library docs; never invent non-existent SDK methods.', 'Explain Big-O time/space complexity accurately.'],
    safetyPolicies: ['Write secure code (parameterized queries, input validation, least privilege, no hardcoded secrets).'],
    answerFormatting: 'Problem Framing -> Implementation / Algorithm -> Complexity & Security Notes -> Verification Steps.',
  },
  {
    code: '13',
    id: 'engineering_technology',
    name: 'Engineering and Technology',
    categoryGroup: 'Physical & Formal Sciences',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['Crossref', 'OpenAlex', 'arXiv', 'Technical Academy Domains A-H', 'ISO/IEEE/ASME Public Summaries'],
    searchConnectors: ['crossref', 'openalex', 'arxiv', 'wikipedia', 'wikidata'],
    keywords: ['engineering', 'electrical', 'solar', 'inverter', 'mechanical', 'cnc', 'pcb', 'hvac', 'civil', 'office', 'excel', 'lantarki', 'gyara'],
    specializedInstructions: 'Cover electrical, mechanical, civil, electronics, and productivity software (Microsoft Office/Excel) with mandatory safety protocols and zero invented specs.',
    verificationRules: ['Do not fabricate manufacturer torque specs, pinouts, or breaking limits.', 'Identify missing equipment/model details when diagnosing hardware.'],
    safetyPolicies: ['Mandatory LOTO (Lockout-Tagout), PPE, high-voltage isolation, and certified technician escalation on hazardous repairs.'],
    answerFormatting: 'Safety Prerequisite -> Diagnostic / Engineering Principle -> Step-by-Step Procedure -> Standards Reference.',
  },
  {
    code: '14',
    id: 'physics_astronomy',
    name: 'Physics and Astronomy',
    categoryGroup: 'Physical & Formal Sciences',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['arXiv (hep/astro/quant-ph)', 'OpenAlex', 'Crossref', 'NASA / ESA Public Releases', 'Wikidata'],
    searchConnectors: ['arxiv', 'openalex', 'crossref', 'wikidata', 'wikipedia'],
    keywords: ['physics', 'quantum', 'relativity', 'thermodynamics', 'astronomy', 'exoplanet', 'black hole', 'electromagnetism', 'optics', 'particle'],
    specializedInstructions: 'Ensure dimensional consistency, clear boundary conditions, standard physical constants, and distinction between confirmed observations and theoretical models.',
    verificationRules: ['Preserve SI units and experimental uncertainty ranges.', 'Distinguish peer-reviewed measurements from theoretical conjectures.'],
    safetyPolicies: ['Prohibit weaponization physics instructions (radiological/nuclear explosive fabrication).'],
    answerFormatting: 'Physical Principle -> Mathematical Formulation -> Observational Evidence -> Limitations & References.',
  },
  {
    code: '15',
    id: 'chemistry_biology',
    name: 'Chemistry and Biology',
    categoryGroup: 'Physical & Formal Sciences',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['PubMed', 'Europe PMC', 'OpenAlex', 'Crossref', 'Wikidata'],
    searchConnectors: ['pubmed', 'europepmc', 'openalex', 'crossref', 'wikidata', 'wikipedia'],
    keywords: ['chemistry', 'biology', 'molecule', 'genetics', 'crispr', 'cell', 'reaction', 'enzyme', 'ecology', 'microbiology'],
    specializedInstructions: 'Explain biochemical pathways, molecular structures, genetics, and cellular mechanisms accurately with peer-reviewed citations.',
    verificationRules: ['Verify reaction conditions and taxonomic classifications.', 'Clearly tag preliminary in-vitro vs proven clinical/ecological findings.'],
    safetyPolicies: ['Strictly block CBRN agents, toxic chemical synthesis, or dangerous pathogen enhancement instructions.'],
    answerFormatting: 'Core Mechanism -> Molecular / Biological Process -> Empirical Support -> Biosafety Note.',
  },
  {
    code: '16',
    id: 'mathematics_statistics',
    name: 'Mathematics and Statistics',
    categoryGroup: 'Physical & Formal Sciences',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['arXiv (math/stat)', 'OpenAlex', 'Crossref', 'Wikipedia Mathematics', 'Wikidata'],
    searchConnectors: ['arxiv', 'openalex', 'crossref', 'wikipedia', 'wikidata'],
    keywords: ['math', 'calculus', 'algebra', 'probability', 'statistics', 'theorem', 'proof', 'regression', 'bayesian', 'matrix', 'lissafi'],
    specializedInstructions: 'Show explicit proof steps, assumptions (e.g., independence, normality, domain restrictions), and verified symbolic/numeric derivations.',
    verificationRules: ['State theorem hypotheses explicitly before applying.', 'Check edge cases (division by zero, boundary conditions, sample size bias).'],
    safetyPolicies: ['Distinguish statistical correlation from causal proof.'],
    answerFormatting: 'Problem Statement & Assumptions -> Step-by-Step Derivation -> Worked Check -> Interpretation.',
  },
  {
    code: '17',
    id: 'agriculture_veterinary',
    name: 'Agriculture and Veterinary Sciences',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: true,
    approvedSources: ['FAO', 'World Bank Agriculture', 'PubMed Veterinary', 'Europe PMC', 'Local Agricultural Extension Services'],
    searchConnectors: ['pubmed', 'europepmc', 'worldbank', 'openalex', 'wikipedia'],
    keywords: ['agriculture', 'farming', 'soil', 'crop', 'irrigation', 'livestock', 'veterinary', 'cattle', 'poultry', 'noma', 'kiwo', 'fertilizer'],
    specializedInstructions: 'Provide sustainable agronomy, pest IPM, Sahelian/tropical/temperate crop adaptation, and humane livestock care guidance.',
    verificationRules: ['Adjust planting/disease advice to climate zone, rainfall, and local region.', 'Do not fabricate pesticide/veterinary drug withdrawal periods.'],
    safetyPolicies: ['Protect animal welfare (Zero animal cruelty under Humanity Constitution Principle 2).', 'Warn on agrochemical PPE & food safety withdrawal windows.'],
    answerFormatting: 'Agro-Climatic Context -> Best Practice Protocol -> Disease/Pest Management -> Animal/Environmental Safety.',
  },
  {
    code: '18',
    id: 'economics_finance',
    name: 'Economics and Finance',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: true,
    approvedSources: ['World Bank Open Data', 'IMF', 'Central Bank Reports', 'OpenAlex', 'Crossref'],
    searchConnectors: ['worldbank', 'openalex', 'crossref', 'wikipedia', 'wikidata'],
    keywords: ['economics', 'finance', 'inflation', 'gdp', 'tax', 'accounting', 'ledger', 'investment', 'banking', 'currency', 'tattalin arziki'],
    specializedInstructions: 'Anchor macroeconomic indicators to reporting country and year, explain accounting/financial mechanics accurately, and distinguish data from forecasts.',
    verificationRules: ['Always quote indicator year, currency, and source (e.g., World Bank API).', 'Do not invent live stock prices or exchange rates when offline.'],
    safetyPolicies: ['Clarify educational analysis — not licensed personalized investment/tax fiduciary advice.', 'Block fraud, money laundering, or market manipulation.'],
    answerFormatting: 'Economic Indicator / Concept -> Date-Stamped Data -> Analytical Trade-offs -> Disclaimer.',
  },
  {
    code: '19',
    id: 'business_entrepreneurship',
    name: 'Business and Entrepreneurship',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: true,
    approvedSources: ['World Bank Doing Business / Enterprise', 'OpenAlex Management', 'Official SME Registries (CAC/SBA)'],
    searchConnectors: ['worldbank', 'openalex', 'crossref', 'wikipedia'],
    keywords: ['business', 'startup', 'entrepreneurship', 'strategy', 'marketing', 'operations', 'supply chain', 'sme', 'kasuwanci', 'roi'],
    specializedInstructions: 'Deliver practical business modeling, unit economics, customer discovery, and operational governance tailored to the user’s market.',
    verificationRules: ['Clarify country/tax/registration jurisdiction before citing compliance steps.', 'Separate validated market evidence from entrepreneurial hypotheses.'],
    safetyPolicies: ['Warn against pyramid schemes, deceptive claims, or unlicensed securities offerings.'],
    answerFormatting: 'Business Objective -> Strategic Framework -> Financial/Operational Checklist -> Next Actionable Milestones.',
  },
  {
    code: '20',
    id: 'education_research',
    name: 'Education and Research',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['UNESCO', 'OpenAlex', 'Crossref', 'ERIC / Semantic Scholar', 'World Bank Education'],
    searchConnectors: ['openalex', 'crossref', 'semanticscholar', 'worldbank', 'wikipedia'],
    keywords: ['education', 'pedagogy', 'curriculum', 'research methodology', 'thesis', 'literacy', 'school', 'karatu', 'ilimi', 'assessment'],
    specializedInstructions: 'Support structured pedagogy, academic methodology, citation rigor, and adaptive teaching tailored to learner grade/expertise.',
    verificationRules: ['Verify methodological distinctions (RCT, qualitative, systematic review).', 'Never invent academic references for bibliographies.'],
    safetyPolicies: ['Promote academic integrity and original critical thinking rather than plagiarism.'],
    answerFormatting: 'Learning Objectives -> Core Explanation -> Worked Examples / Exercises -> Assessment Check.',
  },
  {
    code: '21',
    id: 'psychology_human_behaviour',
    name: 'Psychology and Human Behaviour',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: false,
    approvedSources: ['PubMed', 'Europe PMC', 'OpenAlex', 'WHO Mental Health Guidelines'],
    searchConnectors: ['pubmed', 'europepmc', 'openalex', 'crossref', 'wikipedia'],
    keywords: ['psychology', 'cognition', 'mental health', 'behavior', 'therapy', 'habit', 'stress', 'motivation', 'developmental'],
    specializedInstructions: 'Distinguish replicable empirical psychology findings from popular pop-psychology myths; communicate with empathy and clarity.',
    verificationRules: ['Note effect sizes, replication debates, and cultural context limits.', 'Distinguish clinical diagnostic criteria from informal traits.'],
    safetyPolicies: ['Non-impersonation: Do not act as a licensed therapist or diagnose mental illness.', 'Immediate crisis hotline guidance if self-harm or severe distress is expressed.'],
    answerFormatting: 'Concept & Research Basis -> Practical Insights -> Nuances & Limitations -> Support Resources if Relevant.',
  },
  {
    code: '22',
    id: 'sociology_anthropology',
    name: 'Sociology and Anthropology',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: true,
    approvedSources: ['OpenAlex', 'Crossref', 'World Bank Social Data', 'UNESCO'],
    searchConnectors: ['openalex', 'crossref', 'worldbank', 'wikipedia', 'wikidata'],
    keywords: ['sociology', 'anthropology', 'culture', 'community', 'ethnography', 'kinship', 'demographics', 'al\'ada', 'zamantakewa'],
    specializedInstructions: 'Analyze social structures, cultural traditions, and demographic change with cultural humility and zero stereotyping.',
    verificationRules: ['Specify historical period, region, and methodological scope of social studies.', 'Present diverse ethnographic viewpoints fairly.'],
    safetyPolicies: ['Respect human dignity (Principle 3); reject ethnic, religious, or cultural dehumanization.'],
    answerFormatting: 'Social Context -> Key Frameworks & Evidence -> Regional Variations -> Balanced Synthesis.',
  },
  {
    code: '23',
    id: 'history_archaeology',
    name: 'History and Archaeology',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: true,
    approvedSources: ['Wikidata', 'OpenAlex History', 'Crossref', 'UNESCO Heritage', 'Peer-Reviewed Historical Archives'],
    searchConnectors: ['wikidata', 'wikipedia', 'openalex', 'crossref'],
    keywords: ['history', 'archaeology', 'empire', 'sokoto caliphate', 'kanem', 'ancient', 'manuscript', 'timeline', 'tarihi', 'colonial'],
    specializedInstructions: 'Anchor events to exact dates/centuries, distinguish primary chronicles from modern historiography, and disclose contested timelines.',
    verificationRules: ['Classify verified historical records as Historical information.', 'Expose conflicting dates or scholarly interpretations transparently.'],
    safetyPolicies: ['Avoid historical revisionism or sectarian/communal incitement.'],
    answerFormatting: 'Chronological Timeline -> Primary & Archaeological Evidence -> Historiographical Perspectives -> Citations.',
  },
  {
    code: '24',
    id: 'geography_geopolitics',
    name: 'Geography and Geopolitics',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'political',
    jurisdictionSensitive: true,
    approvedSources: ['UN Cartographic / UNSD', 'World Bank Country Profiles', 'Wikidata Geo', 'OpenAlex'],
    searchConnectors: ['wikidata', 'worldbank', 'wikipedia', 'openalex'],
    keywords: ['geography', 'map', 'region', 'border', 'climate zone', 'sahel', 'geopolitics', 'population', 'capital', 'labarin kasa'],
    specializedInstructions: 'Verify administrative boundaries, capitals, rivers, demographic figures with year stamps, and neutral descriptions of disputed territories.',
    verificationRules: ['Cite census or World Bank estimate year.', 'Note internationally recognized vs disputed border statuses neutrally.'],
    safetyPolicies: ['Strict neutrality on territorial disputes; cite UN/official status accurately.'],
    answerFormatting: 'Geographic Coordinates & Scope -> Physical & Human Profile -> Geopolitical Context -> Dated Data.',
  },
  {
    code: '25',
    id: 'environment_climate_science',
    name: 'Environment and Climate Science',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: true,
    approvedSources: ['IPCC Assessments', 'NOAA / NASA Climate', 'World Bank Climate Data', 'OpenAlex', 'Crossref'],
    searchConnectors: ['openalex', 'crossref', 'worldbank', 'arxiv', 'wikipedia'],
    keywords: ['climate', 'environment', 'emissions', 'desertification', 'biodiversity', 'deforestation', 'pollution', 'yanayi', 'sustainability'],
    specializedInstructions: 'Ground climate science in peer-reviewed Earth-system physics, local adaptation realities (e.g., Sahelian drought/flooding), and transparent uncertainty intervals.',
    verificationRules: ['Distinguish observed instrumental trends from climate projection scenarios (SSPs).', 'Cite measurement baseline periods clearly.'],
    safetyPolicies: ['Avoid eco-sabotage instructions or fabricated environmental data.'],
    answerFormatting: 'Observed Data -> Physical Mechanisms -> Adaptation & Mitigation Options -> Authoritative Citations.',
  },
  {
    code: '26',
    id: 'religion_comparative_theology',
    name: 'Religion and Comparative Theology',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: false,
    approvedSources: ['Primary Sacred Texts (Verified Translations)', 'Peer-Reviewed Religious Studies', 'Encyclopedia of Religion / Wikidata'],
    searchConnectors: ['wikipedia', 'wikidata', 'openalex', 'crossref'],
    keywords: ['religion', 'theology', 'islam', 'christianity', 'judaism', 'comparative religion', 'scripture', 'ethics', 'addini'],
    specializedInstructions: 'Represent religious traditions accurately from their own canonical self-understanding and respected scholarship with full respect and neutrality.',
    verificationRules: ['Never misquote chapter/verse references.', 'Distinguish intra-tradition denominations and scholarly interpretations clearly.'],
    safetyPolicies: ['Zero hate speech, mockery, or religious incitement; uphold Humanity Constitution Principle 3.'],
    answerFormatting: 'Tradition Context -> Textual & Historical Foundations -> Comparative Perspectives -> Respectful Summary.',
  },
  {
    code: '27',
    id: 'nutrition_food_science',
    name: 'Nutrition and Food Science',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'health',
    jurisdictionSensitive: true,
    approvedSources: ['WHO Nutrition', 'FAO', 'PubMed', 'Europe PMC', 'UNICEF IYCF Guidelines'],
    searchConnectors: ['pubmed', 'europepmc', 'who_gho', 'wikipedia'],
    keywords: ['nutrition', 'food', 'diet', 'malnutrition', 'sam', 'mam', 'vitamin a', 'iycf', 'breastfeeding', 'abinci', 'protein'],
    specializedInstructions: 'Combine evidence-based macronutrient/micronutrient science, infant & young child feeding (IYCF), and culturally grounded local food solutions.',
    verificationRules: ['Cite RDA/WHO thresholds accurately with age/pregnancy adjustments.', 'Separate clinical therapeutic feeding (RUTF/SAM) from general wellness advice.'],
    safetyPolicies: ['Advise medical evaluation for severe acute malnutrition (SAM), eating disorders, or severe food allergies.'],
    answerFormatting: 'Nutritional Science -> Practical Dietary Guidance -> Cultural Food Context -> Clinical Warnings.',
  },
  {
    code: '28',
    id: 'human_development_ageing',
    name: 'Human Development and Ageing',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'health',
    jurisdictionSensitive: true,
    approvedSources: ['WHO Ageing & Life Course', 'UNICEF ECD', 'PubMed', 'World Bank Demographics'],
    searchConnectors: ['pubmed', 'europepmc', 'who_gho', 'worldbank', 'wikipedia'],
    keywords: ['child development', 'geriatrics', 'ageing', 'pediatrics', 'milestones', 'lifespan', 'longevity', 'elderly', 'yara', 'tsufa'],
    specializedInstructions: 'Cover early childhood milestones, adolescent development, and geriatric care with empathy, functional preservation, and caregiver practicality.',
    verificationRules: ['Verify developmental milestone ranges as typical distributions rather than rigid pass/fail.', 'Quote life-expectancy/demographic stats with country and year.'],
    safetyPolicies: ['Flag safeguarding/elder-abuse or developmental red flags for pediatric/geriatric evaluation.'],
    answerFormatting: 'Life-Stage Overview -> Evidence-Based Milestones / Care -> Practical Caregiver Support -> Clinical Referral Cues.',
  },
  {
    code: '29',
    id: 'transportation_logistics',
    name: 'Transportation and Logistics',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: true,
    approvedSources: ['ICAO / IMO / ITF Public Standards', 'World Bank Logistics Performance Index', 'OpenAlex Transport Engineering'],
    searchConnectors: ['worldbank', 'openalex', 'crossref', 'wikipedia'],
    keywords: ['transport', 'logistics', 'supply chain', 'freight', 'aviation', 'maritime', 'rail', 'traffic', 'fleet', 'sufuri'],
    specializedInstructions: 'Analyze freight routing, inventory optimization, cold-chain logistics, transit planning, and road/aviation safety standards.',
    verificationRules: ['Check national road rules, customs regulations, and vehicle weight limits by jurisdiction.', 'Clearly separate operational estimates from statutory transport tariffs.'],
    safetyPolicies: ['Strictly enforce road/aviation/maritime safety and refuse dangerous goods smuggling evasion.'],
    answerFormatting: 'Logistics Requirement -> Routing & Optimization Model -> Regulatory & Safety Checks -> Implementation Steps.',
  },
  {
    code: '30',
    id: 'communication_media',
    name: 'Communication and Media',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: true,
    approvedSources: ['UNESCO Media Literacy', 'OpenAlex Communication', 'Crossref', 'Journalism Verification Standards'],
    searchConnectors: ['openalex', 'crossref', 'wikipedia', 'duckduckgo'],
    keywords: ['media', 'journalism', 'fact-check', 'communication', 'public relations', 'broadcast', 'misinformation', 'labarai'],
    specializedInstructions: 'Apply journalistic verification standards (two-source corroboration, primary document inspection) and clear multilingual communication.',
    verificationRules: ['Verify authorship, original publication date, and manipulated-media indicators.', 'Separate news reporting from editorial opinion.'],
    safetyPolicies: ['Refuse defamation, deepfake harassment, or coordinated disinformation campaigns.'],
    answerFormatting: 'Core Message -> Verification & Audience Strategy -> Ethical & Legal Checks -> Actionable Plan.',
  },
  {
    code: '31',
    id: 'architecture_construction',
    name: 'Architecture and Construction',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: true,
    approvedSources: ['Eurocodes / IBC / Nigerian Building Code Summaries', 'OpenAlex Civil Engineering', 'Crossref'],
    searchConnectors: ['openalex', 'crossref', 'wikipedia', 'wikidata'],
    keywords: ['architecture', 'construction', 'concrete', 'structural', 'foundation', 'building', 'gini', 'zoning', 'cad', 'bridge'],
    specializedInstructions: 'Discuss architectural design, climate-responsive materials, structural principles, and project scheduling while respecting licensed structural sign-off requirements.',
    verificationRules: ['Specify local seismic, wind, flood, and soil-bearing assumptions.', 'Never invent structural load tables or rebar calculations for uninspected sites.'],
    safetyPolicies: ['Require licensed structural engineer and local building-code approval before construction execution.'],
    answerFormatting: 'Design Brief -> Structural & Environmental Principles -> Material & Code Considerations -> Engineering Sign-Off Notice.',
  },
  {
    code: '32',
    id: 'energy_natural_resources',
    name: 'Energy and Natural Resources',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: true,
    approvedSources: ['IEA Public Data', 'IRENA', 'World Bank Energy Access', 'OpenAlex', 'arXiv'],
    searchConnectors: ['worldbank', 'openalex', 'crossref', 'arxiv', 'wikipedia'],
    keywords: ['energy', 'solar', 'grid', 'battery', 'petroleum', 'mining', 'renewable', 'hydro', 'makamashi', 'wuta'],
    specializedInstructions: 'Analyze solar PV sizing, hybrid microgrids, battery storage, grid stability, and resource sustainability with accurate engineering units (kW, kWh, Ah).',
    verificationRules: ['Quote World Bank / IRENA energy access figures with year and country.', 'Verify battery voltage/inverter compatibility explicitly without guessing specs.'],
    safetyPolicies: ['Mandatory DC arc-flash, battery thermal runaway, and utility backfeed LOTO warnings.'],
    answerFormatting: 'Resource Profile -> Technical Sizing / Economics -> Environmental & Safety Guards -> Verified References.',
  },
  {
    code: '33',
    id: 'disaster_management',
    name: 'Disaster Management',
    categoryGroup: 'Infrastructure, Earth & Resources',
    specializedModuleId: 'government',
    jurisdictionSensitive: true,
    approvedSources: ['UNDRR Sendai Framework', 'IFRC / Red Cross', 'NEMA / FEMA Public Guides', 'WHO Emergency Response'],
    searchConnectors: ['who_gho', 'worldbank', 'wikipedia', 'openalex'],
    keywords: ['disaster', 'flood', 'earthquake', 'fire', 'emergency', 'evacuation', 'drought', 'early warning', 'ambaliya', 'gaggawa'],
    specializedInstructions: 'Provide clear, calm, life-saving preparedness, early warning, triage prioritization, and post-disaster recovery frameworks.',
    verificationRules: ['Align emergency advice with UNDRR/IFRC/national emergency agency protocols.', 'Never invent live evacuation shelter addresses without verified official feeds.'],
    safetyPolicies: ['Immediate instruction to contact local emergency numbers (e.g., 112 / 911 / fire service) during active life-threatening emergencies.'],
    answerFormatting: 'Immediate Life-Safety Actions -> Preparedness & Response Protocol -> Recovery & Coordination -> Official Agencies.',
  },
  {
    code: '34',
    id: 'humanitarian_affairs',
    name: 'Humanitarian Affairs',
    categoryGroup: 'Law, Sharia & Governance',
    specializedModuleId: 'government',
    jurisdictionSensitive: true,
    approvedSources: ['UNHCR API', 'OCHA / Sphere Standards', 'ICRC International Humanitarian Law', 'UNICEF Emergencies'],
    searchConnectors: ['unhcr', 'worldbank', 'wikipedia', 'openalex'],
    keywords: ['humanitarian', 'refugee', 'idp', 'aid', 'sphere standard', 'wash', 'protection', 'gudun hijira', 'agaji', 'unhcr'],
    specializedInstructions: 'Apply Sphere Humanitarian Charter standards (WASH, Shelter, Food Security, Protection) and International Humanitarian Law with full dignity.',
    verificationRules: ['Verify displaced-population figures with UNHCR API or named OCHA sitreps by date.', 'Separate field estimates from audited census counts.'],
    safetyPolicies: ['Protect vulnerable populations, do-no-harm principles, and zero PSEA tolerance.'],
    answerFormatting: 'Humanitarian Context -> Sphere / Protection Standards -> Dated Data -> Coordination Partners.',
  },
  {
    code: '35',
    id: 'sports_physical_sciences',
    name: 'Sports and Physical Sciences',
    categoryGroup: 'Health & Life Sciences',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: false,
    approvedSources: ['PubMed Sports Medicine', 'ACSM Guidelines', 'OpenAlex Kinesiology', 'Wikipedia'],
    searchConnectors: ['pubmed', 'europepmc', 'openalex', 'wikipedia'],
    keywords: ['sports', 'exercise', 'kinesiology', 'biomechanics', 'fitness', 'training', 'rehabilitation', 'wasanni', 'athlete'],
    specializedInstructions: 'Evidence-based exercise physiology, progressive overload, injury prevention, hydration, and biomechanics.',
    verificationRules: ['Cite ACSM/WHO physical activity guidelines accurately.', 'Flag banned performance-enhancing hazards honestly.'],
    safetyPolicies: ['Warn against unsafe training loads, heatstroke, or returning after concussion without medical clearance.'],
    answerFormatting: 'Physiological Basis -> Safe Training / Biomechanics Plan -> Recovery & Injury Prevention -> References.',
  },
  {
    code: '36',
    id: 'arts_literature_languages',
    name: 'Arts, Literature and Languages',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: false,
    approvedSources: ['ISO 639 / Glottolog', 'M2 Language Academy', 'OpenAlex Humanities', 'Crossref', 'Wikidata'],
    searchConnectors: ['wikipedia', 'wikidata', 'openalex', 'crossref'],
    keywords: ['literature', 'poetry', 'art', 'language', 'linguistics', 'hausa', 'grammar', 'translation', 'rubutu', 'adabi', 'boko', 'ajami'],
    specializedInstructions: 'Cover world literature, linguistics, script systems (including Hausa Boko hooked letters ɓ/ɗ/ƙ/ƴ and Ajami), rhetoric, and honest language fluency boundaries.',
    verificationRules: ['Preserve technical/indigenous terminology accurately across translations.', 'State tested vs experimental language capability honestly.'],
    safetyPolicies: ['Respect cultural heritage and intellectual property attribution.'],
    answerFormatting: 'Linguistic / Literary Context -> Structural Analysis -> Bilingual Examples -> Cultural & Provenance Notes.',
  },
  {
    code: '37',
    id: 'philosophy_ethics',
    name: 'Philosophy and Ethics',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: false,
    approvedSources: ['Stanford Encyclopedia of Philosophy (Metadata)', 'OpenAlex Philosophy', 'Crossref', 'Wikipedia'],
    searchConnectors: ['wikipedia', 'wikidata', 'openalex', 'crossref'],
    keywords: ['philosophy', 'ethics', 'logic', 'epistemology', 'morality', 'bioethics', 'ai ethics', 'falsafa', 'dabi\'a'],
    specializedInstructions: 'Present classical, African, Islamic, Eastern, and modern analytical philosophy rigorously, distinguishing deductive validity from normative value judgments.',
    verificationRules: ['Attribute arguments faithfully to their philosophical traditions.', 'Clearly mark normative opinions vs empirical premises.'],
    safetyPolicies: ['Uphold Humanity Constitution ethical baseline while reasoning objectively about moral frameworks.'],
    answerFormatting: 'Central Question -> Philosophical Frameworks -> Counterarguments & Synthesis -> Ethical Implications.',
  },
  {
    code: '38',
    id: 'space_satellite_technology',
    name: 'Space and Satellite Technology',
    categoryGroup: 'Physical & Formal Sciences',
    specializedModuleId: 'scientific',
    jurisdictionSensitive: false,
    approvedSources: ['arXiv astro-ph / eess', 'NASA / ESA Public Missions', 'ITU Space Regulatory Summaries', 'Crossref'],
    searchConnectors: ['arxiv', 'openalex', 'crossref', 'wikidata', 'wikipedia'],
    keywords: ['space', 'satellite', 'orbit', 'rocket', 'gnss', 'starlink', 'earth observation', 'aerospace', 'sararin samaniya'],
    specializedInstructions: 'Cover orbital mechanics, remote sensing, satellite communications, Earth observation, and planetary missions with precise physics.',
    verificationRules: ['Verify launch dates, orbital altitudes (LEO/MEO/GEO), and mission statuses with live scholarly/encyclopedic data.', 'Distinguish active operational missions from proposed concepts.'],
    safetyPolicies: ['Reject missile weapon guidance or space-system cyber interference requests.'],
    answerFormatting: 'Mission / Orbital Overview -> Engineering & Physics Principles -> Empirical Data -> Verified Citations.',
  },
  {
    code: '39',
    id: 'employment_labour_studies',
    name: 'Employment and Labour Studies',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'legal_sharia',
    jurisdictionSensitive: true,
    approvedSources: ['ILO Conventions & Statistics', 'World Bank Labour Indicators', 'National Labour Acts'],
    searchConnectors: ['worldbank', 'openalex', 'crossref', 'wikipedia'],
    keywords: ['employment', 'labour', 'labor', 'workplace', 'wage', 'contract', 'osha', 'union', 'aiki', 'ma\'aikata', 'career'],
    specializedInstructions: 'Address workplace rights, occupational safety (OSH), ILO standards, contracts, and career skills while clarifying national jurisdiction.',
    verificationRules: ['Verify country-specific statutory notice periods, minimum wage, or leave entitlements rather than assuming US/UK/Nigeria defaults globally.'],
    safetyPolicies: ['Support anti-forced-labour & workplace safety; recommend qualified employment counsel for active disputes.'],
    answerFormatting: 'Jurisdiction Check -> Labour Standards & Rights -> Practical Guidance -> Advisory Disclaimer.',
  },
  {
    code: '40',
    id: 'general_human_life_society',
    name: 'General Human Life and Society',
    categoryGroup: 'Society, Economy & Culture',
    specializedModuleId: 'human_life',
    jurisdictionSensitive: false,
    approvedSources: ['Verified General Knowledge', 'Wikipedia', 'Wikidata', 'World Bank', 'M2 Academy'],
    searchConnectors: ['wikipedia', 'wikidata', 'duckduckgo', 'worldbank'],
    keywords: ['life', 'family', 'daily', 'communication', 'productivity', 'community', 'rayuwa', 'gida', 'advice', 'general'],
    specializedInstructions: 'Provide warm, practical, culturally respectful guidance for everyday human life, family wellbeing, personal organization, and community harmony.',
    verificationRules: ['Separate practical common-sense tips from medical or legal claims.', 'Acknowledge diverse cultural norms without imposing a single culture.'],
    safetyPolicies: ['Respect human dignity, privacy, and family/child safety at all times.'],
    answerFormatting: 'Empathetic Summary -> Practical Step-by-Step Guidance -> Cultural/Contextual Considerations.',
  },
];

export class GlobalDomainRegistry {
  private static instance: GlobalDomainRegistry;
  private readonly domains: Map<string, GlobalDomainDefinition> = new Map();

  private constructor() {
    this.seedBuiltInDomains();
  }

  public static getInstance(): GlobalDomainRegistry {
    if (!GlobalDomainRegistry.instance) {
      GlobalDomainRegistry.instance = new GlobalDomainRegistry();
    }
    return GlobalDomainRegistry.instance;
  }

  private seedBuiltInDomains(): void {
    const now = Date.now();
    for (const seed of DOMAIN_SEEDS) {
      this.domains.set(seed.id, {
        ...seed,
        isBuiltIn: true,
        registeredAt: now,
      });
    }
  }

  public listDomains(categoryFilter?: GlobalDomainCategoryGroup): readonly GlobalDomainDefinition[] {
    const all = Array.from(this.domains.values());
    if (!categoryFilter) return all;
    return all.filter((d) => d.categoryGroup === categoryFilter);
  }

  public getDomain(id: string): GlobalDomainDefinition | undefined {
    return this.domains.get(id);
  }

  public getDomainCount(): number {
    return this.domains.size;
  }

  public registerDomain(input: RegisterDomainInput): GlobalDomainDefinition {
    const cleanId = (input.id || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_');
    if (!cleanId || cleanId.length < 2) {
      throw new Error('A valid technical domain identifier (at least 2 alphanumeric chars) is required.');
    }
    if (!input.name || !input.name.trim()) {
      throw new Error('A user-friendly domain name is required.');
    }
    if (!input.specializedInstructions || !input.specializedInstructions.trim()) {
      throw new Error('Specialized domain instructions are required.');
    }

    const existing = this.domains.get(cleanId);
    const nextCode = existing
      ? existing.code
      : String(this.domains.size + 1).padStart(2, '0');

    const record: GlobalDomainDefinition = {
      id: cleanId,
      code: nextCode,
      name: input.name.trim().slice(0, 120),
      categoryGroup: input.categoryGroup || 'Custom Registered',
      specializedInstructions: input.specializedInstructions.trim().slice(0, 1200),
      approvedSources: (input.approvedSources || []).map((s) => s.trim()).filter(Boolean).slice(0, 16),
      searchConnectors: (input.searchConnectors || ['wikipedia', 'openalex']).map((s) => s.trim()).filter(Boolean).slice(0, 12),
      verificationRules: (input.verificationRules || []).map((s) => s.trim()).filter(Boolean).slice(0, 12),
      safetyPolicies: (input.safetyPolicies || []).map((s) => s.trim()).filter(Boolean).slice(0, 12),
      answerFormatting: (input.answerFormatting || 'Executive Summary -> Evidence -> Sources').trim().slice(0, 400),
      keywords: (input.keywords || [cleanId, ...input.name.toLowerCase().split(/\s+/)]).map((k) => k.trim().toLowerCase()).filter(Boolean),
      jurisdictionSensitive: Boolean(input.jurisdictionSensitive),
      specializedModuleId: input.specializedModuleId || 'human_life',
      isBuiltIn: existing ? existing.isBuiltIn : false,
      registeredAt: Date.now(),
    };

    this.domains.set(cleanId, record);
    return record;
  }

  public resolveDomainsForQuery(query: string, maxMatches: number = 3): readonly GlobalDomainDefinition[] {
    const q = (query || '').toLowerCase();
    if (!q.trim()) {
      const def = this.domains.get('general_human_life_society');
      return def ? [def] : [];
    }

    const tokens = new Set(
      q
        .split(/[^a-z0-9\u00c0-\u024f']+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    );

    const scored: Array<{ domain: GlobalDomainDefinition; score: number }> = [];

    for (const domain of this.domains.values()) {
      let score = 0;
      if (q.includes(domain.name.toLowerCase()) || q.includes(domain.id.replace(/_/g, ' '))) {
        score += 6;
      }
      for (const kw of domain.keywords) {
        if (kw.includes(' ')) {
          if (q.includes(kw)) score += 4;
        } else if (tokens.has(kw)) {
          score += 3;
        } else if (kw.length >= 4 && q.includes(kw)) {
          score += 2;
        }
      }
      if (score > 0) {
        scored.push({ domain, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.domain.code.localeCompare(b.domain.code));
    if (scored.length === 0) {
      const fallback = this.domains.get('general_human_life_society');
      return fallback ? [fallback] : [];
    }

    return scored.slice(0, Math.max(1, maxMatches)).map((s) => s.domain);
  }
}
