import { Familiar, Item, getWorkshed, numericModifier } from "kolmafia";
import { $effects, $element, $familiar, $item, $items, get, have } from "libram";

import { args } from "./args";
import { asdonFualable } from "./lib";
import { PearlSpec, resModifierName } from "./zones";

export type FamiliarPlan = {
  familiar?: Familiar;
  famequip?: Item;
  extraModifier?: string;
};

// Familiar breathing that leaves the famequip slot free.
const FAMILIAR_AIR_EFFECTS = $effects`Driving Waterproofly, Wet Willied`;

export function familiarBreathesFree(): boolean {
  return FAMILIAR_AIR_EFFECTS.some((ef) => have(ef));
}

// das boot (-10 lbs) preferred over little bitty bathysphere (-20 lbs).
const BREATHING_FAMEQUIP = $items`das boot, little bitty bathysphere`;

// Innate water-breathers useful as utility picks:
// Space Jellyfish: 100% start-of-combat delevel + Trench/eel utilities.
// Barrrnacle / Emo Squid: start-of-combat delevelers.
// (Magic Dragonfish's spell% was evaluated and ruled out — not impactful enough; user 2026-08-07.)
const UTILITY_BREATHERS = [$familiar`Space Jellyfish`, $familiar`Barrrnacle`, $familiar`Emo Squid`];

// Cooler Yeti (famid 324): +1 Cold Resistance per 11 lbs, item drops, start-of-combat
// delevel (wiki Data:Cooler Yeti, fetched 2026-08-07). Newer than our typings — resolve
// by name at runtime; Familiar.get returns the none-familiar on mafia versions that
// don't know it, which have() then rejects.
function coolerYeti(): Familiar {
  return Familiar.get("Cooler Yeti");
}

// Crimbo 2026 sinner Souls (famids 334-338, added in KoLmafia r29537, which main.ts
// requires). Each gives two elemental resistances that scale with weight. Resolved by
// name because they are newer than eslint-plugin-libram's data.
const SINNER_SOUL_NAMES = [
  "Flame-Broiled Soul",
  "Flash-Frozen Soul",
  "Bile-Drowned Soul",
  "Oblivion-Haunted Soul",
  "Lard-Bound Soul",
];

export function sinnerSouls(): Familiar[] {
  return SINNER_SOUL_NAMES.map((name) => Familiar.get(name));
}

// Weight at which every Soul that resists an element at all shows it.
const SOUL_PROBE_WEIGHT = 100;

/**
 * The Souls KoLmafia says resist this zone's element. Neither the formula nor the
 * element pairs are hardcoded here: mafia's own modifier data decides, so a Soul it has
 * no numbers for is not offered (each `switch` costs the maximizer a pass) and joins
 * the list by itself once mafia's data catches up.
 */
function soulsResisting(spec: PearlSpec): Familiar[] {
  const resName = resModifierName(spec.key);
  return sinnerSouls().filter(
    (soul) => numericModifier(soul, resName, SOUL_PROBE_WEIGHT, $item.none) > 0,
  );
}

// Effect-based air supplies for the player.
const PLAYER_AIR_EFFECTS = $effects`Driving Waterproofly, Oxygenated Blood, Pneumatic, Pumped Stomach, Really Deep Breath, Mer-kinny Flavor, Hyperoxygenated Blood`;

/** Player air guaranteed by an active effect — no equipment slot involved. */
export function playerAirByEffect(): boolean {
  return PLAYER_AIR_EFFECTS.some((ef) => have(ef));
}

/**
 * Will the player's air be effect-based once the Breathe Underwater task has run?
 * Startup economics executes before that task, so the current playerAirByEffect()
 * models gear air on days the cascade grants effect air minutes later. Mirrors the
 * cascade's availability checks (pearls.ts) minus its retrieveItem attempts — a
 * slight understatement, i.e. conservative. airmode=auto counts as effect-capable:
 * when its gate picks gear instead, it proved the res tiers equal, so modeling
 * effect air introduces no tier error. Accepted optimism at the margin: when the
 * last effect expires with no sources left, tail zones fall back to gear air.
 */
export function predictedPlayerAirByEffect(): boolean {
  if (playerAirByEffect()) return true;
  if (args.resources.airmode === "gear") return false;
  return (
    (have($item`ballast turtle`) && !get("_ballastTurtleUsed")) ||
    (have($item`hyperinflated seal lung`) && !get("_hyperinflatedSealLungUsed", false)) ||
    (!get("_pneumaticityPotionUsed", false) && have($item`pressurized potion of pneumaticity`)) ||
    (!get("_tempuraAirUsed", false) && have($item`tempura air`)) ||
    (getWorkshed() === $item`Asdon Martin keyfob (on ring)` && asdonFualable(37))
  );
}

/**
 * Familiars worth offering the maximizer via `switch` when resistance still needs help:
 * elemental-res familiars plus the holding hands (whose extra off-hand/weapon slot the
 * maximizer fills with res gear). With `sea` in the string the maximizer also enforces
 * Underwater Familiar — it boot-equips or rejects non-breathers on its own.
 */
export function resFamiliarSwitches(spec: PearlSpec): string {
  const candidates: Familiar[] = [
    ...(spec.element === $element`cold` ? [coolerYeti()] : []),
    ...soulsResisting(spec),
    $familiar`Exotic Parrot`,
    $familiar`Mu`,
    $familiar`Left-Hand Man`,
    $familiar`Disembodied Hand`,
  ];
  return candidates
    .filter((f) => have(f))
    .map((f) => `switch ${f}`)
    .join(", ");
}

/**
 * Damage/utility familiar plan: holding hands with a second lantern (breathing-free
 * only), else delevel breathers, else a weight familiar strapped with breathing gear,
 * else no familiar. The default plan for every zone; buildPearlOutfit only offers the
 * slot to the maximizer after a dressed build measures short of the cap (outfit.ts).
 */
export function pickUtilityFamiliar(secondLantern?: Item): FamiliarPlan {
  if (familiarBreathesFree()) {
    for (const hand of [$familiar`Left-Hand Man`, $familiar`Disembodied Hand`]) {
      if (!have(hand)) continue;
      // Left-Hand Man takes the second lantern when we have one; otherwise leave the
      // slot open for the maximizer to fill.
      const holds = hand === $familiar`Left-Hand Man` ? secondLantern : undefined;
      return { familiar: hand, famequip: holds };
    }
  }

  for (const familiar of UTILITY_BREATHERS) {
    if (have(familiar)) return { familiar };
  }

  // Last resorts: strap breathing gear onto a weight familiar, else no familiar.
  const boot = BREATHING_FAMEQUIP.find((i) => have(i));
  if (boot) {
    const any = [$familiar`Exotic Parrot`, $familiar`Mu`, $familiar`Left-Hand Man`].find((f) =>
      have(f),
    );
    if (any) return { familiar: any, famequip: boot };
  }
  return {};
}
