---
name: gauntlet-research
description: Gauntlet research - find precedent on Mobbin for a brief's design questions and lay the plan and findings out on the canvas. Use when the user asks for gauntlet research, or for precedent from other apps against a brief.
allowed-tools: Read, Write, Bash, Agent, AskUserQuestion
---

# Gauntlet research

Answer a brief's design questions with precedent from real products on Mobbin,
and put the plan and the findings on the canvas the brief belongs to.

The product the research serves is named in the brief. Everywhere below,
`<product>` means that name.

## 1. Set-up check

Say this up front, before anything else:

> mobbin.com must be an allowed domain, or no screens can be downloaded.

Then run one test download: a single Mobbin `search_screens` call with
`limit: 1`, and download that result's `image_url` to a scratch directory.
Searches work without the domain and only downloads fail, so this is the one
check that catches it before the agents spend their searches. The step is done
when the image file is on disk; if the download fails, stop and report it.

## 2. Plan

Write the plan before any search.

1. **Read the brief or doc that drives the question, and the canvas page it
   belongs to.** The page shows what is already settled and which boards
   already exist.
2. **Split the question into tracks, weighted by priority** (high, medium,
   low). Each track gets:
   - 2 to 5 questions
   - about 3 to 7 searches, each with the apps likely to show it
   - "A good find": what a screen must show to count
   - "Not this": what looks close but does not answer the question
3. **Put the plan on the canvas as boards**: one overview board listing the
   tracks with their weights, plus one board per track holding its questions,
   searches, "a good find" and "not this".

The step is done when the overview board and every track board are on the
canvas.

## 3. Search

Dispatch one agent per track, in one message so they run in parallel. Give
each agent its track's board content, the brief's one-line intent, the shared
rules below verbatim, and the absolute path to
`${CLAUDE_PLUGIN_ROOT}/skills/gauntlet-research/findings-template.md` (this
skill's own directory if that variable is unset).

The step is done when every agent has returned findings in the template's
format.

### Shared rules

- **Fixed search settings.** Every `search_screens` call uses `mode: deep`,
  `limit: 20`, `image_format: jpg`, `output_destination: design_tool`, and the
  same `task_intent` across all agents. Platform is whatever the track names.
- **One idea per query**: a screen type plus the kind of app. A second idea
  gets its own search.
- **A cap of 12 searches** per agent.
- **Look at every image** before keeping or rejecting its screen.
- **Prefer in-product screens** (a dashboard, an inbox, a settings page in
  use) over marketing pages, landing pages and app store art.
- **Keep 6 to 12 screens per track, and up to 4 per pattern.**
- **Search for the pattern, and treat the "likely in" apps as guesses.** Most
  named apps never surfaced in past runs.
- **Mark fine details as unconfirmed** - tabular numerals, exact type weights,
  hairline borders. Low-resolution previews cannot confirm them.
- **Return Mobbin's `ai_usage_notice`, and any Mobbin access error, word for
  word** in the findings, so it reaches the user unchanged.

## 4. Build the findings

1. **Download the high-resolution images** from each kept screen's
   `image_url`, shrink them to about 1200px on the long edge, and add them to
   the canvas.
2. **One findings board under each track board**, in this order:
   - Answers, each with its confidence
   - Patterns, each with its "For `<product>`" line and its screen images,
     every image linked to its `mobbin_url`, and any unconfirmed detail marked
     as such
   - "Not found"
   - "Not this"
3. **A short summary across the tracks**: what they say together, and which
   questions had no precedent.
4. **Report the screens kept per track**, counted from the findings.

The step is done when every track has a findings board, the summary is
written, and the counts are reported alongside the Mobbin usage notice.

## 5. Rules learned

- **Add new boards only.** Never move or edit an existing board.
- **Count the screens kept** from the findings rather than estimating.
