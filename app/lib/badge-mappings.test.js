import { describe, expect, it } from "vitest";
import { BADGE_STYLE_DEFAULTS, MAX_IMAGE_URL_LENGTH, contrastColor, normalizeBadgeMappings, normalizeHex } from "./badge-mappings.js";

describe("normalizeHex", () => {
  it("accepts 6-digit hex and lowercases it", () => {
    expect(normalizeHex("#ABCDEF", "#000000")).toBe("#abcdef");
    expect(normalizeHex("  #00ff00 ", "#000000")).toBe("#00ff00");
  });
  it("falls back on anything else", () => {
    for (const bad of ["#fff", "red", "", null, undefined, "#12345g", "123456"]) {
      expect(normalizeHex(bad, "#111111")).toBe("#111111");
    }
  });
});

describe("contrastColor", () => {
  it("picks dark text on light backgrounds and white on dark", () => {
    expect(contrastColor("#ffffff")).toBe("#111827");
    expect(contrastColor("#facc15")).toBe("#111827");
    expect(contrastColor("#000000")).toBe("#ffffff");
    expect(contrastColor("#16a34a")).toBe("#ffffff");
  });
  it("treats invalid input as the default green", () => {
    expect(contrastColor("nope")).toBe("#ffffff");
  });
});

describe("normalizeBadgeMappings", () => {
  it("returns [] for non-arrays", () => {
    expect(normalizeBadgeMappings(null)).toEqual([]);
    expect(normalizeBadgeMappings({ tag: "x" })).toEqual([]);
  });

  it("fills defaults for a minimal mapping", () => {
    const [m] = normalizeBadgeMappings([{ tag: " Sale ", label: " On Sale " }]);
    expect(m).toEqual({
      ...BADGE_STYLE_DEFAULTS,
      tag: "sale",
      label: "On Sale",
      bgColor: "#16a34a",
      textColor: "#ffffff",
      imageUrl: "",
    });
  });

  it("drops entries without tag or label, and duplicate tags", () => {
    const out = normalizeBadgeMappings([
      { tag: "", label: "x" },
      { tag: "a", label: "" },
      { tag: "A", label: "First" },
      { tag: "a", label: "Second" },
      null,
    ]);
    expect(out.map((m) => m.label)).toEqual(["First"]);
  });

  it("rejects unknown options and clamps numbers", () => {
    const [m] = normalizeBadgeMappings([
      { tag: "t", label: "L", templateType: "evil", shape: "circle", badgeWidth: 9999, badgeHeight: -5, rotation: 90, opacity: 1, textX: "abc" },
    ]);
    expect(m.templateType).toBe("text");
    expect(m.shape).toBe("pill");
    expect(m.badgeWidth).toBe(260);
    expect(m.badgeHeight).toBe(24);
    expect(m.rotation).toBe(25);
    expect(m.opacity).toBe(20);
    expect(m.textX).toBe(50);
  });

  it("derives a readable text colour when none is given", () => {
    const [m] = normalizeBadgeMappings([{ tag: "t", label: "L", bgColor: "#fef08a" }]);
    expect(m.textColor).toBe("#111827");
  });

  it("only keeps safe image URLs", () => {
    const urls = (u) => normalizeBadgeMappings([{ tag: "t", label: "L", imageUrl: u }])[0].imageUrl;
    expect(urls("https://cdn.shopify.com/a.png")).toBe("https://cdn.shopify.com/a.png");
    expect(urls("http://example.com/a.png")).toBe("http://example.com/a.png");
    expect(urls("//cdn.shopify.com/a.png")).toBe("https://cdn.shopify.com/a.png");
    expect(urls("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
    expect(urls("javascript:alert(1)")).toBe("");
    expect(urls("ftp://x/y.png")).toBe("");
    expect(urls("https://x/" + "a".repeat(MAX_IMAGE_URL_LENGTH))).toBe("");
    expect(urls("//" + "a".repeat(MAX_IMAGE_URL_LENGTH - 3))).toBe("");
    expect(urls("")).toBe("");
  });
});
