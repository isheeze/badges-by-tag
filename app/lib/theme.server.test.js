import { describe, expect, it } from "vitest";
import { buildThemeEditorLinks, getPublishedTheme } from "./theme.server.js";

const adminReturning = (body) => ({ graphql: async () => ({ json: async () => body }) });

describe("theme.server", () => {
  it("finds the published theme", async () => {
    const admin = adminReturning({ data: { themes: { nodes: [{ id: "1", name: "Draft", role: "UNPUBLISHED" }, { id: "2", name: "Horizon", role: "MAIN" }] } } });
    expect(await getPublishedTheme(admin)).toEqual({ id: "2", name: "Horizon", role: "MAIN" });
  });

  it("returns null when there is no published theme or no data", async () => {
    expect(await getPublishedTheme(adminReturning({ data: { themes: { nodes: [] } } }))).toBeNull();
    expect(await getPublishedTheme(adminReturning({}))).toBeNull();
  });

  it("builds theme editor deep links for the app block", () => {
    const links = buildThemeEditorLinks("demo.myshopify.com", "KEY");
    const home = new URL(links.home);
    const product = new URL(links.product);
    expect(home.origin + home.pathname).toBe("https://demo.myshopify.com/admin/themes/current/editor");
    expect(home.searchParams.get("addAppBlockId")).toBe("KEY/product-badges");
    expect(home.searchParams.get("template")).toBe("index");
    expect(product.searchParams.get("template")).toBe("product");
    expect(product.searchParams.get("target")).toBe("mainSection");
  });
});
