---
id: system-design-package-versioning
title: How would you version a shared UI package so that renaming a prop doesn't break the apps that depend on it?
alsoAsked: How would you handle versioning in frontend packages?
followUps:
  - q: How do you ship a breaking change without forcing every app to upgrade on the same day?
    a: >-
      First release a minor version that accepts both the old and new prop and logs a dev-only deprecation warning for
      the old one. Then ship the major that removes it, with a migration guide and ideally a codemod (for example
      written with jscodeshift) that rewrites usages automatically. Teams upgrade on their own schedule, and critical
      fixes keep going to the previous major for a while.
  - q: How would you automate version bumps and changelogs?
    a: >-
      With Changesets, each PR adds a small file saying which packages changed and whether it is a patch, minor or
      major; CI then bumps versions, writes changelogs and publishes. semantic-release does the same from Conventional
      Commit messages. Either way, humans decide the bump type and CI does the publishing.
  - q: What is the difference between `^1.4.2` and `~1.4.2` in a consuming app's package.json?
    a: >-
      `^1.4.2` accepts any `1.x.x` from 1.4.2 upwards, so minor and patch updates. `~1.4.2` accepts only patch updates
      within `1.4.x`. The lockfile pins the exact resolved version, so installs stay reproducible until someone updates
      it.
difficulty: easy
tags: [tooling]
order: 9
answer: >-
  I would use semantic versioning for frontend packages. Patch versions are for fixes, minor versions for
  backward-compatible features, and major versions for breaking changes. I would also maintain changelogs, migration
  guides, and automated CI checks before publishing.
---

### Problem meaning

Versioning ensures teams can safely upgrade shared frontend packages without breaking applications.

### Real-life scenario

If a shared Button component changes its prop name, many apps may break unless versioning is handled properly.

### Use semantic versioning

```text
MAJOR.MINOR.PATCH
```

Example:

```text
1.0.0
1.1.0
1.1.1
2.0.0
```

### Meaning

| Part | Meaning |
| --- | --- |
| PATCH | Bug fix, no breaking change |
| MINOR | New feature, backward compatible |
| MAJOR | Breaking change |

### Practical package release

```json
{
  "name": "@company/ui",
  "version": "1.4.2"
}
```

### Best practices

- Use changelogs
- Use release notes
- Use migration guides
- Avoid breaking changes frequently
- Deprecate before removing
- Use automated release tools
- Write tests before publishing
- Pin or control dependency versions
