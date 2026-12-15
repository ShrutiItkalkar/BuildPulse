import { useCallback, useEffect, useState } from "react";
import { fetchBackendHealth } from "../../services/healthApi.js";

/**
 * Minimal Milestone 2.1 landing page demonstrating live frontend-to-backend
 * communication with explicit loading, success, and error states.
 */
export function LandingPage() {
  const [status, setStatus] = useState("loading");
  const [healthData, setHealthData] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const checkConnection = useCallback(async (signal) => {
    setStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetchBackendHealth({ signal });
      setHealthData(response.data);
      setStatus("success");
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }
      setHealthData(null);
      setErrorMessage(error.message || "Failed to connect to the backend API.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkConnection(controller.signal);
    return () => controller.abort();
  }, [checkConnection]);

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Open-Source Contribution Intelligence
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Welcome to BuildPulse
        </h1>
        <p className="max-w-2xl text-base text-slate-600 dark:text-slate-300">
          Discover opportunities. Build skills. Make contributions. Track your growth.
        </p>
      </section>

      <section
        aria-labelledby="api-health-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="api-health-heading" className="text-lg font-semibold">
              Backend API Connection Status
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Verifies live communication with <code className="font-mono text-xs">GET /api/v1/health</code>
            </p>
          </div>

          <button
            type="button"
            onClick={() => checkConnection()}
            disabled={status === "loading"}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {status === "loading" ? "Checking..." : "Re-check API"}
          </button>
        </div>

        <div className="mt-5">
          {status === "loading" && (
            <div
              role="status"
              className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
            >
              Checking backend health endpoint...
            </div>
          )}

          {status === "success" && healthData && (
            <div
              role="status"
              className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <p className="font-semibold">Connected to BuildPulse Backend</p>
              <dl className="grid gap-1 text-xs sm:grid-cols-3 sm:gap-4">
                <div>
                  <dt className="text-emerald-700 dark:text-emerald-400">API Status</dt>
                  <dd className="font-mono font-medium">{healthData.status}</dd>
                </div>
                <div>
                  <dt className="text-emerald-700 dark:text-emerald-400">Database</dt>
                  <dd className="font-mono font-medium">{healthData.database}</dd>
                </div>
                <div>
                  <dt className="text-emerald-700 dark:text-emerald-400">Server Timestamp</dt>
                  <dd className="font-mono font-medium">{healthData.timestamp}</dd>
                </div>
              </dl>
            </div>
          )}

          {status === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <p className="font-semibold">Backend Connection Failed</p>
              <p className="mt-1 text-xs">{errorMessage}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
