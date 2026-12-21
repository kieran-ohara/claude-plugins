---
name: gauntlet-research
description: Run gauntlet research on Mobbin - turn a brief into weighted research tracks, search Mobbin for real product screens with one agent per track, and lay the plan and findings out as boards on the canvas. Use when the user asks for gauntlet research, precedent research, "what do other apps do for X", or wants Mobbin screens gathered against a brief.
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

Then run one quick test download before planning: a single Mobbin
`search_screens` call with `limit: 1`, and download that result's `image_url`
to a scratch directory. If the download fails, stop and report it. Searches
still work without the domain, so a run that skips this check only finds out
at step 4, after every agent has spent its searches.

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

Add new boards only. Never move or edit an existing board.

## 3. Search

Dispatch one agent per track, in one message so they run in parallel. Give
each agent its track's board content, the brief's one-line intent, the shared
rules below verbatim, and the absolute path to
`${CLAUDE_PLUGIN_ROOT}/skills/gauntlet-research/findings-template.md` (this
skill's own directory if that variable is unset).

### Shared rules

- **Fixed search settings.** Every `search_screens` call uses `mode: deep`,
  `limit: 20`, `image_format: jpg`, `output_destination: design_tool`, and the
  same `task_intent` across all agents. Platform is whatever the track names.
- **One idea per query.** A screen type plus the kind of app; no stacked
  elements, no style words. Search two ideas separately.
- **A cap of 12 searches** per agent.
- **Look at every image.** Judge a screen by what the preview shows, not by
  its title, tags or app name.
- **Prefer screens inside a real product** (a dashboard, an inbox, a settings
  page in use) over marketing pages, landing pages and app store art.
- **Keep 6 to 12 screens per track, and up to 4 per pattern.**
- **The "likely in" apps are guesses.** Search for the pattern, not the app;
  most named apps never surface.
- **Low-resolution previews cannot confirm fine details** - tabular numerals,
  exact type weights, hairline borders. Note them as unconfirmed.
- **Pass Mobbin's `ai_usage_notice` on word for word**, as its own block, and
  likewise any Mobbin access error.
- Write findings in the shared format in `findings-template.md`.

## 4. Build the findings

1. **Download the high-resolution images** from each kept screen's
   `image_url` (the inline previews are too small), shrink them to about
   1200px on the long edge, and add them to the canvas. Image URLs expire
   after 30 days, so never link to them; link to `mobbin_url`.
2. **One findings board under each track board**, in this order:
   - Answers, each with its confidence
   - Patterns, each with its "For `<product>`" line and its screen images,
     every image linked to its `mobbin_url`
   - "Not found"
   - "Not this"
3. **A short summary across the tracks**: what they say together, and which
   questions had no precedent.

Count the screens kept per track from the agents' findings and report the
count. Do not estimate it.

## 5. Rules learned

- Do not trust the "likely in" app guesses. Most named apps never surfaced in
  past runs; the agent rules above search for patterns for this reason.
- Notes made from low-resolution previews cannot confirm fine details such as
  tabular numerals. Say so on the board wherever a finding rests on one.
- Never move or edit existing boards; add new ones.
- Count the screens kept rather than estimating.
