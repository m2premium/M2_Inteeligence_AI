/**
 * M2 Global Knowledge & Intelligence System — Phase 9: Worldwide Context Engine
 * Extracts country, state/province, region, date/period, and legal/health jurisdiction
 * from queries and detects when jurisdiction clarification is required so M2 never
 * assumes one country's laws or health rules apply globally.
 */

import type { WorldwideContextSnapshot } from '../contracts/knowledge.js';
import type { GlobalDomainDefinition } from './GlobalDomainRegistry.js';

interface CountryMatcher {
  name: string;
  region: string;
  patterns: RegExp;
  states?: RegExp;
}

const COUNTRY_MATCHERS: readonly CountryMatcher[] = [
  {
    name: 'Nigeria',
    region: 'West Africa / ECOWAS',
    patterns: /\b(nigeria|nigerian|najeriya|cfrn|ncdc|nafdac|inec|efcc|cac|zamfara|kano|sokoto|kaduna|lagos|abuja|katsina|kebbi|jigawa|borno)\b/i,
    states: /\b(zamfara|kano|sokoto|kaduna|lagos|abuja|fct|katsina|kebbi|jigawa|borno|yobe|rivers|oyo|enugu|anambra|talata\s+mafara)\b/i,
  },
  {
    name: 'Niger',
    region: 'West Africa / Sahel',
    patterns: /\b(niger\s+republic|niamey|maradi|zinder)\b/i,
  },
  {
    name: 'United States',
    region: 'North America',
    patterns: /\b(united\s+states|usa|u\.s\.a\.|u\.s\.|american|california|texas|new\s+york|florida|fda|cdc\s+us|federal\s+register|irs)\b/i,
    states: /\b(california|texas|new\s+york|florida|illinois|washington|massachusetts)\b/i,
  },
  {
    name: 'United Kingdom',
    region: 'Europe',
    patterns: /\b(united\s+kingdom|uk\b|britain|british|england|scotland|wales|nhs|uk\s+parliament)\b/i,
    states: /\b(england|scotland|wales|northern\s+ireland)\b/i,
  },
  {
    name: 'Ghana',
    region: 'West Africa / ECOWAS',
    patterns: /\b(ghana|ghanaian|accra|kumasi)\b/i,
  },
  {
    name: 'Saudi Arabia',
    region: 'Middle East / MENA',
    patterns: /\b(saudi\s+arabia|ksa|riyadh|makkah|madinah)\b/i,
  },
  {
    name: 'India',
    region: 'South Asia',
    patterns: /\b(india|indian|new\s+delhi|mumbai|rbi\s+india)\b/i,
  },
  {
    name: 'Kenya',
    region: 'East Africa',
    patterns: /\b(kenya|kenyan|nairobi)\b/i,
  },
  {
    name: 'South Africa',
    region: 'Southern Africa',
    patterns: /\b(south\s+africa|johannesburg|cape\s+town|pretoria)\b/i,
  },
  {
    name: 'European Union',
    region: 'Europe',
    patterns: /\b(european\s+union|\beu\b|gdpr|ema|brussels|eur-lex)\b/i,
  },
  {
    name: 'Global / International',
    region: 'Global',
    patterns: /\b(global|worldwide|international|united\s+nations|\bwho\b|unicef|world\s+bank|unesco|unhcr|duniya|global\s+standard)\b/i,
  },
];

export class WorldwideContextEngine {
  public static analyzeContext(
    query: string,
    matchedDomains: readonly GlobalDomainDefinition[],
    languageCode?: string
  ): WorldwideContextSnapshot {
    const q = (query || '').trim();
    const qLower = q.toLowerCase();

    let country: string | undefined;
    let stateOrRegion: string | undefined;
    let region: string | undefined;

    for (const matcher of COUNTRY_MATCHERS) {
      if (matcher.patterns.test(q)) {
        country = matcher.name;
        region = matcher.region;
        if (matcher.states) {
          const stMatch = q.match(matcher.states);
          if (stMatch?.[0]) {
            stateOrRegion = stMatch[0].replace(/\b\w/g, (c) => c.toUpperCase());
          }
        }
        break;
      }
    }

    const yearMatch = q.match(/\b(19\d{2}|20[0-3]\d)\b/);
    const referenceDate = yearMatch ? yearMatch[1] : undefined;

    const asksJurisdictionDependentTopic =
      matchedDomains.some((d) => d.jurisdictionSensitive) &&
      /\b(law|legal|court|tax|constitution|visa|permit|license|salary|minimum\s+wage|statute|punishment|penalty|vaccine\s+schedule|registration|business\s+registration|inheritance|divorce|doka|haraji|lasisi)\b/i.test(
        qLower
      );

    const hasExplicitCountryOrGlobalScope = Boolean(country);
    const requiresClarification = asksJurisdictionDependentTopic && !hasExplicitCountryOrGlobalScope;

    const isHausa =
      languageCode === 'ha' ||
      /\b(hausa|yadda|menene|minene|doka|haraji|najeriya|yankin|ƙasa)\b/i.test(qLower);

    const clarificationQuestions: string[] = [];
    if (requiresClarification) {
      if (isHausa) {
        clarificationQuestions.push(
          'Wace ƙasa ko jiha kake nufi da wannan doka ko ƙa’ida? (Misali: Najeriya — Zamfara/Kano/Tarayya, Amurka, Birtaniya, ko ƙa’idar duniya baki ɗaya?)'
        );
      } else {
        clarificationQuestions.push(
          'Which country, state, or legal/regulatory jurisdiction does this question apply to? (Regulations, tax rules, and clinical schedules vary significantly across countries.)'
        );
      }
    }

    const assumptionGuardNotice = hasExplicitCountryOrGlobalScope
      ? `Contextual Scope: Anchored to ${stateOrRegion ? `${stateOrRegion}, ` : ''}${country}${referenceDate ? ` (${referenceDate})` : ''}. Do not generalize rules beyond this jurisdiction without stating differences.`
      : 'Global Assumption Guard: No single country specified. Present comparative international norms neutrally without assuming one country’s laws or standards govern the whole world.';

    return {
      country,
      stateOrRegion,
      locality: stateOrRegion || region,
      jurisdiction: country
        ? `${country}${stateOrRegion ? ` (${stateOrRegion})` : ''}`
        : undefined,
      referenceDate,
      languageCode,
      requiresClarification,
      clarificationQuestions,
      assumptionGuardNotice,
    };
  }
}
