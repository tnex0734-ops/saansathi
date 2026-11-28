export type JsonFetchOutcome =
  | { ok: true; status: number; data: unknown }
  | { ok: false; status: number };

/**
 * Fetches JSON from an upstream endpoint with an AbortController timeout
 * and guaranteed timer cleanup in all completion/error paths.
 */
export async function fetchJsonWithTimeout(
  url: string,
  timeoutMs = 8000
): Promise<JsonFetchOutcome> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      return { ok: false, status: response.status };
    }
    const data: unknown = await response.json();
    return { ok: true, status: response.status, data };
  } finally {
    clearTimeout(timeout);
  }
}
