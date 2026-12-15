import { env } from "./env.js";
import { AppError } from "../errors/AppError.js";

/**
 * Parse comma-separated FRONTEND_URL values so local dev and preview URLs
 * can be explicitly allowlisted without opening CORS to arbitrary origins.
 */
export function getAllowedOrigins() {
  return env.FRONTEND_URL.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser tools (e.g., curl, Postman, Supertest) with no Origin header
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new AppError("Origin not allowed by CORS policy", 403, "CORS_FORBIDDEN"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
