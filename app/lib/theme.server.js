// Helpers for finding the live theme and linking merchants into the theme editor.

export async function getPublishedTheme(admin) {
  const response = await admin.graphql(
    `#graphql
    query PublishedTheme {
      themes(first: 20) {
        nodes { id name role }
      }
    }`,
  );
  const result = await response.json();
  const themes = result?.data?.themes?.nodes ?? [];
  return themes.find((theme) => theme.role === "MAIN") ?? null;
}

export function buildThemeEditorLinks(shopDomain, apiKey) {
  const blockId = `${apiKey}/product-badges`;
  const base = `https://${shopDomain}/admin/themes/current/editor`;

  return {
    home: `${base}?${new URLSearchParams({ template: "index", addAppBlockId: blockId, target: "newAppsSection" }).toString()}`,
    product: `${base}?${new URLSearchParams({ template: "product", addAppBlockId: blockId, target: "mainSection" }).toString()}`,
  };
}
