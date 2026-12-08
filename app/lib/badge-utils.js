// Small pure helpers shared by the badge editor and its tests.
import { BADGE_STYLE_DEFAULTS, contrastColor } from "./badge-mappings.js";

export function normalizeTag(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

export function isPngImageUrl(value) {
  const imageUrl = String(value || "")
    .trim()
    .toLowerCase();
  return imageUrl.startsWith("data:image/png") || imageUrl.includes(".png");
}

export function formatOption(value) {
  return String(value ?? "")
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const STYLE_KEYS = Object.keys(BADGE_STYLE_DEFAULTS);

// Turns the editor's form state into a mapping ready to save.
export function buildMappingFromForm(form) {
  const mapping = {
    tag: normalizeTag(form.tag),
    label: String(form.label ?? "").trim(),
    bgColor: form.bgColor,
    textColor: form.textColor || contrastColor(form.bgColor),
  };
  for (const key of STYLE_KEYS) mapping[key] = form[key];
  return mapping;
}
