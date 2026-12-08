/* eslint-disable react/prop-types */
import { styles } from "./styles.js";

export function BadgeNotices({
  isSaving,
  savingMessage,
  justSaved,
  billing,
  overFreeLimit,
  mappingCount,
  importMessage,
  actionData,
}) {
  return (
    <>
      {isSaving ? <div style={styles.info}>{savingMessage}</div> : null}
      {justSaved ? (
        <div style={styles.success}>Mappings saved to Shopify.</div>
      ) : null}
      {billing?.error ? (
        <div style={styles.alert}>
          <strong>Could not start billing.</strong>
          <p style={styles.noticeText}>{billing.error}</p>
        </div>
      ) : null}
      {billing?.enabled && !billing.hasPro ? (
        <div style={overFreeLimit ? styles.warning : styles.info}>
          <strong>Free plan: {billing.freeLimit} badges included.</strong>
          <p style={styles.noticeText}>
            {overFreeLimit
              ? `You have ${mappingCount} badges. Remove badges or upgrade to Pro before saving.`
              : `${Math.max(billing.freeLimit - mappingCount, 0)} free badge slots remaining.`}
          </p>
          {overFreeLimit ? (
            <s-button href="/app/billing" variant="primary">
              Upgrade to Pro
            </s-button>
          ) : null}
        </div>
      ) : null}
      {importMessage ? <div style={styles.warning}>{importMessage}</div> : null}
      {actionData?.error ? (
        <div style={styles.alert}>
          <strong>{actionData.error}</strong>
          {actionData.billingRequired ? (
            <div style={styles.noticeAction}>
              <s-button href="/app/billing" variant="primary">
                Upgrade to Pro
              </s-button>
            </div>
          ) : null}
          {actionData.errors?.length ? (
            <ul style={styles.errorList}>
              {actionData.errors.map((item, index) => (
                <li key={index}>{item.message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
