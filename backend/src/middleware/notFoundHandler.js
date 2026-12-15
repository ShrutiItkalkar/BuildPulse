import { NotFoundError } from "../errors/AppError.js";

/**
 * Converts unmatched Express routes into a structured 404 AppError.
 */
export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}
