import { FETCH_TIMEOUT_MS } from "../constants.js";

export interface EndpointConfig {
  endpoints: string[];
  timeoutMs?: number;
  retryOnStatus?: number[];
}

export interface FetchWithFallbackResult {
  response: Response;
  endpoint: string;
}

const TRANSIENT_STATUS_CODES = [429, 500, 502, 503, 504];

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function isTransientError(status: number, retryOnStatus?: number[]): boolean {
  const statusesToRetry = retryOnStatus || TRANSIENT_STATUS_CODES;
  return statusesToRetry.includes(status);
}

export async function fetchWithFallback(
  path: string,
  options: RequestInit,
  config: EndpointConfig
): Promise<FetchWithFallbackResult> {
  const { endpoints, timeoutMs = FETCH_TIMEOUT_MS, retryOnStatus } = config;
  const errors: string[] = [];

  for (const endpoint of endpoints) {
    const url = `${endpoint}${path}`;
    try {
      const response = await fetchWithTimeout(url, options, timeoutMs);

      if (response.ok || !isTransientError(response.status, retryOnStatus)) {
        return { response, endpoint };
      }

      errors.push(`${endpoint}: HTTP ${response.status}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${endpoint}: ${message}`);
    }
  }

  throw new Error(`All endpoints failed: ${errors.join("; ")}`);
}

export async function fetchSingleEndpoint(
  url: string,
  options: RequestInit,
  timeoutMs: number = FETCH_TIMEOUT_MS
): Promise<Response> {
  return fetchWithTimeout(url, options, timeoutMs);
}
