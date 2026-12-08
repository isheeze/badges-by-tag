// Export and import of badge mappings as a JSON backup file.
import { normalizeBadgeMappings } from "./badge-mappings.js";

export const EXPORT_FORMAT = "badges-by-tag/mappings";
export const EXPORT_VERSION = 1;
export const MAX_IMPORT_BYTES = 256 * 1024;

export function serializeMappings(mappings, now = new Date()) {
  return JSON.stringify(
    {
      format: EXPORT_FORMAT,
      version: EXPORT_VERSION,
      exportedAt: now.toISOString(),
      mappings: normalizeBadgeMappings(mappings),
    },
    null,
    2,
  );
}

export function exportFileName(shopDomain, now = new Date()) {
  const shop = String(shopDomain || "store")
    .replace(/\.myshopify\.com$/, "")
    .replace(/[^a-z0-9-]/gi, "-");
  return `badges-by-tag-${shop}-${now.toISOString().slice(0, 10)}.json`;
}

// Accepts our export format or a bare array of mappings.
// Returns { ok: true, mappings } or { ok: false, error }.
export function parseMappingsImport(text) {
  if (typeof text !== "string" || text.length === 0) {
    return { ok: false, error: "The file is empty." };
  }
  if (text.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: "The file is too large to be a badge backup." };
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "The file is not valid JSON." };
  }

  let raw;
  if (Array.isArray(parsed)) {
    raw = parsed;
  } else if (
    parsed &&
    parsed.format === EXPORT_FORMAT &&
    Array.isArray(parsed.mappings)
  ) {
    if (Number(parsed.version) > EXPORT_VERSION) {
      return {
        ok: false,
        error: "This backup was made by a newer version of the app.",
      };
    }
    raw = parsed.mappings;
  } else {
    return { ok: false, error: "The file is not a Badges by Tag backup." };
  }

  const mappings = normalizeBadgeMappings(raw);
  if (raw.length > 0 && mappings.length === 0) {
    return { ok: false, error: "No valid badges were found in the file." };
  }

  return { ok: true, mappings, skipped: raw.length - mappings.length };
}
