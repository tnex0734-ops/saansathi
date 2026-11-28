import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const BASE_URL = process.env.BASE_URL || "http://localhost:3100";

function resolveBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  const bundled = chromium.executablePath();
  if (bundled && fs.existsSync(bundled)) return bundled;

  throw new Error(
    "No Chromium/Chrome executable found. Set CHROME_PATH or install Chrome/Chromium."
  );
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function run() {
  const executablePath = resolveBrowserExecutable();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
  });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    // 1. Mobile 375x812 hardening walkthrough
    const mobileCtx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await mobileCtx.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("500")) {
        consoleErrors.push(`[mobile] ${msg.text()}`);
      }
    });
    page.on("pageerror", (err) => pageErrors.push(`[mobile] ${err.message}`));

    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Your family’s everyday guide to cleaner air.");
    await page.fill("#location-search-input", "Delhi");
    await page.click('button:has-text("Search")');
    await page.waitForSelector('button:has-text("Delhi,")');
    await page.click('button:has-text("Delhi,") >> nth=0');
    await page.click('button:has-text("Next: Travel & timings")');
    await page.click('button:has-text("Next: Home & caution")');
    await page.click('button:has-text("Create my daily plan")');

    await page.waitForSelector("text=Your day, adjusted");
    assert(
      await page.isVisible('span:has-text("Modelled")'),
      "Expected live Modelled provenance badge"
    );
    assert(
      await page.isVisible("text=Official CPCB AQI unavailable"),
      "Expected Official CPCB AQI unavailable message in live mode"
    );

    // AUD-P1-05: Escape key closes LocationPicker dialog and returns focus to trigger button
    const changeLocationBtn = page.locator('button:has-text("Change location")');
    await changeLocationBtn.focus();
    await changeLocationBtn.click();
    await page.waitForSelector("#location-modal-title");
    await page.waitForTimeout(100);
    const focusMovedInsideDialog = await page.evaluate(
      () => document.activeElement?.getAttribute("aria-label") === "Close location dialog"
    );
    assert(focusMovedInsideDialog, "Expected focus to move inside LocationPicker dialog on open");

    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
    assert(
      !(await page.isVisible("#location-modal-title")),
      "Expected LocationPicker dialog to close on Escape"
    );
    const focusRestoredMobile = await page.evaluate(() =>
      Boolean(document.activeElement?.textContent?.includes("Change location"))
    );
    assert(focusRestoredMobile, "Expected focus to return to Change location button on mobile");

    // Re-open and verify search/selection remains intact
    await changeLocationBtn.click();
    await page.waitForSelector("#location-modal-title");
    await page.click('button:has-text("Mumbai")');
    await page.waitForSelector('h1:has-text("Mumbai")');

    // AUD-P1-02: Demo Stale Outage renders BOTH DEMO DATA — NOT LIVE AND Stale
    await page.selectOption("#scenario-switcher", "demo_stale_outage");
    await page.waitForSelector("text=Air conditions cannot be verified right now");
    const stationHeader = page.locator(
      'main div:has(> span:text-is("Station telemetry (pollutant-specific)"))'
    );
    const stationHeaderText = await stationHeader.innerText();
    assert(
      stationHeaderText.includes("DEMO DATA — NOT LIVE") && stationHeaderText.includes("Stale"),
      `Expected both DEMO DATA — NOT LIVE and Stale on station badge; got: ${stationHeaderText}`
    );

    // Severe advisory blocks & AI deterministic fallback
    await page.selectOption("#scenario-switcher", "demo_severe_delhi");
    await page.waitForSelector("text=Severe official advisory (432 Severe)");
    assert(
      await page.isVisible("text=Blocked: active outdoor commute"),
      "Expected severe advisory active outdoor commute block"
    );

    await page.click('button:has-text("Explain for my family")');
    await page.waitForSelector("text=Quick guidance (rule-based)");

    await page.click('nav[aria-label="Mobile navigation"] a:has-text("Ask")');
    await page.waitForSelector("text=Ask Saansathi");
    await page.click('button:has-text("Should we open the windows while cooking today?")');
    await page.waitForSelector("text=Quick guidance (rule-based)");

    // AUD-P1-03: API rejects malformed stationObservations with HTTP 400
    const badAssistantRes = await page.request.post(`${BASE_URL}/api/assistant`, {
      data: {
        mode: "chat",
        question: "hello",
        household: {
          locationLabel: "Delhi",
          timezone: "Asia/Kolkata",
          hasSchoolRun: true,
          commuteMode: "car_solo",
          cookingFuel: "lpg_png",
          kitchenExhaust: "exhaust_fan",
          purifierAvailability: "none",
          budgetBand: "free_only",
          extraCautionHousehold: false,
          outdoorExerciseHabit: "none",
          language: "en",
        },
        airContext: {
          locationLabel: "Delhi",
          latitude: 28.65,
          longitude: 77.23,
          timezone: "Asia/Kolkata",
          retrievedAt: new Date().toISOString(),
          isDemo: false,
          officialAqi: {
            kind: "official_aqi",
            status: "unavailable",
            scale: "india_national_aqi",
            advisoryLevel: "none",
            advisorySummary: "Unavailable",
            retrievedAt: new Date().toISOString(),
            timezone: "Asia/Kolkata",
            quality: "unknown",
            isDemo: false,
            sourceUrl: "https://cpcbccr.com/ccr_docs/About_AQI.pdf",
            attribution: "CPCB",
          },
          stationObservations: [{ bad: "shape" }],
          modelCurrentReadings: [],
          hourlyForecast: [],
          forecastMetadata: null,
          diagnostics: [],
        },
      },
    });
    assert(
      badAssistantRes.status() === 400,
      `Expected HTTP 400 for malformed /api/assistant payload, got ${badAssistantRes.status()}`
    );

    // Outage behavior check (HTTP 500 never hidden behind fake/demo readings)
    await page.goto(`${BASE_URL}/settings`, { waitUntil: "networkidle" });
    await page.selectOption('select:has(option[value="live"])', "live");
    await page.route("**/api/air-quality**", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Simulated upstream outage" }),
      })
    );
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Could not load live air-quality context");
    assert(await page.isVisible("text=Retry live fetch"), "Expected Retry live fetch button");
    await page.unroute("**/api/air-quality**");

    // 2. Desktop 1280x800 LocationPicker Escape + focus restoration check
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const dPage = await desktopCtx.newPage();
    dPage.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`[desktop] ${msg.text()}`);
    });
    dPage.on("pageerror", (err) => pageErrors.push(`[desktop] ${err.message}`));

    await dPage.goto(BASE_URL, { waitUntil: "networkidle" });
    await dPage.click('button:has-text("Try Delhi severe smog demo")');
    await dPage.waitForSelector("text=Your day, adjusted");
    const desktopChangeBtn = dPage.locator('main button:has-text("Change location")');
    await desktopChangeBtn.focus();
    await desktopChangeBtn.click();
    await dPage.waitForSelector("#location-modal-title");
    await dPage.keyboard.press("Escape");
    await dPage.waitForTimeout(150);
    assert(
      !(await dPage.isVisible("#location-modal-title")),
      "Expected desktop LocationPicker dialog to close on Escape"
    );
    const focusRestoredDesktop = await dPage.evaluate(() =>
      Boolean(document.activeElement?.textContent?.includes("Change location"))
    );
    assert(focusRestoredDesktop, "Expected focus to return to Change location button on desktop");

    assert(consoleErrors.length === 0, `Unexpected console errors: ${consoleErrors.join("; ")}`);
    assert(pageErrors.length === 0, `Unexpected page errors: ${pageErrors.join("; ")}`);

    console.log(
      JSON.stringify(
        {
          status: "PASS",
          baseUrl: BASE_URL,
          checks: {
            mobileOnboardingAndLiveModelled: true,
            mobileLocationEscapeAndFocusRestore: true,
            demoStaleCombinedBadge: true,
            severeBlockingAndAiFallback: true,
            malformedAssistantHttp400: true,
            outageAlertVisible: true,
            desktopLocationEscapeAndFocusRestore: true,
          },
          consoleErrors,
          pageErrors,
        },
        null,
        2
      )
    );
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
