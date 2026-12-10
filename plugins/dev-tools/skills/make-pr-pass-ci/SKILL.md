---
name: make-pr-pass-ci
description: Make the current branch's pull request pass CI on GitHub or Bitbucket - fix failing checks, push, and poll with /loop until green.
allowed-tools: Read, Grep, Glob, Bash, Edit, Write, AskUserQuestion, Skill
---

# Make PR Pass CI

The host decides the CLI:

- **GitHub**: `origin` points at `github.com`. Use `gh`.
- **Bitbucket**: `origin` points at `bitbucket.org` or a Bitbucket Data Center
  host. Use `bkt`; its `--help` is the source of truth for commands and flags.

To **poll**, use the `/loop` skill to re-run `/make-pr-pass-ci` every 5 minutes,
tell the user polling is set up, and stop.

## Your Task

### 1. Detect the Host and the Pull Request

Read the host from `origin`, then find the open pull request for the current
branch and note its number, URL, title and base (target) branch.

**Bitbucket:** `bkt pr list` has no branch filter, so list as JSON and match
the source branch name against `git branch --show-current`. With `--mine
--json`, `bkt` ignores `--state`; read `.state` from the JSON and keep only
open pull requests. An empty listing can be a failed call: check the exit code
and stderr before concluding there is no pull request.

If the host is neither GitHub nor Bitbucket, or the call succeeded and no open
pull request matches, tell the user and stop.

Done when the pull request's URL and title are reported to the user.

### 2. Sync Local Branch

Pull remote changes to the branch, rebasing local commits on top.

Done when the local branch contains every commit on its remote counterpart.

### 3. Check the Branch Is Current Enough

Whether the pull request must be up to date with its base, and how it is
brought up to date, belong to the repository and the client. Read both from
the context: instructions in force, repository conventions, the host's
merge requirements. Where the context does not say, ask the user whether
catching up with the base is part of the flow, and how.

When it is part of the flow, count the commits on the base the branch
lacks (`git fetch origin && git rev-list --count HEAD..origin/<base>`).
If any, bring the branch up to date the way the context or the user says.
The new push starts a new CI run, so poll.

Done when catching up is ruled out of the flow, the count is 0, or the
branch has been brought up to date.

### 4. Check CI Status

Read the pull request's checks.

Done when the result falls in one of these, each with its next move:

- **All passed**: Tell the user "CI is green!" and go to step 9.
- **Still running**: Poll.
- **Failed**: Proceed to step 5.

### 5. Identify the Failure

Fetch the logs of every failing check.

**Bitbucket Data Center:** builds run on an external CI server. Follow the
failing check's URL, and where its logs are out of reach, ask the user for
them.

Done when every failing check has its logs in hand.

### 6. Diagnose and Fix

Find the root cause in the logs and make the minimal fix. Ask the user first
when the cause is ambiguous, or when the fix needs infrastructure changes (e.g.
CDK, AWS config).

Verify with the same check the CI job ran, using the repository's own scripts
(`package.json`, `Makefile`, the CI config).

Done when the check that failed in CI passes locally.

### 7. Commit and Push

1. Stage the changed files by name.
2. Make a new commit with a plain, descriptive message explaining the fix.
3. Push.

Done when the push succeeds.

### 8. Loop

On the 3rd fix attempt (fix commits on this branch since the last non-fix
commit, per `git log`), present a summary of what was tried and ask the user
how to proceed. Otherwise poll.

### 9. Report

Once CI is green, tell the user:

- The pull request URL
- How many fix iterations were needed
- A brief summary of what was fixed

## Constraints

- Every change fixes the CI failure; nothing else rides along.
- Push fast-forward, except where step 3's way of catching up requires
  otherwise.
- NEVER use `git add .` or `git add -A`, amend a commit, use conventional
  commit prefixes (`feat:`, `fix:`), or wait on CI with `sleep`.
