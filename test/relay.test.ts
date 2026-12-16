/**
 * The relay settings page: it must offer exactly the settings a saved preference can
 * drive, under the preference name Args.fill reads back.
 */
import type { RelayDropdown, RelaySetting } from "mafia-shared-relay";
import { describe, expect, it, vi } from "vitest";

import { loadGame } from "./support/harness";

vi.mock("mafia-shared-relay", () => ({ generateHTML: vi.fn(), handleApiRequest: vi.fn() }));

async function loadPages() {
  await loadGame((t) => t.prop("valueOfAdventure", 4321));
  const { relayPages } = await import("../src/relay");
  const pages = relayPages();
  const settings = pages.flatMap((p) => p.components) as RelaySetting[];
  const find = (name: string) => settings.find((s) => s.name === name);
  return { pages, settings, find };
}

describe("relay settings page", () => {
  it("shows one page per arg group that has settings, dropping empty groups", async () => {
    const { pages } = await loadPages();
    expect(pages.map((p) => p.page)).toEqual([
      "Information",
      "Major Options",
      "Zone Overrides",
      "Resource Usage",
      "Debug Options",
    ]);
  });

  it("saves every setting to its own pearlo_ preference", async () => {
    const { settings } = await loadPages();
    for (const s of settings) expect(s.preference).toBe(`pearlo_${s.name}`);
    expect(new Set(settings.map((s) => s.preference)).size).toBe(settings.length);
  });

  it("leaves out per-invocation args", async () => {
    const { pages, find } = await loadPages();
    for (const name of [
      "sim",
      "drunk",
      "profit",
      "version",
      "prep",
      "settings",
      "overcapped",
      "help",
    ]) {
      expect(find(name), name).toBeUndefined();
    }
    const debug = pages.find((p) => p.page === "Debug Options");
    expect((debug?.components as RelaySetting[]).map((s) => s.name)).toEqual(["halt"]);
  });

  it("maps arg kinds to controls and shows the real defaults", async () => {
    const { find } = await loadPages();
    expect(find("force")).toMatchObject({ type: "boolean", default: "false" });
    expect(find("voa")).toMatchObject({ type: "string", default: "4321" });
    expect(find("drunkweapon")).toMatchObject({ type: "string", default: "June cleaver" });
    expect(find("coldfamiliar")).toMatchObject({ type: "string", default: "" });
    expect(find("mombuff")).toMatchObject({ type: "string", default: "" });
    const airmode = find("airmode") as RelayDropdown;
    expect(airmode).toMatchObject({ type: "dropdown", default: "effects" });
    expect(airmode.dropdown?.map((o) => (typeof o === "string" ? o : o.value))).toEqual([
      "effects",
      "gear",
      "auto",
    ]);
  });
});

describe("resitems=none", () => {
  it("disables a zone's potion list without an unknown-item warning", async () => {
    const g = await loadGame();
    g.args.overrides.coldresitems = " None ";
    expect(g.mood.resItems("cold")).toEqual([]);
    expect(g.state.log.prints).toEqual([]);
    expect(g.mood.resItems("hot").length).toBeGreaterThan(0);
  });
});
