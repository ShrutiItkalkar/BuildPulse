const DEFAULT_API_BASE_URL = "http://localhost:5000/api/v1";

/**
 * Structured API error preserving HTTP status and backend error codes.
 */
export class ApiClientError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR", details = undefined } = {}) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

/**
 * Executes a JSON request against the BuildPulse REST API and unwraps the standard envelope.
 */
export async function apiRequest(path, { method = "GET", body, headers = {}, signal } = {}) {
  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: "include",
      signal,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }
    throw new ApiClientError("Unable to reach the BuildPulse API server.", {
      status: 0,
      code: "NETWORK_ERROR",
    });
  }

  let payload = null;
  if (response.status !== 204) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok || (payload && payload.success === false)) {
    throw new ApiClientError(payload?.message || `Request failed with status ${response.status}`, {
      status: response.status,
      code: payload?.error?.code || "API_ERROR",
      details: payload?.error?.details,
    });
  }

  return payload;
}
