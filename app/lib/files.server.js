// Uploads badge images to the store's Shopify Files (Content > Files), so the
// storefront loads them from Shopify's CDN and the badge metafield only stores a URL.
// Needs the write_files access scope.

import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "./image-limits.js";

export { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES };

export function validateImageFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    return "Choose an image file to upload.";
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Use a PNG, JPG, WebP or GIF image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `The image is ${Math.round(file.size / 1024)} KB. The limit is ${MAX_IMAGE_BYTES / 1024} KB.`;
  }
  if (file.size === 0) {
    return "The image file is empty.";
  }
  return null;
}

export function safeFileName(name) {
  const cleaned = String(name || "badge")
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return (cleaned || "badge").slice(0, 80);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function uploadBadgeImage(
  admin,
  file,
  { fetchImpl = fetch, pollAttempts = 10, pollDelayMs = 700 } = {},
) {
  const validationError = validateImageFile(file);
  if (validationError) return { ok: false, error: validationError };

  const filename = `bbt-${safeFileName(file.name)}`;

  // 1. Ask Shopify where to upload.
  const stagedResponse = await admin.graphql(
    `#graphql
    mutation StageBadgeImage($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets { url resourceUrl parameters { name value } }
        userErrors { field message }
      }
    }`,
    {
      variables: {
        input: [
          {
            filename,
            mimeType: file.type,
            httpMethod: "POST",
            resource: "IMAGE",
            fileSize: String(file.size),
          },
        ],
      },
    },
  );
  const staged = (await stagedResponse.json())?.data?.stagedUploadsCreate;
  const target = staged?.stagedTargets?.[0];
  if (!target || staged?.userErrors?.length) {
    return {
      ok: false,
      error:
        staged?.userErrors?.[0]?.message ||
        "Shopify could not prepare the upload.",
    };
  }

  // 2. Upload the bytes straight to Shopify's storage.
  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append(
    "file",
    new Blob([await file.arrayBuffer()], { type: file.type }),
    filename,
  );
  const uploadResponse = await fetchImpl(target.url, {
    method: "POST",
    body: form,
  });
  if (!uploadResponse.ok) {
    return {
      ok: false,
      error: `The image upload failed (HTTP ${uploadResponse.status}).`,
    };
  }

  // 3. Register it as a file in the store.
  const createResponse = await admin.graphql(
    `#graphql
    mutation CreateBadgeImage($files: [FileCreateInput!]!) {
      fileCreate(files: $files) {
        files { id fileStatus ... on MediaImage { image { url } } }
        userErrors { field message }
      }
    }`,
    {
      variables: {
        files: [
          {
            originalSource: target.resourceUrl,
            contentType: "IMAGE",
            alt: "Product badge image",
          },
        ],
      },
    },
  );
  const created = (await createResponse.json())?.data?.fileCreate;
  const createdFile = created?.files?.[0];
  if (!createdFile || created?.userErrors?.length) {
    return {
      ok: false,
      error:
        created?.userErrors?.[0]?.message ||
        "Shopify could not save the image.",
    };
  }
  if (createdFile.image?.url)
    return { ok: true, url: createdFile.image.url, id: createdFile.id };

  // 4. Shopify processes images in the background; wait for the CDN URL.
  for (let attempt = 0; attempt < pollAttempts; attempt += 1) {
    await sleep(pollDelayMs);
    const statusResponse = await admin.graphql(
      `#graphql
      query BadgeImageStatus($id: ID!) {
        node(id: $id) { ... on MediaImage { fileStatus image { url } } }
      }`,
      { variables: { id: createdFile.id } },
    );
    const node = (await statusResponse.json())?.data?.node;
    if (node?.fileStatus === "FAILED")
      return { ok: false, error: "Shopify could not process the image." };
    if (node?.image?.url)
      return { ok: true, url: node.image.url, id: createdFile.id };
  }

  return {
    ok: false,
    error: "The image is still processing. Try again in a minute.",
  };
}
