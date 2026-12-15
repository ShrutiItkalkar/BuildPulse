import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LandingPage } from "./LandingPage.jsx";
import * as healthApi from "../../services/healthApi.js";

vi.mock("../../services/healthApi.js", () => ({
  fetchBackendHealth: vi.fn(),
}));

describe("LandingPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loading state and then renders connected backend health details", async () => {
    let resolveHealth;
    healthApi.fetchBackendHealth.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveHealth = resolve;
        }),
    );

    render(<LandingPage />);

    expect(screen.getByText(/checking backend health endpoint/i)).toBeInTheDocument();

    resolveHealth({
      success: true,
      message: "Service is healthy",
      data: {
        status: "ok",
        database: "not_configured",
        timestamp: "2026-12-16T00:00:00.000Z",
      },
    });

    expect(await screen.findByText(/connected to buildpulse backend/i)).toBeInTheDocument();
    expect(screen.getByText("not_configured")).toBeInTheDocument();
  });

  it("shows error state when backend connection fails and supports retry", async () => {
    healthApi.fetchBackendHealth
      .mockRejectedValueOnce(new Error("Unable to reach the BuildPulse API server."))
      .mockResolvedValueOnce({
        success: true,
        message: "Service is healthy",
        data: {
          status: "ok",
          database: "not_configured",
          timestamp: "2026-12-16T00:05:00.000Z",
        },
      });

    const user = userEvent.setup();
    render(<LandingPage />);

    expect(await screen.findByText(/backend connection failed/i)).toBeInTheDocument();
    expect(screen.getByText(/unable to reach the buildpulse api server/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /re-check api/i }));

    await waitFor(() => {
      expect(screen.getByText(/connected to buildpulse backend/i)).toBeInTheDocument();
    });
    expect(healthApi.fetchBackendHealth).toHaveBeenCalledTimes(2);
  });
});
