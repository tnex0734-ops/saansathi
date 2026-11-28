import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProvenanceBadge } from "@/components/air-quality/provenance-badge";
import { SaansathiProvider } from "@/components/providers/saansathi-provider";
import CommunityPage from "@/app/community/page";
import { TodayDashboard } from "@/components/dashboard/today-dashboard";

// Mock next/navigation for component tests
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

describe("UI provenance, setup, and demo labelling", () => {
  it("renders distinct accessible labels for every air-data kind and freshness combination", () => {
    const { rerender } = render(<ProvenanceBadge kind="model_forecast" quality="valid" />);
    expect(screen.getByText("Modelled forecast")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="model_forecast" quality="stale" />);
    expect(screen.getByText("Forecast · Stale")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="official_aqi" quality="valid" />);
    expect(screen.getByText("Official CPCB AQI")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="official_aqi" quality="stale" />);
    expect(screen.getByText("Official AQI · Stale")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="station_observation" quality="valid" />);
    expect(screen.getByText("Station observation")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="station_observation" quality="stale" />);
    expect(screen.getByText(/Station · Stale/)).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="station_observation" quality="suspect" />);
    expect(screen.getByText("Station · Suspect value")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="demo_fixture" quality="valid" />);
    expect(screen.getByText("DEMO DATA — NOT LIVE")).toBeInTheDocument();
    expect(screen.queryByText("Stale")).not.toBeInTheDocument();

    rerender(<ProvenanceBadge kind="demo_fixture" quality="stale" />);
    expect(screen.getByText("DEMO DATA — NOT LIVE")).toBeInTheDocument();
    expect(screen.getByText("Stale")).toBeInTheDocument();
    expect(screen.queryByText("Official CPCB AQI")).not.toBeInTheDocument();

    rerender(<ProvenanceBadge kind="demo_fixture" quality="suspect" />);
    expect(screen.getByText("DEMO DATA — NOT LIVE")).toBeInTheDocument();
    expect(screen.getByText("Suspect value")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="unavailable" />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();

    rerender(<ProvenanceBadge kind="unavailable" quality="stale" />);
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByText("Stale")).toBeInTheDocument();
  });

  it("shows first-run manual setup without forcing geolocation", async () => {
    window.localStorage.clear();
    render(
      <SaansathiProvider>
        <TodayDashboard />
      </SaansathiProvider>
    );

    expect(
      await screen.findByText("Your family’s everyday guide to cleaner air.")
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Search city, locality, or Indian PIN code")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Use approximate browser location (optional)")
    ).toBeInTheDocument();
  });

  it("visibly marks seeded community challenges as demo data", async () => {
    render(
      <SaansathiProvider>
        <CommunityPage />
      </SaansathiProvider>
    );

    expect(
      await screen.findByText("DEMO COMMUNITY BENCHMARKS — SEEDED DATA")
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Demo benchmark:/).length).toBeGreaterThan(0);
  });
});
