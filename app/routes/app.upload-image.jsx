// Resource route: receives a badge image from the editor and stores it in Shopify Files.
import { data } from "react-router";
import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { uploadBadgeImage } = await import("../lib/files.server.js");
  const { logError } = await import("../lib/log.server.js");
  const { admin } = await authenticate.admin(request);

  let file;
  try {
    const formData = await request.formData();
    file = formData.get("image");
  } catch {
    return data(
      { ok: false, error: "The upload could not be read." },
      { status: 400 },
    );
  }

  try {
    const result = await uploadBadgeImage(admin, file);
    return data(result, { status: result.ok ? 200 : 422 });
  } catch (error) {
    logError({ error, request, context: { step: "uploadBadgeImage" } });
    return data(
      { ok: false, error: "The upload failed. Try again." },
      { status: 500 },
    );
  }
};
