import { describe, expect, it } from "vitest";
import nextConfig, { buildContentSecurityPolicy } from "../../next.config";

describe("Next.js security header policy", () => {
  it("disables X-Powered-By and configures CSP, framing, MIME, referrer, and permissions headers", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);

    const rules = await nextConfig.headers?.();
    expect(rules).toBeDefined();
    expect(rules?.length).toBeGreaterThan(0);

    const rootRule = rules?.find((r) => r.source === "/(.*)");
    expect(rootRule).toBeDefined();

    const headerMap = new Map(
      (rootRule?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value])
    );

    expect(headerMap.get("x-content-type-options")).toBe("nosniff");
    expect(headerMap.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(headerMap.get("x-frame-options")).toBe("DENY");
    expect(headerMap.get("permissions-policy")).toContain("geolocation=(self)");
    expect(headerMap.get("permissions-policy")).toContain("camera=()");

    const csp = headerMap.get("content-security-policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("includes upgrade-insecure-requests only on Vercel HTTPS runtimes so local HTTP QA keeps working", () => {
    expect(buildContentSecurityPolicy(false)).not.toContain("upgrade-insecure-requests");
    expect(buildContentSecurityPolicy(true)).toContain("upgrade-insecure-requests");
  });
});
