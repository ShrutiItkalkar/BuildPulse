import { apiRequest } from "./apiClient.js";

/**
 * Fetches backend liveness/health metadata from GET /api/v1/health.
 */
export function fetchBackendHealth(options = {}) {
  return apiRequest("/health", options);
}
