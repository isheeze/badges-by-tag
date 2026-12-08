/* eslint-disable react/prop-types */
import { formatOption } from "../../lib/badge-utils.js";
import { styles } from "./styles.js";

export function SelectField({ label, value, options, onChange }) {
  return (
    <label style={styles.field}>
      <span style={styles.label}>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={styles.input}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {formatOption(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function RangeField({ label, value, min, max, unit, onChange }) {
  return (
    <label style={styles.field}>
      <span style={styles.label}>
        {label}: {value}
        {unit}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={styles.range}
      />
    </label>
  );
}

export function FieldGroup({ title, children }) {
  return (
    <div style={styles.fieldGroup}>
      <h3 style={styles.smallHeading}>{title}</h3>
      {children}
    </div>
  );
}
