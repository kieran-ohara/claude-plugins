---
name: review-loop-implement
description: Implement a spec-kit feature one phase at a time, loop each phase's uncommitted diff past a Codex reviewer, and commit every phase as its own gh stack layer.
disable-model-invocation: true
argument-hint: "Optional: the phase to start from, or guidance for the implementation"
---

# Review-loop implement

Build a spec-kit feature as a `gh stack`, one layer per phase, so a human
reviews it one phase-sized pull request at a time.

You are the **implementer**; a **Codex worker** is the reviewer. The
reviewer advises, you decide. Invoking this skill is the user's opt-in to
Orca workers.

## User input

```text
$ARGUMENTS
```

## 1. Find the feature and its phases

Find the spec-kit feature directory for the current branch, and read its
`tasks.md`, `plan.md` and `spec.md`.

List the phases in `tasks.md` in order. A phase is **open** while any of its
tasks is unchecked. Start from the first open phase, or the one the user
input names.

Check where the checkout stands:

- On the trunk: stop and ask which branch the work goes on.
- The branch is already in a stack: you are resuming. Each open phase
  becomes a new layer on top.
- No stack: the current feature branch becomes the first layer, carrying
  the spec documents and the first open phase.

Every later layer is named `<feature-branch>-phase-<N>-<slug>`, where the
slug is two or three words from the phase title.

Load the gh-stack skill's agent rules before the first stack command,
and the version-matched Orca orchestration guide (the `orchestration` skill)
before the first worker starts.

Show the user the open phases and the layer each lands on, and wait for
their go-ahead. The step is done when they have confirmed the list.

## 2. For each open phase, in order

### a. Open the layer

For every phase after the first layer, add its layer to the stack.

Record what is already modified or untracked as the phase's **baseline**:
the changes that belong to someone else. The spec documents in the feature
directory belong to the first layer, whatever the baseline says.

The step is done when you are on the layer's branch and the baseline is
recorded.

### b. Implement

Run the `speckit-implement` skill with the task filter "Phase <N> only:
<phase title>. Stop when this phase's tasks are done; leave everything
uncommitted." The step is done when every task in the phase is checked in
`tasks.md` and the project's tests pass.

### c. Review loop

Start the reviewer as an Orca worker running agent `codex` in this
worktree. Its spec carries:

- The phase number, title and its tasks, and the paths of `spec.md`,
  `plan.md` and `tasks.md`.
- The ask: review the phase's uncommitted changes (staged, unstaged
  and untracked files) against the phase's tasks, the
  spec and the plan, leaving out the baseline's files. Report correctness
  bugs, gaps against the tasks, missing or weak tests, and code that departs
  from the patterns around it.
- The format: numbered findings, each with file and line, the issue, why it
  matters and a proposed fix. When nothing is left worth raising, say
  exactly "Nothing further."
- The constraint: the reviewer is **read-only**. It shares this worktree, so
  it only reads; the worktree and the index are the implementer's.

Each report opens a **round**. Triage every finding: **accept** it, or
**decline** it with a one-line reason. Implement the accepted ones and rerun
the tests. Then send the round's answers (per finding, what you changed or
why you declined) to the same worker, with the request to review the updated
diff in the same format.

The loop ends on the round where the reviewer says "Nothing further", or
where you accept no findings. When five rounds pass with neither, stop and
show the user the open findings. The step is done when the loop has ended
and the tests pass.

### d. Commit the phase

Stage only the files this phase produced, `tasks.md` among them; the
baseline's files stay as they are. Commit with a message following the
repo's conventions, naming the phase. Tell the user, in a few lines: the
phase, the rounds it took, the findings accepted, and those declined with
their reasons.

The step is done when only the baseline's changes remain uncommitted and
the commit sits on the layer's branch.

## 3. Report

When every phase is committed, give the user each layer bottom to top,
with its commit and review tally. Offer to submit the stack as draft pull
requests; submit it only on their say-so.
