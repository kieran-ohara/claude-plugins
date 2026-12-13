---
name: audit-claude-md
description: Audit a CLAUDE.md - which rules to cut, scope, enforce, merge, reconcile or reword - and report them ranked.
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash, Edit, AskUserQuestion
---

# Audit a CLAUDE.md

Give every rule in a CLAUDE.md a **verdict**, and report the verdicts ranked
so the user can pick which to act on. The audit recommends; the file changes
only on the user's pick.

The evidence behind the recommendations below is in
[`references/what-makes-a-good-claude-md.md`](references/what-makes-a-good-claude-md.md).
Read it when the user asks how well one is supported.

## 1. Read

Audit the path given as the argument. With no argument, ask which file:
the global one (`~/.claude/CLAUDE.md`) or the project's (`CLAUDE.md`).

Read the file whole, with every file it `@`-imports. Record each line count,
and list every heading with its line span, down to the lowest level that
carries rules of its own.

Then read the files that load alongside it in the same session: the global
file, every CLAUDE.md in the project's parent directories, and their
`@`-imports. These are read for "Conflicts" only; their rules get no verdict.

Then read `.claude/audit-claude-exceptions.md` at the root of the repository
that holds the audited file, where it exists. Each entry names a heading the
user has decided stays where it is, and why. Those headings get no verdict.

Done when every heading of the audited file is listed, every file that
loads alongside it has been read, and the exceptions file has been read
where there is one.

## 2. Judge

Work through four passes in order. Each works on what the passes before it
kept.

**Verdicts.** Ask three questions of each heading's rules, in order. The
first "no" decides the verdict; three "yes" answers make it a **keep**.

1. **Does every session need it?** No: **scope** it, and name the home from
   "Choose the home".
2. **Would the model get it wrong without it?** No: **delete** it, and say
   which reason under "What belongs" applies.
3. **Can it be followed most of the time and still be fine?** No:
   **enforce** it, and name the hook, deny rule, setting or lint.

A heading whose rules split gets a verdict for each part.

**Merges.** List every rule with two homes in the audited file:

- **Across sections**: one rule under two headings.
- **Within a section**: bullets that say one thing in different words, or a
  closing sentence that repeats the opening.
- **General and special case**: a specific rule a fuller one already covers.

A merge keeps every distinct point from each copy and drops only the
repetition, in the section the rule belongs to.

**Conflicts.** Check each kept rule against "Conflicts": against the rest of
the audited file and against every file read alongside it. Record each as a
**reconcile**, quoting both rules and their files.

**Rewords.** Check what is kept against "Wording", and check that every
file, command, flag and tool it names still exists. Record each failure as a
**reword**, quoting the wording.

Done when every heading has a verdict, every section has been read against
every other and against itself, and every kept rule has been read against
the files that load alongside it.

## 3. Report

Lead with the totals: lines now, and lines if every verdict were applied.
Set them against "Size".

Then one table, ranked by always-loaded lines removed for the least risk:
heading, lines, verdict, where it would go, and the reason in a sentence.
Follow it with the merges, the reconciles and the rewords, each showing the
wording as it is and as it would be.

Say which recommendations rest on guidance alone; the user is choosing with
that in view.

List the headings kept by exception in one line, with no table row.

## 4. Apply the user's picks

Ask which rows to act on. A delete, a merge, a reconcile or a reword is an
edit, made as shown in the report; a reconcile that changes a file other
than the audited one names that file before the edit. A scope or an enforce
creates something new - a rules file, a skill, a hook - so propose its
content and wait for a yes before writing it.

When the user turns a verdict down for a reason that will hold at the next
audit, offer to add the heading and the reason to the exceptions file.

Close by naming the files left modified and the rows left unpicked.

## Choose the home

| The rule holds for | Home |
|---|---|
| Every session, everywhere | The global file, kept short |
| One directory tree | A CLAUDE.md in that tree's root |
| One file type | A path-scoped rule (`paths:`) |
| A procedure the user asks for by name | A skill |
| A mechanical requirement with no exceptions | A hook, deny rule, setting or lint |
| How responses read | An output style |

- A guideline that must shape work nobody asked for stays always-on. A skill
  is often not invoked, so it suits only what the user triggers.
- A path-scoped rule loads when a matching file is read or written. It is
  absent while planning and during tasks such as committing, so git and pull
  request rules cannot live in one.
- An `@` import, and a rules file with no `paths:`, load with the file that
  names them. They organise; they save nothing.
- Keep the set of hooks small. A rule Claude could weigh for itself is a
  guideline, not a hook.
- A rule that matters late in a long session is followed less reliably
  there; it is a candidate for tooling.
- Where the file sets its own git or pull request rules, recommend turning
  off the built-in ones (`includeGitInstructions`), so two sets do not
  compete.
- Skill descriptions share a fixed budget and the least-used are dropped
  first. Many skills is its own cost.

## What belongs

Keep:

- Preferences that go against what the model does by default.
- Practices that are unusual for the stack or the team.
- Exact commands, and gotchas nothing in the repo admits to.
- A rule earned by repetition: the same mistake made twice, or the same
  correction typed twice.

Delete:

- Default behaviour: what the model does without being told.
- Repository overviews, directory listings and architecture the code shows.
- Style a formatter or linter already enforces.
- General good-practice statements with no specific action.
- Material for one task, which belongs in that task's prompt.
- Secrets and machine-specific values.
- Text generated by a tool and never edited.

A rule that asks for more process costs steps on every task it touches.
State the minimum requirement. Where a rule's need is in doubt, the test is
to remove it and watch whether the mistake returns.

## Conflicts

Files that load together are joined, and none outranks another. Where two
rules disagree, either may be followed.

- A conflict is two rules that ask for different actions on the same task.
  Two rules that say the same thing are a merge.
- A rule that says it overrides another still leaves both in force. Count it
  as a conflict.
- Recommend removing the conflict, not declaring a winner: narrow one rule
  so the two no longer meet, or delete one.

## Wording

- Write the action in plain words: "do Y". Recommend removing capitals, bold
  and MUST/NEVER used for emphasis.
- A prohibition names what to do instead.
- Make each rule concrete enough to check.
- Group rules under headers and bullets.
- Give a reason where it helps judge when the rule applies. A mechanical
  rule needs none.
- Keep the rule terse and put long examples where they load on demand.

## Size

Aim for under 200 lines a file. Line count is a stand-in for three better
questions:

- How many rules bear on a typical task? Every extra rule in force lowers
  the chance that all are followed.
- How many still oppose what the model does unprompted?
- Which have been broken recently?
