import { describe, expect, it } from "vitest";
import {
  readBlocklistModule,
  renderBlocklistModule,
} from "../scripts/blocklist-module.ts";
import { builtInBlocklist } from "../src/generated/blocklist.ts";
import { isDisposableDomain } from "../src/index.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";

const domainsOf = (upstream: string) => [
  ...readBlocklistModule(renderBlocklistModule(upstream, SHA)).domains,
];

describe("renderBlocklistModule", () => {
  it("groups the upstream domains by parent, one line per parent", () => {
    const module = renderBlocklistModule(
      "mailinator.com\n10minutemail.com\nfoo.dynv6.net\nbar.dynv6.net\n",
      SHA,
    );

    expect(module).toContain(
      'export const builtInBlocklist: string = "com:10minutemail,mailinator\\ndynv6.net:bar,foo";',
    );
  });

  it("reads back the same domains it was given", () => {
    expect(domainsOf("mailinator.com\nfoo.dynv6.net\ndynv6.net\n")).toEqual(
      expect.arrayContaining(["mailinator.com", "foo.dynv6.net", "dynv6.net"]),
    );
    expect(
      domainsOf("mailinator.com\nfoo.dynv6.net\ndynv6.net\n"),
    ).toHaveLength(3);
  });

  it("marks the file as generated and names the upstream commit", () => {
    const module = renderBlocklistModule("mailinator.com\n", SHA);

    expect(module.startsWith("// DO NOT EDIT.")).toBe(true);
    expect(readBlocklistModule(module).sha).toBe(SHA);
  });

  it("ignores blank lines, comments, surrounding whitespace, case and duplicates", () => {
    const upstream =
      "# comment\n\n  Mailinator.com \r\nmailinator.com\nyopmail.com\n";

    expect(domainsOf(upstream).sort()).toEqual([
      "mailinator.com",
      "yopmail.com",
    ]);
  });

  it("leaves out upstream entries that aren't domains, so one can't block a whole TLD", () => {
    const upstream =
      "org\nco\nx`<!--\nbad entry.com\n1.2.3.4\nmailinator.com\n";

    expect(domainsOf(upstream)).toEqual(["mailinator.com"]);
  });

  it("stores internationalized upstream domains as punycode, the form input is matched in", () => {
    expect(domainsOf("灵.cc\n")).toEqual(["xn--5nx.cc"]);
  });

  it("refuses an upstream that would block a major mail provider", () => {
    expect(() =>
      renderBlocklistModule("mailinator.com\ngmail.com\n", SHA),
    ).toThrow("gmail.com (blocks gmail.com)");
  });

  it("refuses an upstream rule that would block a major mail provider through its parent", () => {
    expect(() => renderBlocklistModule("com.ar\n", SHA)).toThrow(
      "com.ar (blocks hotmail.com.ar), com.ar (blocks yahoo.com.ar)",
    );
  });

  it("accepts subdomains of a major mail provider, which don't block the provider", () => {
    expect(domainsOf("spam.gmail.com\n")).toEqual(["spam.gmail.com"]);
  });

  it("produces identical output regardless of upstream line order", () => {
    expect(renderBlocklistModule("b.com\na.com\nx.a.com\n", SHA)).toBe(
      renderBlocklistModule("x.a.com\na.com\nb.com\n", SHA),
    );
  });
});

describe("built-in blocklist", () => {
  it("flags every domain of the generated snapshot as disposable", () => {
    // The generated list, wrapped back into a module the script reader accepts.
    const module = `// disposable-email-domains@${SHA}\nexport const builtInBlocklist: string = ${JSON.stringify(builtInBlocklist)};`;
    const { domains } = readBlocklistModule(module);

    expect(domains.size).toBeGreaterThan(10_000);
    expect([...domains].filter((d) => !isDisposableDomain(d))).toEqual([]);
  });
});
