import { describe, expect, it } from "vitest";
import { EXPORT_FORMAT, MAX_IMPORT_BYTES, exportFileName, parseMappingsImport, serializeMappings } from "./mappings-io.js";

const sample = [
  { tag: "sale", label: "On Sale", bgColor: "#dc2626" },
  { tag: "new", label: "New" },
];

describe("mappings export and import", () => {
  it("round-trips an export exactly", () => {
    const text = serializeMappings(sample, new Date("2026-12-08T00:00:00Z"));
    const parsed = JSON.parse(text);
    expect(parsed.format).toBe(EXPORT_FORMAT);
    expect(parsed.exportedAt).toBe("2026-12-08T00:00:00.000Z");
    const result = parseMappingsImport(text);
    expect(result.ok).toBe(true);
    expect(result.mappings).toEqual(parsed.mappings);
    expect(result.skipped).toBe(0);
  });

  it("accepts a bare array and reports skipped entries", () => {
    const result = parseMappingsImport(JSON.stringify([...sample, { tag: "sale", label: "dup" }, { nope: 1 }]));
    expect(result.ok).toBe(true);
    expect(result.mappings).toHaveLength(2);
    expect(result.skipped).toBe(2);
  });

  it("accepts an empty backup", () => {
    expect(parseMappingsImport("[]")).toEqual({ ok: true, mappings: [], skipped: 0 });
  });

  it.each([
    ["", "The file is empty."],
    ["{not json", "The file is not valid JSON."],
    ['{"hello":1}', "The file is not a Badges by Tag backup."],
    [JSON.stringify({ format: EXPORT_FORMAT, version: 99, mappings: [] }), "This backup was made by a newer version of the app."],
    [JSON.stringify([{ foo: "bar" }]), "No valid badges were found in the file."],
    ["x".repeat(MAX_IMPORT_BYTES + 1), "The file is too large to be a badge backup."],
  ])("rejects bad input %#", (text, error) => {
    expect(parseMappingsImport(text)).toEqual({ ok: false, error });
  });

  it("rejects non-string input", () => {
    expect(parseMappingsImport(undefined).ok).toBe(false);
  });

  it("builds a safe file name", () => {
    const now = new Date("2026-12-08T10:00:00Z");
    expect(exportFileName("my-shop.myshopify.com", now)).toBe("badges-by-tag-my-shop-2026-12-08.json");
    expect(exportFileName("", now)).toBe("badges-by-tag-store-2026-12-08.json");
  });
});
