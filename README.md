# pearlo

Unblemished Pearl farming for fun and profit.

Farms the five [unblemished pearl](https://wiki.kingdomofloathing.com/Unblemished_pearl)
zones in The Sea (one pearl per zone per day), handling water breathing, elemental
resistance (capped at the 18-res / 10%-progress sweet spot), buffs, HP/MP upkeep, and
combat — including farming while falling-down drunk with Drunkula's wineglass.

Every zone is priced before a turn is spent: pearl value (mall) minus turn cost (your
`valueOfAdventure`), restores, and debuff cures. Unprofitable zones are skipped, and
the most profitable liver configuration (organ extenders vs Stooper vs wineglass) is
chosen automatically when you're past your organ baselines.

# Installation

In the KoLmafia gCLI:

```
git checkout xn/pearlo release
```

Updates arrive automatically via mafia's built-in `git update` (or run it manually).

Requires KoLmafia r29537 or later.

# Usage

```
pearlo help                  full argument reference
pearlo settings              print the value every argument ends up with, then exit
pearlo sim                   capability report per zone — spends nothing
pearlo sim drunk             the same report for overdrunk (wineglass) farming
pearlo profit                per-zone profit report (costs, GO/SKIP verdicts) — spends nothing
pearlo prep                  do all preparation, print a state report, spend no turns
pearlo                       farm all five pearls (spooky,sleaze,hot,stench,cold order)
pearlo pearls=cold,sleaze    farm an ordered subset
```

Useful options:

- `pearls=...` — ordered, no-duplicate subset of `spooky,sleaze,hot,stench,cold`
- `requirecap` — halt instead of farming below the 18-resistance progress cap
- `drunkweapon="June cleaver"` — weapon to wield while farming overdrunk (default shown)
- `voa=N` — meat value of an adventure for all profit decisions (default: your
  `valueOfAdventure` mafia preference)
- `force` — farm zones even when the profit model expects them to lose meat (does not
  lift the rollover adventure floor, see `strand`, or the overdrunk one-shot halt, see
  `leeroyjenkins`)
- `leeroyjenkins` — overdrunk only: fight on when the wielded weapon can't guarantee a
  one-shot of the zone's toughest monster, instead of halting (attack-only combat can't
  stun or heal mid-fight; the profit model still prices every fight as a one-shot)
- `strand` — permit stranding partial pearl progress: farm selected zones down to the
  halt floor even mid-pearl (screech rundown use; pair with `force` and `halt`)
- `overcapped` — force-equip **all** owned organ extenders (angelbone/devilbone gear)
  while running turns, keeping the extended stomach/liver/spleen caps available for
  mid-day consumption
- `luckyfishy` — enable the Lucky!-based Fishy refresh (off by default; uses the
  Aug. 2nd scepter cast, owned 11-leaf clovers, the free pill keeper use, and up to 3
  hermit clovers per day)
- `cloverprice=N` — also buy mall 11-leaf clovers for the refresh, at most N meat each
  (default 0 = never; purchases are skipped when the remaining farming can't repay them)
- `fishMaxxing` — turn every pearl-zone monster into some fish with the Monodent of the
  Sea, banking 10 turns of Fishy per fight (off by default; see Fishy refreshes)
- `potionprice=N` — max meat per res top-up potion (default 0 = never buy, inventory
  only). Whether an owned potion is spent, and whether an allowed purchase is made, is
  decided by the turns it saves; that cost is charged to the zone's profit estimate
- `airmode=effects|gear|auto` — how the player gets underwater breathing when no air
  effect is active. `effects` (default) spends the 1/day consumables (ballast turtle,
  hyperinflated seal lung, potion of pneumaticity, tempura air — destroyed on use)
  before falling back to gear; `gear` never spends consumables and equips breathing
  equipment instead; `auto` speculates each zone's resistance with gear air vs effect
  air and spends consumables only when the freed slot buys a progress tier. Zones whose
  assigned outfit already includes breathing gear never spend consumables regardless.
- `codpiece` — at the end of the run, socket unblemished pearls into The Eternity
  Codpiece until all five slots hold pearls (+1 adventure/day each; non-pearl gems are
  evicted back to inventory, and socketed gems persist across ascensions). Off by
  default. Wear the codpiece at rollover to collect the bonus.
- `mombuff=true|<element>` — spend Mom Sea Monkee's free daily food (+7 zone-element
  resistance, 50 adventures) as a last resort when a zone can't reach the 18-res cap
  after buffs and potions: `true` auto-assigns it to the first under-capped zone in
  farming order; an element name (`spooky,sleaze,hot,stench,cold`) reserves it for
  that zone. Unset (default) never visits Mom. Requires having rescued her this
  ascension.
- `halt=N` — stop when N or fewer adventures remain

## Settings page

Pick **pearlo** from the relay browser's script menu to view and save settings instead of
typing them. Each one is stored as a `pearlo_<name>` preference and applies to every later
run, including runs started by other scripts; an argument on the command line still wins.
Clearing a text box restores the default. Per-run options (`sim`, `profit`, `prep`,
`overcapped`, …) are command-line only.

## Overcapped organs

The 2026 angelbone/devilbone Standard rewards add +1 organ capacity while equipped.
pearlo detects when you're past a no-gear baseline and auto-equips the minimal set
needed to keep adventuring legal (stomach/spleen overcap otherwise blocks adventuring
entirely). Mildly overdrunk characters are rescued back under the limit with liver
extenders or the Stooper familiar when that prices better than wineglass farming; the
`profit` report shows which configuration won and why. An overcap that owned extenders
can't fix halts with an explanation — organ cleaners or rollover are the only ways out.

## Per-zone overrides

Pin a familiar and/or a saved KoL custom outfit per zone (mafia preferences, so they
persist — the arg names double as `pearlo_<name>` prefs):

```
pearlo coldfamiliar="Exotic Parrot" coldoutfit="cold pearls"
```

One `<element>familiar` / `<element>outfit` pair exists per zone
(`spooky/sleaze/hot/stench/cold`). An overridden outfit is worn as saved — the
maximizer only patches breathing into slots it leaves free — while the safety nets
(organ extenders, wineglass, avoided items like the Mer-kin digpick or familiar shackle,
`requirecap`)
still apply and win their slots. On a fight that summons some fish (see Fishy refreshes)
the Monodent of the Sea replaces the saved weapon. Override familiars get breathing gear automatically;
the Stooper pin takes precedence over a familiar override when it's serving as your
liver rescue. The profit model prices overridden zones as they will actually run.

Each zone also has an `<element>resitems` list: the potions it may use toward the 18
cap — gear alone often lands short, especially with the `overcapped` bone set occupying
slots. The defaults cover all five elements; set a list to `none` to disable it. Combinations
are weighed against the turns they save, and a potion is spent from inventory or bought
only when it pays for itself; that cost is charged to the zone's profit estimate, and
free resistance (buffs, then the familiar switch) is always taken first. `potionprice=N`
caps what it will pay per potion.

The potion plan is priced at startup from a predicted outfit. If the outfit actually
worn lands below that prediction, pearlo plans again from the resistance it measures
before each fight, by the same rule, so owned potions are no longer left unspent when
the prediction was too high. When that happens it also prints a one-time
`[pearlo/resdiag]` block for the zone: the predicted and worn resistance, the resistance
effects running then and now, what is worn, and the changes the startup maximizer
expression would make. Include that block when reporting a zone that fights under the cap.

The familiar switch offers the maximizer whichever of these you own: Cooler Yeti (cold
zone), Exotic Parrot, Mu, Left-Hand Man, Disembodied Hand, and the five Crimbo 2026
sinner Souls. A Soul is offered only in zones where KoLmafia reports it gives that
element's resistance, so they are skipped until KoLmafia's data includes their numbers.

## Fishy refreshes

Underwater turns cost 2 adventures without Fishy and 1 with it. Beyond the free fishy
pipe, pearlo refreshes Fishy whenever it runs out: it grabs the Lucky! intrinsic
(Aug. 2nd scepter → owned 11-leaf clovers → free pill keeper "Surprise Me" → hermit
clovers → mall clovers under `cloverprice`) and spends one adventure in The Brinier
Deepers, where the lucky noncombat The Haggling grants 20 more turns of Fishy. The
profit model prices these trips (clover cost + trip turn) into its GO/SKIP verdicts,
and `sim` reports which Lucky! sources are available today.

Some class/path pairs (a Seal Clubber with no path, for one) need none of that. Their
Book of Facts fact for some fish is 10 turns of Fishy, and the Monodent of the Sea's
Sea \*dent: Talk to Some Fish turns any monster into one. With Just the Facts and a
Monodent, pearlo wields the Monodent and casts the skill once Fishy is down to its last 4 turns, inside
a pearl fight it was fighting anyway — no clover, no extra turn, and the fight still
counts toward the pearl. Monsters that are already fish can't be converted, so the cast
waits for the next one that isn't. The Lucky! refresh stands down while this applies. Set
`fishMaxxing` to convert every pearl-zone fight instead and stockpile Fishy. Neither
works overdrunk (the wineglass turns skills into attacks), and `sim` reports whether
your class and path qualify.

The script requires Sea access, a way to breathe underwater, and (for a sober run) a
spell-based kill — it is tuned for Saucegeyser. Overdrunk farming requires Drunkula's
wineglass **in inventory** and a weapon that can one-shot the zone's toughest monster;
the script verifies this and halts rather than losing fights.

While the June cleaver is equipped (it's the default `drunkweapon`), its turn-free
noncombats are skipped with the daily free skips or answered with their best option.
Poetic Justice's +5-adventure option — which also inflicts Beaten Up — is only taken
when an owned cure is on hand (Tongue of the Walrus, a VIP hot tub soak, or an owned
tiny house / CSA soap / SGEEA), and the debuff is cured right after the fight chain.

# Development

Clone the repo, then:

```bash
yarn install
yarn run build          # compile TypeScript → dist/scripts/pearlo
yarn run install-mafia  # symlink the build into KoLmafia's scripts directory (once)
yarn run watch          # rebuild on change; the symlink serves updates instantly
```

Run `pearlo` in the KoLmafia gCLI to test. `yarn lint` / `yarn format` before
committing.
