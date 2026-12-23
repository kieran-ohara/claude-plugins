---
name: audit-tests
description: Audit the given packages' test suites for waste and TDD friction - one worker per package - and report the common threads ranked by how many packages share them.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, Agent, AskUserQuestion
---

# Audit test suites

A test earns its upkeep only if it checks real behaviour, through the entry
point that decides it, quickly, and in a way a reviewer can read as the
rule. The audit finds the tests that don't, and reports them; it changes
nothing and writes no files.

- [`references/problems.md`](references/problems.md) - the numbered problems
  to look for, why each is bad, and the pattern that answers it.
- [`references/patterns.md`](references/patterns.md) - what to do instead,
  one section per pattern. The report quotes it.

## 1. Scope

The arguments are the paths of the packages to audit. With no arguments,
stop and say the skill needs at least one package path.

Name the packages with no tests: they get no worker.

Done when every package given is listed as audited or as having no tests.

## 2. Audit each package

Dispatch one worker per package, in parallel. Give each:

- its package path;
- `problems.md`, by path;
- this brief: read the package's code and tests, and check them against
  every problem in `problems.md`. For each problem, answer found or not
  found. Give every finding its problem number and the file it is in, and
  mark it **read** or **inferred**. Give an inferred finding its blind
  spot.

Done when every worker has answered every problem for its package.

## 3. Report

Say how the findings were obtained: one worker per package, findings not
re-verified.

**Common threads.** One section per problem that any package has, most
packages first:

```markdown
### 1. Production code that exists only for tests

Pattern: Keep production code honest

- No surface that only tests use: no exported helper, no test-only option, no `NODE_ENV`/`JEST_WORKER_ID` branch, no test middleware or fixtures under `src/`. Inject at a real external boundary instead.

Affected:

- `<package>/src/<file>.ts` - `<helper>` exported only for its tests (read)
- `<package>/src/<file>.ts` - `NODE_ENV === "test"` branch (inferred: <blind spot>)
```

The pattern is the one `problems.md` names for the problem. Under it, quote
the bullets of that section of `patterns.md` that the findings call for,
word for word. A problem with no pattern carries its fixes in its own
bullets; quote those that the findings call for instead. Each affected bullet is one file, or the package when the
problem is the package as a whole, with its finding and its marking. An
inferred finding carries its blind spot.

**Clean packages.** One line naming the audited packages with no findings.

Production code came up only where it affected testing. Say so: silence on
its structure, naming and complexity means unexamined, not fine.
