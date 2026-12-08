import { describe, expect, it } from "vitest";
import { BADGE_STYLE_DEFAULTS } from "./badge-mappings.js";
import { buildMappingFromForm, formatOption, isPngImageUrl, normalizeTag } from "./badge-utils.js";

describe("badge-utils", () => {
  it("normalizeTag lowercases, trims and hyphenates spaces", () => {
    expect(normalizeTag("  Back In  Stock ")).toBe("back-in-stock");
    expect(normalizeTag(undefined)).toBe("");
  });

  it("isPngImageUrl spots PNG URLs and data URLs", () => {
    expect(isPngImageUrl("https://cdn/x.PNG?v=1")).toBe(true);
    expect(isPngImageUrl("data:image/png;base64,AA")).toBe(true);
    expect(isPngImageUrl("https://cdn/x.jpg")).toBe(false);
    expect(isPngImageUrl(null)).toBe(false);
  });

  it("formatOption title-cases hyphenated words", () => {
    expect(formatOption("top-left")).toBe("Top Left");
    expect(formatOption("text")).toBe("Text");
  });

  it("buildMappingFromForm keeps every style field and normalizes tag and label", () => {
    const form = { ...BADGE_STYLE_DEFAULTS, tag: " New In ", label: " New ", bgColor: "#000000", textColor: "", rotation: 5 };
    const mapping = buildMappingFromForm(form);
    expect(mapping.tag).toBe("new-in");
    expect(mapping.label).toBe("New");
    expect(mapping.textColor).toBe("#ffffff");
    expect(mapping.rotation).toBe(5);
    for (const key of Object.keys(BADGE_STYLE_DEFAULTS)) expect(mapping).toHaveProperty(key);
  });
});
