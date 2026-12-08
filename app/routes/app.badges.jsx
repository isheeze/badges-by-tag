/* eslint-disable react/prop-types */
import { boundary } from "@shopify/shopify-app-react-router/server";
import { data, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { normalizeBadgeMappings } from "../lib/badge-mappings.js";
import { BadgeForm } from "../components/badges/BadgeForm.jsx";
import { BadgeNotices } from "../components/badges/BadgeNotices.jsx";
import { MappingList } from "../components/badges/MappingList.jsx";
import { PresetPicker } from "../components/badges/PresetPicker.jsx";
import { useBadgeEditor } from "../components/badges/useBadgeEditor.js";
import { styles } from "../components/badges/styles.js";

export const loader = async ({ request }) => {
  const { getBadgeMappings } =
    await import("../lib/badge-metafields.server.js");
  const { getActivePlan, FREE_BADGE_LIMIT, BILLING_ENABLED } =
    await import("../lib/billing.server.js");
  const { getPublishedTheme, buildThemeEditorLinks } =
    await import("../lib/theme.server.js");
  const url = new URL(request.url);
  const { admin, billing, session } = await authenticate.admin(request);
  const [mappings, publishedTheme, plan] = await Promise.all([
    getBadgeMappings(admin),
    getPublishedTheme(admin).catch(() => null),
    getActivePlan(billing, admin),
  ]);
  // eslint-disable-next-line no-undef
  const apiKey = process.env.SHOPIFY_API_KEY || "";

  return {
    shop: session.shop,
    mappings,
    publishedThemeName: publishedTheme?.name ?? null,
    themeLinks: buildThemeEditorLinks(session.shop, apiKey),
    billing: {
      enabled: BILLING_ENABLED,
      hasPro: plan.hasPro,
      freeLimit: FREE_BADGE_LIMIT,
      error: url.searchParams.get("billing_error"),
    },
  };
};

export const action = async ({ request }) => {
  const { setBadgeMappings } =
    await import("../lib/badge-metafields.server.js");
  const { getActivePlan, isPlanLimitExceeded, FREE_BADGE_LIMIT } =
    await import("../lib/billing.server.js");
  const { admin, billing } = await authenticate.admin(request);
  const formData = await request.formData();

  let submittedMappings;
  try {
    submittedMappings = JSON.parse(formData.get("mappings") || "[]");
  } catch {
    return data(
      { ok: false, error: "The badge mappings payload is invalid." },
      { status: 400 },
    );
  }

  const cleanedMappings = normalizeBadgeMappings(submittedMappings);
  const plan = await getActivePlan(billing, admin);

  if (
    isPlanLimitExceeded({
      hasPro: plan.hasPro,
      mappingCount: cleanedMappings.length,
    })
  ) {
    return data(
      {
        ok: false,
        billingRequired: true,
        error: `The free plan supports up to ${FREE_BADGE_LIMIT} badges. Upgrade to Pro to save more.`,
        mappings: cleanedMappings,
      },
      { status: 402 },
    );
  }

  const result = await setBadgeMappings(admin, cleanedMappings);

  if (!result.ok) {
    return data(
      {
        ok: false,
        error: "Shopify could not save the badge mappings.",
        errors: result.errors,
        mappings: result.mappings,
      },
      { status: 422 },
    );
  }

  return { ok: true, mappings: result.mappings };
};

export default function BadgesPage() {
  const { mappings: initialMappings, billing, shop } = useLoaderData();
  const {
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
  } = useBadgeEditor({ initialMappings, billing, shop });

  return (
    <s-page heading="Badges by Tag">
      <s-button
        slot="secondary-actions"
        onClick={showPresetPicker}
        disabled={isSaving}
      >
        Add badge
      </s-button>

      <s-section>
        <div style={styles.pageStack}>
          <BadgeNotices
            isSaving={isSaving}
            savingMessage={savingMessage}
            justSaved={justSaved}
            billing={billing}
            overFreeLimit={overFreeLimit}
            mappingCount={mappings.length}
            importMessage={importMessage}
            actionData={actionData}
          />

          {activeCard === "studio" ? (
            <div ref={studioRef} style={styles.heroPanel}>
              <BadgeForm
                form={form}
                error={error}
                onChange={setForm}
                onCancel={resetForm}
                onSave={saveDraft}
                isSaving={isSaving}
                submitLabel={editingIndex === -1 ? "Add badge" : "Update badge"}
              />
            </div>
          ) : null}

          {activeCard === "presets" ? (
            <PresetPicker
              presetCategory={presetCategory}
              onCategoryChange={setPresetCategory}
              filteredPresets={filteredPresets}
              existingTags={existingTags}
              onChoose={choosePreset}
              onBack={() => setActiveCard("mappings")}
            />
          ) : null}

          {activeCard === "mappings" ? (
            <MappingList
              mappings={mappings}
              isSaving={isSaving}
              onEdit={startEdit}
              onDelete={deleteMapping}
              onAddFirst={showPresetPicker}
              toolbar={
                <div style={styles.actions}>
                  <s-button
                    onClick={exportMappings}
                    disabled={mappings.length === 0}
                  >
                    Export
                  </s-button>
                  <s-button
                    onClick={() => importRef.current?.click()}
                    disabled={isSaving}
                  >
                    Import
                  </s-button>
                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={importMappings}
                    hidden
                  />
                </div>
              }
            />
          ) : null}
        </div>
      </s-section>
    </s-page>
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
