// Renders the theme app extension's Liquid with liquidjs so storefront output
// can be unit-tested and snapshotted without a Shopify store.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Liquid } from "liquidjs";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../extensions/theme-app-extension",
);

export function createEngine() {
  const engine = new Liquid({
    root: [path.join(root, "snippets")],
    extname: ".liquid",
    jsTruthy: false,
    strictFilters: true,
  });

  // Shopify-only filters, stubbed with stable output.
  engine.registerFilter(
    "asset_url",
    (name) => `https://cdn.example/assets/${name}`,
  );
  engine.registerFilter(
    "stylesheet_tag",
    (url) => `<link rel="stylesheet" href="${url}">`,
  );

  // {% schema %} is metadata for Shopify; skip it entirely.
  engine.registerTag("schema", {
    parse(token, remainTokens) {
      let next;
      do {
        next = remainTokens.shift();
      } while (next && !(next.name === "endschema"));
    },
    render() {
      return "";
    },
  });

  return engine;
}

export function readBlock(name) {
  return readFileSync(path.join(root, "blocks", `${name}.liquid`), "utf8");
}

export async function renderBlock(
  name,
  { mappings, product, settings = {}, designMode = false },
) {
  const engine = createEngine();
  // shop and request are Shopify globals, visible inside rendered snippets too.
  const globals = {
    shop: { metafields: { badges_by_tag: { mappings: { value: mappings } } } },
    request: { design_mode: designMode },
  };
  const html = await engine.parseAndRender(
    readBlock(name),
    { product, block: { settings, shopify_attributes: 'data-block="test"' } },
    { globals },
  );
  return normalizeWhitespace(html);
}

export function normalizeWhitespace(html) {
  return html.replace(/\s+/g, " ").replace(/> </g, "><").trim();
}
