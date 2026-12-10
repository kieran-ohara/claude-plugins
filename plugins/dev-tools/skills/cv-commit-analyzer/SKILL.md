---
name: cv-commit-analyzer
description: Turn a repository's git history into CV accomplishments. Use when the user wants to update their CV, prepare concrete project examples for an interview, or record what they achieved over a period.
allowed-tools: Bash, AskUserQuestion
---

# Analyse commit history into CV accomplishments

Turn the user's commits into **accomplishments**: what they built and what it
changed, written as a CV bullet.

## Steps

### 1. Fetch everything

Run `git fetch --all --prune` before reading any history, and pass `--all` to
every `git log` and `git shortlog` after it. Work can live only on remote
branches that were never merged.

### 2. Find every identity the author commits under

Run `git shortlog -sne --all` and pick out each identity that belongs to the
user. Expect more than one: their own name and email, plus the identity the
hosting service (Bitbucket, GitHub) stamps on merges made in its web UI.
Offer `git config user.email` as the starting point.

Done when the user has confirmed the full list. Pass each identity as its own
`--author` flag from here on.

### 3. Collect authored commits and merges

If the history spans a long period, ask which timeframe to cover and pass it
as `--since` / `--until`.

- Authored work: `git log --all --no-merges --author=... --stat`.
- Merges: `git log --all --merges --author=...`. Keep each merge that
  introduced changes of its own, such as a squashed code change folded into
  it; `git show --remerge-diff <sha>` shows them. Set the rest aside.

`git log --all --author=... --not origin/<main-branch>` lists the work that
has not reached the main branch. It may never have shipped.

### 4. Sort into projects

Group the commits by project, feature area or technology stack, using commit
messages, the files changed and the dates. Within each project, sort the work
into:

- **Accomplishments**: things built, designed, migrated or improved.
- **Context**: bug fixes and routine maintenance.

Work that clearly belongs to a sibling repository (a shared package, a client
library, a deployment repo) goes under **Belongs elsewhere**, so whoever
combines reports from several repositories can merge it.

Done when every commit kept in step 3 sits in exactly one of the three.

### 5. Write the bullets

Write one bullet per accomplishment, in two layers:

1. **The outcome**, in words a non-technical recruiter follows: what changed
   for the business, the users or the team.
2. **The technical substance**, for the hiring manager: what was built, with
   technologies that match the files and commits.

Start with a strong action verb (Built, Designed, Migrated, Led) and keep each
bullet to one or two lines.

Quantify with outcomes, counts of things built (services, endpoints,
integrations, pipelines), and time or cost figures where the commits show
them. Lines of code are a measure of activity; leave them out.

A bullet credits the user alone and names the work, not the ticket: ticket
keys and colleagues' names stay out. Ticket keys may go in the context notes.
Generalise anything else confidential while keeping the substance.

Tag every claim in a bullet with its **provenance**:

- `[read: commit]`: stated in a commit message.
- `[read: diff]`: visible in the code changes.
- `[inferred]`: deduced from the above. Why the work mattered usually is.

Done when every accomplishment from step 4 has a bullet that meets each rule
in this step, and the projects presented are the most significant work, not
the most recent.

## Output format

### Project: [Project Name]
**Duration**: [first to last commit date]
**Technologies**: [list]
**Commits**: [authored count] authored, [merge count] merges kept
**Status**: [on main branch / unmerged on `branch-name`]

**Key Accomplishments**:
- [Outcome], [technical substance]. [provenance tags]

**Context**: [fixes, maintenance, ticket keys]

---

Repeat for each project. End with:

### Belongs elsewhere
- [Work that belongs to a sibling repository, and which one]
