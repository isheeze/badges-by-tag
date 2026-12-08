/* eslint-disable react/prop-types */
import { BadgePreview } from "./BadgePreview.jsx";
import { styles } from "./styles.js";

export function MappingList({
  mappings,
  isSaving,
  onEdit,
  onDelete,
  onAddFirst,
  toolbar,
}) {
  return (
    <div style={styles.panel}>
      <div style={styles.panelHeader}>
        <div>
          <h2 style={styles.heading}>Saved mappings</h2>
          <p style={styles.subdued}>
            Changes from Badge Studio are saved to Shopify automatically.
          </p>
        </div>
        {toolbar}
      </div>
      {mappings.length === 0 ? (
        <div style={styles.emptyState}>
          <h3 style={styles.emptyTitle}>No badge mappings yet</h3>
          <p style={styles.subdued}>
            Add a badge manually or use a preset, then it will save
            automatically.
          </p>
          <s-button variant="primary" onClick={onAddFirst}>
            Add first badge
          </s-button>
        </div>
      ) : (
        <div style={styles.list}>
          {mappings.map((mapping, index) => (
            <div key={mapping.tag} style={styles.row}>
              <div style={styles.rowContent}>
                <BadgePreview {...mapping} />
                <code style={styles.tag}>tag: {mapping.tag}</code>
              </div>
              <div style={styles.actions}>
                <s-button onClick={() => onEdit(index)} disabled={isSaving}>
                  Edit
                </s-button>
                <s-button
                  tone="critical"
                  onClick={() => onDelete(index)}
                  disabled={isSaving}
                >
                  Delete
                </s-button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
