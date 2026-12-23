/**
 * M2 Intelligence AI - Phase 17: API Registry Store
 * Scalable, provider-agnostic repository holding metadata, rate limits, and health status for authorized APIs.
 * Zero artificial application limits.
 */

import type {
  ApiCategory,
  ApiProviderMetadata,
} from '../contracts/api_integration.js';

export class ApiRegistryStore {
  private readonly providers: Map<string, ApiProviderMetadata> = new Map();

  constructor() {
    this.seedDefaultAuthorizedProviders();
  }

  public register(metadata: ApiProviderMetadata): boolean {
    this.providers.set(metadata.id, metadata);
    return true;
  }

  public unregister(providerId: string): boolean {
    return this.providers.delete(providerId);
  }

  public get(providerId: string): ApiProviderMetadata | undefined {
    return this.providers.get(providerId);
  }

  public list(category?: ApiCategory): readonly ApiProviderMetadata[] {
    const list = Array.from(this.providers.values());
    if (!category) return list;
    return list.filter((p) => p.category === category);
  }

  public updateHealth(providerId: string, health: ApiProviderMetadata['healthStatus']): void {
    const existing = this.providers.get(providerId);
    if (existing) {
      this.providers.set(providerId, {
        ...existing,
        healthStatus: health,
      });
    }
  }

  public count(): number {
    return this.providers.size;
  }

  private seedDefaultAuthorizedProviders(): void {
    const defaultProviders: ApiProviderMetadata[] = [
      // 1. AI Models: Google Gemini
      {
        id: 'gemini_flash_api',
        name: 'Google Gemini 3.5 Flash-Lite',
        category: 'ai_models',
        description: 'Ultra-fast multimodal reasoning, code synthesis, and structured JSON output via Interactions API.',
        version: 'v1beta',
        protocol: 'REST',
        baseUrl: 'https://generativelanguage.googleapis.com',
        authMethod: 'api_key_header',
        hasCredentialsConfigured: true,
        capabilities: ['multimodal_inference', 'reasoning', 'function_calling', 'structured_json', 'streaming'],
        endpoints: [
          {
            id: 'generate_content',
            path: '/v1beta/interactions',
            method: 'POST',
            description: 'Generates text, code, or structured JSON via Interactions API (gemini-3.5-flash-lite).',
            timeoutMs: 15000,
            estimatedLatencyMs: 350,
          },
        ],
        limits: {
          requestsPerMinute: 60,
          requestsPerDay: 10000,
          currentMinuteUsed: 2,
          currentDayUsed: 145,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 420,
        reliabilityScore: 0.99,
        isOfflineMockCapable: true,
        isSystemDefault: true,
        fallbackProviderId: 'local_offline_neural',
      },

      // 2. AI Models: Local Offline Neural
      {
        id: 'local_offline_neural',
        name: 'M2 Offline Neural Intelligence',
        category: 'ai_models',
        description: 'Zero-network local transformer execution via Layer 02 Deep Neural Intelligence.',
        version: '1.0.0',
        protocol: 'REST',
        baseUrl: 'internal://layer-02-neural',
        authMethod: 'none_public',
        hasCredentialsConfigured: true,
        capabilities: ['local_offline', 'embeddings', 'attention_weights', 'confidence_estimation'],
        endpoints: [
          {
            id: 'infer_offline',
            path: '/internal/neural/infer',
            method: 'POST',
            description: 'Runs local neural forward pass without external cloud network requests.',
            timeoutMs: 5000,
            estimatedLatencyMs: 45,
          },
        ],
        limits: {
          requestsPerMinute: 1000,
          requestsPerDay: 500000,
          currentMinuteUsed: 0,
          currentDayUsed: 12,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 38,
        reliabilityScore: 1.0,
        isOfflineMockCapable: true,
        isSystemDefault: true,
      },

      // 3. Search: Wikipedia REST API
      {
        id: 'wikipedia_rest_api',
        name: 'Wikipedia Knowledge REST API',
        category: 'search',
        description: 'Verified encyclopedia articles, summaries, citations, and semantic cross-references.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: 'https://en.wikipedia.org/api/rest_v1',
        authMethod: 'none_public',
        hasCredentialsConfigured: true,
        capabilities: ['encyclopedia_search', 'article_summary', 'source_cross_check', 'public_access'],
        endpoints: [
          {
            id: 'page_summary',
            path: '/page/summary/{title}',
            method: 'GET',
            description: 'Fetches verified summary, metadata, and extract for a given topic.',
            timeoutMs: 8000,
            estimatedLatencyMs: 180,
          },
        ],
        limits: {
          requestsPerMinute: 200,
          requestsPerDay: 50000,
          currentMinuteUsed: 0,
          currentDayUsed: 42,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 210,
        reliabilityScore: 0.98,
        isOfflineMockCapable: true,
        fallbackProviderId: 'duckduckgo_search',
      },

      // 4. Search: DuckDuckGo Instant Answer
      {
        id: 'duckduckgo_search',
        name: 'DuckDuckGo Instant Answer API',
        category: 'search',
        description: 'Zero-click instant facts, definitions, and web entity summaries without tracking.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: 'https://api.duckduckgo.com',
        authMethod: 'none_public',
        hasCredentialsConfigured: true,
        capabilities: ['instant_answers', 'web_summary', 'privacy_safe'],
        endpoints: [
          {
            id: 'instant_query',
            path: '/?q={query}&format=json',
            method: 'GET',
            description: 'Queries DuckDuckGo Instant Answer topic definitions and related topics.',
            timeoutMs: 6000,
            estimatedLatencyMs: 140,
          },
        ],
        limits: {
          requestsPerMinute: 120,
          requestsPerDay: 20000,
          currentMinuteUsed: 0,
          currentDayUsed: 18,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 160,
        reliabilityScore: 0.97,
        isOfflineMockCapable: true,
      },

      // 5. Weather: Open-Meteo Weather API
      {
        id: 'open_meteo_weather',
        name: 'Open-Meteo Free Weather API',
        category: 'weather',
        description: 'High-precision global weather forecasts, historical climate, solar irradiance, and telemetry.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: 'https://api.open-meteo.com/v1',
        authMethod: 'none_public',
        hasCredentialsConfigured: true,
        capabilities: ['weather_forecast', 'hourly_telemetry', 'climate_data', 'free_unlimited'],
        endpoints: [
          {
            id: 'forecast',
            path: '/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m,relative_humidity_2m',
            method: 'GET',
            description: 'Returns 7-day hourly temperature and atmospheric variables.',
            timeoutMs: 5000,
            estimatedLatencyMs: 110,
          },
        ],
        limits: {
          requestsPerMinute: 300,
          requestsPerDay: 10000,
          currentMinuteUsed: 1,
          currentDayUsed: 89,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 130,
        reliabilityScore: 0.99,
        isOfflineMockCapable: true,
      },

      // 6. Maps & Geo: OpenStreetMap Nominatim
      {
        id: 'osm_nominatim_geo',
        name: 'OpenStreetMap Nominatim',
        category: 'maps_geo',
        description: 'Global geocoding, reverse coordinates, spatial boundary lookup, and POI discovery.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: 'https://nominatim.openstreetmap.org',
        authMethod: 'none_public',
        hasCredentialsConfigured: true,
        capabilities: ['geocoding', 'reverse_geocoding', 'spatial_boundary', 'poi_search'],
        endpoints: [
          {
            id: 'search_address',
            path: '/search?q={query}&format=json',
            method: 'GET',
            description: 'Geocodes location name into latitude, longitude, and bounding box.',
            timeoutMs: 8000,
            estimatedLatencyMs: 240,
          },
        ],
        limits: {
          requestsPerMinute: 60,
          requestsPerDay: 5000,
          currentMinuteUsed: 0,
          currentDayUsed: 14,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 290,
        reliabilityScore: 0.96,
        isOfflineMockCapable: true,
      },

      // 7. Finance: AlphaVantage Market Data
      {
        id: 'alphavantage_finance',
        name: 'AlphaVantage Financial Intelligence',
        category: 'finance',
        description: 'Real-time and historical equity quotes, FX currency rates, and macro indicators.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: 'https://www.alphavantage.co/query',
        authMethod: 'api_key_query',
        hasCredentialsConfigured: true,
        capabilities: ['equity_quotes', 'crypto_prices', 'fx_rates', 'economic_indicators'],
        endpoints: [
          {
            id: 'daily_time_series',
            path: '/?function=TIME_SERIES_DAILY&symbol={symbol}',
            method: 'GET',
            description: 'Retrieves daily trading volume, high/low/open/close points.',
            timeoutMs: 7000,
            estimatedLatencyMs: 310,
          },
        ],
        limits: {
          requestsPerMinute: 5,
          requestsPerDay: 500,
          currentMinuteUsed: 0,
          currentDayUsed: 23,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 340,
        reliabilityScore: 0.94,
        isOfflineMockCapable: true,
      },

      // 8. Developer & Build: GitHub REST & GraphQL API
      {
        id: 'github_developer_api',
        name: 'GitHub Developer Platform',
        category: 'developer_build',
        description: 'Repository management, commit histories, workflow runs, pull requests, and releases.',
        version: '2022-11-28',
        protocol: 'REST',
        baseUrl: 'https://api.github.com',
        authMethod: 'bearer_token',
        hasCredentialsConfigured: true,
        capabilities: ['repo_inspection', 'workflow_ci_cd', 'commit_history', 'issue_tracking', 'graphql_schema'],
        endpoints: [
          {
            id: 'repo_details',
            path: '/repos/{owner}/{repo}',
            method: 'GET',
            description: 'Fetches repository metadata, star count, and branch state.',
            timeoutMs: 6000,
            estimatedLatencyMs: 150,
          },
          {
            id: 'graphql_query',
            path: '/graphql',
            method: 'POST',
            description: 'Executes GraphQL query over repository graph.',
            timeoutMs: 8000,
            estimatedLatencyMs: 220,
          },
        ],
        limits: {
          requestsPerMinute: 60,
          requestsPerDay: 5000,
          currentMinuteUsed: 1,
          currentDayUsed: 78,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 190,
        reliabilityScore: 0.99,
        isOfflineMockCapable: true,
      },

      // 9. Knowledge & Science: arXiv Academic Paper Search
      {
        id: 'arxiv_science_api',
        name: 'arXiv Scientific Corpus API',
        category: 'knowledge_science',
        description: 'Peer-reviewed research preprints in Computer Science, Machine Learning, and Physics.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: 'https://export.arxiv.org/api',
        authMethod: 'none_public',
        hasCredentialsConfigured: true,
        capabilities: ['scientific_papers', 'abstract_retrieval', 'author_search'],
        endpoints: [
          {
            id: 'query_papers',
            path: '/query?search_query={searchQuery}&max_results=5',
            method: 'GET',
            description: 'Searches open scientific preprints with metadata and abstracts.',
            timeoutMs: 10000,
            estimatedLatencyMs: 420,
          },
        ],
        limits: {
          requestsPerMinute: 30,
          requestsPerDay: 2000,
          currentMinuteUsed: 0,
          currentDayUsed: 8,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 460,
        reliabilityScore: 0.95,
        isOfflineMockCapable: true,
      },

      // 10. Maps & Geo / Child Safety: M2 Master Central Child Tracking API
      {
        id: 'm2_child_tracking_api',
        name: 'M2 Master Central Child Tracking API',
        category: 'maps_geo',
        description:
          'Authoritative centralized M2 API for Child App registration, device enrollment, guardian pairing, consent-gated location sync, and token rotation.',
        version: 'v1',
        protocol: 'REST',
        baseUrl: '/api/tracking',
        authMethod: 'bearer_token',
        hasCredentialsConfigured: true,
        capabilities: [
          'child_tracking',
          'app_registration',
          'device_enrollment',
          'guardian_pairing',
          'location_sync',
          'token_rotation',
          'credential_revocation',
        ],
        endpoints: [
          {
            id: 'health',
            path: '/health',
            method: 'GET',
            description: 'Verifies tracking API connectivity and schema compatibility.',
            timeoutMs: 5000,
            estimatedLatencyMs: 25,
            isIdempotent: true,
          },
          {
            id: 'register_app',
            path: '/apps/register',
            method: 'POST',
            description: 'Registers an authorized Child App and issues per-app credentials.',
            timeoutMs: 8000,
            estimatedLatencyMs: 45,
          },
          {
            id: 'enroll_device',
            path: '/devices/enroll',
            method: 'POST',
            description: 'Enrolls a child device and issues short-lived access + rotatable refresh tokens.',
            timeoutMs: 8000,
            estimatedLatencyMs: 50,
          },
          {
            id: 'request_pairing',
            path: '/pairing/request',
            method: 'POST',
            description: 'Creates a consent-gated parent/guardian pairing scoped strictly to tenant/family/child.',
            timeoutMs: 8000,
            estimatedLatencyMs: 50,
          },
          {
            id: 'refresh_token',
            path: '/auth/refresh',
            method: 'POST',
            description: 'Rotates refresh token and returns a fresh short-lived access token.',
            timeoutMs: 5000,
            estimatedLatencyMs: 30,
          },
          {
            id: 'revoke_auth',
            path: '/auth/revoke',
            method: 'POST',
            description: 'Revokes device, pairing, or access/refresh token authorization.',
            timeoutMs: 5000,
            estimatedLatencyMs: 30,
          },
          {
            id: 'sync_locations',
            path: '/locations',
            method: 'POST',
            description: 'Ingests authorized location telemetry batch with retention pruning.',
            timeoutMs: 8000,
            estimatedLatencyMs: 40,
          },
          {
            id: 'get_locations',
            path: '/locations/{childId}',
            method: 'GET',
            description: 'Retrieves authorized child location history enforcing family ownership boundaries.',
            timeoutMs: 8000,
            estimatedLatencyMs: 35,
            isIdempotent: true,
          },
        ],
        limits: {
          requestsPerMinute: 240,
          requestsPerDay: 50000,
          currentMinuteUsed: 0,
          currentDayUsed: 0,
          resetEpochMs: Date.now() + 60000,
        },
        healthStatus: 'healthy',
        latencyP95Ms: 45,
        reliabilityScore: 0.99,
        isOfflineMockCapable: false,
        isSystemDefault: true,
      },
    ];

    for (const provider of defaultProviders) {
      this.providers.set(provider.id, provider);
    }
  }
}
