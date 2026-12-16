/** Issue #24: `pearlo settings` was declared but never read, so it ran a full farming day. */
import { describe, expect, it } from "vitest";

import { loadGame, standardScenario } from "./support/harness";

describe("pearlo settings", () => {
  it("prints parsed values and exits without doing anything else", async () => {
    const g = await loadGame((t) => standardScenario(t, { voa: 4321 }));
    g.args.debug.settings = true;
    g.args.major.force = true;
    g.args.overrides.coldoutfit = "cold pearls";
    g.args.pearls = "bogus"; // would abort in selectedPearls()
    const { main } = await import("../src/main");
    main("settings");

    const { prints, ...sideEffects } = g.state.log;
    expect(prints).toEqual(
      expect.arrayContaining([
        "  pearls = bogus",
        "Major Options:",
        "  voa = 4321",
        "  force = true",
        "  strand = false",
        "  overcapped = false",
        "  drunkweapon = June cleaver",
        "  coldoutfit = cold pearls",
        "  hotoutfit = (not set)",
      ]),
    );
    expect(prints).not.toContain("Minor Options:");
    for (const [name, entries] of Object.entries(sideEffects)) expect(entries, name).toEqual([]);
  });
});
