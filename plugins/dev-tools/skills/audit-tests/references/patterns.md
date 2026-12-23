# Test patterns

What to do instead of the problems in [`problems.md`](problems.md). The
examples are TypeScript and Jest; the patterns carry to other stacks.

## Structure the suites so the TDD loop is fast
- Split every package's tests by cost: fast unit tests (no Docker, no network), container tests, contract tests and evals, each its own runner project (Jest `projects`, pytest markers). Run each with one invocation, so running a single unit test never waits for the container tests.
- Select container and eval tests by file suffix (`*.container.test.ts`, `*.eval.test.ts`), not directory globs, so a pure test can't get trapped in the slow project.
- Start one container per technology per run in global setup, isolate per file (template database, unique keys or truncation), and drop the serial runner.
- Bound workers: 2–4 for DOM-heavy suites, never 1 by default, never uncapped.
- Use fake timers, never real sleeps.

## Pin each rule once, at the seam that owns it
- Schemas own input validation: test only the package's own coercions and defaults (Zod's `.catch` / `.default` / `.preprocess`), not that the schema library parses valid input.
- Repositories own SQL, constraints and transactions: real containers.
- Services own business rules and what they publish: fast unit tests over in-memory fakes.
- Routers own HTTP status, auth and envelope mapping only.
- Contract tests (e.g. Pact) own consumer–provider happy-path shapes; one interaction per contract case, preconditions seeded in handlers rather than recorded.
- Entry-point handlers (a Lambda handler, a queue consumer) own wiring; build them from their dependencies (`createHandler(deps)`), apart from module-level client and env setup, so they test in milliseconds.
- Before adding a test, find the tests of the unit that decides the behaviour; assert only what they don't.

## Fakes over mocks
- Fake owned ports with small in-memory classes; narrow dependencies to what is used (`Pick<Repo, "save">`) so a fake is three lines with no casts.
- Use the real SDK command classes and assert their `.input`; inject the client rather than mock the module.
- Never stub the thing under test's collaborators with stateless `jest.fn()` where the behaviour depends on state round-tripping.
- Don't spy on framework internals (React) or mock owned child components.

## Keep production code honest
- No surface that only tests use: no exported helper, no test-only option, no `NODE_ENV`/`JEST_WORKER_ID` branch, no test middleware or fixtures under `src/`. Inject at a real external boundary instead.
- Trace every null, missing or legacy case back to its producer (schema, CHECK constraint, migration, stream config, caller) before writing a test or a branch for it; count rows where legacy data might exist.

## Pin contracts that fail silently
- Parse every event a producer emits with the shared event schema in its unit test; define every event schema in one place.
- Never compute an expected value with the function under test; assert the property (UUID format, determinism, uniqueness).
- Where deployment wiring is a list kept in several files (bundler entry points, infrastructure definitions, subscriber lists), one fast structural test checks they agree.
- Container tests use the exact table and index shapes the infrastructure defines (keys, projections).

## LLM evals
- Evals run on their own, outside the unit run and the build.
- One model call per test, asserting properties of the output (pattern match, membership), never exact verbatim strings, never through deterministic projection code.
- Run independent cases concurrently (`it.concurrent`).
- Test agent-graph routing (e.g. LangGraph) deterministically through the real graph with tiny fake models.

## Make tests reviewable
- Name each test as the rule it pins, so the runner's verbose output reads as the spec; promote rule comments into names.
- Tables for input → output rules (`it.each`); small builders that show only the field that matters.
- Each test sets up its own data; run in random order occasionally (`--randomize`).
- Silence logs in passing runs (set the logger's level to silent under test, and log through the logger rather than `console.error`); one shared DOM setup file for DOM-based packages.
- Assert rejections explicitly (`rejects.toThrow`), never an empty `try/catch`.

