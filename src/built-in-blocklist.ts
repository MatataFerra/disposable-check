import { builtInBlocklist } from "./generated/blocklist.ts";

let rules: ReadonlySet<string> | undefined;

/** Built-in blocklist rules, parsed on first use so importing the package stays cheap. */
export function builtInRules(): ReadonlySet<string> {
  if (rules) return rules;
  const set = new Set<string>();
  // One `parent:label,label` line per parent: the format written by scripts/blocklist-module.ts.
  for (const line of builtInBlocklist.split("\n")) {
    const colon = line.indexOf(":");
    const parent = line.slice(0, colon);
    for (const label of line.slice(colon + 1).split(","))
      set.add(`${label}.${parent}`);
  }
  rules = set;
  return rules;
}
