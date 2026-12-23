/**
 * The Crimbo 2026 sinner Souls as resistance familiars. pearlo hardcodes neither their
 * formula nor which elements each one covers: a Soul is offered to the maximizer only
 * when KoLmafia itself reports resistance for the zone's element, so they stay out of
 * the `switch` list until mafia's data has them and join it on their own afterwards.
 */
import { describe, expect, it } from "vitest";

import { PearlSpec } from "../src/zones";

import { Game, loadGame, standardScenario } from "./support/harness";

const SOULS = [
  "Flame-Broiled Soul",
  "Flash-Frozen Soul",
  "Bile-Drowned Soul",
  "Oblivion-Haunted Soul",
  "Lard-Bound Soul",
];

function specFor(g: Game, key: string): PearlSpec {
  const found = g.zones.PEARLS.find((p) => p.key === key);
  if (!found) throw new Error(`no ${key} spec`);
  return found;
}

describe("sinner Souls in resFamiliarSwitches", () => {
  it("leaves owned Souls out while mafia reports no resistance for them", async () => {
    const g = await loadGame((t) => {
      standardScenario(t, { res: 10, fishyTurns: 40 });
      for (const name of SOULS) t.familiar(name, { owned: true });
      t.familiar("Exotic Parrot", { owned: true });
    });
    expect(g.familiarModule.resFamiliarSwitches(specFor(g, "cold"))).toBe("switch Exotic Parrot");
  });

  it("offers only the owned Souls that mafia says resist the zone's element", async () => {
    const g = await loadGame((t) => {
      standardScenario(t, { res: 10, fishyTurns: 40 });
      for (const name of SOULS) t.familiar(name, { owned: true });
      t.state.familiarModImpl = (fam, mod, weight) =>
        mod === "Cold Resistance" &&
        ["Flame-Broiled Soul", "Oblivion-Haunted Soul"].includes(String(fam))
          ? Math.ceil(weight / 10)
          : mod === "Hot Resistance" && String(fam) === "Bile-Drowned Soul"
            ? Math.ceil(weight / 10)
            : 0;
    });
    expect(g.familiarModule.resFamiliarSwitches(specFor(g, "cold"))).toBe(
      "switch Flame-Broiled Soul, switch Oblivion-Haunted Soul",
    );
    expect(g.familiarModule.resFamiliarSwitches(specFor(g, "hot"))).toBe(
      "switch Bile-Drowned Soul",
    );
  });

  it("never offers a Soul that is not owned", async () => {
    const g = await loadGame((t) => {
      standardScenario(t, { res: 10, fishyTurns: 40 });
      t.familiar("Flame-Broiled Soul", { owned: true });
      t.state.familiarModImpl = (_fam, mod, weight) =>
        mod === "Cold Resistance" ? Math.ceil(weight / 10) : 0;
    });
    expect(g.familiarModule.resFamiliarSwitches(specFor(g, "cold"))).toBe(
      "switch Flame-Broiled Soul",
    );
  });
});

describe("sinner Souls and the familiar-weight potions", () => {
  it("spends a weight potion on a Soul when the pounds buy a resistance step", async () => {
    const g = await loadGame((t) => {
      standardScenario(t, { res: 15, fishyTurns: 100 });
      t.playerRes("cold", 15);
      t.state.currentFamiliar = t.mocks.Familiar.get("Flame-Broiled Soul");
      t.state.familiarModImpl = (_fam, _mod, weight) => (weight >= 30 ? 3 : 0);
      t.item("temporary teardrop tattoo", {
        sale: 500,
        count: 1,
        effect: "Crocodile Tear",
        duration: 15,
      });
      t.effect("Crocodile Tear", { "Familiar Weight": 10 });
    });
    const spec = specFor(g, "cold");
    g.mood.topUpFamiliarWeight(
      spec,
      (from, gain, cost) => g.economics.resStepWorthIt(spec, from, gain, cost),
      g.economics.turnsForFights,
    );
    expect(g.state.log.uses.map((u) => String(u.item))).toContain("temporary teardrop tattoo");
  });
});
