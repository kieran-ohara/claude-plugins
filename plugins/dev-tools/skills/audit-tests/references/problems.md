# Test problems, and why each is bad

1. **Production code that exists only for tests.** An export, constructor option or `NODE_ENV` branch that only a test uses.
   - The test passes by reaching around the real behaviour rather than through it, so it can stay green while the real path is broken.
   - Every export is something a reader has to account for and assume someone depends on.
   - Test-environment branches make production behave differently under test.
   - Pattern: Keep production code honest

2. **Deployment wiring with no test.** A subscriber is listed in several files, and two of those listings fail silently.
   - The mistake passes everything until deploy. A missing rule means a producer publishes into nothing; a missing bundle entry means every message goes to the dead-letter queue.
   - You find out from logs, possibly in production, long after the change that caused it. Drift had already happened in two packages.
   - Pattern: Pin contracts that fail silently

3. **Tests of states nothing can produce.**
   - They pin a branch that defends against an impossible input, so the dead branch can never be removed without "breaking" tests.
   - They mislead the reader into thinking the case can happen, so others get written.
   - Time goes on the imaginary case while real ones go untested.
   - Pattern: Keep production code honest

4. **Testing an internal helper, or at the wrong level, instead of the real entry point.**
   - A test of a helper says what the code does mechanically, not what it's for, so a reviewer can't check it against the requirement.
   - It breaks on every refactor even when behaviour is unchanged, and misses bugs in how the pieces fit together.
   - Testing too high up (a rule through LocalStack or Postgres) makes a millisecond check take seconds.
   - Testing the wrong thing can make a test meaningless: 32 "parity" tests that compare a query with itself.
   - Pattern: Pin each rule once, at the seam that owns it

5. **Repetition.** The same check written out longhand, one assertion per test over the same setup, copied setup.
   - The reviewer has to read ten near-identical blocks to find the one field that differs.
   - Changing a rule means editing it in many places.
   - Duplicates drift, and some had: tests whose names didn't match what they checked, and a copy-paste bug that left a case untested.
   - More tests make the suite slower without adding coverage.
   - **Fixtures should show only the field that matters.** 35-line fixture literals copied three times, 15-field results where three are read, and full API envelopes in every test all bury the field under test. Use small builders with overrides.
   - **Tables for input → output rules.** `it.each` lets a reviewer scan every case at once.
   - Pattern: Make tests reviewable

6. **Mocks where fakes or the real code would do.**
   - A mock repeats the implementation ("was called with X"), so it passes when the real collaborator would fail.
   - A mock with no state can't catch a write and a read that use different keys.
   - Hand-written stand-ins drift from the real thing: fake translations, mock repositories that silently do nothing.
   - Heavy module mocking hides what the code actually sends.
   - Pattern: Fakes over mocks

7. **Slow containers and worker settings.** A container per test file, run one after another, and single-worker runs that don't need it.
   - The slowest part of the suite sets how long a red-green loop takes.
   - When 98% of the time is starting containers (124s to run 5.8s of tests), people stop running tests while they work, and TDD breaks down.
   - Pattern: Structure the suites so the TDD loop is fast

8. **Broken shared test configuration.** Small costs paid on every run in every package. Each bullet carries its fix:
   - Config warnings bury real failures; fix the config that warns.
   - `junit.xml` written on every run dirties git; write report files only in CI.
   - Shared runner config with paths relative to the working directory fails from the repo root; make them root-relative.
   - Hardcoded contract-test ports make two suites running at once collide and fail for reasons unrelated to the code; start providers on port 0.
   - A build cache whose test inputs miss files the tests read (SQL migrations, seed files) gives a changed migration a cached pass; include every file the tests read.

9. **Rules in comments, and test names that don't say the rule.**
   - The runner's output should read as the spec. A rule in a comment goes stale without anyone noticing; a test can't.
   - These force a reviewer to reverse-engineer intent:
     - names that don't state the rule: "row 1"–"row 6", "should send events", "handles null pdfUrl";
     - names of mechanisms: `_flush`, "slices the ladder", "sets pause_collection";
     - names that say the wrong thing: "returns undefined" on a test asserting `null`, "throws the pipeline" on a test where nothing throws, "accepts valid UUID" on a test expecting a 404;
     - story IDs (US1–US4) used as labels;
     - multi-line comments explaining an invariant above tests with generic names.
   - Pattern: Make tests reviewable

10. **Running one file still waits for the container suites.**
    - The step TDD relies on most, running only the test you're working on, quietly takes two minutes instead of two seconds, and nothing tells you why.
    - Pattern: Structure the suites so the TDD loop is fast

11. **Events not checked against the shared schema.**
    - A producer can send something consumers reject. The publisher's tests pass and the consumer's tests pass, but in production every message is rejected and dead-lettered.
    - A schema defined in three places drifts between them.
    - Pattern: Pin contracts that fail silently

12. **Live LLM evals inside unit tests.**
    - Every build with the API key set makes paid, slow, non-deterministic calls, and a model having a bad moment fails the build.
    - Without the key the evals are silently skipped, so you can't tell whether a passing build actually checked anything.
    - Pattern: LLM evals

13. **Tests that depend on running in order.**
    - You can't run one test on its own, a failure cascades into unrelated failures, and reordering or editing one test breaks others.
    - Pattern: Make tests reviewable

14. **Log noise in passing runs.**
    - When 9,000 lines of warnings print on a green run, nobody reads the output, so the warning that matters gets missed.
    - Pattern: Make tests reviewable

15. **Oversized test files.**
    - Files of 1,000–1,200 lines are hard to review, as are three different seeding styles in one file.
    - Pattern: Make tests reviewable
