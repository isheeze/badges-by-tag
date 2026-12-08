/* eslint-disable react/prop-types */
import { BadgePreview } from "./BadgePreview.jsx";
import { PRESET_CATEGORIES, emptyForm } from "./presets.js";
import { styles } from "./styles.js";

export function PresetPicker({
  presetCategory,
  onCategoryChange,
  filteredPresets,
  existingTags,
  onChoose,
  onBack,
}) {
  return (
    <div style={styles.presetPanel}>
      <div style={styles.panelHeader}>
        <div>
          <h2 style={styles.heading}>Quick presets</h2>
          <p style={styles.subdued}>
            Choose a starting point, then customize it in Badge Studio.
          </p>
        </div>
        <s-button onClick={() => onBack()}>Back to mappings</s-button>
      </div>
      <div style={styles.categoryTabs}>
        {PRESET_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => onCategoryChange(category)}
            style={
              presetCategory === category
                ? styles.categoryTabActive
                : styles.categoryTab
            }
          >
            {category}
          </button>
        ))}
      </div>
      <div style={styles.presetList}>
        <div style={styles.presetCard}>
          <BadgePreview {...emptyForm} label="Custom" tag="" />
          <div style={styles.presetMeta}>
            <strong>Custom badge</strong>
            <code style={styles.tag}>no tag selected</code>
          </div>
          <s-button variant="primary" onClick={() => onChoose(emptyForm)}>
            Customize
          </s-button>
        </div>
        {filteredPresets.map((preset) => {
          const added = existingTags.has(preset.tag);
          return (
            <div key={preset.tag} style={styles.presetCard}>
              <BadgePreview {...preset} />
              <div style={styles.presetMeta}>
                <strong>{preset.label}</strong>
                <code style={styles.tag}>tag: {preset.tag}</code>
              </div>
              <s-button disabled={added} onClick={() => onChoose(preset)}>
                {added ? "Added" : "Customize"}
              </s-button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
