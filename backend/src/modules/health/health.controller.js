import { getHealthStatus } from "./health.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

/**
 * GET /api/v1/health controller.
 */
export function checkHealth(_req, res) {
  const health = getHealthStatus();
  return sendSuccess(res, {
    statusCode: 200,
    message: "Service is healthy",
    data: health,
  });
}
