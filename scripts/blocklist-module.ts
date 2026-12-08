// The format of the generated built-in blocklist module: written here and read
// back here, so the format lives in one place.
import { toCanonicalDomain } from "../src/canonical-domain.ts";

export const UPSTREAM_REPO =
  "disposable-email-domains/disposable-email-domains";

// Major mail providers no upstream rule may block. The sync PR lists only the
// first 100 added domains, so a rule hidden among many could otherwise ship
// unnoticed and flag millions of real addresses.
const PROTECTED_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "outlook.es",
  "hotmail.com",
  "hotmail.co.uk",
  "hotmail.es",
  "hotmail.fr",
  "hotmail.it",
  "hotmail.com.ar",
  "hotmail.com.br",
  "live.com",
  "msn.com",
  "yahoo.com",
  "yahoo.co.uk",
  "yahoo.co.jp",
  "yahoo.com.ar",
  "yahoo.com.br",
  "yahoo.es",
  "yahoo.fr",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "gmx.de",
  "gmx.net",
  "web.de",
  "mail.com",
  "zoho.com",
  "yandex.com",
  "yandex.ru",
  "mail.ru",
  "qq.com",
  "163.com",
  "126.com",
  "naver.com",
  "libero.it",
  "orange.fr",
  "t-online.de",
  "fastmail.com",
  "tutanota.com",
];

/**
 * Turns the upstream `disposable_email_blocklist.conf` into the source of the
 * built-in blocklist module. Pure so the output is reproducible for a given SHA.
 *
 * Each entry is read like a custom rule: an entry that isn't a domain (a bare
 * TLD, stray markup) is left out, so upstream data can never become a rule
 * that blocks a whole TLD.
 *
 * Throws when an entry would block a protected mail provider, itself or through
 * a parent such as `com.ar`, so the sync fails instead of opening a PR.
 *
 * Domains are grouped by parent, one `parent:label,label` line per parent, which
 * is a third smaller than one domain per line. Every rule has at least two
 * labels, so every rule has a parent.
 */
export function renderBlocklistModule(upstream: string, sha: string): string {
  const byParent = new Map<string, string[]>();
  const blocksProtected: string[] = [];
  for (const line of upstream.split("\n")) {
    if (line.trim().startsWith("#")) continue;
    const domain = toCanonicalDomain(line);
    if (domain === null) continue;
    for (const provider of PROTECTED_DOMAINS) {
      if (provider === domain || provider.endsWith(`.${domain}`)) {
        blocksProtected.push(`${domain} (blocks ${provider})`);
      }
    }
    const dot = domain.indexOf(".");
    const parent = domain.slice(dot + 1);
    const labels = byParent.get(parent) ?? [];
    if (labels.length === 0) byParent.set(parent, labels);
    labels.push(domain.slice(0, dot));
  }
  if (blocksProtected.length > 0) {
    throw new Error(
      `Upstream would block major mail providers: ${blocksProtected.join(", ")}`,
    );
  }
  const lines = [...byParent.keys()].sort().map((parent) => {
    const labels = [...new Set(byParent.get(parent))].sort();
    return `${parent}:${labels.join(",")}`;
  });

  return [
    "// DO NOT EDIT. Generated from upstream by `pnpm generate` or the weekly sync:",
    `// https://github.com/${UPSTREAM_REPO}/tree/${sha}`,
    `// (disposable-email-domains@${sha}, CC0 1.0).`,
    "",
    `export const builtInBlocklist: string = ${JSON.stringify(lines.join("\n"))};`,
    "",
  ].join("\n");
}

export interface BlocklistSnapshot {
  sha: string;
  domains: ReadonlySet<string>;
}

/** Reads back a module written by renderBlocklistModule. */
export function readBlocklistModule(module: string): BlocklistSnapshot {
  const sha = /disposable-email-domains@([0-9a-f]{40})/.exec(module)?.[1];
  const list = /export const builtInBlocklist: string = (".*");/.exec(
    module,
  )?.[1];
  if (sha === undefined || list === undefined) {
    throw new Error("Not a built-in blocklist module");
  }
  const domains = new Set<string>();
  for (const line of (JSON.parse(list) as string).split("\n")) {
    if (line === "") continue;
    const colon = line.indexOf(":");
    const parent = line.slice(0, colon);
    for (const label of line.slice(colon + 1).split(","))
      domains.add(`${label}.${parent}`);
  }
  return { sha, domains };
}
