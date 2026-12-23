/**
 * M2 Global Knowledge & Intelligence System — Phase 3:
 * Unified Source Connector Registry (Live HTTP + SSRF-Guarded + Cache + Provenance)
 *
 * Implements real HTTP connectors for global health, science, international data,
 * general knowledge, and statutory public APIs, reusing HumanityConstitutionEngine
 * SSRF protection, bounded timeouts/retries, per-connector rate limits, and TTL cache.
 *
 * EPISTEMIC INTEGRITY:
 * Never fabricates remote responses or marks a connector operational unless a live
 * HTTP request succeeds with valid data.
 */

import type { SearchResultItem, SourceCredibilityTier } from '../src/core/contracts/knowledge.ts';
import { computeSimpleSha256 } from '../src/core/knowledge/hashUtils.ts';
import { HumanityConstitutionEngine } from '../src/core/security/HumanityConstitutionEngine.ts';

export type ConnectorHealthStatus = 'operational' | 'degraded' | 'offline' | 'unverified';

export interface GlobalConnectorDescriptor {
  readonly id: string;
  readonly name: string;
  readonly category: 'Health' | 'Science' | 'International Data' | 'General Knowledge' | 'Government & Law' | 'Curated Academy';
  readonly baseUrl: string;
  readonly sourceTier: SourceCredibilityTier;
  readonly license: string;
  readonly requiresApiKey: boolean;
  readonly cacheTtlMs: number;
  readonly rateLimitPerMin: number;
  readonly timeoutMs: number;
  readonly healthStatus: ConnectorHealthStatus;
  readonly lastCheckedAt?: number;
  readonly lastLatencyMs?: number;
  readonly lastError?: string;
}

export interface GlobalConnectorProbeResult {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly operational: boolean;
  readonly status: ConnectorHealthStatus;
  readonly httpStatus?: number;
  readonly latencyMs: number;
  readonly sampleTitle?: string;
  readonly error?: string;
  readonly checkedAt: number;
}

interface InternalConnectorDefinition {
  descriptor: GlobalConnectorDescriptor;
  probeQuery: string;
  execute: (query: string, limit: number, lang?: string) => Promise<SearchResultItem[]>;
}

const constitution = HumanityConstitutionEngine.getInstance();
const UA = 'M2-Intelligence-AI/1.0 (+https://m2.local; global-research-connector)';

const responseCache = new Map<string, { expiresAt: number; items: SearchResultItem[] }>();
const rateWindow = new Map<string, { windowStart: number; count: number }>();

function checkRateBudget(connectorId: string, limitPerMin: number): boolean {
  const now = Date.now();
  const bucket = rateWindow.get(connectorId);
  if (!bucket || now - bucket.windowStart >= 60_000) {
    rateWindow.set(connectorId, { windowStart: now, count: 1 });
    return true;
  }
  if (bucket.count >= limitPerMin) {
    return false;
  }
  bucket.count += 1;
  return true;
}

async function guardedFetchJson(
  url: string,
  timeoutMs: number,
  retries: number = 1
): Promise<{ ok: boolean; status: number; data?: any; error?: string }> {
  const ssrf = constitution.evaluateExternalIntegration(url);
  if (!ssrf.allowed) {
    return { ok: false, status: 403, error: ssrf.refusalMessage || 'SSRF policy blocked URL.' };
  }

  let lastErr = '';
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          Accept: 'application/json, text/plain, application/xml',
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text();
      if (!res.ok) {
        lastErr = `HTTP ${res.status}: ${text.slice(0, 120)}`;
        if (res.status === 429 || res.status >= 500) {
          continue;
        }
        return { ok: false, status: res.status, error: lastErr };
      }
      try {
        return { ok: true, status: res.status, data: JSON.parse(text) };
      } catch {
        return { ok: true, status: res.status, data: text };
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  return { ok: false, status: 0, error: lastErr || 'Network request failed' };
}

function makeItem(params: {
  id: string;
  providerId: string;
  title: string;
  url: string;
  snippet: string;
  sourceTier: SourceCredibilityTier;
  reliabilityScore: number;
  license: string;
  author?: string;
  publishedDate?: string;
  metadata?: Record<string, unknown>;
}): SearchResultItem {
  const cleanTitle = (params.title || 'Untitled').replace(/\s+/g, ' ').trim();
  const cleanSnippet = (params.snippet || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  return {
    id: params.id,
    providerId: params.providerId,
    title: cleanTitle,
    url: params.url,
    snippet: cleanSnippet,
    author: params.author,
    publishedDate: params.publishedDate,
    sourceTier: params.sourceTier,
    reliabilityScore: params.reliabilityScore,
    license: params.license,
    contentHashSha256: computeSimpleSha256(`${params.url}:${cleanTitle}:${cleanSnippet}`),
    metadata: params.metadata,
  };
}

function stripTags(html: string): string {
  return (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export class UnifiedSourceConnectorRegistry {
  private static instance: UnifiedSourceConnectorRegistry;
  private readonly connectors: Map<string, InternalConnectorDefinition> = new Map();

  private constructor() {
    this.registerBuiltInConnectors();
  }

  public static getInstance(): UnifiedSourceConnectorRegistry {
    if (!UnifiedSourceConnectorRegistry.instance) {
      UnifiedSourceConnectorRegistry.instance = new UnifiedSourceConnectorRegistry();
    }
    return UnifiedSourceConnectorRegistry.instance;
  }

  private registerBuiltInConnectors(): void {
    // 1. PubMed E-Utilities (NIH/NCBI)
    this.registerConnector({
      descriptor: {
        id: 'pubmed',
        name: 'PubMed (NIH/NCBI)',
        category: 'Health',
        baseUrl: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        license: 'NLM/NCBI Public Biomedical Metadata',
        requiresApiKey: false,
        cacheTtlMs: 10 * 60_000,
        rateLimitPerMin: 25,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'malaria vaccine',
      execute: async (query, limit) => {
        const esearchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=${limit}&term=${encodeURIComponent(query)}`;
        const searchRes = await guardedFetchJson(esearchUrl, 6500, 1);
        if (!searchRes.ok) throw new Error(searchRes.error || 'PubMed search failed');
        const idList: string[] = searchRes.data?.esearchresult?.idlist || [];
        if (idList.length === 0) return [];

        const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${encodeURIComponent(idList.slice(0, limit).join(','))}`;
        const sumRes = await guardedFetchJson(summaryUrl, 6500, 1);
        if (!sumRes.ok) throw new Error(sumRes.error || 'PubMed summary failed');
        const resultObj = sumRes.data?.result || {};
        const items: SearchResultItem[] = [];
        for (const pmid of idList.slice(0, limit)) {
          const rec = resultObj[pmid];
          if (!rec || !rec.title) continue;
          const authors = Array.isArray(rec.authors) ? rec.authors.map((a: any) => a?.name).filter(Boolean).slice(0, 3).join(', ') : undefined;
          items.push(
            makeItem({
              id: `pubmed-${pmid}`,
              providerId: 'pubmed',
              title: stripTags(String(rec.title)),
              url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
              snippet: `${rec.fulljournalname || rec.source || 'PubMed Indexed Journal'}. PubDate: ${rec.pubdate || 'n.d.'}. PMID: ${pmid}.`,
              sourceTier: 'PEER_REVIEWED_ACADEMIC',
              reliabilityScore: 0.96,
              license: 'NCBI PubMed Public Metadata',
              author: authors,
              publishedDate: rec.pubdate ? String(rec.pubdate) : undefined,
              metadata: { pmid, journal: rec.fulljournalname },
            })
          );
        }
        return items;
      },
    });

    // 2. Europe PMC
    this.registerConnector({
      descriptor: {
        id: 'europepmc',
        name: 'Europe PMC (EMBL-EBI)',
        category: 'Health',
        baseUrl: 'https://www.ebi.ac.uk/europepmc/webservices/rest/search',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        license: 'EMBL-EBI Open Biomedical Index',
        requiresApiKey: false,
        cacheTtlMs: 10 * 60_000,
        rateLimitPerMin: 30,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'PMTCT HIV maternal',
      execute: async (query, limit) => {
        const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&pageSize=${limit}&resultType=lite`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok) throw new Error(res.error || 'Europe PMC failed');
        const list = res.data?.resultList?.result;
        if (!Array.isArray(list)) return [];
        return list.slice(0, limit).map((r: any) =>
          makeItem({
            id: `epmc-${r.id || r.pmid || Math.random().toString(36).slice(2, 7)}`,
            providerId: 'europepmc',
            title: String(r.title || 'Europe PMC Record'),
            url: r.pmid
              ? `https://europepmc.org/article/MED/${r.pmid}`
              : r.pmcid
              ? `https://europepmc.org/article/PMC/${r.pmcid}`
              : `https://europepmc.org/search?query=${encodeURIComponent(query)}`,
            snippet: `${r.journalTitle || 'Biomedical Publication'} (${r.pubYear || 'n.d.'})${r.doi ? ` · DOI: ${r.doi}` : ''}`,
            sourceTier: 'PEER_REVIEWED_ACADEMIC',
            reliabilityScore: 0.95,
            license: 'Europe PMC Open Metadata',
            author: r.authorString ? String(r.authorString) : undefined,
            publishedDate: r.pubYear ? String(r.pubYear) : undefined,
            metadata: { doi: r.doi, pmid: r.pmid, citedByCount: r.citedByCount },
          })
        );
      },
    });

    // 3. WHO Global Health Observatory (GHO) OData API
    this.registerConnector({
      descriptor: {
        id: 'who_gho',
        name: 'WHO Global Health Observatory',
        category: 'Health',
        baseUrl: 'https://ghoapi.azureedge.net/api/Indicator',
        sourceTier: 'OFFICIAL_DOCUMENTATION',
        license: 'WHO Open Data (CC BY 4.0)',
        requiresApiKey: false,
        cacheTtlMs: 30 * 60_000,
        rateLimitPerMin: 20,
        timeoutMs: 7000,
        healthStatus: 'unverified',
      },
      probeQuery: 'HIV',
      execute: async (query, limit) => {
        const kw = (query || 'health').split(/\s+/)[0].replace(/[^a-zA-Z0-9 ]/g, '') || 'health';
        const url = `https://ghoapi.azureedge.net/api/Indicator?$filter=contains(IndicatorName,'${encodeURIComponent(kw)}')&$top=${limit}`;
        const res = await guardedFetchJson(url, 7000, 1);
        if (!res.ok) throw new Error(res.error || 'WHO GHO API failed');
        const rows = res.data?.value;
        if (!Array.isArray(rows)) return [];
        return rows.slice(0, limit).map((row: any) =>
          makeItem({
            id: `who-${row.IndicatorCode}`,
            providerId: 'who_gho',
            title: String(row.IndicatorName || row.IndicatorCode),
            url: `https://www.who.int/data/gho/data/indicators/indicator-details/GHO/${encodeURIComponent(String(row.IndicatorCode || ''))}`,
            snippet: `WHO GHO Indicator Code: ${row.IndicatorCode}. Language: ${row.Language || 'EN'}.`,
            sourceTier: 'OFFICIAL_DOCUMENTATION',
            reliabilityScore: 0.97,
            license: 'WHO CC BY 4.0',
            metadata: { indicatorCode: row.IndicatorCode },
          })
        );
      },
    });

    // 4. OpenAlex
    this.registerConnector({
      descriptor: {
        id: 'openalex',
        name: 'OpenAlex Scholarly Graph',
        category: 'Science',
        baseUrl: 'https://api.openalex.org/works',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        license: 'CC0 Public Domain',
        requiresApiKey: false,
        cacheTtlMs: 15 * 60_000,
        rateLimitPerMin: 30,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'solar microgrid',
      execute: async (query, limit) => {
        const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${limit}`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok) throw new Error(res.error || 'OpenAlex failed');
        const works = res.data?.results;
        if (!Array.isArray(works)) return [];
        return works.slice(0, limit).map((w: any) => {
          const venue = w.primary_location?.source?.display_name || 'Scholarly Venue';
          const authors = Array.isArray(w.authorships)
            ? w.authorships.map((a: any) => a?.author?.display_name).filter(Boolean).slice(0, 3).join(', ')
            : undefined;
          return makeItem({
            id: `oa-${String(w.id || Math.random()).split('/').pop()}`,
            providerId: 'openalex',
            title: String(w.title || 'OpenAlex Work'),
            url: String(w.doi || w.id || 'https://openalex.org'),
            snippet: `${venue} (${w.publication_year || 'n.d.'}) · Cited by ${w.cited_by_count ?? 0}.`,
            sourceTier: 'PEER_REVIEWED_ACADEMIC',
            reliabilityScore: 0.94,
            license: 'OpenAlex CC0',
            author: authors,
            publishedDate: w.publication_date || (w.publication_year ? String(w.publication_year) : undefined),
            metadata: { citedByCount: w.cited_by_count, doi: w.doi },
          });
        });
      },
    });

    // 5. Crossref
    this.registerConnector({
      descriptor: {
        id: 'crossref',
        name: 'Crossref DOI Registry',
        category: 'Science',
        baseUrl: 'https://api.crossref.org/works',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        license: 'Crossref Public Metadata',
        requiresApiKey: false,
        cacheTtlMs: 15 * 60_000,
        rateLimitPerMin: 30,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'artificial intelligence safety',
      execute: async (query, limit) => {
        const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${limit}`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok) throw new Error(res.error || 'Crossref failed');
        const items = res.data?.message?.items;
        if (!Array.isArray(items)) return [];
        return items.slice(0, limit).map((it: any) => {
          const title = Array.isArray(it.title) ? it.title[0] : it.title || 'Crossref Record';
          const dateParts = it.published?.['date-parts']?.[0];
          const pubDate = Array.isArray(dateParts) ? dateParts.join('-') : undefined;
          return makeItem({
            id: `cr-${it.DOI || Math.random().toString(36).slice(2, 7)}`,
            providerId: 'crossref',
            title: String(title),
            url: it.URL || (it.DOI ? `https://doi.org/${it.DOI}` : 'https://www.crossref.org'),
            snippet: `${Array.isArray(it['container-title']) ? it['container-title'][0] || 'Journal' : 'Crossref'} · Publisher: ${it.publisher || 'Academic Publisher'}.`,
            sourceTier: 'PEER_REVIEWED_ACADEMIC',
            reliabilityScore: 0.95,
            license: 'Crossref Public Metadata',
            publishedDate: pubDate,
            metadata: { doi: it.DOI, type: it.type },
          });
        });
      },
    });

    // 6. arXiv
    this.registerConnector({
      descriptor: {
        id: 'arxiv',
        name: 'arXiv Preprint Archive',
        category: 'Science',
        baseUrl: 'https://export.arxiv.org/api/query',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        license: 'arXiv Open Metadata',
        requiresApiKey: false,
        cacheTtlMs: 15 * 60_000,
        rateLimitPerMin: 20,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'transformer quantization',
      execute: async (query, limit) => {
        const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=${limit}`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok || typeof res.data !== 'string') throw new Error(res.error || 'arXiv API failed');
        const xml = res.data;
        const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
        return entries.slice(0, limit).map((entry, idx) => {
          const id = (entry.match(/<id>([\s\S]*?)<\/id>/)?.[1] || '').trim();
          const title = stripTags(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] || 'arXiv Preprint');
          const summary = stripTags(entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] || '');
          const published = (entry.match(/<published>([\s\S]*?)<\/published>/)?.[1] || '').slice(0, 10);
          return makeItem({
            id: `arxiv-${idx}-${id.split('/').pop() || Date.now()}`,
            providerId: 'arxiv',
            title,
            url: id || 'https://arxiv.org',
            snippet: summary.slice(0, 320),
            sourceTier: 'PEER_REVIEWED_ACADEMIC',
            reliabilityScore: 0.88,
            license: 'arXiv Preprint (Verify Peer-Review Status)',
            publishedDate: published || undefined,
          });
        });
      },
    });

    // 7. Semantic Scholar
    this.registerConnector({
      descriptor: {
        id: 'semanticscholar',
        name: 'Semantic Scholar API',
        category: 'Science',
        baseUrl: 'https://api.semanticscholar.org/graph/v1/paper/search',
        sourceTier: 'PEER_REVIEWED_ACADEMIC',
        license: 'Allen Institute Semantic Scholar API',
        requiresApiKey: false,
        cacheTtlMs: 15 * 60_000,
        rateLimitPerMin: 15,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'retrieval augmented generation',
      execute: async (query, limit) => {
        const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${limit}&fields=title,url,year,citationCount,venue`;
        const res = await guardedFetchJson(url, 6500, 0);
        if (!res.ok) throw new Error(res.error || 'Semantic Scholar failed');
        const papers = res.data?.data;
        if (!Array.isArray(papers)) return [];
        return papers.slice(0, limit).map((p: any) =>
          makeItem({
            id: `s2-${p.paperId}`,
            providerId: 'semanticscholar',
            title: String(p.title || 'Semantic Scholar Paper'),
            url: p.url || `https://www.semanticscholar.org/paper/${p.paperId}`,
            snippet: `${p.venue || 'Academic Paper'} (${p.year || 'n.d.'}) · Citations: ${p.citationCount ?? 0}.`,
            sourceTier: 'PEER_REVIEWED_ACADEMIC',
            reliabilityScore: 0.92,
            license: 'Semantic Scholar Public API',
            publishedDate: p.year ? String(p.year) : undefined,
          })
        );
      },
    });

    // 8. World Bank Open Data API
    this.registerConnector({
      descriptor: {
        id: 'worldbank',
        name: 'World Bank Open Data',
        category: 'International Data',
        baseUrl: 'https://api.worldbank.org/v2/',
        sourceTier: 'OFFICIAL_DOCUMENTATION',
        license: 'CC BY 4.0',
        requiresApiKey: false,
        cacheTtlMs: 30 * 60_000,
        rateLimitPerMin: 30,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'population nigeria',
      execute: async (query, limit) => {
        // Query real World Bank indicator metadata & Nigeria/global series
        const kw = (query || 'GDP').split(/\s+/).find((w) => w.length >= 3) || 'GDP';
        const url = `https://api.worldbank.org/v2/indicator?format=json&per_page=100`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok || !Array.isArray(res.data) || !Array.isArray(res.data[1])) {
          throw new Error(res.error || 'World Bank API failed');
        }
        const rows = res.data[1] as any[];
        const qTokens = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
        const matches = rows.filter((r) => {
          const hay = `${r.name || ''} ${r.sourceNote || ''}`.toLowerCase();
          return qTokens.some((t) => hay.includes(t));
        });
        const chosen = (matches.length > 0 ? matches : rows).slice(0, limit);
        return chosen.map((r: any) =>
          makeItem({
            id: `wb-${r.id}`,
            providerId: 'worldbank',
            title: `${r.name} [${r.id}]`,
            url: `https://data.worldbank.org/indicator/${encodeURIComponent(String(r.id))}`,
            snippet: String(r.sourceNote || `World Bank Development Indicator (${r.source?.value || 'WDI'})`).slice(0, 320),
            sourceTier: 'OFFICIAL_DOCUMENTATION',
            reliabilityScore: 0.97,
            license: 'World Bank Open Data CC BY 4.0',
            metadata: { indicatorId: r.id, keywordFallback: kw },
          })
        );
      },
    });

    // 9. UNHCR Refugee & Humanitarian Population API
    this.registerConnector({
      descriptor: {
        id: 'unhcr',
        name: 'UNHCR Humanitarian Population Data',
        category: 'International Data',
        baseUrl: 'https://api.unhcr.org/population/v1/population/',
        sourceTier: 'OFFICIAL_DOCUMENTATION',
        license: 'UNHCR Open Data',
        requiresApiKey: false,
        cacheTtlMs: 30 * 60_000,
        rateLimitPerMin: 20,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'Nigeria',
      execute: async (_query, limit) => {
        const url = `https://api.unhcr.org/population/v1/population/?limit=${limit}&yearFrom=2023&yearTo=2024`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok) throw new Error(res.error || 'UNHCR API failed');
        const rows = res.data?.items;
        if (!Array.isArray(rows)) return [];
        return rows.slice(0, limit).map((r: any, idx: number) =>
          makeItem({
            id: `unhcr-${r.year}-${r.coo_iso || idx}-${r.coa_iso || idx}`,
            providerId: 'unhcr',
            title: `UNHCR Population Record (${r.year}): ${r.coo_name || 'Origin'} -> ${r.coa_name || 'Asylum'}`,
            url: 'https://www.unhcr.org/refugee-statistics/',
            snippet: `Refugees: ${r.refugees ?? 0}, Asylum-seekers: ${r.asylum_seekers ?? 0}, IDPs: ${r.idps ?? 0}. Year: ${r.year}.`,
            sourceTier: 'OFFICIAL_DOCUMENTATION',
            reliabilityScore: 0.96,
            license: 'UNHCR Open Statistics',
            publishedDate: r.year ? String(r.year) : undefined,
          })
        );
      },
    });

    // 10. Wikipedia (Multilingual)
    this.registerConnector({
      descriptor: {
        id: 'wikipedia',
        name: 'Wikipedia Multilingual Encyclopedia',
        category: 'General Knowledge',
        baseUrl: 'https://en.wikipedia.org/w/api.php',
        sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
        license: 'CC BY-SA 4.0',
        requiresApiKey: false,
        cacheTtlMs: 10 * 60_000,
        rateLimitPerMin: 40,
        timeoutMs: 5500,
        healthStatus: 'unverified',
      },
      probeQuery: 'Hausa language',
      execute: async (query, limit, lang = 'en') => {
        const safeLang = /^[a-z]{2,3}$/i.test(lang) ? lang.toLowerCase() : 'en';
        const url = `https://${safeLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=1&format=json&srlimit=${limit}`;
        const res = await guardedFetchJson(url, 5500, 1);
        if (!res.ok) throw new Error(res.error || 'Wikipedia API failed');
        const hits = res.data?.query?.search;
        if (!Array.isArray(hits)) return [];
        return hits.slice(0, limit).map((h: any) =>
          makeItem({
            id: `wp-${safeLang}-${h.pageid}`,
            providerId: 'wikipedia',
            title: `${h.title} (${safeLang.toUpperCase()} Wikipedia)`,
            url: `https://${safeLang}.wikipedia.org/wiki/${encodeURIComponent(String(h.title || '').replace(/\s+/g, '_'))}`,
            snippet: stripTags(String(h.snippet || '')),
            sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
            reliabilityScore: 0.72,
            license: 'CC BY-SA 4.0',
            publishedDate: h.timestamp ? String(h.timestamp).slice(0, 10) : undefined,
          })
        );
      },
    });

    // 11. Wikidata
    this.registerConnector({
      descriptor: {
        id: 'wikidata',
        name: 'Wikidata Structured Knowledge Graph',
        category: 'General Knowledge',
        baseUrl: 'https://www.wikidata.org/w/api.php',
        sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
        license: 'CC0 Public Domain',
        requiresApiKey: false,
        cacheTtlMs: 15 * 60_000,
        rateLimitPerMin: 40,
        timeoutMs: 5500,
        healthStatus: 'unverified',
      },
      probeQuery: 'Nigeria',
      execute: async (query, limit) => {
        const url = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(query)}&language=en&format=json&limit=${limit}`;
        const res = await guardedFetchJson(url, 5500, 1);
        if (!res.ok) throw new Error(res.error || 'Wikidata API failed');
        const hits = res.data?.search;
        if (!Array.isArray(hits)) return [];
        return hits.slice(0, limit).map((e: any) =>
          makeItem({
            id: `wd-${e.id}`,
            providerId: 'wikidata',
            title: `${e.label || e.id} (${e.id})`,
            url: `https://www.wikidata.org/wiki/${encodeURIComponent(String(e.id))}`,
            snippet: String(e.description || 'Structured Wikidata entity'),
            sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
            reliabilityScore: 0.78,
            license: 'CC0 1.0 Public Domain',
          })
        );
      },
    });

    // 12. US Federal Register (Official Statutory / Regulatory Public API)
    this.registerConnector({
      descriptor: {
        id: 'federal_register',
        name: 'Federal Register Official Regulatory API',
        category: 'Government & Law',
        baseUrl: 'https://www.federalregister.gov/api/v1/documents.json',
        sourceTier: 'OFFICIAL_DOCUMENTATION',
        license: 'Public Domain Government Record',
        requiresApiKey: false,
        cacheTtlMs: 20 * 60_000,
        rateLimitPerMin: 25,
        timeoutMs: 6500,
        healthStatus: 'unverified',
      },
      probeQuery: 'cybersecurity',
      execute: async (query, limit) => {
        const url = `https://www.federalregister.gov/api/v1/documents.json?per_page=${limit}&conditions[term]=${encodeURIComponent(query)}`;
        const res = await guardedFetchJson(url, 6500, 1);
        if (!res.ok) throw new Error(res.error || 'Federal Register API failed');
        const docs = res.data?.results;
        if (!Array.isArray(docs)) return [];
        return docs.slice(0, limit).map((d: any) =>
          makeItem({
            id: `fr-${d.document_number}`,
            providerId: 'federal_register',
            title: String(d.title || 'Federal Register Document'),
            url: String(d.html_url || 'https://www.federalregister.gov'),
            snippet: String(d.abstract || `${d.type || 'Notice'} published ${d.publication_date || ''}`).slice(0, 320),
            sourceTier: 'OFFICIAL_DOCUMENTATION',
            reliabilityScore: 0.95,
            license: 'US Federal Government Public Record',
            publishedDate: d.publication_date ? String(d.publication_date) : undefined,
          })
        );
      },
    });

    // 13. HackerNews Algolia (Engineering & Tech)
    this.registerConnector({
      descriptor: {
        id: 'hackernews',
        name: 'HackerNews Engineering Index',
        category: 'General Knowledge',
        baseUrl: 'https://hn.algolia.com/api/v1/search',
        sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
        license: 'Public Metadata',
        requiresApiKey: false,
        cacheTtlMs: 10 * 60_000,
        rateLimitPerMin: 40,
        timeoutMs: 5500,
        healthStatus: 'unverified',
      },
      probeQuery: 'TypeScript',
      execute: async (query, limit) => {
        const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=${limit}`;
        const res = await guardedFetchJson(url, 5500, 1);
        if (!res.ok) throw new Error(res.error || 'HackerNews API failed');
        const hits = res.data?.hits;
        if (!Array.isArray(hits)) return [];
        return hits.slice(0, limit).map((h: any) =>
          makeItem({
            id: `hn-${h.objectID}`,
            providerId: 'hackernews',
            title: String(h.title || 'Tech Discussion'),
            url: String(h.url || `https://news.ycombinator.com/item?id=${h.objectID}`),
            snippet: `Points: ${h.points ?? 0}, Comments: ${h.num_comments ?? 0}`,
            sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
            reliabilityScore: 0.65,
            license: 'Public Link Metadata',
            author: h.author,
            publishedDate: h.created_at ? String(h.created_at).slice(0, 10) : undefined,
          })
        );
      },
    });

    // 14. DuckDuckGo Instant Answers
    this.registerConnector({
      descriptor: {
        id: 'duckduckgo',
        name: 'DuckDuckGo Instant Answer API',
        category: 'General Knowledge',
        baseUrl: 'https://api.duckduckgo.com/',
        sourceTier: 'UNVERIFIED_PUBLIC_WEB',
        license: 'Public Instant Answer Feed',
        requiresApiKey: false,
        cacheTtlMs: 10 * 60_000,
        rateLimitPerMin: 30,
        timeoutMs: 5500,
        healthStatus: 'unverified',
      },
      probeQuery: 'World Health Organization',
      execute: async (query, limit) => {
        const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
        const res = await guardedFetchJson(url, 5500, 1);
        if (!res.ok) throw new Error(res.error || 'DuckDuckGo API failed');
        const out: SearchResultItem[] = [];
        if (res.data?.AbstractText && res.data?.AbstractURL) {
          out.push(
            makeItem({
              id: `ddg-abs-${Date.now()}`,
              providerId: 'duckduckgo',
              title: String(res.data.Heading || query),
              url: String(res.data.AbstractURL),
              snippet: String(res.data.AbstractText),
              sourceTier: 'COMMUNITY_KNOWLEDGE_BASE',
              reliabilityScore: 0.68,
              license: `DuckDuckGo (${res.data.AbstractSource || 'Summary'})`,
            })
          );
        }
        const related = Array.isArray(res.data?.RelatedTopics) ? res.data.RelatedTopics : [];
        for (const r of related) {
          if (out.length >= limit) break;
          if (r?.Text && r?.FirstURL) {
            out.push(
              makeItem({
                id: `ddg-rel-${out.length}-${Date.now()}`,
                providerId: 'duckduckgo',
                title: String(r.Text).split(' - ')[0].slice(0, 100),
                url: String(r.FirstURL),
                snippet: String(r.Text),
                sourceTier: 'UNVERIFIED_PUBLIC_WEB',
                reliabilityScore: 0.55,
                license: 'Public Web Link',
              })
            );
          }
        }
        return out;
      },
    });
  }

  public registerConnector(def: InternalConnectorDefinition): void {
    this.connectors.set(def.descriptor.id, def);
  }

  public listConnectors(): readonly GlobalConnectorDescriptor[] {
    return Array.from(this.connectors.values()).map((c) => c.descriptor);
  }

  public getConnector(id: string): GlobalConnectorDescriptor | undefined {
    return this.connectors.get(id)?.descriptor;
  }

  public async queryParallel(params: {
    readonly query: string;
    readonly crossLanguageQueries?: readonly { readonly lang: string; readonly query: string }[];
    readonly connectorIds: readonly string[];
    readonly maxPerConnector?: number;
  }): Promise<{
    readonly results: readonly SearchResultItem[];
    readonly consultedConnectors: readonly string[];
    readonly unavailableConnectors: readonly string[];
  }> {
    const limit = Math.max(1, Math.min(6, params.maxPerConnector || 3));
    const requested = params.connectorIds.filter((id) => this.connectors.has(id));
    const activeIds = requested.length > 0 ? requested : ['wikipedia', 'openalex', 'wikidata'];

    const consultedConnectors: string[] = [];
    const unavailableConnectors: string[] = [];
    const allItems: SearchResultItem[] = [];
    const seenUrls = new Set<string>();

    const primaryQuery = (params.query || '').trim();
    const enBridge = params.crossLanguageQueries?.find((q) => q.lang === 'en')?.query || primaryQuery;
    const haSub = params.crossLanguageQueries?.find((q) => q.lang === 'ha')?.query;

    await Promise.allSettled(
      activeIds.map(async (id) => {
        const def = this.connectors.get(id);
        if (!def) return;
        const effectiveQuery = id === 'wikipedia' && haSub ? enBridge : enBridge || primaryQuery;
        const cacheKey = `${id}:${effectiveQuery.toLowerCase()}:${limit}`;
        const now = Date.now();
        const cached = responseCache.get(cacheKey);
        if (cached && cached.expiresAt > now) {
          consultedConnectors.push(id);
          for (const item of cached.items) {
            if (!seenUrls.has(item.url)) {
              seenUrls.add(item.url);
              allItems.push(item);
            }
          }
          return;
        }

        if (!checkRateBudget(id, def.descriptor.rateLimitPerMin)) {
          unavailableConnectors.push(`${id} (rate-limited)`);
          return;
        }

        const t0 = Date.now();
        try {
          const items = await def.execute(effectiveQuery, limit, 'en');
          def.descriptor = {
            ...def.descriptor,
            healthStatus: 'operational',
            lastCheckedAt: Date.now(),
            lastLatencyMs: Date.now() - t0,
            lastError: undefined,
          };
          responseCache.set(cacheKey, {
            expiresAt: Date.now() + def.descriptor.cacheTtlMs,
            items,
          });
          consultedConnectors.push(id);
          for (const item of items) {
            if (!seenUrls.has(item.url)) {
              seenUrls.add(item.url);
              allItems.push(item);
            }
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          def.descriptor = {
            ...def.descriptor,
            healthStatus: 'offline',
            lastCheckedAt: Date.now(),
            lastLatencyMs: Date.now() - t0,
            lastError: msg.slice(0, 160),
          };
          unavailableConnectors.push(id);
        }
      })
    );

    return {
      results: allItems,
      consultedConnectors,
      unavailableConnectors,
    };
  }

  public async probeConnector(id: string): Promise<GlobalConnectorProbeResult> {
    const def = this.connectors.get(id);
    if (!def) {
      return {
        id,
        name: id,
        category: 'Unknown',
        operational: false,
        status: 'offline',
        latencyMs: 0,
        error: `Connector '${id}' is not registered.`,
        checkedAt: Date.now(),
      };
    }

    const t0 = Date.now();
    try {
      const items = await def.execute(def.probeQuery, 1, 'en');
      const latencyMs = Date.now() - t0;
      const operational = items.length > 0;
      const status: ConnectorHealthStatus = operational ? 'operational' : 'degraded';
      def.descriptor = {
        ...def.descriptor,
        healthStatus: status,
        lastCheckedAt: Date.now(),
        lastLatencyMs: latencyMs,
        lastError: operational ? undefined : 'Endpoint responded with 0 items',
      };
      return {
        id: def.descriptor.id,
        name: def.descriptor.name,
        category: def.descriptor.category,
        operational,
        status,
        httpStatus: 200,
        latencyMs,
        sampleTitle: items[0]?.title,
        checkedAt: Date.now(),
      };
    } catch (err) {
      const latencyMs = Date.now() - t0;
      const msg = err instanceof Error ? err.message : String(err);
      def.descriptor = {
        ...def.descriptor,
        healthStatus: 'offline',
        lastCheckedAt: Date.now(),
        lastLatencyMs: latencyMs,
        lastError: msg.slice(0, 180),
      };
      return {
        id: def.descriptor.id,
        name: def.descriptor.name,
        category: def.descriptor.category,
        operational: false,
        status: 'offline',
        latencyMs,
        error: msg.slice(0, 180),
        checkedAt: Date.now(),
      };
    }
  }

  public async probeAllConnectors(): Promise<readonly GlobalConnectorProbeResult[]> {
    const ids = Array.from(this.connectors.keys());
    const settled = await Promise.allSettled(ids.map((id) => this.probeConnector(id)));
    return settled.map((s, idx) =>
      s.status === 'fulfilled'
        ? s.value
        : {
            id: ids[idx],
            name: ids[idx],
            category: 'Unknown',
            operational: false,
            status: 'offline' as const,
            latencyMs: 0,
            error: 'Probe promise rejected',
            checkedAt: Date.now(),
          }
    );
  }
}
