import { afterEach, describe, expect, it, vi } from "vitest";

// billing.server.js reads its settings from the environment when it loads,
// so each test sets the environment and then imports a fresh copy.
async function load(env = {}) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("./billing.server.js");
}

const adminWithSubscriptions = (subs) => ({
  graphql: vi.fn(async () => ({ json: async () => ({ data: { currentAppInstallation: { activeSubscriptions: subs } } }) })),
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("billing.server", () => {
  it("reports Free when billing is disabled, without calling Shopify", async () => {
    const mod = await load({ BILLING_ENABLED: "0" });
    const billing = { check: vi.fn() };
    expect(await mod.getActivePlan(billing, {})).toEqual({ hasPro: false, charge: null, enabled: false });
    expect(billing.check).not.toHaveBeenCalled();
    expect(await mod.requestProPlan({ billing })).toBeNull();
    expect(await mod.cancelProPlan({ billing })).toBeNull();
  });

  it("reads FREE_BADGE_LIMIT and enforces it", async () => {
    const mod = await load({ FREE_BADGE_LIMIT: "5" });
    expect(mod.FREE_BADGE_LIMIT).toBe(5);
    expect(mod.isPlanLimitExceeded({ hasPro: false, mappingCount: 5 })).toBe(false);
    expect(mod.isPlanLimitExceeded({ hasPro: false, mappingCount: 6 })).toBe(true);
    expect(mod.isPlanLimitExceeded({ hasPro: true, mappingCount: 600 })).toBe(false);
  });

  it("defaults the free limit to 3", async () => {
    vi.resetModules();
    const mod = await import("./billing.server.js");
    expect(mod.FREE_BADGE_LIMIT).toBe(3);
  });

  it("detects Pro through billing.check", async () => {
    const mod = await load({ BILLING_ENABLED: "1" });
    const billing = { check: vi.fn(async () => ({ hasActivePayment: true, appSubscriptions: [{ id: "gid://1" }] })) };
    expect(await mod.getActivePlan(billing, null)).toEqual({ hasPro: true, charge: { id: "gid://1" }, enabled: true });
  });

  it("falls back to the GraphQL subscription list when billing.check fails", async () => {
    const mod = await load({ BILLING_ENABLED: "1" });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const billing = { check: vi.fn(async () => { throw new Error("down"); }) };
    const admin = adminWithSubscriptions([{ id: "gid://2", name: "Pro", status: "ACTIVE" }, { id: "gid://3", name: "Other", status: "ACTIVE" }]);
    const plan = await mod.getActivePlan(billing, admin);
    expect(plan.hasPro).toBe(true);
    expect(plan.charge.id).toBe("gid://2");
  });

  it("reports Free when no active Pro subscription exists", async () => {
    const mod = await load({ BILLING_ENABLED: "1" });
    const billing = { check: vi.fn(async () => ({ hasActivePayment: false })) };
    expect((await mod.getActivePlan(billing, adminWithSubscriptions([{ name: "Pro", status: "CANCELLED" }]))).hasPro).toBe(false);
    expect((await mod.getActivePlan(billing, null)).hasPro).toBe(false);
  });

  it("treats a failing subscription query as Free", async () => {
    const mod = await load({ BILLING_ENABLED: "1" });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const billing = { check: vi.fn(async () => ({ hasActivePayment: false })) };
    const admin = { graphql: vi.fn(async () => { throw new Error("nope"); }) };
    expect((await mod.getActivePlan(billing, admin)).hasPro).toBe(false);
  });

  it("requests the Pro plan in test mode outside production", async () => {
    const mod = await load({ BILLING_ENABLED: "1", SHOPIFY_APP_URL: "https://app.example", NODE_ENV: "test" });
    const billing = { request: vi.fn() };
    await mod.requestProPlan({ billing });
    expect(billing.request).toHaveBeenCalledWith({ plan: "Pro", isTest: true });
  });

  it("refuses to request billing without an app URL", async () => {
    const mod = await load({ BILLING_ENABLED: "1", SHOPIFY_APP_URL: "" });
    await expect(mod.requestProPlan({ billing: { request: vi.fn() } })).rejects.toThrow("SHOPIFY_APP_URL");
  });

  it("cancels the active Pro subscription with proration", async () => {
    const mod = await load({ BILLING_ENABLED: "1", BILLING_TEST_MODE: "1" });
    const billing = { check: vi.fn(async () => ({ hasActivePayment: true, appSubscriptions: [{ id: "gid://9" }] })), cancel: vi.fn(async () => "cancelled") };
    expect(await mod.cancelProPlan({ billing, admin: null })).toBe("cancelled");
    expect(billing.cancel).toHaveBeenCalledWith({ subscriptionId: "gid://9", isTest: true, prorate: true });
  });

  it("does nothing on cancel when there is no subscription", async () => {
    const mod = await load({ BILLING_ENABLED: "1" });
    const billing = { check: vi.fn(async () => ({ hasActivePayment: false })), cancel: vi.fn() };
    expect(await mod.cancelProPlan({ billing, admin: null })).toBeNull();
    expect(billing.cancel).not.toHaveBeenCalled();
  });
});
