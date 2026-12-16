import { Args } from "grimoire-kolmafia";
import { write } from "kolmafia";
import { generateHTML, handleApiRequest } from "mafia-shared-relay";
import type { RelayDropdown, RelayPage, RelaySetting } from "mafia-shared-relay";

import { args } from "./args";

type Component = RelaySetting & Partial<Pick<RelayDropdown, "dropdown">>;

/**
 * One page per arg group, built from the arg spec so a new arg shows up by itself. Args
 * with `setting: ""` are per-invocation only (no preference backs them), so they are left out.
 */
export function relayPages(): RelayPage[] {
  const metadata = Args.getMetadata(args);
  const defaultGroup = metadata.options.defaultGroupName ?? "Options";
  const pages: RelayPage[] = [{ page: defaultGroup, file: defaultGroup, components: [] }];

  metadata.traverse(
    (arg, key) => {
      const name = arg.key ?? key;
      if (arg.setting === "" || arg.hidden) return;

      const defaultValue = "default" in arg ? arg.default : undefined;
      const component: Component = {
        type: "string",
        name,
        description: arg.help ?? "",
        preference: arg.setting ?? `${metadata.scriptName}_${name}`,
        default: defaultValue === undefined ? "" : `${defaultValue}`,
      };
      if (arg.valueHelpName === "FLAG" || arg.valueHelpName === "BOOLEAN") {
        component.type = "boolean";
      } else if (arg.options !== undefined) {
        component.type = "dropdown";
        component.dropdown = arg.options.map(([value]) => ({ display: value, value }));
        // Long option labels stretch the select and squash this column, so they go here.
        const details = arg.options.map(([value, text]) => (text ? ` ${value}: ${text}.` : ""));
        component.description += details.join("");
      }
      pages[pages.length - 1].components.push(component);
    },
    (group, key) => {
      pages.push({ page: group.name, file: key, components: [] });
    },
  );

  return pages.filter((page) => page.components.length > 0);
}

export function main(): void {
  // Saving posts back to this same script; the reply is the list of changes, not a page.
  if (handleApiRequest()) return;
  write(generateHTML(relayPages()));
}
