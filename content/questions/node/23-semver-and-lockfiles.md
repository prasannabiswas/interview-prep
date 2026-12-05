---
id: node-semver-lockfiles
title: What do `^1.4.2` and `~1.4.2` actually allow, and why should CI run `npm ci` instead of `npm install`?
followUps:
  - q: What is the difference between `dependencies`, `devDependencies` and `peerDependencies`?
    a: >-
      `dependencies` are needed at run time and are installed for anyone who installs your package. `devDependencies`
      are only for building and testing, such as TypeScript or a test runner, and can be skipped in a production image
      with `npm ci --omit=dev`. `peerDependencies` ask the host app to provide a package, as a React component library
      does with `react`, so only one copy exists; npm 7 and later install them automatically and report conflicts.
  - q: A transitive dependency has a vulnerability, but its parent hasn't released a fix. What do you do?
    a: >-
      First check whether the vulnerable code path is reachable in your app. Then force a patched version with
      `overrides` in `package.json` (pnpm and Yarn have equivalents), run the test suite, and remove the override once
      the parent updates. If the parent package is abandoned, plan to replace it.
  - q: Should a library commit its lockfile too?
    a: >-
      Yes, so contributors and CI test against the same tree. Consumers never use a library's lockfile, though; they
      resolve its version ranges inside their own tree, so it is worth also running CI against the newest versions
      your ranges allow.
difficulty: easy
tags: [tooling, security]
order: 23
answer: >-
  Versions follow semver, MAJOR.MINOR.PATCH, where a major bump signals breaking changes. `^1.4.2` allows any `1.x.x`
  from 1.4.2 up, while `~1.4.2` allows only patch updates within `1.4.x`; for `0.x` versions the caret is stricter, so
  `^0.4.2` means `>=0.4.2 <0.5.0`. Ranges alone would let two installs resolve different versions, so the lockfile
  (`package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`) records the exact version and integrity hash of every package
  in the tree. `npm ci` installs exactly what the lockfile says, fails if it is out of sync with `package.json`, and
  starts from a clean `node_modules`, which makes CI builds reproducible, while `npm install` may change the lockfile.
---

### Range cheat table

| Range | Means | 1.4.9? | 1.9.0? | 2.0.0? |
| --- | --- | --- | --- | --- |
| `1.4.2` | Exactly 1.4.2 | No | No | No |
| `~1.4.2` | `>=1.4.2 <1.5.0` (patches) | Yes | No | No |
| `^1.4.2` | `>=1.4.2 <2.0.0` (minors and patches) | Yes | Yes | No |
| `>=1.4.2 <3` | Explicit range | Yes | Yes | Yes |
| `*` or `latest` | Anything | Yes | Yes | Yes |

For pre-1.0 packages the caret only allows changes to the right of the first non-zero number: `^0.4.2` is `>=0.4.2 <0.5.0`, and `^0.0.3` matches only `0.0.3`.

### `npm install` vs `npm ci`

| | `npm install` | `npm ci` |
| --- | --- | --- |
| Reads | `package.json`, then the lockfile | The lockfile only |
| May change the lockfile | Yes | Never; errors if it is out of sync |
| Existing `node_modules` | Updated in place | Deleted first |
| Use it | Locally, when adding or upgrading packages | CI, Docker builds, deploys |

```bash title="ci.sh"
npm ci
npm run lint
npm test
npm audit --audit-level=high
```

In a Docker image, `npm ci --omit=dev` skips `devDependencies`. The pnpm equivalent is `pnpm install --frozen-lockfile`, which CI environments use by default.

### Pinning the runtime too

```json title="package.json"
{
  "engines": { "node": ">=22.12" },
  "scripts": {
    "start": "node dist/server.js",
    "test": "node --test"
  }
}
```

Add a `.nvmrc` or `.node-version` file with the same version so developers, CI and the Docker base image all run the same Node major.

### Pitfalls

- **Deleting the lockfile to "fix" install errors**, which silently upgrades hundreds of packages at once.
- **Lockfile merge conflicts resolved by hand.** Resolve `package.json` and let the package manager regenerate the lockfile.
- **Mixing package managers** in one repo, with both `package-lock.json` and `pnpm-lock.yaml` committed.
- **Trusting the caret blindly.** A minor release can still break you; tests and Renovate or Dependabot PRs catch it early.
