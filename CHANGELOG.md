# disposable-check

## 0.2.4

### Patch Changes

- ea8446c: Update the built-in blocklist to disposable-email-domains@a7b03db: 1903 domains added, 1 removed.

## 0.2.3

### Patch Changes

- 2e8fc60: Store the built-in blocklist grouped by parent domain: the core bundle is about 14% smaller gzipped (62.9 kB → 54.3 kB) and a third smaller unminified, with exactly the same domains.

## 0.2.2

### Patch Changes

- 00e65c0: Update the built-in blocklist to disposable-email-domains@dca9932: 311 domains added, 2 removed.

## 0.2.1

### Patch Changes

- fe287fc: Update the built-in blocklist to disposable-email-domains@0659917: 436 domains added, 9 removed.

## 0.2.0

### Minor Changes

- 39652b2: `checkMx` now passes an `AbortSignal` to a custom `resolveMx(domain, { signal })` and aborts it once it stops waiting, so a timed-out lookup can be cancelled. A `timeoutMs` above 2147483647 is capped instead of making the check give up after 1 ms. Input longer than 1,000 characters is reported as `invalid` without being parsed.

## 0.1.2

### Patch Changes

- 9ff6210: `checkEmail`, `checkDomain`, `isDisposableEmail` and `isDisposableDomain` no longer throw when JavaScript callers pass a value that isn't a string (for example `null` or an array from a request body). They report it as `invalid`, like `checkMx` already did.

## 0.1.1

### Patch Changes

- 6d1d811: Document where to run checks: on the server, with a server action example.

## 0.1.0

### Minor Changes

- 615c7bc: Initial release: detect disposable email addresses and domains against the built-in blocklist, with custom allowlist and blocklist rules, plus an MX check in `disposable-check/dns`.
