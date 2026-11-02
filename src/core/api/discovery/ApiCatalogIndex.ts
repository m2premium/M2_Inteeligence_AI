/**
 * M2 Intelligence AI & M2 AI Master
 * API Catalog Index & OpenAPI Specification Parser
 * 
 * Legitimate machine-readable API catalog index and parser for OpenAPI 3.x / Swagger specs,
 * public directories, and official provider docs.
 */

import type {
  DiscoveredApiCandidate,
  ApiDiscoveryQuery,
} from '../../contracts/api_discovery.js';
import type { ApiEndpointSpec } from '../../contracts/api_integration.js';

export class ApiCatalogIndex {
  private readonly catalog: Map<string, DiscoveredApiCandidate> = new Map();

  constructor() {
    this.seedCatalog();
  }

  public search(query: ApiDiscoveryQuery): readonly DiscoveredApiCandidate[] {
    const intentLower = (query.intent || '').toLowerCase();
    const capLower = (query.capability || '').toLowerCase();
    const category = query.category;

    const all = Array.from(this.catalog.values());

    const filtered = all.filter((candidate) => {
      if (category && candidate.category !== category) return false;
      if (query.preferredProtocol && candidate.protocol !== query.preferredProtocol) return false;

      if (!intentLower && !capLower) return true;

      const matchesIntent =
        intentLower === '' ||
        candidate.name.toLowerCase().includes(intentLower) ||
        candidate.description.toLowerCase().includes(intentLower) ||
        candidate.providerName.toLowerCase().includes(intentLower) ||
        candidate.requiredCapabilities.some((c) => c.toLowerCase().includes(intentLower));

      const matchesCap =
        capLower === '' ||
        candidate.requiredCapabilities.some((c) => c.toLowerCase().includes(capLower)) ||
        candidate.name.toLowerCase().includes(capLower) ||
        candidate.description.toLowerCase().includes(capLower);

      return matchesIntent || matchesCap;
    });

    // Rank results by trustScore and capability match
    const sorted = filtered.sort((a, b) => {
      const aMatches = intentLower ? (a.name.toLowerCase().includes(intentLower) ? 2 : 1) : 1;
      const bMatches = intentLower ? (b.name.toLowerCase().includes(intentLower) ? 2 : 1) : 1;
      return (b.trustScore * bMatches) - (a.trustScore * aMatches);
    });

    const max = query.maxResults || 20;
    return sorted.slice(0, max);
  }

  public getById(id: string): DiscoveredApiCandidate | undefined {
    return this.catalog.get(id);
  }

  public registerCustomCandidate(candidate: DiscoveredApiCandidate): void {
    this.catalog.set(candidate.id, candidate);
  }

  /**
   * Parse an OpenAPI 3.0/3.1 or Swagger 2.0 specification text into a structured candidate.
   */
  public parseOpenApiSpec(specContent: string, customProviderName?: string): DiscoveredApiCandidate {
    let parsed: any;
    try {
      parsed = JSON.parse(specContent);
    } catch {
      // Basic JSON-like loose parser or YAML converter fallback
      throw new Error('Provided API specification must be a valid JSON or OpenAPI formatted document.');
    }

    const title = parsed.info?.title || customProviderName || 'Imported Custom API';
    const version = parsed.info?.version || '1.0.0';
    const description = parsed.info?.description || 'Machine-readable API imported from specification.';
    const id = `api_${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;

    // Resolve base URL
    let baseUrl = 'https://api.example.com';
    if (Array.isArray(parsed.servers) && parsed.servers.length > 0 && parsed.servers[0].url) {
      baseUrl = parsed.servers[0].url;
    } else if (parsed.host) {
      const scheme = parsed.schemes?.[0] || 'https';
      baseUrl = `${scheme}://${parsed.host}${parsed.basePath || ''}`;
    }

    // Parse endpoints
    const endpoints: ApiEndpointSpec[] = [];
    const paths = parsed.paths || {};

    for (const [pathKey, pathObj] of Object.entries<any>(paths)) {
      if (!pathObj || typeof pathObj !== 'object') continue;
      for (const [methodKey, methodObj] of Object.entries<any>(pathObj)) {
        const methodUpper = methodKey.toUpperCase();
        if (['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(methodUpper)) {
          const endpointId = methodObj.operationId || `${methodKey.toLowerCase()}_${pathKey.replace(/[^a-zA-Z0-9]/g, '_')}`;
          const parameters = (methodObj.parameters || []).map((param: any) => ({
            name: param.name || 'param',
            in: param.in || 'query',
            required: !!param.required,
            type: param.schema?.type || param.type || 'string',
            description: param.description,
          }));

          endpoints.push({
            id: endpointId,
            path: pathKey,
            method: methodUpper as any,
            description: methodObj.summary || methodObj.description || `${methodUpper} ${pathKey}`,
            parameters,
            timeoutMs: 8000,
            estimatedLatencyMs: 250,
          });
        }
      }
    }

    // Determine auth methods
    const securitySchemes = parsed.components?.securitySchemes || parsed.securityDefinitions || {};
    const authMethods: ('api_key_header' | 'bearer_token' | 'oauth2' | 'none_public')[] = [];

    for (const scheme of Object.values<any>(securitySchemes)) {
      if (scheme.type === 'http' && scheme.scheme === 'bearer') {
        authMethods.push('bearer_token');
      } else if (scheme.type === 'apiKey') {
        authMethods.push('api_key_header');
      } else if (scheme.type === 'oauth2') {
        authMethods.push('oauth2');
      }
    }
    if (authMethods.length === 0) {
      authMethods.push('api_key_header');
    }

    const candidate: DiscoveredApiCandidate = {
      id,
      name: title,
      description,
      providerName: customProviderName || parsed.info?.contact?.name || title,
      category: 'custom',
      baseUrl,
      version,
      protocol: 'REST',
      authMethods,
      requiredCapabilities: ['custom_execution', 'data_fetch'],
      requiredPermissions: ['NETWORK', 'DATA_ACCESS'],
      endpoints: endpoints.length > 0 ? endpoints : [
        {
          id: 'default_ping',
          path: '/health',
          method: 'GET',
          description: 'Default health check probe',
        },
      ],
      source: 'openapi_swagger',
      openApiSpecRaw: specContent,
      openApiSpecParsed: parsed,
      documentationUrl: parsed.externalDocs?.url || baseUrl,
      termsUrl: parsed.info?.termsOfService,
      discoveredAt: Date.now(),
      status: 'DISCOVERED',
      isOfficialProvider: true,
      trustScore: 82,
      provenanceHash: `prov_${Date.now().toString(16)}_${Math.random().toString(36).slice(2, 8)}`,
    };

    this.catalog.set(candidate.id, candidate);
    return candidate;
  }

  private seedCatalog(): void {
    const initialCandidates: DiscoveredApiCandidate[] = [
      // 1. Anthropic Claude API
      {
        id: 'anthropic_claude_v1',
        name: 'Anthropic Claude Messages API',
        description: 'Advanced reasoning, deep synthesis, safety alignment, and long-context analysis.',
        providerName: 'Anthropic',
        category: 'ai_models',
        baseUrl: 'https://api.anthropic.com',
        version: '2023-06-01',
        protocol: 'REST',
        authMethods: ['api_key_header'],
        requiredCapabilities: ['ai_reasoning', 'long_context', 'code_synthesis'],
        requiredPermissions: ['NETWORK', 'DATA_ACCESS'],
        endpoints: [
          {
            id: 'messages_create',
            path: '/v1/messages',
            method: 'POST',
            description: 'Send a structured prompt message to Claude',
            timeoutMs: 15000,
            estimatedLatencyMs: 1200,
          },
        ],
        source: 'official_docs',
        sourceUrl: 'https://docs.anthropic.com/en/api/getting-started',
        documentationUrl: 'https://docs.anthropic.com',
        discoveredAt: Date.now() - 3600000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 98,
        provenanceHash: 'prov_anthropic_official_sec98',
      },

      // 2. Tavily AI Search API
      {
        id: 'tavily_research_api',
        name: 'Tavily AI Research & Search API',
        description: 'Search engine optimized specifically for LLMs and autonomous agents with factual synthesis.',
        providerName: 'Tavily',
        category: 'search',
        baseUrl: 'https://api.tavily.com',
        version: 'v1',
        protocol: 'REST',
        authMethods: ['api_key_header'],
        requiredCapabilities: ['web_search', 'fact_verification', 'llm_grounding'],
        requiredPermissions: ['NETWORK', 'READ'],
        endpoints: [
          {
            id: 'search_query',
            path: '/search',
            method: 'POST',
            description: 'Execute research web search query',
            timeoutMs: 8000,
            estimatedLatencyMs: 650,
          },
        ],
        source: 'official_docs',
        sourceUrl: 'https://docs.tavily.com',
        documentationUrl: 'https://docs.tavily.com',
        discoveredAt: Date.now() - 3200000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 94,
        provenanceHash: 'prov_tavily_official_sec94',
      },

      // 3. Open-Meteo Weather API (Zero Auth Public)
      {
        id: 'open_meteo_forecast',
        name: 'Open-Meteo Global Meteorological Forecast',
        description: 'High-resolution global weather forecasts, solar radiation, wind telemetry, and historical climate.',
        providerName: 'Open-Meteo',
        category: 'weather',
        baseUrl: 'https://api.open-meteo.com',
        version: 'v1',
        protocol: 'REST',
        authMethods: ['none_public'],
        requiredCapabilities: ['weather_telemetry', 'forecast', 'solar_wind_metrics'],
        requiredPermissions: ['NETWORK', 'READ'],
        endpoints: [
          {
            id: 'forecast_endpoint',
            path: '/v1/forecast',
            method: 'GET',
            description: 'Fetch 7-day hourly and daily forecast for latitude and longitude',
            parameters: [
              { name: 'latitude', in: 'query', required: true, type: 'number' },
              { name: 'longitude', in: 'query', required: true, type: 'number' },
              { name: 'hourly', in: 'query', required: false, type: 'string' },
            ],
            timeoutMs: 5000,
            estimatedLatencyMs: 180,
          },
        ],
        source: 'public_directory',
        sourceUrl: 'https://open-meteo.com/en/docs',
        documentationUrl: 'https://open-meteo.com/en/docs',
        discoveredAt: Date.now() - 2800000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 96,
        provenanceHash: 'prov_openmeteo_public_sec96',
      },

      // 4. Polygon.io Market Telemetry
      {
        id: 'polygon_market_data',
        name: 'Polygon.io Financial & Equities Telemetry',
        description: 'Institutional-grade real-time and historical stock, forex, and crypto market quotes and aggregates.',
        providerName: 'Polygon.io',
        category: 'finance',
        baseUrl: 'https://api.polygon.io',
        version: 'v2',
        protocol: 'REST',
        authMethods: ['bearer_token', 'api_key_header'],
        requiredCapabilities: ['market_quotes', 'ticker_aggregates', 'forex_rates'],
        requiredPermissions: ['NETWORK', 'READ'],
        endpoints: [
          {
            id: 'aggs_bars',
            path: '/v2/aggs/ticker/{ticker}/prev',
            method: 'GET',
            description: 'Get previous day close and high/low metrics for ticker',
            timeoutMs: 6000,
            estimatedLatencyMs: 240,
          },
        ],
        source: 'official_docs',
        sourceUrl: 'https://polygon.io/docs',
        documentationUrl: 'https://polygon.io/docs',
        discoveredAt: Date.now() - 2500000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 95,
        provenanceHash: 'prov_polygon_official_sec95',
      },

      // 5. OpenStreetMap Nominatim Geocoding
      {
        id: 'osm_nominatim_geo',
        name: 'OpenStreetMap Nominatim Geocoding & Reverse',
        description: 'Global address geocoding, reverse latitude/longitude lookup, and administrative boundary search.',
        providerName: 'OpenStreetMap Foundation',
        category: 'maps_geo',
        baseUrl: 'https://nominatim.openstreetmap.org',
        version: 'v1',
        protocol: 'REST',
        authMethods: ['none_public'],
        requiredCapabilities: ['geocoding', 'reverse_geocoding', 'address_search'],
        requiredPermissions: ['NETWORK', 'READ'],
        endpoints: [
          {
            id: 'search_address',
            path: '/search',
            method: 'GET',
            description: 'Search geographical features or addresses',
            parameters: [
              { name: 'q', in: 'query', required: true, type: 'string' },
              { name: 'format', in: 'query', required: true, type: 'string' },
            ],
            timeoutMs: 5000,
            estimatedLatencyMs: 310,
          },
        ],
        source: 'public_directory',
        sourceUrl: 'https://nominatim.org/release-docs/latest/api/Overview/',
        documentationUrl: 'https://nominatim.org',
        discoveredAt: Date.now() - 2100000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 92,
        provenanceHash: 'prov_osm_nominatim_sec92',
      },

      // 6. ArXiv Scientific Preprints API
      {
        id: 'arxiv_scientific_api',
        name: 'arXiv Open Science Preprints Repository',
        description: 'Comprehensive academic research preprints across physics, mathematics, AI, and computer science.',
        providerName: 'Cornell University (arXiv)',
        category: 'knowledge_science',
        baseUrl: 'https://export.arxiv.org',
        version: 'v1',
        protocol: 'REST',
        authMethods: ['none_public'],
        requiredCapabilities: ['academic_search', 'paper_retrieval', 'scientific_citations'],
        requiredPermissions: ['NETWORK', 'READ'],
        endpoints: [
          {
            id: 'query_papers',
            path: '/api/query',
            method: 'GET',
            description: 'Search papers by title, abstract, or author query',
            timeoutMs: 7000,
            estimatedLatencyMs: 420,
          },
        ],
        source: 'public_directory',
        sourceUrl: 'https://info.arxiv.org/help/api/index.html',
        documentationUrl: 'https://arxiv.org/help/api',
        discoveredAt: Date.now() - 1800000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 97,
        provenanceHash: 'prov_arxiv_cornell_sec97',
      },

      // 7. GitHub REST Developer API
      {
        id: 'github_rest_api',
        name: 'GitHub Developer & Repository REST API',
        description: 'Repository management, commit histories, issue tracking, CI/CD telemetry, and releases.',
        providerName: 'GitHub / Microsoft',
        category: 'developer_build',
        baseUrl: 'https://api.github.com',
        version: '2022-11-28',
        protocol: 'REST',
        authMethods: ['bearer_token'],
        requiredCapabilities: ['code_repository', 'issue_tracking', 'ci_telemetry'],
        requiredPermissions: ['NETWORK', 'DATA_ACCESS'],
        endpoints: [
          {
            id: 'get_repo',
            path: '/repos/{owner}/{repo}',
            method: 'GET',
            description: 'Retrieve repository metadata and status',
            timeoutMs: 5000,
            estimatedLatencyMs: 190,
          },
        ],
        source: 'official_docs',
        sourceUrl: 'https://docs.github.com/en/rest',
        documentationUrl: 'https://docs.github.com',
        discoveredAt: Date.now() - 1400000,
        status: 'DISCOVERED',
        isOfficialProvider: true,
        trustScore: 99,
        provenanceHash: 'prov_github_official_sec99',
      },
    ];

    for (const c of initialCandidates) {
      this.catalog.set(c.id, c);
    }
  }
}
