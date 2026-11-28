import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProvenanceBadge } from "@/components/air-quality/provenance-badge";
import { HourlyTrendChart } from "@/components/air-quality/hourly-trend-chart";
import { AppShell } from "@/components/app-shell/app-shell";
import { SaansathiProvider } from "@/components/providers/saansathi-provider";
import { SetupWizard } from "@/components/onboarding/setup-wizard";
import { TodayDashboard } from "@/components/dashboard/today-dashboard";
import CommunityPage from "@/app/community/page";
import ImpactPage from "@/app/impact/page";
import { buildDemoAirContext } from "@/lib/air-quality/fixtures";
import { DEFAULT_HOUSEHOLD_PROFILE } from "@/lib/storage/local-store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
  document.documentElement.lang = "en";
});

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

  it("shows first-run manual setup without forcing geolocation and announces Step 1 location error", async () => {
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

    fireEvent.click(screen.getByRole("button", { name: /Next: Travel & timings/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please choose a city or location first"
    );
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

describe("Interactive accessibility, state sync, and fetch race safety", () => {
  it("exposes accessible chart slider aria-valuetext and semantic forecast data table", () => {
    const demo = buildDemoAirContext({ scenarioId: "demo_moderate_haze" });
    render(
      <HourlyTrendChart
        points={demo.hourlyForecast}
        isDemo
        isStale={false}
        bestWindowLabel="12:00–14:00 (relative forecast dip)"
      />
    );

    const slider = screen.getByLabelText("Inspect modelled hourly forecast value");
    expect(slider).toHaveAttribute("aria-valuetext", expect.stringContaining("00:00:"));

    fireEvent.change(slider, { target: { value: "13" } });
    expect(slider).toHaveAttribute("aria-valuetext", expect.stringContaining("13:00:"));

    const toggleBtn = screen.getByRole("button", { name: "Data table" });
    fireEvent.click(toggleBtn);

    const table = screen.getByRole("table");
    expect(table.querySelector("caption")).toHaveTextContent(/24-hour modelled PM2\.5/);
    expect(table.querySelectorAll('th[scope="col"]').length).toBe(4);
    expect(table.querySelectorAll('th[scope="row"]').length).toBe(24);
  });

  it("keeps sidebar language change intact when SetupWizard edits routine without touching Step 3 language", async () => {
    window.localStorage.setItem(
      "saansathi.profile.v1",
      JSON.stringify({
        ...DEFAULT_HOUSEHOLD_PROFILE,
        location: {
          label: "Delhi, NCT of Delhi, India",
          latitude: 28.65,
          longitude: 77.23,
          timezone: "Asia/Kolkata",
          source: "manual_search",
        },
        language: "en",
        setupCompleted: true,
      })
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(buildDemoAirContext({ scenarioId: "demo_moderate_haze" })), {
          status: 200,
        })
      )
    );

    render(
      <SaansathiProvider>
        <AppShell>
          <SetupWizard mode="edit" />
        </AppShell>
      </SaansathiProvider>
    );

    const langToggle = await screen.findByRole("button", { name: /Language/i });
    fireEvent.click(langToggle);
    await waitFor(() => expect(document.documentElement.lang).toBe("hi"));

    fireEvent.click(screen.getByRole("button", { name: /3\. Home & caution/i }));
    fireEvent.click(screen.getByRole("button", { name: /Save routine changes/i }));

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem("saansathi.profile.v1") ?? "{}");
      expect(saved.language).toBe("hi");
    });
  });

  it("traps Tab and Shift+Tab focus inside LocationPicker modal and closes cleanly on Escape", async () => {
    window.localStorage.setItem(
      "saansathi.profile.v1",
      JSON.stringify({
        ...DEFAULT_HOUSEHOLD_PROFILE,
        location: {
          label: "Delhi, NCT of Delhi, India",
          latitude: 28.65,
          longitude: 77.23,
          timezone: "Asia/Kolkata",
          source: "manual_search",
        },
        setupCompleted: true,
      })
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(buildDemoAirContext({ scenarioId: "demo_moderate_haze" })), {
          status: 200,
        })
      )
    );

    render(
      <SaansathiProvider>
        <AppShell>
          <div data-testid="page-body">Content</div>
        </AppShell>
      </SaansathiProvider>
    );

    const triggerBtn = await screen.findByRole("button", { name: "Change location" });
    fireEvent.click(triggerBtn);

    const closeBtn = await screen.findByRole("button", { name: "Close location dialog" });
    const geoBtn = screen.getByRole("button", {
      name: /Use approximate browser location/i,
    });

    closeBtn.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(geoBtn);

    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("initializes ImpactPage form from hydrated profile, matches default select option, and supports log -> edit -> undo", async () => {
    window.localStorage.setItem(
      "saansathi.profile.v1",
      JSON.stringify({
        ...DEFAULT_HOUSEHOLD_PROFILE,
        commuteRoundTripKm: 18,
        setupCompleted: true,
      })
    );

    render(
      <SaansathiProvider>
        <ImpactPage />
      </SaansathiProvider>
    );

    const select = (await screen.findByLabelText("Lower-emission routine type")) as HTMLSelectElement;
    expect(select.value).toBe("Replaced solo commute with metro / bus");
    expect((screen.getByLabelText("km:") as HTMLInputElement).value).toBe("18");

    fireEvent.click(screen.getByRole("button", { name: /Log trip/i }));
    expect(await screen.findByText("18 km replaced")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Edit Replaced solo commute/i }));
    fireEvent.change(screen.getByLabelText("Vehicle km replaced"), {
      target: { value: "24" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("24 km replaced")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Delete Replaced solo commute/i }));
    await waitFor(() => {
      expect(screen.getByText(/No actions logged yet/i)).toBeInTheDocument();
    });
  });

  it("aborts superseded fetch responses when scenario/city switches and clears stale AI card on switch", async () => {
    window.localStorage.setItem(
      "saansathi.profile.v1",
      JSON.stringify({
        ...DEFAULT_HOUSEHOLD_PROFILE,
        location: {
          label: "Mumbai, Maharashtra, India",
          latitude: 19.08,
          longitude: 72.88,
          timezone: "Asia/Kolkata",
          source: "manual_search",
        },
        setupCompleted: true,
      })
    );
    window.localStorage.setItem("saansathi.demo_scenario.v1", "live");

    let liveStarted = false;
    let liveAborted = false;
    let resolveDelayedLive!: (r: Response) => void;
    const delayedLivePromise = new Promise<Response>((res) => {
      resolveDelayedLive = res;
    });

    const severeDelhi = buildDemoAirContext({ scenarioId: "demo_severe_delhi" });
    const moderateMumbai = buildDemoAirContext({
      scenarioId: "demo_moderate_haze",
      locationLabel: "Mumbai, Maharashtra, India",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/api/air-quality") && url.includes("demo=live")) {
          liveStarted = true;
          init?.signal?.addEventListener("abort", () => {
            liveAborted = true;
          });
          return delayedLivePromise;
        }
        if (url.includes("/api/air-quality") && url.includes("demo=demo_severe_delhi")) {
          return Promise.resolve(new Response(JSON.stringify(severeDelhi), { status: 200 }));
        }
        if (url.includes("/api/assistant")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                source: "deterministic_fallback",
                response: {
                  summary: "Severe summary for demo.",
                  dataCaveat: "DEMO DATA — NOT LIVE.",
                  actions: [],
                  nextStep: "Keep indoor rooms smoke-free.",
                  followUpQuestion: null,
                },
                generatedAt: new Date().toISOString(),
              }),
              { status: 200 }
            )
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ status: "ok" }), { status: 200 }));
      })
    );

    render(
      <SaansathiProvider>
        <TodayDashboard />
      </SaansathiProvider>
    );

    const switcher = (await screen.findByLabelText("Data mode or demo scenario")) as HTMLSelectElement;
    await waitFor(() => expect(liveStarted).toBe(true));

    // Switch immediately while live request is still slow/pending
    fireEvent.change(switcher, { target: { value: "demo_severe_delhi" } });
    expect(await screen.findByText(/Severe official advisory \(432 Severe\)/)).toBeInTheDocument();
    expect(liveAborted).toBe(true);

    // Trigger AI summary on severe demo, then switch to moderate demo -> stale AI card must clear
    fireEvent.click(screen.getByRole("button", { name: /Explain for my family/i }));
    expect(await screen.findByText("Severe summary for demo.")).toBeInTheDocument();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(moderateMumbai), { status: 200 }))
    );
    fireEvent.change(switcher, { target: { value: "demo_moderate_haze" } });
    expect(await screen.findByText(/Modelled trend for planning only|Elevated pollution trend/i)).toBeInTheDocument();
    expect(screen.queryByText("Severe summary for demo.")).not.toBeInTheDocument();

    // Even if delayed initial response settles late, it must not clobber active state
    resolveDelayedLive(new Response(JSON.stringify(moderateMumbai), { status: 200 }));
    await waitFor(() => {
      expect(switcher.value).toBe("demo_moderate_haze");
    });
  });
});
