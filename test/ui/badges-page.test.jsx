/* global globalThis */
// @vitest-environment jsdom
// Smoke tests for the badges editor page after it was split into components.
// They render the real page with stubbed loader and action, and drive it like a merchant would.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createRoutesStub } from "react-router";

// jsdom and Node each bring their own URLSearchParams, and Node's Request only accepts
// its own (which one wins differs between Node 20 and 22). React Router submits forms as
// URLSearchParams, so send them to Request as the equivalent urlencoded string instead.
// jsdom's Blob also lacks text().
const NodeRequest = globalThis.Request;
globalThis.Request = class TestRequest extends NodeRequest {
  constructor(input, init) {
    if (init?.body && init.body.constructor?.name === "URLSearchParams") {
      const headers = new Headers(init.headers);
      if (!headers.has("Content-Type"))
        headers.set(
          "Content-Type",
          "application/x-www-form-urlencoded;charset=UTF-8",
        );
      init = { ...init, headers, body: init.body.toString() };
    }
    super(input, init);
  }
};
if (!Blob.prototype.text) {
  Blob.prototype.text = function text() {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(this);
    });
  };
}

vi.mock("../../app/shopify.server", () => ({ authenticate: {} }));

const { default: BadgesPage } = await import("../../app/routes/app.badges.jsx");

const savedMapping = {
  tag: "sale",
  label: "On Sale",
  bgColor: "#dc2626",
  textColor: "#ffffff",
};

function renderPage({
  mappings = [savedMapping],
  billing = { enabled: false, hasPro: false, freeLimit: 3 },
} = {}) {
  const submissions = [];
  const Stub = createRoutesStub([
    {
      path: "/app/badges",
      Component: BadgesPage,
      HydrateFallback: () => null,
      loader: () => ({
        shop: "demo.myshopify.com",
        mappings,
        billing,
        publishedThemeName: "Horizon",
        themeLinks: {},
      }),
      action: async ({ request }) => {
        const form = await request.formData();
        const next = JSON.parse(form.get("mappings"));
        submissions.push(next);
        return { ok: true, mappings: next };
      },
    },
  ]);
  render(<Stub initialEntries={["/app/badges"]} />);
  return { submissions };
}

// <s-button> is a Shopify web component; in tests it is a plain element with text.
// The last match is the one inside the open panel (the page header has its own "Add badge").
const button = (name) =>
  screen.getAllByText(name, { selector: "s-button" }).at(-1);

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Badges page", () => {
  it("lists saved badges from the loader", async () => {
    renderPage();
    expect(await screen.findByText("Saved mappings")).toBeTruthy();
    expect(screen.getByText("tag: sale")).toBeTruthy();
  });

  it("shows an empty state with no badges", async () => {
    renderPage({ mappings: [] });
    expect(await screen.findByText("No badge mappings yet")).toBeTruthy();
  });

  it("adds a badge from a preset and saves it", async () => {
    const { submissions } = renderPage({ mappings: [] });
    fireEvent.click(await screen.findByText("Add first badge"));
    expect(await screen.findByText("Quick presets")).toBeTruthy();

    const newArrival = screen
      .getByText("New Arrival", { selector: "strong" })
      .closest("div").parentElement;
    fireEvent.click(within(newArrival).getByText("Customize"));
    expect(await screen.findByText("Badge studio")).toBeTruthy();

    fireEvent.click(button("Add badge"));
    await waitFor(() => expect(submissions).toHaveLength(1));
    expect(submissions[0]).toHaveLength(1);
    expect(submissions[0][0]).toMatchObject({
      tag: "new",
      label: "New Arrival",
      templateType: "text",
    });
  });

  it("blocks a fourth badge on the Free plan before saving", async () => {
    const three = ["a", "b", "c"].map((tag) => ({
      tag,
      label: tag.toUpperCase(),
    }));
    const { submissions } = renderPage({
      mappings: three,
      billing: { enabled: true, hasPro: false, freeLimit: 3 },
    });
    fireEvent.click(
      await screen.findByText("Add badge", { selector: "s-button[slot]" }),
    );
    fireEvent.click(screen.getAllByText("Customize")[0]);
    const studio = await screen.findByText("Badge studio");
    expect(studio).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("new"), {
      target: { value: "extra" },
    });
    fireEvent.change(screen.getByPlaceholderText("New Arrival"), {
      target: { value: "Extra" },
    });
    fireEvent.click(button("Add badge"));
    expect(
      await screen.findByText(/free plan supports up to 3 badges/),
    ).toBeTruthy();
    expect(submissions).toHaveLength(0);
  });

  it("deletes a badge", async () => {
    const { submissions } = renderPage();
    fireEvent.click(await screen.findByText("Delete"));
    await waitFor(() => expect(submissions).toEqual([[]]));
  });

  it("exports badges as a JSON file", async () => {
    renderPage();
    const createObjectURL = vi.fn(() => "blob:test");
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const clicks = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    fireEvent.click(await screen.findByText("Export"));
    expect(clicks).toHaveBeenCalledOnce();
    const blob = createObjectURL.mock.calls[0][0];
    const parsed = JSON.parse(await blob.text());
    expect(parsed.mappings[0]).toMatchObject({ tag: "sale", label: "On Sale" });
  });

  it("imports a backup after confirmation", async () => {
    const { submissions } = renderPage();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await screen.findByText("Import");
    const input = document.querySelector('input[type="file"][accept*="json"]');
    const backup = JSON.stringify([
      { tag: "new", label: "New" },
      { tag: "hot", label: "Hot" },
    ]);
    fireEvent.change(input, {
      target: {
        files: [
          new File([backup], "backup.json", { type: "application/json" }),
        ],
      },
    });
    await waitFor(() => expect(submissions).toHaveLength(1));
    expect(submissions[0].map((m) => m.tag)).toEqual(["new", "hot"]);
  });

  it("shows an error for an invalid backup and saves nothing", async () => {
    const { submissions } = renderPage();
    await screen.findByText("Import");
    const input = document.querySelector('input[type="file"][accept*="json"]');
    fireEvent.change(input, {
      target: {
        files: [new File(["nope"], "x.json", { type: "application/json" })],
      },
    });
    expect(await screen.findByText("The file is not valid JSON.")).toBeTruthy();
    expect(submissions).toHaveLength(0);
  });
});
