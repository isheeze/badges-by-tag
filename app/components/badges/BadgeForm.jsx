/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import {
  BADGE_STYLE_OPTIONS,
  MAX_IMAGE_URL_LENGTH,
  contrastColor,
} from "../../lib/badge-mappings.js";
import { formatOption, normalizeTag } from "../../lib/badge-utils.js";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
} from "../../lib/image-limits.js";
import { BadgePreview } from "./BadgePreview.jsx";
import { FieldGroup, RangeField, SelectField } from "./fields.jsx";
import { DESIGN_PRESETS } from "./presets.js";
import { styles } from "./styles.js";

export function BadgeForm({
  form,
  error,
  onChange,
  onCancel,
  onSave,
  submitLabel,
  isSaving,
}) {
  const previewTextColor = form.textColor || contrastColor(form.bgColor);
  const imageUrlLength = String(form.imageUrl || "").length;
  const imageUrlTooLong = imageUrlLength > MAX_IMAGE_URL_LENGTH;
  const studioSteps = [
    {
      id: "mapping",
      label: "Mapping",
      summary: "Connect a product tag to the badge customers will see.",
    },
    {
      id: "template",
      label: "Template",
      summary: "Pick the badge format before fine tuning the details.",
    },
    {
      id: "style",
      label: "Style",
      summary: "Set the color, shape, border, shadow, and opacity.",
    },
    {
      id: "type",
      label: "Typography",
      summary: "Control text color, font, weight, case, alignment, and shadow.",
    },
    {
      id: "canvas",
      label: "Canvas",
      summary: "Adjust dimensions, placement, rotation, and image background.",
    },
  ];
  const [activeStep, setActiveStep] = useState(studioSteps[0].id);
  const activeStepIndex = Math.max(
    0,
    studioSteps.findIndex((step) => step.id === activeStep),
  );
  const activeStepMeta = studioSteps[activeStepIndex];
  const nextStep =
    studioSteps[Math.min(activeStepIndex + 1, studioSteps.length - 1)]?.id;
  const previousStep = studioSteps[Math.max(activeStepIndex - 1, 0)]?.id;

  function applyDesignPreset(preset) {
    onChange({
      ...form,
      templateType: preset.templateType,
      bgColor: preset.bgColor,
      textColor: preset.textColor,
      shape: preset.shape,
      size: preset.size,
      textCase: preset.textCase,
      border: preset.border,
      shadow: preset.shadow,
      badgeWidth: preset.badgeWidth ?? form.badgeWidth,
      badgeHeight: preset.badgeHeight ?? form.badgeHeight,
      rotation: preset.rotation ?? form.rotation,
    });
  }

  function renderStepPanel() {
    if (activeStep === "mapping") {
      return (
        <FieldGroup title="Mapping">
          <div style={styles.primaryFormGrid}>
            <label style={styles.field}>
              <span style={styles.label}>Product tag</span>
              <input
                value={form.tag}
                onChange={(event) =>
                  onChange({ ...form, tag: event.target.value })
                }
                placeholder="new"
                style={styles.input}
              />
            </label>
            <label style={styles.field}>
              <span style={styles.label}>Badge label</span>
              <input
                value={form.label}
                onChange={(event) =>
                  onChange({ ...form, label: event.target.value })
                }
                placeholder="New Arrival"
                style={styles.input}
              />
            </label>
          </div>
        </FieldGroup>
      );
    }

    if (activeStep === "template") {
      return (
        <div style={styles.templateShelf}>
          <div style={styles.templateGrid}>
            {DESIGN_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyDesignPreset(preset)}
                style={
                  form.templateType === preset.templateType
                    ? styles.templateCardActive
                    : styles.templateCard
                }
              >
                <BadgePreview
                  label={preset.name}
                  {...preset}
                  size="small"
                  badgeWidth={preset.templateType === "burst" ? 42 : 82}
                  badgeHeight={preset.templateType === "burst" ? 42 : 24}
                  rotation={0}
                />
                <span style={styles.templateName}>{preset.name}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (activeStep === "style") {
      return (
        <FieldGroup title="Badge style">
          <div style={styles.formGridWide}>
            <label style={styles.field}>
              <span style={styles.label}>Background color</span>
              <input
                type="color"
                value={form.bgColor}
                onChange={(event) =>
                  onChange({ ...form, bgColor: event.target.value })
                }
                style={{ ...styles.input, padding: 4 }}
              />
            </label>
            <SelectField
              label="Shape"
              value={form.shape}
              options={BADGE_STYLE_OPTIONS.shapes}
              onChange={(value) => onChange({ ...form, shape: value })}
            />
            <SelectField
              label="Size"
              value={form.size}
              options={BADGE_STYLE_OPTIONS.sizes}
              onChange={(value) => onChange({ ...form, size: value })}
            />
            <SelectField
              label="Border"
              value={form.border}
              options={BADGE_STYLE_OPTIONS.borders}
              onChange={(value) => onChange({ ...form, border: value })}
            />
            <SelectField
              label="Shadow"
              value={form.shadow}
              options={BADGE_STYLE_OPTIONS.shadows}
              onChange={(value) => onChange({ ...form, shadow: value })}
            />
            <RangeField
              label="Opacity"
              value={form.opacity}
              min={20}
              max={100}
              unit="%"
              onChange={(value) => onChange({ ...form, opacity: value })}
            />
          </div>
        </FieldGroup>
      );
    }

    if (activeStep === "type") {
      return (
        <FieldGroup title="Typography">
          <div style={styles.formGridWide}>
            <label style={styles.field}>
              <span style={styles.label}>Text color</span>
              <input
                type="color"
                value={form.textColor || contrastColor(form.bgColor)}
                onChange={(event) =>
                  onChange({ ...form, textColor: event.target.value })
                }
                style={{ ...styles.input, padding: 4 }}
              />
            </label>
            <SelectField
              label="Font"
              value={form.fontFamily}
              options={BADGE_STYLE_OPTIONS.fontFamilies}
              onChange={(value) => onChange({ ...form, fontFamily: value })}
            />
            <SelectField
              label="Weight"
              value={form.fontWeight}
              options={BADGE_STYLE_OPTIONS.fontWeights}
              onChange={(value) => onChange({ ...form, fontWeight: value })}
            />
            <SelectField
              label="Text case"
              value={form.textCase}
              options={BADGE_STYLE_OPTIONS.textCases}
              onChange={(value) => onChange({ ...form, textCase: value })}
            />
            <SelectField
              label="Text align"
              value={form.textAlign}
              options={BADGE_STYLE_OPTIONS.textAligns}
              onChange={(value) => onChange({ ...form, textAlign: value })}
            />
            <SelectField
              label="Text shadow"
              value={form.textShadow}
              options={BADGE_STYLE_OPTIONS.textShadows}
              onChange={(value) => onChange({ ...form, textShadow: value })}
            />
          </div>
        </FieldGroup>
      );
    }

    return (
      <FieldGroup title="Canvas and image">
        <div style={styles.formGridWide}>
          <RangeField
            label="Width"
            value={form.badgeWidth}
            min={64}
            max={260}
            unit="px"
            onChange={(value) => onChange({ ...form, badgeWidth: value })}
          />
          <RangeField
            label="Height"
            value={form.badgeHeight}
            min={24}
            max={140}
            unit="px"
            onChange={(value) => onChange({ ...form, badgeHeight: value })}
          />
          <RangeField
            label="Text X"
            value={form.textX}
            min={0}
            max={100}
            unit="%"
            onChange={(value) => onChange({ ...form, textX: value })}
          />
          <RangeField
            label="Text Y"
            value={form.textY}
            min={0}
            max={100}
            unit="%"
            onChange={(value) => onChange({ ...form, textY: value })}
          />
          <RangeField
            label="Rotation"
            value={form.rotation}
            min={-25}
            max={25}
            unit="deg"
            onChange={(value) => onChange({ ...form, rotation: value })}
          />
          <SelectField
            label="Image fit"
            value={form.imageFit}
            options={BADGE_STYLE_OPTIONS.imageFits}
            onChange={(value) => onChange({ ...form, imageFit: value })}
          />
          <ImageUpload
            onUploaded={(url) => onChange({ ...form, imageUrl: url })}
          />
          <label style={styles.fieldWide}>
            <span style={styles.label}>Image background URL</span>
            <input
              value={form.imageUrl}
              onChange={(event) =>
                onChange({ ...form, imageUrl: event.target.value })
              }
              placeholder="https://cdn.shopify.com/..."
              style={
                imageUrlTooLong
                  ? { ...styles.input, borderColor: "#d72c0d" }
                  : styles.input
              }
            />
            <span
              style={imageUrlTooLong ? styles.fieldWarning : styles.fieldHint}
            >
              {imageUrlLength}/{MAX_IMAGE_URL_LENGTH} characters
            </span>
            {imageUrlTooLong ? (
              <span style={styles.fieldWarning}>
                Image URL is too long. Use a hosted Shopify CDN image URL under
                2000 characters.
              </span>
            ) : null}
          </label>
        </div>
      </FieldGroup>
    );
  }

  return (
    <div style={styles.formPanel}>
      <div style={styles.studioIntro}>
        <h2 style={styles.studioIntroHeading}>Badge studio</h2>
        <p style={styles.studioIntroText}>
          Live storefront preview stays in view while each editor tab changes
          the badge.
        </p>
      </div>
      <div style={styles.stepTabs}>
        {studioSteps.map((step, index) => {
          const isActive = activeStep === step.id;
          const isComplete = index < activeStepIndex;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStep(step.id)}
              style={styles.stepTab}
            >
              <span style={styles.stepTrackRow}>
                <span
                  style={
                    index === 0
                      ? styles.stepConnectorHidden
                      : isComplete
                        ? styles.stepConnectorComplete
                        : isActive
                          ? styles.stepConnectorActive
                          : styles.stepConnector
                  }
                />
                <span
                  style={
                    isActive
                      ? styles.stepTabNumberActive
                      : isComplete
                        ? styles.stepTabNumberComplete
                        : styles.stepTabNumber
                  }
                >
                  {index + 1}
                </span>
                <span
                  style={
                    index === studioSteps.length - 1
                      ? styles.stepConnectorHidden
                      : isComplete
                        ? styles.stepConnectorComplete
                        : isActive
                          ? styles.stepConnectorActive
                          : styles.stepConnector
                  }
                />
              </span>
              <span
                style={
                  isActive
                    ? styles.stepTabLabelActive
                    : isComplete
                      ? styles.stepTabLabelComplete
                      : styles.stepTabLabel
                }
              >
                {step.label}
              </span>
            </button>
          );
        })}
      </div>
      <div style={styles.studioShell}>
        <aside style={styles.stickyPreview}>
          <div style={styles.previewHeader}>
            <span style={styles.eyebrow}>Preview</span>
          </div>
          <div style={styles.productPreview}>
            <div style={styles.productChrome}>
              <span style={styles.productChromeDot} />
              <span style={styles.productChromeDot} />
              <span style={styles.productChromeDot} />
            </div>
            <div style={styles.productImagePreview}>
              <div style={styles.previewGridGlow} />
              <BadgePreview {...form} textColor={previewTextColor} />
            </div>
            <div style={styles.previewLines}>
              <span style={styles.previewLineWide} />
              <span style={styles.previewLineShort} />
              <span style={styles.previewLineTiny} />
            </div>
            <div style={styles.previewFooter}>
              <span>
                {form.tag ? `tag: ${normalizeTag(form.tag)}` : "tag preview"}
              </span>
              <strong>{formatOption(form.templateType || "text")}</strong>
            </div>
          </div>
        </aside>

        <div style={styles.editorRail}>
          <div style={styles.stepHeader}>
            <div>
              <span style={styles.stepCount}>
                Step {activeStepIndex + 1} of {studioSteps.length}
              </span>
              <h3 style={styles.stepTitle}>{activeStepMeta.label}</h3>
              <p style={styles.microCopy}>{activeStepMeta.summary}</p>
            </div>
          </div>

          <div style={styles.controlSurface}>{renderStepPanel()}</div>
          {error ? <p style={styles.error}>{error}</p> : null}
          <div style={styles.formFooter}>
            <div style={styles.stepActionsLeft}>
              <s-button onClick={onCancel}>Cancel</s-button>
              <s-button
                onClick={() => setActiveStep(previousStep)}
                disabled={activeStepIndex === 0}
              >
                Back
              </s-button>
            </div>
            <div style={styles.actions}>
              {activeStepIndex < studioSteps.length - 1 ? (
                <s-button
                  variant="primary"
                  onClick={() => setActiveStep(nextStep)}
                >
                  Next
                </s-button>
              ) : null}
              <s-button
                variant={
                  activeStepIndex === studioSteps.length - 1
                    ? "primary"
                    : undefined
                }
                onClick={onSave}
                disabled={isSaving}
                {...(isSaving ? { loading: true } : {})}
              >
                {isSaving ? "Saving" : submitLabel}
              </s-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Uploads an image to the store's Shopify Files and hands back its CDN URL.
function ImageUpload({ onUploaded }) {
  const fetcher = useFetcher();
  const inputRef = useRef(null);
  const [clientError, setClientError] = useState("");
  const uploading = fetcher.state !== "idle";
  const onUploadedRef = useRef(onUploaded);
  onUploadedRef.current = onUploaded;

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok && fetcher.data.url) {
      onUploadedRef.current(fetcher.data.url);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [fetcher.state, fetcher.data]);

  function handleChange(event) {
    const file = event.target.files?.[0];
    setClientError("");
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setClientError("Use a PNG, JPG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setClientError(
        `The image must be ${MAX_IMAGE_BYTES / 1024} KB or smaller.`,
      );
      return;
    }
    const formData = new FormData();
    formData.append("image", file);
    fetcher.submit(formData, {
      method: "post",
      action: "/app/upload-image",
      encType: "multipart/form-data",
    });
  }

  const serverError =
    fetcher.state === "idle" && fetcher.data && !fetcher.data.ok
      ? fetcher.data.error
      : "";
  const error = clientError || serverError;

  return (
    <label style={styles.fieldWide}>
      <span style={styles.label}>Upload image</span>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleChange}
        disabled={uploading}
        style={styles.input}
      />
      <span style={error ? styles.fieldWarning : styles.fieldHint}>
        {uploading
          ? "Uploading to Shopify Files..."
          : error ||
            `PNG, JPG, WebP or GIF, up to ${MAX_IMAGE_BYTES / 1024} KB. Saved in Content > Files.`}
      </span>
    </label>
  );
}
