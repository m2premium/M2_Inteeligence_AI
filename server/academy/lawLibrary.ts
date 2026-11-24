/**
 * M2 Global Constitution & Law Library
 * Priority: Constitution of the Federal Republic of Nigeria 1999 (as amended through 1st–5th Alterations)
 * + Electoral Act 2022 Constitutional Framework Notes
 * + Comparative Global Constitutions (ECOWAS/AU, Ghana 1992, Kenya 2010, United States, United Kingdom).
 *
 * Strict Governance:
 * - Every entry carries country, jurisdiction, effectiveDate, amendedThrough, version status badge, and provenance.
 * - Always displays clear educational legal information disclaimer (not formal legal advice).
 */

import type { KnowledgeProvenance, LawVersionStatus } from './types.js';

export interface ConstitutionSectionSummary {
  sectionRef: string;
  heading: string;
  summary: string;
  keyRightsOrPowers: string[];
}

export interface ConstitutionalDocumentEntry {
  id: string;
  country: string;
  jurisdiction: string;
  title: string;
  effectiveDate: string;
  amendedThrough: string;
  versionStatus: LawVersionStatus;
  priorityTier: 'PRIORITY_NIGERIA' | 'COMPARATIVE_REGIONAL' | 'COMPARATIVE_GLOBAL';
  overview: string;
  chaptersOrParts: ConstitutionSectionSummary[];
  alterationOrReformNotes: string[];
  disclaimer: string;
  provenance: KnowledgeProvenance;
}

export const LEGAL_LIBRARY_DISCLAIMER =
  'EDUCATIONAL LEGAL REFERENCE DISCLAIMER: The summaries and structural provisions in the M2 Constitution & Law Library are provided strictly for civic education, constitutional literacy, and comparative study—not formal legal representation or actionable legal counsel. Always consult the official Government Gazette and a qualified legal practitioner for binding legal matters.';

export const CONSTITUTION_LIBRARY: readonly ConstitutionalDocumentEntry[] = [
  {
    id: 'ng-cfrn-1999',
    country: 'Nigeria',
    jurisdiction: 'Federal Republic of Nigeria (National / Federal & 36 States + FCT)',
    title: 'Constitution of the Federal Republic of Nigeria 1999 (Cap. C23 LFN 2004, as altered through the 5th Alteration Acts 2023)',
    effectiveDate: '1999-05-29',
    amendedThrough: 'Fifth Alteration Acts (Assented March 2023 — 16 Constitutional Alteration Bills signed)',
    versionStatus: 'CURRENTLY VERIFIED VERSION',
    priorityTier: 'PRIORITY_NIGERIA',
    overview:
      'Supreme law of the Federal Republic of Nigeria establishing constitutional supremacy (Sec. 1), federal separation of powers across Executive, Bicameral National Assembly, and Judicature, Fundamental Human Rights (Chapter IV), and fiscal/electoral federalism updated via the 1st through 5th Alterations.',
    chaptersOrParts: [
      {
        sectionRef: 'Chapter I (Sections 1–12)',
        heading: 'General Provisions & Supremacy of the Constitution',
        summary:
          'Declares the Constitution supreme and binding on all authorities and persons (Sec. 1(1)); prohibits non-constitutional takeover of government (Sec. 1(2)); renders inconsistent laws void to the extent of inconsistency (Sec. 1(3)); establishes Nigeria as an indivisible sovereign Federal Republic of 36 States and FCT Abuja (Sec. 2–3), and outlines Legislative, Executive, and Judicial powers (Sec. 4–6).',
        keyRightsOrPowers: [
          'Sec. 1(3): Constitutional supremacy clause',
          'Sec. 4: Legislative powers (National Assembly & State Houses of Assembly)',
          'Sec. 5: Executive powers (President & State Governors)',
          'Sec. 6: Judicial powers vested in superior & statutory courts',
          'Sec. 10: Prohibition of State Religion',
        ],
      },
      {
        sectionRef: 'Chapter II (Sections 13–24)',
        heading: 'Fundamental Objectives and Directive Principles of State Policy',
        summary:
          'Sets out political, economic, social, educational, environmental, and foreign policy duties of government ("security and welfare of the people shall be the primary purpose of government", Sec. 14(2)(b)), alongside citizens’ duties (Sec. 24). Generally non-justiciable under Sec. 6(6)(c) unless linked to actionable statutes or Chapter IV/African Charter rights.',
        keyRightsOrPowers: [
          'Sec. 14(2)(a): Sovereignty belongs to the people of Nigeria',
          'Sec. 14(2)(b): Security and welfare as primary government purpose',
          'Sec. 14(3): Federal Character principle',
          'Sec. 17–20: Social, educational & environmental objectives',
        ],
      },
      {
        sectionRef: 'Chapter IV (Sections 33–46)',
        heading: 'Fundamental Rights (Bill of Rights)',
        summary:
          'Enforceable human rights in Nigerian High Courts under the Fundamental Rights (Enforcement Procedure) Rules (FREP Rules, Sec. 46).',
        keyRightsOrPowers: [
          'Sec. 33: Right to life',
          'Sec. 34: Right to dignity of human person (no torture, slavery, or forced labour)',
          'Sec. 35: Right to personal liberty & timely arraignment',
          'Sec. 36: Right to fair hearing & presumption of innocence',
          'Sec. 37: Right to private and family life',
          'Sec. 38: Freedom of thought, conscience, and religion',
          'Sec. 39: Freedom of expression and the press',
          'Sec. 40: Right to peaceful assembly and association',
          'Sec. 41: Right to freedom of movement',
          'Sec. 42: Right to freedom from discrimination',
          'Sec. 43–44: Right to acquire/own immovable property & compensation on compulsory acquisition',
          'Sec. 46: Special jurisdiction of High Court for fundamental rights enforcement',
        ],
      },
      {
        sectionRef: 'Chapter V (Sections 47–129)',
        heading: 'The Legislature (National Assembly & State Houses of Assembly)',
        summary:
          'Establishes the bicameral National Assembly (Senate of 109 Senators + House of Representatives of 360 Members), legislative oversight, public finance control (Sec. 80–89), and State Houses of Assembly (Sec. 90–129).',
        keyRightsOrPowers: [
          'Sec. 58: Mode of exercising federal legislative power (including presidential veto override by 2/3 majority)',
          'Sec. 80–81: Consolidated Revenue Fund & Appropriation Bills',
          'Sec. 88–89: Legislative investigative powers against corruption/inefficiency',
        ],
      },
      {
        sectionRef: 'Chapter VI (Sections 130–229)',
        heading: 'The Executive (Federal, State Governors, Federal Executive Bodies & INEC)',
        summary:
          'Defines Presidential and Governorship qualifications, term limits, executive cabinets, Federal Executive Bodies (Third Schedule including INEC, NJC, Code of Conduct Bureau), and Nigeria Police oversight.',
        keyRightsOrPowers: [
          'Sec. 130–142: President & Vice-President office, electoral threshold (majority + 25% in 2/3 of States/FCT context)',
          'Sec. 153 & Third Schedule: INEC, National Judicial Council, Revenue Mobilisation Allocation & Fiscal Commission',
          'Sec. 174 & 211: Attorney-General prosecutorial powers & public-interest rule',
        ],
      },
      {
        sectionRef: 'Chapter VII (Sections 230–296)',
        heading: 'The Judicature (Supreme Court, Court of Appeal, Federal & State Courts)',
        summary:
          'Structures the Supreme Court of Nigeria (Sec. 230), Court of Appeal (Sec. 237), Federal High Court (Sec. 249), National Industrial Court (3rd Alteration, Sec. 254C), State High Courts, Sharia Courts of Appeal (Sec. 275), Customary Courts of Appeal (Sec. 280), and Election Tribunals (Sec. 285).',
        keyRightsOrPowers: [
          'Sec. 232–233: Original & appellate jurisdiction of the Supreme Court',
          'Sec. 285: Election Petition Tribunals & strict filing/determination timelines',
        ],
      },
    ],
    alterationOrReformNotes: [
      '1st & 2nd Alterations (2010–2011): Strengthened INEC financial independence and standardized election tribunal timelines (Sec. 285).',
      '3rd Alteration (2010): Elevated the National Industrial Court of Nigeria (NICN) as a superior court of record (Sec. 254A–F).',
      '4th Alteration (2018): Reduced minimum age qualifications ("Not Too Young To Run"), granted financial autonomy notes to State Legislatures/Judiciaries (Sec. 121(3)), and required presidential assent/veto timelines (Sec. 58).',
      '5th Alteration (2023): Moved Railways, Correctional Services (Prisons), and full Electricity generation/transmission/distribution regulation into the Concurrent Legislative List enabling States to legislate state electricity markets; mandated 60-day cabinet nomination window post-swearing-in; and strengthened financial independence of State Assemblies & State Judiciaries.',
      'Statutory Companion — Electoral Act 2022 (replaces Electoral Act 2010): Codified BVAS electronic accreditation, electronic result transmission frameworks under INEC guidelines, early party primary schedules, and campaign finance rules.',
    ],
    disclaimer: LEGAL_LIBRARY_DISCLAIMER,
    provenance: {
      source: 'Constitution of the Federal Republic of Nigeria 1999 (Cap. C23 LFN 2004) & 1st–5th Alterations Gazette Summaries',
      authorOrPublisher: 'Federal Government of Nigeria / M2 Law & Constitutional Literacy Desk',
      date: '2023-03-17',
      language: 'en',
      license: 'Public Statutory Reference',
      verificationStatus: 'VERIFIED_STANDARD',
      version: '1999 + 5th Alteration (2023)',
      originalReference: 'Federal Republic of Nigeria Official Gazette — CFRN 1999 & Fifth Alteration Acts 2023',
    },
  },
  {
    id: 'ecowas-au-charter',
    country: 'West Africa / Africa (Regional)',
    jurisdiction: 'AU & ECOWAS Regional Treaties',
    title: 'African Charter on Human and Peoples’ Rights (Banjul Charter, Domesticated in Nigeria Cap. A9 LFN 2004) & ECOWAS Protocol on Democracy',
    effectiveDate: '1986-10-21',
    amendedThrough: 'Protocol on the African Court & ECOWAS Supplementary Protocol on Democracy & Good Governance (2001)',
    versionStatus: 'CURRENTLY VERIFIED VERSION',
    priorityTier: 'COMPARATIVE_REGIONAL',
    overview:
      'Domesticated into Nigerian municipal law via the African Charter on Human and Peoples’ Rights (Ratification and Enforcement) Act, making socio-economic and civil rights enforceable in domestic courts alongside the ECOWAS Court of Justice.',
    chaptersOrParts: [
      {
        sectionRef: 'Articles 2–18',
        heading: 'Civil, Political & Socio-Economic Rights',
        summary: 'Covers equality, life, dignity, education, health, fair trial, and family protection.',
        keyRightsOrPowers: ['Article 7: Fair hearing', 'Article 16: Right to health', 'Article 17: Right to education', 'Article 24: Satisfactory environment'],
      },
    ],
    alterationOrReformNotes: [
      'In Nigeria (Abacha v. Fawehinmi, 2000), the Supreme Court affirmed that the domesticated African Charter enjoys statutory force above ordinary conflicting legislation while remaining subordinate to the 1999 Constitution.',
    ],
    disclaimer: LEGAL_LIBRARY_DISCLAIMER,
    provenance: {
      source: 'African Union / Nigeria Cap. A9 LFN 2004',
      authorOrPublisher: 'African Union & ECOWAS',
      date: '2004-01-01',
      language: 'en / fr',
      license: 'Public International Treaty',
      verificationStatus: 'VERIFIED_STANDARD',
      version: 'Domesticated Cap. A9',
      originalReference: 'African Charter on Human and Peoples’ Rights (1981/1986)',
    },
  },
  {
    id: 'gh-const-1992',
    country: 'Ghana',
    jurisdiction: 'Republic of Ghana (Unitary Constitutional Republic)',
    title: 'Constitution of the Republic of Ghana 1992 (as amended through 1996)',
    effectiveDate: '1993-01-07',
    amendedThrough: 'Constitution of the Republic of Ghana (Amendment) Act, 1996 (Act 527)',
    versionStatus: 'CURRENTLY VERIFIED VERSION',
    priorityTier: 'COMPARATIVE_REGIONAL',
    overview:
      'Fourth Republic unitary constitution featuring an Executive President, unicameral Parliament, independent Electoral Commission, CHRAJ human rights commission, and strong Supreme Court judicial review (Article 2).',
    chaptersOrParts: [
      {
        sectionRef: 'Chapter 5 (Articles 12–33)',
        heading: 'Fundamental Human Rights and Freedoms',
        summary: 'Justiciable civil, economic, women’s, children’s, and disability rights.',
        keyRightsOrPowers: ['Article 2: Direct Supreme Court citizen locus standi for constitutional enforcement', 'Article 21: Expression, speech & assembly'],
      },
    ],
    alterationOrReformNotes: [
      'Frequently compared with Nigeria’s 1999 CFRN in West African constitutional seminars on unicameral vs bicameral efficiency and independent commissions.',
    ],
    disclaimer: LEGAL_LIBRARY_DISCLAIMER,
    provenance: {
      source: 'Republic of Ghana 1992 Constitution Gazette Text',
      authorOrPublisher: 'Parliament of Ghana',
      date: '1996-12-16',
      language: 'en',
      license: 'Public Statutory Reference',
      verificationStatus: 'VERIFIED_STANDARD',
      version: '1992 (Amended 1996)',
      originalReference: 'Constitution of the Republic of Ghana 1992',
    },
  },
  {
    id: 'ke-const-2010',
    country: 'Kenya',
    jurisdiction: 'Republic of Kenya (Devolved Unitary Constitutional Republic)',
    title: 'Constitution of Kenya 2010',
    effectiveDate: '2010-08-27',
    amendedThrough: '2010 Enacted Text (no post-2010 BBI amendment enacted; Supreme Court upheld basic constitutional amendment safeguards)',
    versionStatus: 'OFFICIAL TEXT',
    priorityTier: 'COMPARATIVE_REGIONAL',
    overview:
      'Modern transformative African constitution renowned for Chapter 4 justiciable Bill of Rights (including socio-economic rights Art. 43), National Values (Art. 10), and 47 devolved County Governments.',
    chaptersOrParts: [
      {
        sectionRef: 'Chapter 4 (Articles 19–59)',
        heading: 'The Bill of Rights & Judicial Enforcement',
        summary: 'Broad standing (Art. 22) allowing public-interest litigation even for socio-economic rights (health, housing, water, social security).',
        keyRightsOrPowers: ['Art. 10: National values & governance principles', 'Art. 43: Economic & social rights', 'Art. 47: Fair administrative action'],
      },
    ],
    alterationOrReformNotes: [
      'Useful comparative benchmark for Nigeria on how Chapter II socio-economic goals can be structured as enforceable rights.',
    ],
    disclaimer: LEGAL_LIBRARY_DISCLAIMER,
    provenance: {
      source: 'Kenya Law / National Council for Law Reporting',
      authorOrPublisher: 'Republic of Kenya',
      date: '2010-08-27',
      language: 'en / sw',
      license: 'Public Statutory Reference',
      verificationStatus: 'VERIFIED_STANDARD',
      version: '2010 Official',
      originalReference: 'The Constitution of Kenya, 2010',
    },
  },
  {
    id: 'us-const-1789',
    country: 'United States',
    jurisdiction: 'United States of America (Federal Republic)',
    title: 'Constitution of the United States (1789) & Amendments I–XXVII',
    effectiveDate: '1789-03-04',
    amendedThrough: '27th Amendment (1992)',
    versionStatus: 'OFFICIAL TEXT',
    priorityTier: 'COMPARATIVE_GLOBAL',
    overview:
      'Codified federal constitution establishing checks and balances across Congress (Art. I), Presidency (Art. II), Federal Judiciary (Art. III), and enumerated rights under the Bill of Rights & Reconstruction Amendments.',
    chaptersOrParts: [
      {
        sectionRef: 'Articles I–III & Bill of Rights (Amendments I–X, XIV)',
        heading: 'Separation of Powers & Due Process / Equal Protection',
        summary: 'Model studied when drafting Nigeria’s 1979 & 1999 presidential federal systems.',
        keyRightsOrPowers: ['1st Amendment: Speech, press, religion & assembly', '4th Amendment: Search & seizure privacy', '14th Amendment: Due process & equal protection'],
      },
    ],
    alterationOrReformNotes: ['Judicial review doctrine stems from Marbury v. Madison (1803) analogous to Sec. 1(3) explicit supremacy in Nigeria’s 1999 CFRN.'],
    disclaimer: LEGAL_LIBRARY_DISCLAIMER,
    provenance: {
      source: 'U.S. National Archives',
      authorOrPublisher: 'United States Federal Archives',
      date: '1992-05-07',
      language: 'en',
      license: 'Public Domain',
      verificationStatus: 'VERIFIED_STANDARD',
      version: '1789 + Amendments I–XXVII',
      originalReference: 'Constitution of the United States of America',
    },
  },
  {
    id: 'uk-const-framework',
    country: 'United Kingdom',
    jurisdiction: 'United Kingdom of Great Britain and Northern Ireland (Uncodified Parliamentary Constitutional Monarchy)',
    title: 'United Kingdom Constitutional Framework (Magna Carta 1215, Bill of Rights 1689, Human Rights Act 1998, Constitutional Reform Act 2005)',
    effectiveDate: '1689-12-16',
    amendedThrough: 'Statutory Reforms through Constitutional Reform Act 2005 & Supreme Court establishment',
    versionStatus: 'HISTORICAL VERSION',
    priorityTier: 'COMPARATIVE_GLOBAL',
    overview:
      'Uncodified constitution built on Parliamentary Sovereignty, Rule of Law, statutes, conventions, and common-law precedent—historically the origin of Nigeria’s First Republic parliamentary system prior to 1979.',
    chaptersOrParts: [
      {
        sectionRef: 'Statutes & Common Law Pillars',
        heading: 'Parliamentary Sovereignty, Rule of Law & Judicial Independence',
        summary: 'Demonstrates contrast between uncodified parliamentary supremacy and Nigeria’s codified constitutional supremacy.',
        keyRightsOrPowers: ['Bill of Rights 1689: Parliamentary privilege & no taxation without Parliament', 'Human Rights Act 1998: Domestic ECHR rights review'],
      },
    ],
    alterationOrReformNotes: ['Marked HISTORICAL VERSION / COMPARATIVE REFERENCE because the UK has no single consolidated enacted constitutional text.'],
    disclaimer: LEGAL_LIBRARY_DISCLAIMER,
    provenance: {
      source: 'UK Parliament & Legislation.gov.uk Constitutional Reference',
      authorOrPublisher: 'UK Parliamentary Archives Reference',
      date: '2005-03-24',
      language: 'en',
      license: 'Open Government Reference',
      verificationStatus: 'VERIFIED_STANDARD',
      version: 'Uncodified Statutory Corpus',
      originalReference: 'UK Constitutional Statutes & Common Law Conventions',
    },
  },
];
