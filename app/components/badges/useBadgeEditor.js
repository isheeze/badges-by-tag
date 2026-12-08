// State and handlers for the badges editor page.
import { useEffect, useMemo, useRef, useState } from "react";
import { useActionData, useNavigation, useSubmit } from "react-router";
import {
  MAX_IMAGE_URL_LENGTH,
  normalizeBadgeMappings,
} from "../../lib/badge-mappings.js";
import { buildMappingFromForm, normalizeTag } from "../../lib/badge-utils.js";
import {
  exportFileName,
  parseMappingsImport,
  serializeMappings,
} from "../../lib/mappings-io.js";
import { PRESETS, emptyForm } from "./presets.js";

export function useBadgeEditor({ initialMappings, billing, shop }) {
  const actionData = useActionData();
  const navigation = useNavigation();
  const submit = useSubmit();
  const [mappings, setMappings] = useState(initialMappings ?? []);
  const [form, setForm] = useState(emptyForm);
  const [editingIndex, setEditingIndex] = useState(null);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [presetCategory, setPresetCategory] = useState("All");
  const [activeCard, setActiveCard] = useState("mappings");
  const [savingIntent, setSavingIntent] = useState("");
  const studioRef = useRef(null);
  const importRef = useRef(null);
  const [importMessage, setImportMessage] = useState("");

  useEffect(() => {
    setMappings(initialMappings ?? []);
    setDirty(false);
  }, [initialMappings]);

  useEffect(() => {
    if (actionData?.ok) {
      setMappings(actionData.mappings ?? []);
      setDirty(false);
      setSavingIntent("");
    }
  }, [actionData]);

  const existingTags = useMemo(
    () => new Set(mappings.map((mapping) => mapping.tag)),
    [mappings],
  );
  const filteredPresets = useMemo(
    () =>
      PRESETS.filter(
        (preset) =>
          presetCategory === "All" || preset.category === presetCategory,
      ),
    [presetCategory],
  );
  const isSaving =
    navigation.state !== "idle" &&
    navigation.formAction?.endsWith("/app/badges");
  const justSaved = actionData?.ok && !dirty && !isSaving;
  const savingMessage =
    { delete: "Deleting badge...", import: "Importing badges..." }[
      savingIntent
    ] ?? (savingIntent ? "Saving badge..." : "Saving mappings...");
  const overFreeLimit =
    billing?.enabled && !billing.hasPro && mappings.length > billing.freeLimit;

  function updateMappings(nextMappings, options = {}) {
    setMappings(nextMappings);
    setDirty(!options.saved);
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingIndex(null);
    setError("");
    setActiveCard("mappings");
  }

  function scrollToStudio() {
    window.setTimeout(() => {
      studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function showPresetPicker() {
    setEditingIndex(null);
    setError("");
    setActiveCard("presets");
  }

  function startCreate(mapping = emptyForm) {
    setForm({ ...emptyForm, ...mapping });
    setEditingIndex(-1);
    setError("");
    setActiveCard("studio");
    scrollToStudio();
  }

  function startEdit(index) {
    setForm({ ...emptyForm, ...mappings[index] });
    setEditingIndex(index);
    setError("");
    setActiveCard("studio");
    scrollToStudio();
  }

  function saveDraft() {
    const tag = normalizeTag(form.tag);
    const label = form.label.trim();

    if (!tag || !label) {
      setError("Tag and label are required.");
      return;
    }

    if (String(form.imageUrl || "").length > MAX_IMAGE_URL_LENGTH) {
      setError(
        `Image background URL must be ${MAX_IMAGE_URL_LENGTH} characters or less.`,
      );
      return;
    }

    const duplicate = mappings.some(
      (mapping, index) => mapping.tag === tag && index !== editingIndex,
    );
    if (duplicate) {
      setError("Each badge needs a unique product tag.");
      return;
    }

    const nextMapping = buildMappingFromForm(form);

    const nextMappings =
      editingIndex === -1
        ? [...mappings, nextMapping]
        : mappings.map((mapping, index) =>
            index === editingIndex ? nextMapping : mapping,
          );

    if (
      billing?.enabled &&
      !billing.hasPro &&
      nextMappings.length > billing.freeLimit
    ) {
      setError(
        `The free plan supports up to ${billing.freeLimit} badges. Upgrade to Pro to save more.`,
      );
      return;
    }

    setSavingIntent(editingIndex === -1 ? "add" : "update");
    updateMappings(nextMappings, { saved: true });
    saveToShopify(nextMappings);
    resetForm();
  }

  function choosePreset(preset) {
    if (preset.tag && existingTags.has(preset.tag)) return;
    startCreate(preset);
  }

  function saveToShopify(nextMappings = mappings) {
    const formData = new FormData();
    formData.append(
      "mappings",
      JSON.stringify(normalizeBadgeMappings(nextMappings)),
    );
    submit(formData, { method: "post", action: "/app/badges" });
  }

  function deleteMapping(indexToDelete) {
    const nextMappings = mappings.filter(
      (_, itemIndex) => itemIndex !== indexToDelete,
    );
    setSavingIntent("delete");
    updateMappings(nextMappings, { saved: true });
    saveToShopify(nextMappings);
  }

  function exportMappings() {
    const blob = new Blob([serializeMappings(mappings)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(shop);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function importMappings(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setImportMessage("");
    if (!file) return;
    const result = parseMappingsImport(await file.text());
    if (!result.ok) {
      setImportMessage(result.error);
      return;
    }
    // eslint-disable-next-line no-alert
    if (
      !window.confirm(
        `Replace your ${mappings.length} saved badges with the ${result.mappings.length} badges in this file?`,
      )
    )
      return;
    setSavingIntent("import");
    updateMappings(result.mappings, { saved: true });
    saveToShopify(result.mappings);
    if (result.skipped) {
      setImportMessage(
        `Imported ${result.mappings.length} badges. Skipped ${result.skipped} invalid or duplicate entries.`,
      );
    }
  }

  return {
    actionData,
    mappings,
    form,
    setForm,
    editingIndex,
    error,
    presetCategory,
    setPresetCategory,
    activeCard,
    setActiveCard,
    studioRef,
    importRef,
    importMessage,
    existingTags,
    filteredPresets,
    isSaving,
    justSaved,
    savingMessage,
    overFreeLimit,
    resetForm,
    showPresetPicker,
    startEdit,
    saveDraft,
    choosePreset,
    deleteMapping,
    exportMappings,
    importMappings,
  };
}
