/**
 * Builds the health status payload.
 * Database connectivity probe will be wired in Milestone 2.2 when Prisma is introduced.
 */
export function getHealthStatus() {
  return {
    status: "ok",
    database: "not_configured",
    timestamp: new Date().toISOString(),
  };
}
