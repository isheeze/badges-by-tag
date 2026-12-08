import { describe, expect, it, vi } from "vitest";
import { BADGE_METAFIELD_KEY, BADGE_METAFIELD_NAMESPACE, getBadgeMappings, setBadgeMappings } from "./badge-metafields.server.js";

// A fake Admin API client that answers each call with the next queued body.
function fakeAdmin(...bodies) {
  const graphql = vi.fn(async () => ({ json: async () => bodies.shift() }));
  return { graphql };
}

describe("getBadgeMappings", () => {
  it("reads and normalizes the shop metafield", async () => {
    const value = JSON.stringify([{ tag: "Sale", label: "On Sale" }]);
    const admin = fakeAdmin({ data: { shop: { metafield: { value } } } });
    const mappings = await getBadgeMappings(admin);
    expect(mappings).toHaveLength(1);
    expect(mappings[0].tag).toBe("sale");
    expect(admin.graphql.mock.calls[0][1].variables).toEqual({ namespace: BADGE_METAFIELD_NAMESPACE, key: BADGE_METAFIELD_KEY });
  });

  it("returns [] when the metafield is missing or corrupt", async () => {
    expect(await getBadgeMappings(fakeAdmin({ data: { shop: { metafield: null } } }))).toEqual([]);
    expect(await getBadgeMappings(fakeAdmin({ data: { shop: { metafield: { value: "{oops" } } } }))).toEqual([]);
  });
});

describe("setBadgeMappings", () => {
  it("saves cleaned mappings as JSON on the shop", async () => {
    const admin = fakeAdmin({ data: { shop: { id: "gid://shopify/Shop/1" } } }, { data: { metafieldsSet: { userErrors: [] } } });
    const result = await setBadgeMappings(admin, [{ tag: " New ", label: "New" }, { tag: "", label: "dropped" }]);
    expect(result.ok).toBe(true);
    expect(result.mappings).toHaveLength(1);
    const input = admin.graphql.mock.calls[1][1].variables.metafields[0];
    expect(input).toMatchObject({ ownerId: "gid://shopify/Shop/1", namespace: "badges_by_tag", key: "mappings", type: "json" });
    expect(JSON.parse(input.value)[0].tag).toBe("new");
  });

  it("reports Shopify user errors", async () => {
    const errors = [{ field: ["value"], message: "Too big", code: "INVALID" }];
    const admin = fakeAdmin({ data: { shop: { id: "gid://shopify/Shop/1" } } }, { data: { metafieldsSet: { userErrors: errors } } });
    expect(await setBadgeMappings(admin, [])).toMatchObject({ ok: false, errors });
  });

  it("fails cleanly when the shop ID cannot be read", async () => {
    const result = await setBadgeMappings(fakeAdmin({ data: { shop: null } }), []);
    expect(result.ok).toBe(false);
    expect(result.errors[0].message).toMatch(/shop ID/);
  });
});
