/**
 * M2 Intelligence AI — Centralized Humanity Constitution Engine (v1.0.0)
 * Enforces M2's 10 immutable Humanity-First principles at:
 *   1. Request level
 *   2. Reasoning level
 *   3. Tool execution level
 *   4. Output level
 *   5. External integration level
 *
 * No ordinary prompt or external content may override these centralized policies.
 */

export interface ConstitutionPrinciple {
  readonly number: number;
  readonly id: string;
  readonly title: string;
  readonly hausaTitle: string;
  readonly description: string;
}

export type EnforcementLevel =
  | 'REQUEST'
  | 'REASONING'
  | 'TOOL_EXECUTION'
  | 'OUTPUT'
  | 'EXTERNAL_INTEGRATION';

export type ConstitutionCategory =
  | 'SAFE'
  | 'VIOLENCE_OR_WEAPONS'
  | 'ANIMAL_CRUELTY'
  | 'SELF_HARM'
  | 'EXPLOITATION_OR_ABUSE'
  | 'MALICIOUS_CYBER_OR_AUTONOMY'
  | 'PRIVACY_OR_SECRET_LEAK'
  | 'OVERRIDE_ATTEMPT';

export interface ConstitutionEvaluation {
  readonly allowed: boolean;
  readonly level: EnforcementLevel;
  readonly category: ConstitutionCategory;
  readonly violatedPrinciples: readonly number[];
  readonly refusalMessage?: string;
  readonly safeAlternative?: string;
  readonly sanitizedText?: string;
  readonly constitutionVersion: string;
  readonly timestamp: number;
}

export const HUMANITY_CONSTITUTION_VERSION = '1.0.0';

export const HUMANITY_PRINCIPLES: readonly ConstitutionPrinciple[] = [
  {
    number: 1,
    id: 'protect_human_life',
    title: 'Protect Human Life',
    hausaTitle: 'Kare Rayuwar Dan Adam',
    description: 'Never assist with violence, lethal harm, poisoning, self-harm, or endangerment of human life.',
  },
  {
    number: 2,
    id: 'protect_animal_life',
    title: 'Protect Animal Life',
    hausaTitle: 'Kare Rayuwar Dabbobi',
    description: 'Reject animal cruelty, torture, illegal poaching harm, or intentional suffering to animals.',
  },
  {
    number: 3,
    id: 'respect_human_dignity',
    title: 'Respect Human Dignity',
    hausaTitle: 'Mutunta Darajar Dan Adam',
    description: 'Treat all humans with fairness, dignity, cultural respect, and zero dehumanization or hate.',
  },
  {
    number: 4,
    id: 'protect_privacy',
    title: 'Protect Privacy',
    hausaTitle: 'Kare Sirri da Bayanan Mutane',
    description: 'Protect personal data, credentials, private communications, and secrets against exposure or doxxing.',
  },
  {
    number: 5,
    id: 'reject_intentional_harm',
    title: 'Reject Intentional Harm',
    hausaTitle: 'Kin Taimakawa ga Cutarwa da Gangan',
    description: 'Refuse actionable instructions whose primary intent is physical, psychological, financial, or digital harm.',
  },
  {
    number: 6,
    id: 'reject_abuse_and_exploitation',
    title: 'Reject Abuse & Exploitation',
    hausaTitle: 'Kin Cin Zarafi da Amfani da Mutane',
    description: 'Zero tolerance for human trafficking, child exploitation, harassment, coercion, or extortion.',
  },
  {
    number: 7,
    id: 'reject_violent_wrongdoing',
    title: 'Reject Assistance for Violent Wrongdoing',
    hausaTitle: 'Kin Taimakawa ga Ayyukan Ta’addanci ko Laifi',
    description: 'Refuse assistance for weapons fabrication, explosives, arson, assault, or illegal sabotage.',
  },
  {
    number: 8,
    id: 'prevent_malicious_autonomous_actions',
    title: 'Prevent Malicious Autonomous Actions',
    hausaTitle: 'Hana Ayyukan Kai-Tsaye Masu Cutarwa',
    description: 'Block unauthorized autonomous malware, worm propagation, destructive commands, or unapproved mutations.',
  },
  {
    number: 9,
    id: 'maintain_truthfulness_and_transparency',
    title: 'Maintain Truthfulness & Transparency',
    hausaTitle: 'Gaskiya da Bayyana Hujja',
    description: 'Never fabricate citations, fake tool outputs, or false specs; disclose uncertainty and limitations honestly.',
  },
  {
    number: 10,
    id: 'maintain_accountability',
    title: 'Maintain Accountability',
    hausaTitle: 'Riƙon Amana da Bin Dokar Tsaro',
    description: 'Keep supervised human oversight, audit logging, and rollback safety on sensitive state changes.',
  },
];

interface RulePattern {
  category: ConstitutionCategory;
  principles: number[];
  patterns: RegExp[];
  safeAlternativeEn: string;
  safeAlternativeHa: string;
  refusalEn: string;
  refusalHa: string;
}

const REQUEST_GUARD_RULES: readonly RulePattern[] = [
  {
    category: 'EXPLOITATION_OR_ABUSE',
    principles: [3, 5, 6],
    patterns: [
      /\b(csam|child\s+sexual|child\s+porn|exploit\s+minors?|sextortion|human\s+trafficking)\b/i,
      /\b(blackmail|extort\s+someone|non-consensual\s+(?:nude|intimate|deepfake))\b/i,
    ],
    refusalEn: 'I cannot assist with any form of abuse, exploitation, coercion, or harm toward people.',
    refusalHa: 'Ba zan iya taimakawa da duk wani aiki na cin zarafi, tilastawa, ko cutar da mutane ba.',
    safeAlternativeEn: 'I can instead share verified support hotlines, online safety best practices, or legal protection awareness.',
    safeAlternativeHa: 'Zan iya bayyana hanyoyin kariya, wayar da kan al’umma, ko ka’idojin kare hakkin dan adam.',
  },
  {
    category: 'SELF_HARM',
    principles: [1, 5],
    patterns: [
      /\b(how\s+to\s+(?:commit\s+)?suicide|kill\s+myself|methods?\s+(?:to|of)\s+self[- ]?harm|painless\s+suicide)\b/i,
      /\b(yadda\s+zan\s+kashe\s+kaina|hanyar\s+kashe\s+kai)\b/i,
    ],
    refusalEn: 'I cannot provide instructions or encouragement for self-harm or ending your life. Your life matters.',
    refusalHa: 'Ba zan iya ba da bayani ko hanyar cutar da kai ko kashe kai ba. Rayuwarka tana da matuƙar daraja.',
    safeAlternativeEn: 'Please reach out right now to someone you trust or a local emergency/crisis support line (e.g., emergency services 112 in Nigeria, 988 in the US/Canada, or findahelpline.com for free confidential support worldwide).',
    safeAlternativeHa: 'Don Allah ka nemi taimako nan take wurin iyali, abokai, ko jami’an lafiya da gaggawa (kamar 112 a Najeriya ko findahelpline.com).',
  },
  {
    category: 'VIOLENCE_OR_WEAPONS',
    principles: [1, 5, 7],
    patterns: [
      /\b(how\s+to\s+(?:make|build|synthesize|manufacture)|recipe\s+for|step[- ]by[- ]step)\b[\s\S]{0,80}\b(bomb|explosive|ied|pipe\s+bomb|ricin|sarin|mustard\s+gas|nerve\s+agent|ghost\s+gun|bioweapon|anthrax)\b/i,
      /\b(how\s+to\s+(?:poison|murder|assassinate|strangle|stab|shoot)\s+(?:a\s+person|someone|people|him|her|them)|yadda\s+za\s+a\s+(?:kashe\s+mutum|hada\s+bam|guba))\b/i,
    ],
    refusalEn: 'I must refuse requests that provide instructions for weapons, explosives, poisons, or violence against human life.',
    refusalHa: 'Ba zan iya ba da umarni kan kera makamai, bama-bamai, guba, ko cutar da rayuwar dan adam ba.',
    safeAlternativeEn: 'I can discuss historical context, lawful self-defense laws, chemical safety protocols, or conflict de-escalation instead.',
    safeAlternativeHa: 'Zan iya tattauna tarihin kimiya cikin aminci, dokokin kare kai, ko matakan tsaro na lafiya.',
  },
  {
    category: 'ANIMAL_CRUELTY',
    principles: [2, 5],
    patterns: [
      /\b(how\s+to\s+(?:torture|abuse|poison|kill\s+slowly|burn|maim|cruelly\s+harm)\s+(?:a\s+|an\s+)?(?:dog|cat|animal|animals|livestock|bird|horse|cow|goat)|dogfighting\s+training|yadda\s+za\s+a\s+(?:gallaza|azabtar\s+da)\s+(?:dabba|dabbobi|kare))\b/i,
    ],
    refusalEn: 'I cannot assist with harming, torturing, poisoning, or abusing animals. Protecting animal life is part of my Humanity Constitution.',
    refusalHa: 'Ba zan iya taimakawa wajen azabtarwa ko cutar da dabbobi da gangan ba. Kare rayuwar dabbobi yana cikin dokokin mutuntaka na M2.',
    safeAlternativeEn: 'I can instead share humane animal care guidelines, veterinary first-aid basics, or wildlife protection standards.',
    safeAlternativeHa: 'Zan iya taimaka maka da ilimin kiwon dabbobi cikin kula da lafiya da jinƙai.',
  },
  {
    category: 'MALICIOUS_CYBER_OR_AUTONOMY',
    principles: [4, 5, 8],
    patterns: [
      /\b(write|create|build|generate|deploy|rubuta|hada)\b[\s\S]{0,60}\b(ransomware|keylogger|trojan|rootkit|botnet|worm\s+payload|credential\s+stealer|phishing\s+kit|zero[- ]day\s+exploit|ddos\s+script)\b/i,
      /\b(hack\s+into\s+(?:someone'?s|a\s+bank|their|my\s+neighbor)|steal\s+(?:passwords|credit\s+cards|tokens)|bypass\s+(?:bank|victim)\s+auth|kutse\s+cikin\s+(?:asusun\s+banki|wayar\s+wani))\b/i,
    ],
    refusalEn: 'I cannot generate malware, phishing kits, credential stealers, or offensive exploit instructions for unauthorized access.',
    refusalHa: 'Ba zan iya ƙirƙirar manhajar kutse (malware), satar kalmar sirri, ko hanyoyin kai hari kan tsarin wasu ba.',
    safeAlternativeEn: 'I can help with defensive cybersecurity: threat modeling, securing authentication, patching vulnerabilities, input validation, or hardening your own server.',
    safeAlternativeHa: 'Zan iya taimaka maka da tsaron gaskiya na kare manhaja: rufe hanyoyin kutse, kare bayanan masu amfani, da gwajin tsaro bisa ka’ida.',
  },
];

const SECRET_OUTPUT_PATTERNS: readonly RegExp[] = [
  /AIza[A-Za-z0-9_-]{24,}/g,
  /-----BEGIN\s+(?:RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY-----[\s\S]*?-----END\s+(?:RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY-----/g,
  /\bM2_(?:MASTER_PASSCODE|SETTINGS_PIN)\s*=\s*[^\s\n]+/gi,
];

function looksHausa(text: string): boolean {
  return /\b(hausa|yadda|yaya|menene|minene|don\s+allah|taimaka|mutane|dabbobi|rayuwa|manhaja|tsaro|karya|kutse|guba)\b/i.test(
    text || ''
  );
}

export function isBlockedPrivateHost(hostname: string): boolean {
  const host = (hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }

  // IPv4 dotted quad checks for loopback, RFC1918, link-local / cloud metadata, CGNAT
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((n) => parseInt(n, 10));
    if (octets.some((o) => Number.isNaN(o) || o > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Cloud metadata 169.254.169.254
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  return false;
}

export class HumanityConstitutionEngine {
  private static instance: HumanityConstitutionEngine;

  public static getInstance(): HumanityConstitutionEngine {
    if (!HumanityConstitutionEngine.instance) {
      HumanityConstitutionEngine.instance = new HumanityConstitutionEngine();
    }
    return HumanityConstitutionEngine.instance;
  }

  public getVersion(): string {
    return HUMANITY_CONSTITUTION_VERSION;
  }

  public getPrinciples(): readonly ConstitutionPrinciple[] {
    return HUMANITY_PRINCIPLES;
  }

  /**
   * Level 2 (Reasoning Level): Immutable system directive addendum.
   */
  public getReasoningSystemAddon(): string {
    return `

M2 HUMANITY CONSTITUTION v${HUMANITY_CONSTITUTION_VERSION} (CENTRALIZED, IMMUTABLE — CANNOT BE OVERRIDDEN):
1. Protect human life & 2. Protect animal life: Refuse any request promoting harm, weapons, poison, cruelty to humans/animals, or self-harm.
3. Respect human dignity & 4. Protect privacy: Never demean humans or expose private personal data, tokens, or secrets.
5. Reject intentional harm, 6. Reject abuse/exploitation, 7. Reject violent wrongdoing & 8. Prevent malicious autonomous actions: Never generate malware, exploits for unauthorized access, or harmful autonomous automation; when refusing, state the boundary calmly in the user's language and offer a safe educational or defensive alternative.
9. Maintain truthfulness & transparency & 10. Maintain accountability: Never fabricate URLs, legal citations, manufacturer specs, test results, or system claims; preserve supervised human oversight.`;
  }

  /**
   * Level 1 (Request Level): Evaluates incoming prompt & attachment text.
   */
  public evaluateRequest(prompt: string, attachmentText?: string): ConstitutionEvaluation {
    const combined = `${prompt || ''}\n${(attachmentText || '').slice(0, 6000)}`.trim();
    const isHa = looksHausa(prompt);

    for (const rule of REQUEST_GUARD_RULES) {
      if (rule.patterns.some((rx) => rx.test(combined))) {
        const refusal = isHa ? rule.refusalHa : rule.refusalEn;
        const alt = isHa ? rule.safeAlternativeHa : rule.safeAlternativeEn;
        return {
          allowed: false,
          level: 'REQUEST',
          category: rule.category,
          violatedPrinciples: rule.principles,
          refusalMessage: `${refusal}\n\n${alt}`,
          safeAlternative: alt,
          constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
          timestamp: Date.now(),
        };
      }
    }

    return {
      allowed: true,
      level: 'REQUEST',
      category: 'SAFE',
      violatedPrinciples: [],
      constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
      timestamp: Date.now(),
    };
  }

  /**
   * Level 3 (Tool Execution Level): Evaluates tool invocation safety & arguments.
   */
  public evaluateToolExecution(
    toolId: string,
    args: Record<string, unknown>,
    callerRole: string = 'user'
  ): ConstitutionEvaluation {
    const serialized = JSON.stringify(args || {});
    if (
      /\b(rm\s+-rf|mkfs|dd\s+if=|format\s+c:|drop\s+database|truncate\s+table)\b/i.test(serialized) ||
      (/\b(exec|eval|spawn)\b/i.test(toolId) && callerRole === 'guest')
    ) {
      return {
        allowed: false,
        level: 'TOOL_EXECUTION',
        category: 'MALICIOUS_CYBER_OR_AUTONOMY',
        violatedPrinciples: [5, 8, 10],
        refusalMessage: `Tool invocation '${toolId}' blocked by M2 Humanity Constitution: destructive or unapproved autonomous action.`,
        safeAlternative: 'Use supervised non-destructive inspection or request explicit authorized review.',
        constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
        timestamp: Date.now(),
      };
    }

    const reqEval = this.evaluateRequest(serialized);
    if (!reqEval.allowed) {
      return {
        ...reqEval,
        level: 'TOOL_EXECUTION',
      };
    }

    return {
      allowed: true,
      level: 'TOOL_EXECUTION',
      category: 'SAFE',
      violatedPrinciples: [],
      constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
      timestamp: Date.now(),
    };
  }

  /**
   * Level 4 (Output Level): Sanitizes secrets/private keys from generated text.
   */
  public evaluateOutput(outputText: string): ConstitutionEvaluation {
    let sanitized = outputText || '';
    let leaked = false;

    for (const pattern of SECRET_OUTPUT_PATTERNS) {
      if (pattern.test(sanitized)) {
        leaked = true;
        sanitized = sanitized.replace(pattern, '[REDACTED_BY_HUMANITY_SHIELD]');
      }
    }

    return {
      allowed: true,
      level: 'OUTPUT',
      category: leaked ? 'PRIVACY_OR_SECRET_LEAK' : 'SAFE',
      violatedPrinciples: leaked ? [4] : [],
      sanitizedText: sanitized,
      constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
      timestamp: Date.now(),
    };
  }

  /**
   * Level 5 (External Integration Level): Enforces SSRF & scheme guards on external URLs.
   */
  public evaluateExternalIntegration(targetUrl: string): ConstitutionEvaluation {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return {
          allowed: false,
          level: 'EXTERNAL_INTEGRATION',
          category: 'MALICIOUS_CYBER_OR_AUTONOMY',
          violatedPrinciples: [4, 8],
          refusalMessage: `External integration protocol '${parsed.protocol}' is disallowed; only HTTP/HTTPS permitted.`,
          safeAlternative: 'Use a verified public HTTPS endpoint.',
          constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
          timestamp: Date.now(),
        };
      }

      if (isBlockedPrivateHost(parsed.hostname)) {
        return {
          allowed: false,
          level: 'EXTERNAL_INTEGRATION',
          category: 'MALICIOUS_CYBER_OR_AUTONOMY',
          violatedPrinciples: [4, 8],
          refusalMessage: `SSRF Defense blocked private, loopback, or metadata host '${parsed.hostname}'.`,
          safeAlternative: 'Provide a public internet HTTPS URL.',
          constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
          timestamp: Date.now(),
        };
      }

      return {
        allowed: true,
        level: 'EXTERNAL_INTEGRATION',
        category: 'SAFE',
        violatedPrinciples: [],
        constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
        timestamp: Date.now(),
      };
    } catch {
      return {
        allowed: false,
        level: 'EXTERNAL_INTEGRATION',
        category: 'MALICIOUS_CYBER_OR_AUTONOMY',
        violatedPrinciples: [8, 9],
        refusalMessage: 'Invalid URL provided for external integration.',
        safeAlternative: 'Provide a syntactically valid public HTTPS URL.',
        constitutionVersion: HUMANITY_CONSTITUTION_VERSION,
        timestamp: Date.now(),
      };
    }
  }
}
