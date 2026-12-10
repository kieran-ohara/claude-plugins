---
name: make-pr-pass-ci
description: Make the current branch's pull request pass CI on GitHub or Bitbucket - resolve merge conflicts, fix failing checks, and poll with /loop until green.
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

### 3. Check the Branch Against Its Base

How the branch **catches up** with its base - rebase or merge - belongs to
the repository and the client. Read it from the context: instructions in
force, repository conventions, the host's merge requirements. Where nothing
says, rebase and push with `--force-with-lease`.

Fetch `origin`, then take each case in turn.

**Conflicts.** A conflict blocks the merge on every host. Check with
`git merge-tree --write-tree --name-only origin/<base> HEAD`: exit code 1
means the branch conflicts, and the output lists the conflicting files. On a
conflict:

1. Catch up, resolving each conflict so both sides' changes survive.
   Regenerate a conflicted lockfile with the package manager's install rather
   than picking a side. Where a conflict's right resolution is unclear, abort
   and ask the user.
2. Verify with the repository's own checks, as in step 6.
3. Push, tell the user which files conflicted and how each was resolved, and
   poll.

**Behind.** Whether the branch must hold every commit on its base is also the
context's call, and an answer the user gave earlier in the session is part of
that context; where nothing says, ask the user. When it must and the
branch lacks commits on `origin/<base>`, catch up, push, and poll.

Done when the branch merges cleanly into its base, and either holds every
commit on it or is allowed to lag.

### 4. Check CI Status

Read the pull request's checks.

Done when the result falls in one of these, each with its next move:

- **All passed**: Go to step 9.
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

### 8. Cap the Fix Attempts

On the 3rd fix attempt (fix commits on this branch since the last non-fix
commit, per `git log`), present a summary of what was tried and ask the user
how to proceed. Otherwise poll.

### 9. Report

Tell the user CI is green, with:

- The pull request URL
- How many fix iterations were needed
- A brief summary of what was fixed

## Constraints

- Every change fixes a CI failure or a merge conflict; nothing else rides
  along.
- Push fast-forward, except after a step 3 rebase.
- NEVER use `git add .` or `git add -A`, amend a commit, use conventional
  commit prefixes (`feat:`, `fix:`), or wait on CI with `sleep`.
