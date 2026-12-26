/**
 * The gate prices each zone from a speculative outfit at startup. When that speculation
 * says gear alone caps, the approved potion plan is empty — and the executor used to
 * spend nothing but that plan, so a dress that landed short fought every fight below
 * the cap with the potions sitting in inventory (session logs 2026-12-15..25).
 *
 * liveResPlan re-asks the same cost model from the resistance actually dressed, and
 * explainResShortfall reports how the prediction and the dress came to differ.
 */
import { describe, expect, it } from "vitest";

import type { ResPotionPlan } from "../src/economics";
import type { PearlSpec } from "../src/zones";

import { Game, Tools, loadGame, standardScenario } from "./support/harness";

function coldSpec(g: Game): PearlSpec {
  const found = g.zones.PEARLS.find((p) => p.key === "cold");
  if (!found) throw new Error("no cold spec");
  return found;
}

/** Startup speculates 18 from gear; the dress really measures 15. Fishy covers all. */
function overshootScenario(t: Tools): void {
  standardScenario(t, { res: 18, fishyTurns: 100 });
  t.playerRes("cold", 15);
}

/** Wiring mirrors pearls.ts: the gate's plan, then the live re-plan. */
function topUp(g: Game, plan: ResPotionPlan): void {
  const spec = coldSpec(g);
  g.mood.topUpRes(
    spec,
    plan,
    (from, gain, cost) => g.economics.resStepWorthIt(spec, from, gain, cost),
    g.economics.turnsForFights,
    (from) => g.economics.liveResPlan(spec, from),
  );
}

describe("live re-plan when the dress lands short of the gate's speculation", () => {
  it("the gate approves an empty plan when speculation says gear caps", async () => {
    const g = await loadGame((t) => {
      overshootScenario(t);
      t.item("cold powder", { sale: 100, count: 1, effect: "Insulated", duration: 20 });
    });
    const v = g.economics.zoneVerdict(coldSpec(g));
    expect(v.res).toBe(18);
    expect(v.potionPlan.use).toEqual([]);
  });

  it("spends an owned potion that crosses the step the dress missed", async () => {
    const g = await loadGame((t) => {
      overshootScenario(t);
      t.item("cold powder", {
        sale: 100,
        count: 1,
        effect: "Insulated",
        duration: 20,
        res: { cold: 3 },
      });
    });
    const potion = g.mocks.Item.get("cold powder");
    topUp(g, g.economics.zoneVerdict(coldSpec(g)).potionPlan);
    expect(g.state.log.buys).toHaveLength(0);
    expect(g.state.log.uses).toEqual([{ item: potion, count: 1 }]);
  });

  it("keeps a potion worth more than the turns the step saves", async () => {
    // 15 → 18 saves 2 fights = 2,000 meat of turns; the copy sells for 3,000.
    const g = await loadGame((t) => {
      overshootScenario(t);
      t.item("cold powder", {
        sale: 3000,
        count: 1,
        effect: "Insulated",
        duration: 20,
        res: { cold: 3 },
      });
    });
    topUp(g, g.economics.zoneVerdict(coldSpec(g)).potionPlan);
    expect(g.state.log.uses).toHaveLength(0);
  });

  it("never buys with potionprice unset, and buys under the ceiling when it is set", async () => {
    const scenario = (t: Tools) => {
      overshootScenario(t);
      t.item("cold powder", {
        mall: 200,
        sale: 100,
        effect: "Insulated",
        duration: 20,
        res: { cold: 3 },
      });
    };
    const frugal = await loadGame(scenario);
    topUp(frugal, frugal.economics.zoneVerdict(coldSpec(frugal)).potionPlan);
    expect(frugal.state.log.buys).toHaveLength(0);
    expect(frugal.state.log.uses).toHaveLength(0);

    const spender = await loadGame(scenario);
    spender.args.resources.potionprice = 1000;
    topUp(spender, spender.economics.zoneVerdict(coldSpec(spender)).potionPlan);
    expect(spender.state.log.buys.map((b) => b.limit)).toEqual([200]);
    expect(spender.state.log.uses).toHaveLength(1);
  });

  it("does not plan a potion whose effect is already running", async () => {
    const g = await loadGame((t) => {
      overshootScenario(t);
      t.item("cold powder", {
        sale: 100,
        count: 1,
        effect: "Insulated",
        duration: 20,
        res: { cold: 3 },
      });
      t.active("Insulated", 3);
    });
    // The running effect is already inside the measured 15: drinking more adds nothing.
    expect(g.economics.liveResPlan(coldSpec(g), 15).use).toEqual([]);
  });

  it("plans nothing at the cap", async () => {
    const g = await loadGame((t) => {
      overshootScenario(t);
      t.item("cold powder", {
        sale: 100,
        count: 1,
        effect: "Insulated",
        duration: 20,
        res: { cold: 3 },
      });
    });
    expect(g.economics.liveResPlan(coldSpec(g), 18).use).toEqual([]);
  });
});

describe("explainResShortfall", () => {
  it("reports the startup prediction against the dress, once per zone", async () => {
    const g = await loadGame((t) => {
      overshootScenario(t);
      t.active("Astral Shell", 4);
      t.effect("Astral Shell", { "Cold Resistance": 1 });
    });
    const spec = coldSpec(g);
    g.economics.zoneVerdict(spec); // startup speculation, recorded
    g.state.effects.delete(g.mocks.Effect.get("Astral Shell")); // lapsed before the dress
    g.state.log.prints.length = 0;

    g.economics.explainResShortfall(spec, 15);
    const out = g.state.log.prints.join("\n");
    // Uncapped on purpose: gear 18 plus the running +1, which is the overshoot itself.
    expect(out).toContain("[pearlo/resdiag] cold: startup speculated 19, dressed 15");
    expect(out).toContain("same expression now speculates 18");
    expect(out).toContain("Astral Shell +1 (4)");
    expect(out).toContain("3 cold res 21 max");
    // The startup expression is re-speculated against the present state.
    const respeculated = g.state.log.maximizes[g.state.log.maximizes.length - 1];
    expect(respeculated.speculate).toBe(true);

    const lines = g.state.log.prints.length;
    g.economics.explainResShortfall(spec, 15);
    expect(g.state.log.prints).toHaveLength(lines);
  });

  it("stays silent when the dress meets the prediction", async () => {
    const g = await loadGame(overshootScenario);
    const spec = coldSpec(g);
    g.economics.zoneVerdict(spec);
    g.state.log.prints.length = 0;
    g.economics.explainResShortfall(spec, 18);
    expect(g.state.log.prints).toHaveLength(0);
  });
});
