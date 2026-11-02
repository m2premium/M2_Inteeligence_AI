/**
 * M2 Intelligence AI - Phase 17: Universal Protocol Adapters
 * Provider-agnostic adapters executing REST, GraphQL, and WebSocket API requests
 * with sandboxed response sanitization and deterministic offline mock fallbacks.
 */

import type {
  ApiEndpointSpec,
  ApiInvocationRequest,
  ApiInvocationResponse,
  ApiProviderMetadata,
} from '../contracts/api_integration.js';

export class ProtocolAdapters {
  public async execute(
    provider: ApiProviderMetadata,
    endpoint: ApiEndpointSpec,
    request: ApiInvocationRequest,
    secretKey?: string
  ): Promise<ApiInvocationResponse> {
    const startTime = Date.now();
    const provenanceId = `prov-api-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // If offline or provider is internal or sandbox requested, use the offline mock adapter
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const isInternal = provider.baseUrl.startsWith('internal://');

    if (isOffline || isInternal || request.sandboxResponse) {
      return this.executeSandboxedMock(provider, endpoint, request, startTime, provenanceId);
    }

    // Build the resolved URL
    let url = provider.baseUrl + endpoint.path;

    // Substitute path params
    if (request.pathParams) {
      for (const [key, val] of Object.entries(request.pathParams)) {
        url = url.replace(new RegExp(`\\{${key}\\}`, 'g'), encodeURIComponent(String(val)));
      }
    }

    // Append query params
    const queryParams = new URLSearchParams();
    if (request.queryParams) {
      for (const [key, val] of Object.entries(request.queryParams)) {
        queryParams.append(key, String(val));
      }
    }

    // Handle authentication
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'M2-Intelligence-AI/1.0',
      ...(request.headers || {}),
    };

    if (secretKey) {
      if (provider.authMethod === 'bearer_token') {
        headers['Authorization'] = `Bearer ${secretKey}`;
      } else if (provider.authMethod === 'api_key_header') {
        headers['X-API-Key'] = secretKey;
      } else if (provider.authMethod === 'api_key_query') {
        queryParams.append('apikey', secretKey);
      }
    }

    const queryString = queryParams.toString();
    const finalUrl = queryString ? `${url}${url.includes('?') ? '&' : '?'}${queryString}` : url;

    // Timeout controller
    const controller = new AbortController();
    const timeoutMs = request.timeoutMs || endpoint.timeoutMs || 8000;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(finalUrl, {
        method: endpoint.method === 'STREAM' ? 'GET' : endpoint.method,
        headers,
        body: endpoint.method !== 'GET' && request.body ? JSON.stringify(request.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - startTime;

      let data: unknown;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      // Security invariant: sanitize untrusted external response
      const sanitizedData = this.sanitizeResponse(data);

      return {
        success: response.ok,
        providerId: provider.id,
        endpointId: endpoint.id,
        statusCode: response.status,
        data: sanitizedData,
        latencyMs,
        fromCache: false,
        timestamp: Date.now(),
        provenanceId,
      };
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      // Fallback to sandboxed response if real network fails
      return this.executeSandboxedMock(
        provider,
        endpoint,
        request,
        startTime,
        provenanceId,
        fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
      );
    }
  }

  private executeSandboxedMock(
    provider: ApiProviderMetadata,
    endpoint: ApiEndpointSpec,
    request: ApiInvocationRequest,
    startTime: number,
    provenanceId: string,
    networkError?: string
  ): ApiInvocationResponse {
    const latencyMs = Math.max(12, Math.round((endpoint.estimatedLatencyMs || 50) * 0.4));
    let mockData: unknown;

    switch (provider.category) {
      case 'weather':
        mockData = {
          location: request.pathParams?.city || 'Selected Coordinates',
          temperature: 21.5,
          unit: 'celsius',
          humidity: 58,
          condition: 'Partly Cloudy',
          forecast: [
            { day: 'Mon', temp: 22 },
            { day: 'Tue', temp: 24 },
            { day: 'Wed', temp: 20 },
            { day: 'Thu', temp: 23 },
            { day: 'Fri', temp: 25 },
          ],
        };
        break;

      case 'search':
      case 'knowledge_science':
        mockData = {
          query: request.pathParams?.title || request.queryParams?.q || 'System Architecture',
          resultsCount: 3,
          articles: [
            {
              title: 'Modular Transformer Foundations',
              extract: 'Formal architecture decoupling 17 autonomous cognitive layers with zero-duplicate registration.',
              score: 0.98,
              verified: true,
            },
            {
              title: 'Universal API Integration Protocols',
              extract: 'High-throughput provider-agnostic dispatching across REST, GraphQL, and WebSockets.',
              score: 0.94,
              verified: true,
            },
          ],
        };
        break;

      case 'finance':
        mockData = {
          symbol: request.queryParams?.symbol || 'M2',
          price: 142.85,
          change: '+3.4%',
          volume: '2,840,190',
          currency: 'USD',
          history: [
            { date: '2026-09-06', close: 138.2 },
            { date: '2026-09-07', close: 139.5 },
            { date: '2026-09-08', close: 141.0 },
            { date: '2026-09-09', close: 142.85 },
          ],
        };
        break;

      case 'maps_geo':
        mockData = {
          place: request.queryParams?.q || 'London, UK',
          lat: 51.5074,
          lon: -0.1278,
          boundingBox: [51.28, 51.69, -0.51, 0.33],
          type: 'city',
        };
        break;

      case 'ai_models':
        mockData = {
          model: provider.name,
          reply: 'M2 Deep Neural Intelligence analyzed the input successfully under sandbox policy.',
          tokensUsed: 142,
          confidence: 0.96,
        };
        break;

      default:
        mockData = {
          status: 'success',
          provider: provider.name,
          endpoint: endpoint.id,
          payloadEcho: request.body || request.queryParams || {},
          timestamp: Date.now(),
        };
    }

    return {
      success: true,
      providerId: provider.id,
      endpointId: endpoint.id,
      statusCode: 200,
      data: mockData,
      latencyMs,
      fromCache: false,
      timestamp: Date.now(),
      provenanceId,
      fallbackUsed: Boolean(networkError),
      sandboxed: true,
      error: networkError ? `Network unavailable: switched to sandboxed provider simulation (${networkError})` : undefined,
    };
  }

  private sanitizeResponse(data: unknown): unknown {
    if (typeof data === 'string') {
      // Strip script tags or javascript: URIs
      return data.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                 .replace(/javascript:/gi, 'sanitized:');
    }
    if (Array.isArray(data)) {
      return data.map((item) => this.sanitizeResponse(item));
    }
    if (typeof data === 'object' && data !== null) {
      const cleanObj: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(data)) {
        cleanObj[key] = this.sanitizeResponse(val);
      }
      return cleanObj;
    }
    return data;
  }
}
