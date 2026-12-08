import { describe, expect, it } from "vitest";
import { renderBlock } from "./harness.js";
import { mappings, products } from "../fixtures/storefront.js";

const cases = [
  [
    "untagged product, design mode",
    { product: products.untagged, designMode: true },
  ],
  ["untagged product, live", { product: products.untagged }],
  ["single matching tag (case-insensitive)", { product: products.sale }],
  ["many tags, default limit 3", { product: products.many }],
  [
    "many tags, limit 5, top-right overlay, column",
    {
      product: products.many,
      settings: {
        max_badges: 5,
        position: "top-right",
        layout: "column",
        alignment: "right",
        font_size: 14,
        overlay_offset: 12,
      },
    },
  ],
  [
    "many tags, first only, row, compact",
    {
      product: products.many,
      settings: { show_first_only: true, layout: "row" },
    },
  ],
  [
    "many tags, top-left overlay, compact, center",
    {
      product: products.many,
      settings: {
        position: "top-left",
        layout: "compact",
        alignment: "center",
      },
    },
  ],
  ["tags with whitespace", { product: products.spaced }],
];

describe("product-badges block", () => {
  for (const [name, input] of cases) {
    it(`renders: ${name}`, async () => {
      const html = await renderBlock("product-badges", { mappings, ...input });
      expect(html).toMatchSnapshot();
    });
  }

  it("shows the empty-mappings hint only in the theme editor", async () => {
    const editor = await renderBlock("product-badges", {
      mappings: [],
      product: products.sale,
      designMode: true,
    });
    const live = await renderBlock("product-badges", {
      mappings: [],
      product: products.sale,
    });
    expect(editor).toContain("No badge mappings saved yet");
    expect(live).not.toContain("bbt-badge");
  });

  it("asks for product context when there is none", async () => {
    const editor = await renderBlock("product-badges", {
      mappings,
      product: null,
      designMode: true,
    });
    expect(editor).toContain("needs a product context");
  });

  it("escapes badge labels", async () => {
    const html = await renderBlock("product-badges", {
      mappings,
      product: products.many,
      settings: { max_badges: 5 },
    });
    expect(html).toContain("Premium &lt;b&gt;");
    expect(html).not.toContain("Premium <b>");
  });

  it("renders matching badges in mapping order and respects the limit", async () => {
    const html = await renderBlock("product-badges", {
      mappings,
      product: products.many,
    });
    const labels = [...html.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]);
    expect(labels).toEqual(["On Sale", "New Arrival", "Premium &lt;b&gt;"]);
  });
});
