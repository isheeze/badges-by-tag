import { describe, expect, it, vi } from "vitest";
import { formatErrorLog, logError, shopFromRequest } from "./log.server.js";

describe("log.server", () => {
  const request = new Request("https://app.example/app/badges?shop=demo.myshopify.com&host=x", { method: "POST" });

  it("reads the shop from the query string", () => {
    expect(shopFromRequest(request)).toBe("demo.myshopify.com");
    expect(shopFromRequest(new Request("https://app.example/healthz"))).toBeNull();
    expect(shopFromRequest({ url: "not a url" })).toBeNull();
  });

  it("formats one JSON line with shop, route and a short stack", () => {
    const error = new Error("boom");
    const line = formatErrorLog({ error, request, context: { step: "x" }, now: new Date("2026-12-08T00:00:00Z") });
    expect(line).not.toContain("\n\n");
    const parsed = JSON.parse(line);
    expect(parsed).toMatchObject({ level: "error", shop: "demo.myshopify.com", method: "POST", route: "/app/badges", message: "boom", name: "Error", step: "x", time: "2026-12-08T00:00:00.000Z" });
    expect(parsed.stack.split("\n").length).toBeLessThanOrEqual(6);
  });

  it("handles non-Error values and missing requests", () => {
    const parsed = JSON.parse(formatErrorLog({ error: "plain" }));
    expect(parsed).toMatchObject({ message: "plain", shop: null, route: null, name: null, stack: null });
    expect(JSON.parse(formatErrorLog({ error: new Error("x"), request: { method: "GET", url: "bad" } })).route).toBeNull();
  });

  it("ignores thrown Responses (redirects) and logs real errors", () => {
    const sink = vi.fn();
    logError({ error: new Response(null, { status: 302 }), request }, sink);
    expect(sink).not.toHaveBeenCalled();
    logError({ error: new Error("real"), request }, sink);
    expect(sink).toHaveBeenCalledOnce();
  });
});
