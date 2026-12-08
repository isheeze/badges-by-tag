import { describe, expect, it, vi } from "vitest";
import { MAX_IMAGE_BYTES, safeFileName, uploadBadgeImage, validateImageFile } from "./files.server.js";

const png = (size = 1000, name = "My Badge!.png", type = "image/png") => new File([new Uint8Array(size)], name, { type });

const staged = { data: { stagedUploadsCreate: { stagedTargets: [{ url: "https://upload.example", resourceUrl: "https://upload.example/res", parameters: [{ name: "key", value: "abc" }] }], userErrors: [] } } };

function fakeAdmin(...bodies) {
  return { graphql: vi.fn(async () => ({ json: async () => bodies.shift() })) };
}

const okFetch = vi.fn(async () => ({ ok: true, status: 204 }));
const opts = { fetchImpl: okFetch, pollAttempts: 3, pollDelayMs: 0 };

describe("validateImageFile", () => {
  it("accepts small PNG, JPG, WebP and GIF files", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/gif"]) {
      expect(validateImageFile(png(10, "a", type))).toBeNull();
    }
  });
  it("rejects missing, wrong-type, empty and oversized files", () => {
    expect(validateImageFile(null)).toMatch(/Choose/);
    expect(validateImageFile(png(10, "a.svg", "image/svg+xml"))).toMatch(/PNG/);
    expect(validateImageFile(png(0))).toMatch(/empty/);
    expect(validateImageFile(png(MAX_IMAGE_BYTES + 1))).toMatch(/limit is 500 KB/);
  });
});

it("safeFileName strips unsafe characters", () => {
  expect(safeFileName("My Badge!.png")).toBe("My-Badge-.png");
  expect(safeFileName("///")).toBe("badge");
  expect(safeFileName("")).toBe("badge");
  expect(safeFileName("a".repeat(200))).toHaveLength(80);
});

describe("uploadBadgeImage", () => {
  it("does not call Shopify for an invalid file", async () => {
    const admin = fakeAdmin();
    expect(await uploadBadgeImage(admin, png(0), opts)).toEqual({ ok: false, error: "The image file is empty." });
    expect(admin.graphql).not.toHaveBeenCalled();
  });

  it("stages, uploads and returns the CDN URL straight away when ready", async () => {
    const admin = fakeAdmin(staged, { data: { fileCreate: { files: [{ id: "gid://f/1", image: { url: "https://cdn.shopify.com/b.png" } }], userErrors: [] } } });
    const result = await uploadBadgeImage(admin, png(), opts);
    expect(result).toEqual({ ok: true, url: "https://cdn.shopify.com/b.png", id: "gid://f/1" });
    const stageInput = admin.graphql.mock.calls[0][1].variables.input[0];
    expect(stageInput).toMatchObject({ filename: "bbt-My-Badge-.png", mimeType: "image/png", resource: "IMAGE", httpMethod: "POST", fileSize: "1000" });
    const [url, init] = okFetch.mock.calls.at(-1);
    expect(url).toBe("https://upload.example");
    expect(init.body.get("key")).toBe("abc");
    expect(admin.graphql.mock.calls[1][1].variables.files[0].originalSource).toBe("https://upload.example/res");
  });

  it("polls until Shopify has processed the image", async () => {
    const admin = fakeAdmin(
      staged,
      { data: { fileCreate: { files: [{ id: "gid://f/2", fileStatus: "UPLOADED" }], userErrors: [] } } },
      { data: { node: { fileStatus: "PROCESSING", image: null } } },
      { data: { node: { fileStatus: "READY", image: { url: "https://cdn.shopify.com/c.png" } } } },
    );
    expect(await uploadBadgeImage(admin, png(), opts)).toEqual({ ok: true, url: "https://cdn.shopify.com/c.png", id: "gid://f/2" });
  });

  it("reports processing failure and timeouts", async () => {
    const created = { data: { fileCreate: { files: [{ id: "gid://f/3" }], userErrors: [] } } };
    const failed = fakeAdmin(staged, created, { data: { node: { fileStatus: "FAILED" } } });
    expect((await uploadBadgeImage(failed, png(), opts)).error).toMatch(/could not process/);
    const pending = { data: { node: { fileStatus: "PROCESSING" } } };
    const slow = fakeAdmin(staged, created, pending, pending, pending);
    expect((await uploadBadgeImage(slow, png(), opts)).error).toMatch(/still processing/);
  });

  it("reports staging, upload and create errors", async () => {
    const stagingError = fakeAdmin({ data: { stagedUploadsCreate: { stagedTargets: [], userErrors: [{ message: "No access" }] } } });
    expect((await uploadBadgeImage(stagingError, png(), opts)).error).toBe("No access");
    expect((await uploadBadgeImage(fakeAdmin({}), png(), opts)).error).toMatch(/prepare/);

    const badFetch = vi.fn(async () => ({ ok: false, status: 403 }));
    expect((await uploadBadgeImage(fakeAdmin(staged), png(), { ...opts, fetchImpl: badFetch })).error).toMatch(/HTTP 403/);

    const createError = fakeAdmin(staged, { data: { fileCreate: { files: [], userErrors: [{ message: "Bad file" }] } } });
    expect((await uploadBadgeImage(createError, png(), opts)).error).toBe("Bad file");
    expect((await uploadBadgeImage(fakeAdmin(staged, {}), png(), opts)).error).toMatch(/could not save/);
  });
});
