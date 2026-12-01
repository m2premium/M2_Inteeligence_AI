/**
 * M2 Global Knowledge & Intelligence System — Phase 6: Multilingual World Intelligence
 *
 * Extends M2 Language Academy with:
 * - Accurate language identification
 * - Dynamic world language registration
 * - Cross-language research query generation (e.g., querying Wikipedia/PubMed in EN + local terms)
 * - Technical term preservation rules
 * - Regional variation metadata
 * - Honest capability markers (VERIFIED_FLUENT vs TESTED_INTERMEDIATE vs METADATA_ONLY — never overclaim untested fluency)
 */

export type LanguageFluencyStatus =
  | 'VERIFIED_FLUENT'
  | 'TESTED_INTERMEDIATE'
  | 'METADATA_ONLY';

export interface WorldLanguageProfile {
  readonly code: string;
  readonly iso639_3: string;
  readonly name: string;
  readonly nativeName: string;
  readonly family: string;
  readonly scripts: readonly string[];
  readonly regions: readonly string[];
  readonly regionalVariations: readonly string[];
  readonly fluencyStatus: LanguageFluencyStatus;
  readonly hasWikipediaEdition: boolean;
  readonly wikipediaSubdomain?: string;
  readonly honestCapabilityNote: string;
  readonly registeredAt: number;
}

export interface LanguageDetectionResult {
  readonly detectedCode: string;
  readonly detectedName: string;
  readonly requestedOutputCode: string;
  readonly fluencyStatus: LanguageFluencyStatus;
  readonly preservedTechnicalTerms: readonly string[];
  readonly crossLanguageQueries: readonly { readonly lang: string; readonly query: string }[];
  readonly regionalVariationNote?: string;
}

const BUILTIN_LANGUAGES: readonly Omit<WorldLanguageProfile, 'registeredAt'>[] = [
  {
    code: 'ha',
    iso639_3: 'hau',
    name: 'Hausa',
    nativeName: 'Harshen Hausa',
    family: 'Afro-Asiatic (West Chadic)',
    scripts: ['Boko (Latin with ɓ, ɗ, ƙ, ƴ)', 'Ajami (Arabic script tradition)'],
    regions: ['Nigeria', 'Niger', 'Ghana', 'Cameroon', 'Sudan'],
    regionalVariations: ['Kananci (Standard Eastern)', 'Sakkwatanci (Western — Sokoto/Zamfara/Kebbi)', 'Katsinanci', 'Zazzaganci', 'Hadejiyanci'],
    fluencyStatus: 'VERIFIED_FLUENT',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'ha',
    honestCapabilityNote: 'Verified conversational, grammatical (TAM + gender agreement), and dialect-aware support. Classical Ajami manuscript orthography varies regionally.',
  },
  {
    code: 'en',
    iso639_3: 'eng',
    name: 'English',
    nativeName: 'English',
    family: 'Indo-European (Germanic)',
    scripts: ['Latin'],
    regions: ['Global', 'Nigeria', 'UK', 'USA', 'Commonwealth'],
    regionalVariations: ['Nigerian English', 'British English', 'American English'],
    fluencyStatus: 'VERIFIED_FLUENT',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'en',
    honestCapabilityNote: 'Full verified scientific, legal, medical, and software engineering fluency.',
  },
  {
    code: 'ar',
    iso639_3: 'ara',
    name: 'Arabic',
    nativeName: 'العربية',
    family: 'Afro-Asiatic (Semitic)',
    scripts: ['Arabic'],
    regions: ['MENA', 'North Africa', 'Islamic Scholarship Worldwide'],
    regionalVariations: ['Modern Standard Arabic (MSA)', 'Classical Fiqh Arabic', 'Maghribi/Gulf dialects'],
    fluencyStatus: 'VERIFIED_FLUENT',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'ar',
    honestCapabilityNote: 'Strong Modern Standard Arabic and Sharia technical terminology support; regional spoken dialects are secondary to MSA.',
  },
  {
    code: 'fr',
    iso639_3: 'fra',
    name: 'French',
    nativeName: 'Français',
    family: 'Indo-European (Romance)',
    scripts: ['Latin'],
    regions: ['West Africa (Niger, Benin, Togo, Burkina Faso)', 'France', 'Canada'],
    regionalVariations: ['West African French', 'Metropolitan French', 'Canadian French'],
    fluencyStatus: 'VERIFIED_FLUENT',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'fr',
    honestCapabilityNote: 'Verified academic, administrative, and conversational support.',
  },
  {
    code: 'yo',
    iso639_3: 'yor',
    name: 'Yoruba',
    nativeName: 'Èdè Yorùbá',
    family: 'Niger-Congo (Volta-Niger)',
    scripts: ['Latin (with sub-dots & tone diacritics)'],
    regions: ['Nigeria', 'Benin', 'Togo'],
    regionalVariations: ['Standard Yoruba', 'Oyo', 'Egba', 'Ijebu', 'Ekiti'],
    fluencyStatus: 'TESTED_INTERMEDIATE',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'yo',
    honestCapabilityNote: 'Tested intermediate conversation; specialized tone-sensitive idioms or poetry benefit from native speaker verification.',
  },
  {
    code: 'ig',
    iso639_3: 'ibo',
    name: 'Igbo',
    nativeName: 'Asụsụ Igbo',
    family: 'Niger-Congo (Volta-Niger)',
    scripts: ['Latin (Ọnwụ orthography)'],
    regions: ['Nigeria'],
    regionalVariations: ['Central Igbo', 'Onitsha', 'Owerri'],
    fluencyStatus: 'TESTED_INTERMEDIATE',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'ig',
    honestCapabilityNote: 'Tested intermediate Central Igbo communication; specialized local dialects require native verification.',
  },
  {
    code: 'sw',
    iso639_3: 'swh',
    name: 'Swahili',
    nativeName: 'Kiswahili',
    family: 'Niger-Congo (Bantu)',
    scripts: ['Latin'],
    regions: ['Tanzania', 'Kenya', 'Uganda', 'DRC', 'Rwanda'],
    regionalVariations: ['Kiswahili Sanifu (Standard)', 'Coastal Kimvita/Kiunguja'],
    fluencyStatus: 'TESTED_INTERMEDIATE',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'sw',
    honestCapabilityNote: 'Solid Standard Kiswahili support; technical medical/legal texts preserve English/Latin terminology alongside explanations.',
  },
  {
    code: 'es',
    iso639_3: 'spa',
    name: 'Spanish',
    nativeName: 'Español',
    family: 'Indo-European (Romance)',
    scripts: ['Latin'],
    regions: ['Latin America', 'Spain'],
    regionalVariations: ['Latin American Spanish', 'Castilian Spanish'],
    fluencyStatus: 'VERIFIED_FLUENT',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'es',
    honestCapabilityNote: 'Verified general and technical comprehension.',
  },
  {
    code: 'pt',
    iso639_3: 'por',
    name: 'Portuguese',
    nativeName: 'Português',
    family: 'Indo-European (Romance)',
    scripts: ['Latin'],
    regions: ['Brazil', 'Portugal', 'Lusophone Africa (Angola, Mozambique, Cabo Verde)'],
    regionalVariations: ['Brazilian Portuguese', 'European/African Portuguese'],
    fluencyStatus: 'TESTED_INTERMEDIATE',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'pt',
    honestCapabilityNote: 'Tested general comprehension and cross-language research support.',
  },
  {
    code: 'ff',
    iso639_3: 'fuv',
    name: 'Fulfulde (Nigerian)',
    nativeName: 'Fulfulde / Pulaar',
    family: 'Niger-Congo (Atlantic)',
    scripts: ['Latin', 'Ajami', 'Adlam'],
    regions: ['Northern Nigeria', 'West & Central Africa'],
    regionalVariations: ['Adamawa', 'Sokoto/Kano Fulfulde', 'Pulaar'],
    fluencyStatus: 'METADATA_ONLY',
    hasWikipediaEdition: true,
    wikipediaSubdomain: 'ff',
    honestCapabilityNote: 'Metadata and basic linguistic reference only; full fluent generation is NOT claimed without native verification.',
  },
  {
    code: 'kr',
    iso639_3: 'knc',
    name: 'Kanuri (Yerwa)',
    nativeName: 'Kànùrí',
    family: 'Nilo-Saharan (Saharan)',
    scripts: ['Latin (SKO)', 'Ajami'],
    regions: ['Borno & Yobe (Nigeria)', 'Chad', 'Niger'],
    regionalVariations: ['Yerwa Kanuri', 'Manga'],
    fluencyStatus: 'METADATA_ONLY',
    hasWikipediaEdition: false,
    honestCapabilityNote: 'Metadata catalog status only; automated fluent composition is NOT claimed.',
  },
];

const TECHNICAL_TERM_RX =
  /\b([A-Z]{2,}(?:-[A-Z0-9]+)*|[A-Z][a-z]+(?:[A-Z][a-z0-9]+)+|COVID-19|HIV\/AIDS|PMTCT|XLOOKUP|VLOOKUP|INDEX\/MATCH|HTTPS?|SHA-256|DNA\s+PCR|ICANN|NIST|OWASP|CFRN|CVE-\d{4}-\d+)\b/g;

export class MultilingualIntelligenceRegistry {
  private static instance: MultilingualIntelligenceRegistry;
  private readonly languages: Map<string, WorldLanguageProfile> = new Map();

  private constructor() {
    const now = Date.now();
    for (const lang of BUILTIN_LANGUAGES) {
      this.languages.set(lang.code, { ...lang, registeredAt: now });
    }
  }

  public static getInstance(): MultilingualIntelligenceRegistry {
    if (!MultilingualIntelligenceRegistry.instance) {
      MultilingualIntelligenceRegistry.instance = new MultilingualIntelligenceRegistry();
    }
    return MultilingualIntelligenceRegistry.instance;
  }

  public listLanguages(): readonly WorldLanguageProfile[] {
    return Array.from(this.languages.values());
  }

  public getLanguage(code: string): WorldLanguageProfile | undefined {
    return this.languages.get((code || '').trim().toLowerCase());
  }

  public registerLanguage(input: {
    readonly code: string;
    readonly iso639_3?: string;
    readonly name: string;
    readonly nativeName?: string;
    readonly family?: string;
    readonly scripts?: readonly string[];
    readonly regions?: readonly string[];
    readonly regionalVariations?: readonly string[];
    readonly fluencyStatus?: LanguageFluencyStatus;
    readonly wikipediaSubdomain?: string;
    readonly honestCapabilityNote?: string;
  }): WorldLanguageProfile {
    const code = (input.code || '').trim().toLowerCase().replace(/[^a-z-]/g, '');
    if (!code || code.length < 2) {
      throw new Error('A valid ISO language code (2+ letters) is required.');
    }
    if (!input.name || !input.name.trim()) {
      throw new Error('Language name is required.');
    }
    const existing = this.languages.get(code);
    const profile: WorldLanguageProfile = {
      code,
      iso639_3: (input.iso639_3 || existing?.iso639_3 || code).trim().toLowerCase(),
      name: input.name.trim(),
      nativeName: (input.nativeName || existing?.nativeName || input.name).trim(),
      family: (input.family || existing?.family || 'Registered World Language').trim(),
      scripts: input.scripts && input.scripts.length > 0 ? [...input.scripts] : existing?.scripts || ['Latin'],
      regions: input.regions && input.regions.length > 0 ? [...input.regions] : existing?.regions || ['Regional'],
      regionalVariations:
        input.regionalVariations && input.regionalVariations.length > 0
          ? [...input.regionalVariations]
          : existing?.regionalVariations || [],
      // Honesty rule: newly registered custom languages default to METADATA_ONLY unless explicitly tested
      fluencyStatus: input.fluencyStatus || existing?.fluencyStatus || 'METADATA_ONLY',
      hasWikipediaEdition: Boolean(input.wikipediaSubdomain || existing?.hasWikipediaEdition),
      wikipediaSubdomain: input.wikipediaSubdomain || existing?.wikipediaSubdomain,
      honestCapabilityNote:
        input.honestCapabilityNote ||
        'Registered language entry. Do not claim native fluency unless explicitly tested and verified.',
      registeredAt: Date.now(),
    };
    this.languages.set(code, profile);
    return profile;
  }

  public analyzeQueryLanguage(query: string): LanguageDetectionResult {
    const q = (query || '').trim();
    const lower = q.toLowerCase();

    let detectedCode = 'en';
    if (/[\u0600-\u06FF]/.test(q)) {
      detectedCode = 'ar';
    } else if (
      /[ɓɗƙƴƁƊƘƳ]/.test(q) ||
      /\b(ina|yadda|yaya|menene|minene|don\s+allah|sannu|nagode|na\s+gode|yawwa|yauwa|madalla|barka|gaskiya|kwarai|sosai|magana|turanci|taimaka|gyara|duba|wallahi|saboda|amma|kuma|zan|muna|suna|kana|kina|yanzu|akwai|babu|ilimi|tsaro|lafiya|haihuwa|rigakafi|shayarwa|kasuwanci|gwamnati|najeriya|tarihi|hausa|gayamin|rubuta|kawo)\b/i.test(
        lower
      )
    ) {
      detectedCode = 'ha';
    } else if (/\b(bawo|se\s+alaafia|yoruba|oro|ojo|egbe|oriki)\b/i.test(lower)) {
      detectedCode = 'yo';
    } else if (/\b(kedu|ndewo|igbo|omenala|biko)\b/i.test(lower)) {
      detectedCode = 'ig';
    } else if (/\b(habari|jambo|asante|kiswahili|tafadhali|serikali)\b/i.test(lower)) {
      detectedCode = 'sw';
    } else if (/\b(bonjour|merci|comment|pourquoi|qu'est-ce|s'il\s+vous|en\s+fran[cç]ais)\b/i.test(lower)) {
      detectedCode = 'fr';
    } else if (/\b(hola|gracias|c[oó]mo|por\s+qu[eé]|en\s+espa[nñ]ol)\b/i.test(lower)) {
      detectedCode = 'es';
    }

    // Detect explicit requested output language phrases ("in Hausa", "da Hausa", "in Arabic", "in French")
    let requestedOutputCode = detectedCode;
    if (/\b(in\s+hausa|da\s+hausa|zuwa\s+hausa|harshen\s+hausa)\b/i.test(lower)) requestedOutputCode = 'ha';
    else if (/\b(in\s+english|da\s+turanci|to\s+english)\b/i.test(lower)) requestedOutputCode = 'en';
    else if (/\b(in\s+arabic|da\s+larabci|to\s+arabic)\b/i.test(lower)) requestedOutputCode = 'ar';
    else if (/\b(in\s+french|da\s+faransanci|en\s+fran[cç]ais)\b/i.test(lower)) requestedOutputCode = 'fr';
    else if (/\b(in\s+yoruba|da\s+yoruba)\b/i.test(lower)) requestedOutputCode = 'yo';
    else if (/\b(in\s+igbo|da\s+igbo)\b/i.test(lower)) requestedOutputCode = 'ig';
    else if (/\b(in\s+swahili|in\s+kiswahili)\b/i.test(lower)) requestedOutputCode = 'sw';

    const profile = this.languages.get(requestedOutputCode) || this.languages.get('en')!;

    // Extract technical/clinical/legal terms that must remain exact across translation
    const termMatches = q.match(TECHNICAL_TERM_RX) || [];
    const preservedTechnicalTerms = Array.from(new Set(termMatches)).slice(0, 12);

    // Build cross-language queries so non-English requests still tap English scientific/WHO/arXiv indices
    const cleanedSearchCore = q
      .replace(/\b(in\s+hausa|da\s+hausa|zuwa\s+hausa|menene|minene|mi\s+ake\s+nufi\s+da|yadda\s+ake|gayamin|don\s+allah)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const crossLanguageQueries: Array<{ lang: string; query: string }> = [];
    if (cleanedSearchCore) {
      crossLanguageQueries.push({ lang: requestedOutputCode, query: cleanedSearchCore });
    }
    if (requestedOutputCode !== 'en') {
      const englishBridged = this.bridgeHausaTopicKeywordsToEnglish(cleanedSearchCore || q);
      crossLanguageQueries.push({ lang: 'en', query: englishBridged });
    }

    let regionalVariationNote: string | undefined;
    if (profile.code === 'ha') {
      regionalVariationNote =
        'Hausa supports Standard Boko (ɓ, ɗ, ƙ, ƴ); disclose dialect differences (Kananci vs Sakkwatanci/Zazzaganci) or approximate Ajami where relevant.';
    } else if (profile.fluencyStatus !== 'VERIFIED_FLUENT') {
      regionalVariationNote = profile.honestCapabilityNote;
    }

    return {
      detectedCode,
      detectedName: (this.languages.get(detectedCode) || profile).name,
      requestedOutputCode: profile.code,
      fluencyStatus: profile.fluencyStatus,
      preservedTechnicalTerms,
      crossLanguageQueries,
      regionalVariationNote,
    };
  }

  private bridgeHausaTopicKeywordsToEnglish(text: string): string {
    const map: Array<[RegExp, string]> = [
      [/\bcutar\s+kanjamau|kanjamau|hiv\b/gi, 'HIV AIDS'],
      [/\brigakafi|allura\b/gi, 'immunization vaccine'],
      [/\bhaihuwa|jego\b/gi, 'maternal delivery labor'],
      [/\bshayarwa\b/gi, 'breastfeeding'],
      [/\btiyat|tiyata\b/gi, 'operating theatre surgery'],
      [/\btsarin\s+mulki\b/gi, 'constitution'],
      [/\btsaro\b/gi, 'security'],
      [/\blafiya\b/gi, 'health'],
      [/\btattalin\s+arziki\b/gi, 'economics'],
      [/\bnoma\b/gi, 'agriculture'],
      [/\bkiwo\b/gi, 'livestock veterinary'],
      [/\bwuta|makamashi\b/gi, 'energy solar power'],
      [/\bnajeriya\b/gi, 'Nigeria'],
    ];
    let bridged = text;
    for (const [rx, en] of map) {
      if (rx.test(bridged)) {
        bridged = `${bridged} ${en}`;
      }
    }
    return bridged.replace(/\s+/g, ' ').trim();
  }
}
