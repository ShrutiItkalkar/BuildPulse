import { env } from "../config/env.js";

/**
 * Centralized Express error-handling middleware returning the standard error envelope.
 */
export function errorHandler(err, _req, res, _next) {
  // Handle malformed JSON request bodies thrown by express.json()
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Malformed JSON request body",
      error: {
        code: "BAD_REQUEST",
      },
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || "INTERNAL_SERVER_ERROR";
  const isServerError = statusCode >= 500;

  if (isServerError && env.NODE_ENV !== "test") {
    console.error("[ServerError]", err);
  }

  const response = {
    success: false,
    message: isServerError && env.NODE_ENV === "production" ? "Internal server error" : err.message || "Unexpected error",
    error: {
      code,
    },
  };

  if (err.details) {
    response.error.details = err.details;
  }

  return res.status(statusCode).json(response);
}
