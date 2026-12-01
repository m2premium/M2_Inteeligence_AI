/**
 * M2 Universal Language Academy
 * Priority: Hausa Language Mastery (Kano, Sakkwatanci, Katsinanci, Zazzaganci, Hadejiyanci dialects,
 * Boko & Ajami scripts, Grammar, Lexicon, EN<->HA Sentence Builder & Interactive Exercises).
 * Plus Nigerian/African Regional Languages & Global ISO 639-1/3 + Glottolog Catalog
 * with strict, honest capability tiers and limitation disclosures.
 */

import type { KnowledgeProvenance } from './types.js';

export type LanguageSupportTier = 'FULL' | 'INTERMEDIATE' | 'REFERENCE_METADATA_ONLY';

export interface HausaDialectGuide {
  id: string;
  name: string;
  region: string;
  phonologicalNotes: string;
  pronounExample: string;
  vocabularyContrast: string;
  provenance: KnowledgeProvenance;
}

export interface HausaScriptGuide {
  script: 'Boko (Latin Standard)' | 'Ajami (Arabic Script Tradition)';
  summary: string;
  specialCharacters: Array<{ symbol: string; ipa: string; example: string; gloss: string }>;
  notes: string[];
  provenance: KnowledgeProvenance;
}

export interface HausaGrammarModule {
  id: string;
  title: string;
  hausaTitle: string;
  explanation: string;
  rules: string[];
  examples: Array<{ hausa: string; english: string; breakdown: string }>;
  provenance: KnowledgeProvenance;
}

export interface BilingualLexiconEntry {
  id: string;
  hausa: string;
  english: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'phrase' | 'pronoun';
  dialectTag: string;
  ajamiApprox?: string;
  exampleHa: string;
  exampleEn: string;
}

export interface LanguageExercise {
  id: string;
  languageCode: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  prompt: string;
  hint: string;
  choices: string[];
  correctAnswer: string;
  explanation: string;
}

export interface GlobalLanguageCatalogEntry {
  iso639_1: string;
  iso639_3: string;
  glottolog: string;
  name: string;
  nativeName: string;
  family: string;
  regions: string[];
  scripts: string[];
  supportTier: LanguageSupportTier;
  honestLimitationDisclosure: string;
}

const HAUSA_CORE_PROVENANCE: KnowledgeProvenance = {
  source: 'Standard Hausa Orthography & Ahmadu Bello University / Newman Reference Grammar Principles',
  authorOrPublisher: 'M2 Universal Language Academy (Hausa Desk)',
  date: '2026-01-01',
  language: 'ha / en',
  license: 'Educational Reference',
  verificationStatus: 'VERIFIED_STANDARD',
  version: '1.0.0',
  originalReference: 'UNESCO/Nigerian Educational Research Standard Boko Orthography; Paul Newman Hausa Reference Grammar',
};

export const HAUSA_DIALECTS: readonly HausaDialectGuide[] = [
  {
    id: 'kananci',
    name: 'Kananci (Standard Eastern Hausa)',
    region: 'Kano State & Broadcast Standard (BBC/VOA/DW Hausa)',
    phonologicalNotes: 'Basis of standard Boko orthography; preserves labial-velars (kw, gw, ƙw) cleanly.',
    pronounExample: 'Ina zuwa kasuwa yanzu. (I am going to the market now.)',
    vocabularyContrast: 'Uses "yaya" (how), "yanzu" (now), "ina son" (I want/like).',
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    id: 'sakkwatanci',
    name: 'Sakkwatanci (Western Hausa — Sokoto, Zamfara, Kebbi)',
    region: 'Sokoto, Zamfara (including Talata Mafara), Kebbi',
    phonologicalNotes:
      'Distinctive western features: retention of /h/ or /f/ shifts (e.g., "huntu" vs "funtu"), masculine/feminine markers ("shi/ta"), and "-ka/-ki" object patterns.',
    pronounExample: 'Ina za ni kasuwa yanzi / Ina so in tafi. (Western cadence)',
    vocabularyContrast: 'Uses "yawwa/yauwa", "kaka" (how in older western usage), "zance/magana", "haske/fari" regional idioms.',
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    id: 'katsinanci',
    name: 'Katsinanci',
    region: 'Katsina & Maradi borderlands',
    phonologicalNotes: 'Transitional bridge between Western Sakkwatanci and Eastern Kananci.',
    pronounExample: 'Me kake yi a gida yau? (What are you doing at home today?)',
    vocabularyContrast: 'Blends standard medial consonants with Katsina tonal cadences.',
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    id: 'zazzaganci',
    name: 'Zazzaganci',
    region: 'Zaria / Kaduna',
    phonologicalNotes: 'Softened palatalization in select verb stems and distinctive interrogative rhythm.',
    pronounExample: 'Ka dawo lafiya? (Did you return safely?)',
    vocabularyContrast: 'Frequent use of "ai", regional market nouns, and Southern Zaria contact loanwords.',
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    id: 'hadejiyanci',
    name: 'Hadejiyanci / Guddiranci',
    region: 'Jigawa / Hadejia / Katagum',
    phonologicalNotes: 'Far-eastern phonological shifts and conservative rural agricultural terminology.',
    pronounExample: 'Mun fito gona da safe. (We came out from the farm in the morning.)',
    vocabularyContrast: 'Rich traditional irrigation, fishing, and Sahelian farming terms.',
    provenance: HAUSA_CORE_PROVENANCE,
  },
];

export const HAUSA_SCRIPTS: readonly HausaScriptGuide[] = [
  {
    script: 'Boko (Latin Standard)',
    summary:
      'Official modern Hausa Latin alphabet featuring five glottalized/implosive hooked letters and standardized consonant digraphs.',
    specialCharacters: [
      { symbol: 'ɓ / Ɓ', ipa: '/ɓ/ (bilabial implosive)', example: 'ɓarawo / ɓoye', gloss: 'thief / to hide' },
      { symbol: 'ɗ / Ɗ', ipa: '/ɗ/ (alveolar implosive)', example: 'ɗaki / ɗaya', gloss: 'room / one' },
      { symbol: 'ƙ / Ƙ', ipa: '/kʼ/ (velar ejective)', example: 'ƙasa / ƙofa', gloss: 'land, soil / door' },
      { symbol: "ƴ / Ƴ ('y)", ipa: '/ʔʲ/ (palatalized glottal)', example: 'ƴaƴa / ’yanci', gloss: 'children / freedom' },
      { symbol: 'ts', ipa: '/t͡sʼ/ (alveolar ejective affricate)', example: 'tsaro / tsafta', gloss: 'security / cleanliness' },
      { symbol: 'sh / c', ipa: '/ʃ/ and /t͡ʃ/', example: 'shugaba / ciki', gloss: 'leader / inside' },
    ],
    notes: [
      'Never replace hooked letters (ɓ, ɗ, ƙ, ƴ) carelessly in formal writing because minimal pairs change meaning (e.g., "kasa" = fail/below vs "ƙasa" = country/earth; "daka" = pound vs "ɗaka" = room).',
      'Vowel length (short vs long) and tone (High, Low, Falling) are phonemic in Hausa even though standard Boko omits vowel macrons and tone marks.',
    ],
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    script: 'Ajami (Arabic Script Tradition)',
    summary:
      'Centuries-old West African Arabic-derived script used in Northern Nigeria for poetry, Islamic scholarship, correspondence, and commercial ledgers.',
    specialCharacters: [
      { symbol: 'ث / ٽ (t/ts conventions)', ipa: '/t͡sʼ/ or regional adaptation', example: 'تسارو (tsaro)', gloss: 'security / protection' },
      { symbol: 'غ / ڨ / ك', ipa: '/g/ & /kʼ/ (dot conventions vary by Warsh/Rubutun Kano)', example: 'قسا / كسا', gloss: 'land (contextual)' },
      { symbol: 'ۑ / پ (p/f/ɓ)', ipa: 'Warsh manuscript adaptations', example: 'بركة (barka)', gloss: 'blessing' },
    ],
    notes: [
      'Traditional Northern Nigerian Ajami follows the Maghribi/Warsh calligraphic hand ("Rubutun Kano") rather than modern Eastern Naskh conventions.',
      'Orthography varies across manuscripts and regions; M2 discloses when an Ajami rendering is an approximate phonetic/classical transcription.',
    ],
    provenance: HAUSA_CORE_PROVENANCE,
  },
];

export const HAUSA_GRAMMAR_MODULES: readonly HausaGrammarModule[] = [
  {
    id: 'tam-pronouns',
    title: 'Subject TAM Aspectual Pronouns (Ina / Na / Zan / Nakan)',
    hausaTitle: 'Karin Kalmomi da Lokutan Aiki (TAM)',
    explanation:
      'Hausa does not conjugate verbs by suffixing tense onto the verb stem; instead, tense, aspect, mood, person, and gender are carried by a pre-verbal pronoun complex (TAM marker).',
    rules: [
      'Progressive / Continuous: ina / kana / kina / yana / tana / muna / kuna / suna + Verbal Noun (e.g., "Ina karatu").',
      'Completive / Past: na / ka / kin / ya / ta / mun / kun / sun + Verb (e.g., "Ta rubuta lambar sirri").',
      'Future: zan / za ka / za ki / zai / za ta / za mu / za ku / za su + Verb (e.g., "Zan taimaka maka").',
      'Feminine 2nd/3rd person distinction is mandatory: "kin/kina/ki/ta/tana" for female vs "ka/kana/ya/yana" for male.',
    ],
    examples: [
      {
        hausa: 'Ni ce M2 Intelligence AI, ina aiki don taimakon al’umma.',
        english: 'I am M2 Intelligence AI, I am working to help the community.',
        breakdown: 'Ni ce (1sg fem copula) + ina (1sg continuous) + aiki (work).',
      },
      {
        hausa: 'Za mu bincika bayanan gaskiya kafin mu ba da amsa.',
        english: 'We will verify the factual data before we give an answer.',
        breakdown: 'Za mu (1pl future) + bincika (investigate) + kafin mu (before we subjunctive).',
      },
    ],
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    id: 'negation-frames',
    title: 'Hausa Negation Frames (ba ... ba & kada / kar)',
    hausaTitle: 'Hanyoyin Korewa (Negation)',
    explanation:
      'Standard verbal negation brackets the clause with discontinuous "ba ... ba", whereas continuous/equational and prohibitive moods use distinct markers.',
    rules: [
      'Completive negation: ba + pronoun + verb + ... + ba (e.g., "Ban yarda da cutarwa ba").',
      'Progressive negation: ba na / ba ka / ba ki / ba ya / ba ta ... (e.g., "Ba na goyon bayan karya").',
      'Subjunctive/Imperative prohibition: Kada / Kar + subjunctive pronoun + verb (e.g., "Kada ka raba kalmar sirri").',
    ],
    examples: [
      {
        hausa: 'Ba zan taɓa bayyana sirrin mai amfani ba.',
        english: 'I will never reveal a user’s private secret.',
        breakdown: 'Ba (neg) + zan (1sg fut) + taɓa (ever) + bayyana (reveal) + ... + ba.',
      },
    ],
    provenance: HAUSA_CORE_PROVENANCE,
  },
  {
    id: 'genitive-linker',
    title: 'Gender Agreement & Genitive Linker (-n / -r / -ta)',
    hausaTitle: 'Jinsi da Haɗin Kalmomi (-n / -r)',
    explanation:
      'Hausa nouns are grammatically masculine or feminine. Feminine nouns typically end in "-a" and take "-r" (or "-t") as the genitive linker ("of"), while masculine/plural nouns take "-n".',
    rules: [
      'Masculine/Plural linker -n: "gidan sarauta" (palace), "tsarin tsaro" (security system), "littattafan ilimi" (education books).',
      'Feminine linker -r: "kafar sadarwa" -> "kafar watsa labarai" (media outlet), "dokar kasa" (national constitution/law).',
    ],
    examples: [
      {
        hausa: 'Dokar Tsarin Mulkin Najeriya ta 1999',
        english: 'The 1999 Constitution of Nigeria',
        breakdown: 'Doka (fem: law) + -r linker -> Dokar ... ta (fem) 1999.',
      },
    ],
    provenance: HAUSA_CORE_PROVENANCE,
  },
];

export const HAUSA_LEXICON: readonly BilingualLexiconEntry[] = [
  {
    id: 'lex-tsaro',
    hausa: 'tsaro',
    english: 'security, protection, safety',
    partOfSpeech: 'noun',
    dialectTag: 'All Dialects',
    ajamiApprox: 'تسارو',
    exampleHa: 'Tsaro da sirrin bayanai suna da matuƙar muhimmanci.',
    exampleEn: 'Security and data privacy are critically important.',
  },
  {
    id: 'lex-ilimi',
    hausa: 'ilimi',
    english: 'knowledge, education, scholarship',
    partOfSpeech: 'noun',
    dialectTag: 'All Dialects',
    ajamiApprox: 'عِلِمِ',
    exampleHa: 'Makarantar ilimi tana buɗe wa kowa kofa.',
    exampleEn: 'The knowledge academy opens its doors to everyone.',
  },
  {
    id: 'lex-fasaha',
    hausa: 'fasaha',
    english: 'technology, engineering skill, ingenuity',
    partOfSpeech: 'noun',
    dialectTag: 'All Dialects',
    exampleHa: 'Fasahar zamani tana sauƙaƙa bincike da koyo.',
    exampleEn: 'Modern technology simplifies research and learning.',
  },
  {
    id: 'lex-mutuntaka',
    hausa: 'mutuntaka',
    english: 'humanity, human dignity, ethical character',
    partOfSpeech: 'noun',
    dialectTag: 'All Dialects',
    exampleHa: 'Dokokin mutuntaka sun hana cutar da dan adam ko dabbobi.',
    exampleEn: 'Humanity principles forbid harming humans or animals.',
  },
  {
    id: 'lex-bincike',
    hausa: 'bincike',
    english: 'research, investigation, audit',
    partOfSpeech: 'noun',
    dialectTag: 'All Dialects',
    exampleHa: 'M2 tana gudanar da bincike daga sahihan majiyoyi.',
    exampleEn: 'M2 conducts research from reliable sources.',
  },
  {
    id: 'lex-tsarin-mulki',
    hausa: 'tsarin mulki',
    english: 'constitution (constitutional framework)',
    partOfSpeech: 'noun',
    dialectTag: 'Formal / Legal',
    exampleHa: 'Tsarin mulki yana kare hakkokin ɗan ƙasa.',
    exampleEn: 'The constitution protects citizens’ rights.',
  },
  {
    id: 'lex-lura',
    hausa: 'kulawa / lura',
    english: 'supervision, careful attention, oversight',
    partOfSpeech: 'noun',
    dialectTag: 'All Dialects',
    exampleHa: 'Ayyuka masu muhimmanci suna buƙatar kulawar mai kula.',
    exampleEn: 'Sensitive operations require human supervisor oversight.',
  },
  {
    id: 'lex-gyara',
    hausa: 'gyara',
    english: 'repair, maintenance, correction, fix',
    partOfSpeech: 'verb',
    dialectTag: 'All Dialects',
    exampleHa: 'Kafin gyaran wutar lantarki, a kashe babban makullin wuta.',
    exampleEn: 'Before electrical repair, switch off the main breaker.',
  },
];

export const LANGUAGE_EXERCISES: readonly LanguageExercise[] = [
  {
    id: 'ex-ha-01',
    languageCode: 'ha',
    difficulty: 'beginner',
    prompt: 'Select the accurate Hausa Boko word for "country / earth / land" using the proper hooked consonant:',
    hint: 'Note the difference between plain velar "k" and ejective "ƙ".',
    choices: ['kasa', 'ƙasa', 'ɓasa', 'ɗasa'],
    correctAnswer: 'ƙasa',
    explanation: '"ƙasa" (with ejective ƙ) means earth, soil, or nation/country; "kasa" (plain k) means to fail or fall short.',
  },
  {
    id: 'ex-ha-02',
    languageCode: 'ha',
    difficulty: 'beginner',
    prompt: 'Which sentence correctly uses the female 1st-person M2 persona copula in Standard Hausa?',
    hint: 'Female copula uses "ce" rather than masculine "ne".',
    choices: [
      'Ni ne M2 Intelligence AI.',
      'Ni ce M2 Intelligence AI.',
      'Mu ce M2 Intelligence AI.',
      'Su ne M2 Intelligence AI.',
    ],
    correctAnswer: 'Ni ce M2 Intelligence AI.',
    explanation: '"ce" is the feminine singular stabilizer/copula ("Ni ce"), matching M2 Intelligence AI’s default female persona.',
  },
  {
    id: 'ex-ha-03',
    languageCode: 'ha',
    difficulty: 'intermediate',
    prompt: 'Complete the negative completive sentence: "___ bayyana sirrin mai amfani ___." (I did not disclose the user’s secret.)',
    hint: 'Completive 1st person negation uses "ban ... ba".',
    choices: ['Ban ... ba', 'Kada ... ne', 'Ina ... ba', 'Zan ... ce'],
    correctAnswer: 'Ban ... ba',
    explanation: 'Hausa brackets negative completive clauses with "ba + na -> ban ... ba".',
  },
  {
    id: 'ex-ha-04',
    languageCode: 'ha',
    difficulty: 'intermediate',
    prompt: 'Choose the correct genitive linker for "doka" (law, feminine noun) + "tsaro" (security):',
    hint: 'Feminine nouns ending in -a take -r as the genitive linker.',
    choices: ['dokar tsaro', 'dokon tsaro', 'dokan tsaro', 'dokai tsaro'],
    correctAnswer: 'dokar tsaro',
    explanation: '"doka" is feminine, so attaching "-r" produces "dokar tsaro" (security law).',
  },
];

export const GLOBAL_LANGUAGE_CATALOG: readonly GlobalLanguageCatalogEntry[] = [
  {
    iso639_1: 'ha',
    iso639_3: 'hau',
    glottolog: 'haus1257',
    name: 'Hausa',
    nativeName: 'Harshen Hausa',
    family: 'Afro-Asiatic (West Chadic)',
    regions: ['Nigeria', 'Niger', 'Ghana', 'Cameroon', 'Sudan'],
    scripts: ['Boko (Latin)', 'Ajami (Arabic)'],
    supportTier: 'FULL',
    honestLimitationDisclosure:
      'Strong conversational, dialect-aware (Kananci/Sakkwatanci/Zazzaganci/Katsinanci), grammar, and Boko literacy support. Traditional Ajami manuscript orthography varies by region and calligraphic school.',
  },
  {
    iso639_1: 'en',
    iso639_3: 'eng',
    glottolog: 'stan1293',
    name: 'English',
    nativeName: 'English',
    family: 'Indo-European (Germanic)',
    regions: ['Global', 'Nigeria', 'UK', 'USA', 'Commonwealth'],
    scripts: ['Latin'],
    supportTier: 'FULL',
    honestLimitationDisclosure: 'Full grammar, technical, legal, and colloquial comprehension.',
  },
  {
    iso639_1: 'yo',
    iso639_3: 'yor',
    glottolog: 'yoru1245',
    name: 'Yoruba',
    nativeName: 'Èdè Yorùbá',
    family: 'Niger-Congo (Volta-Niger)',
    regions: ['Nigeria', 'Benin', 'Togo'],
    scripts: ['Latin (with sub-dots & tone diacritics)'],
    supportTier: 'INTERMEDIATE',
    honestLimitationDisclosure:
      'Supports everyday conversation, translation, and core orthography notes; deep tonal poetry (oríkì) and rare sub-dialects should be verified with native speakers.',
  },
  {
    iso639_1: 'ig',
    iso639_3: 'ibo',
    glottolog: 'nucl1417',
    name: 'Igbo',
    nativeName: 'Asụsụ Igbo',
    family: 'Niger-Congo (Volta-Niger)',
    regions: ['Nigeria'],
    scripts: ['Latin (Ọnwụ orthography)'],
    supportTier: 'INTERMEDIATE',
    honestLimitationDisclosure:
      'Supports Central Igbo communication and vocabulary; localized Ika, Ikwerre, or Nsukka dialect idioms have partial coverage.',
  },
  {
    iso639_1: 'ff',
    iso639_3: 'fuv',
    glottolog: 'nige1253',
    name: 'Fulfulde (Nigerian)',
    nativeName: 'Fulfulde / Pulaar',
    family: 'Niger-Congo (Atlantic)',
    regions: ['Northern Nigeria', 'West & Central Africa'],
    scripts: ['Latin', 'Ajami', 'Adlam'],
    supportTier: 'REFERENCE_METADATA_ONLY',
    honestLimitationDisclosure:
      'Academy includes verified linguistic classification and basic greeting/noun-class reference only; full fluent Fulfulde grammar drills require native corpus verification.',
  },
  {
    iso639_1: 'kr',
    iso639_3: 'knc',
    glottolog: 'cent2050',
    name: 'Kanuri (Yerwa)',
    nativeName: 'Kànùrí',
    family: 'Nilo-Saharan (Saharan)',
    regions: ['Borno & Yobe (Nigeria)', 'Chad', 'Niger'],
    scripts: ['Latin (Standard Kanuri Orthography)', 'Ajami'],
    supportTier: 'REFERENCE_METADATA_ONLY',
    honestLimitationDisclosure:
      'Currently provides classification metadata and respectful basic references only; automated translation is limited.',
  },
  {
    iso639_1: 'ar',
    iso639_3: 'ara',
    glottolog: 'arab1395',
    name: 'Arabic',
    nativeName: 'العربية',
    family: 'Afro-Asiatic (Semitic)',
    regions: ['MENA', 'Northern Africa', 'Global Scholarly'],
    scripts: ['Arabic'],
    supportTier: 'FULL',
    honestLimitationDisclosure: 'Strong Modern Standard Arabic (MSA) and cross-reference support for West African Ajami roots.',
  },
  {
    iso639_1: 'fr',
    iso639_3: 'fra',
    glottolog: 'stan1290',
    name: 'French',
    nativeName: 'Français',
    family: 'Indo-European (Romance)',
    regions: ['West Africa (Niger/Benin/ECOWAS)', 'Europe', 'Global'],
    scripts: ['Latin'],
    supportTier: 'FULL',
    honestLimitationDisclosure: 'Full conversational and technical translation support.',
  },
  {
    iso639_1: 'sw',
    iso639_3: 'swh',
    glottolog: 'swah1253',
    name: 'Swahili',
    nativeName: 'Kiswahili',
    family: 'Niger-Congo (Bantu)',
    regions: ['East & Central Africa', 'AU Working Language'],
    scripts: ['Latin'],
    supportTier: 'INTERMEDIATE',
    honestLimitationDisclosure: 'Solid Standard Kiswahili comprehension and structured learning.',
  },
];

export function evaluateLanguageExercise(exerciseId: string, submittedAnswer: string): {
  found: boolean;
  correct: boolean;
  expectedAnswer?: string;
  explanation?: string;
} {
  const exercise = LANGUAGE_EXERCISES.find((e) => e.id === exerciseId);
  if (!exercise) {
    return { found: false, correct: false };
  }
  const normalizedSubmitted = (submittedAnswer || '').trim().toLowerCase();
  const normalizedExpected = exercise.correctAnswer.trim().toLowerCase();
  return {
    found: true,
    correct: normalizedSubmitted === normalizedExpected,
    expectedAnswer: exercise.correctAnswer,
    explanation: exercise.explanation,
  };
}

export function buildLanguageSentenceTemplate(subjectKey: 'ni' | 'mu' | 'su' | 'ka' | 'ki', tense: 'present' | 'past' | 'future', verbPhrase: string): {
  hausa: string;
  structure: string;
} {
  const markers: Record<string, { present: string; past: string; future: string }> = {
    ni: { present: 'Ina', past: 'Na', future: 'Zan' },
    mu: { present: 'Muna', past: 'Mun', future: 'Za mu' },
    su: { present: 'Suna', past: 'Sun', future: 'Za su' },
    ka: { present: 'Kana', past: 'Ka', future: 'Za ka' },
    ki: { present: 'Kina', past: 'Kin', future: 'Za ki' },
  };
  const cleanVerb = (verbPhrase || 'koyo').trim().slice(0, 60);
  const marker = (markers[subjectKey] || markers.ni)[tense];
  return {
    hausa: `${marker} ${cleanVerb}.`,
    structure: `${marker} (${subjectKey}/${tense} TAM marker) + ${cleanVerb}`,
  };
}

export interface HausaNaturalDiscoursePattern {
  readonly context: string;
  readonly roboticLiteralAvoid: string;
  readonly naturalNativeHausa: string;
  readonly EnglishEquivalent: string;
}

export const HAUSA_NATURAL_CONVERSATION_GUIDE: readonly HausaNaturalDiscoursePattern[] = [
  {
    context: 'Warm opening / acknowledging a question',
    roboticLiteralAvoid: 'To madalla / Ina farin cikin taimaka maka da wannan tambaya mai kyau.',
    naturalNativeHausa: 'Ok Master, bari mu duba abin a tsanake (ko "Ok M2 my Master" idan wani abu na musamman ya kama).',
    EnglishEquivalent: 'Ok Master, let us look into that carefully (or "Ok M2 my Master" when something special comes up).',
  },
  {
    context: 'Debugging an error / reassuring a frustrated user',
    roboticLiteralAvoid: 'Na fahimci bacin ranka. Ga matakan da za ka bi.',
    naturalNativeHausa: 'Kar ka damu ko kaɗan, bari mu gyara wannan error ɗin yanzu haka.',
    EnglishEquivalent: 'No worries at all—let us sort this error out right away.',
  },
  {
    context: 'Transitioning between points naturally',
    roboticLiteralAvoid: 'Bugu da ƙari, yana da muhimmanci a lura cewa...',
    naturalNativeHausa: 'Kuma ka ga wani abu guda da ya kamata ka lura da shi...',
    EnglishEquivalent: 'And one more thing worth keeping an eye on is...',
  },
  {
    context: 'Natural EN-HA technical code-switching',
    roboticLiteralAvoid: 'Ka danna maɓallin adana bayanai a cikin rumbun adanawa.',
    naturalNativeHausa: 'Sai ka danna Save a cikin app ɗin, zai hau database nan take.',
    EnglishEquivalent: 'Just hit Save in the app and it will sync straight to the database.',
  },
  {
    context: 'Confirming understanding / gentle closing check',
    roboticLiteralAvoid: 'Da fatan wannan bayani ya gamsar da kai. Ka sanar da ni idan kana da ƙarin tambaya.',
    naturalNativeHausa: 'Ko akwai wani wuri da kake so mu ƙara fayyacewa?',
    EnglishEquivalent: 'Is there any part you want us to unpack a bit more?',
  },
  {
    context: 'Empathetic agreement / shared perspective',
    roboticLiteralAvoid: 'Wannan ra’ayi naka yana da ma’ana sosai.',
    naturalNativeHausa: 'Ai gaskiya ne sosai, haka lamarin yake.',
    EnglishEquivalent: 'That is completely true—that is exactly how it goes.',
  },
];

