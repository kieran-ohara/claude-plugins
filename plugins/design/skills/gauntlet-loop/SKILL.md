---
name: gauntlet-loop
description: Build design lanes from gauntlet research, loop each past a fresh critic, and lay every round out on the canvas.
disable-model-invocation: true
allowed-tools: Read, Write, Bash, Workflow, AskUserQuestion
---

# Gauntlet loop

Build design lanes from what `/gauntlet-research` found and run each lane
past a **fresh critic**: a new agent every round, which judges the renders
alone and never sees the designer's reasoning.

`<product>` is the product the research names.

## 1. Read the research

Read the canvas page the research is on: its overview, track boards, findings
boards and summary, and the designs already on the page. The current design
of the screen in question is the **baseline**.

The step is done when you can name every pattern with its "For `<product>`"
line, and the baseline board.

## 2. Propose the lanes

Propose 3 to 5 lanes, lettered A, B, C. Each lane is one idea a designer can
build, taken from the research: a pattern, or an idea `<product>` is already
betting on that the research listed under "Not found". Each lane carries:

- a name and a one-paragraph stance
- the pattern it comes from, with its "For `<product>`" line
- its reference screens, each with its `mobbin_url`

Propose the **states** every lane draws, one board each, from what the
brief and the research question cover. Often that is one state; a brief
about what a screen shows in different situations has one state per
situation, each with when it shows.

Every board is a **still**: static markup showing one state.

Show the lanes and the states to the user and wait for them to confirm, drop
or add. The step is done when the user has confirmed both lists.

## 3. Prepare the run

Make a work directory in the scratchpad and put in it:

- **The baseline**: its board source and a PNG render of it.
- **Each lane's reference screens** as local images.

Then write the run's inputs:

- `brief`: one paragraph on what the screen is for, who uses it and the
  brief's rules.
- `alwaysJudged`: the text of `always-judged-criteria.md`, beside this
  file, passed unchanged. Every run judges on it.
- `criteria`: what the brief asks the critic to judge, at the level of what
  the screen shows and says. A brief that names nothing to judge stops the
  skill here: tell the user, and ask for criteria.
- `boardFormat`: the canvas's rules for a board file that is a still,
  short enough for a designer to follow.
- `renderCommand`: how to render a board to a PNG at its size with a headless
  browser, loading whatever the board loads on the canvas (its runtime
  script, say), so the render matches the canvas. Rendering the baseline
  proves it works. Anything the command needs, such as a local server, stays
  up until the workflow returns.

The step is done when the baseline PNG and every reference image are on
disk and every input is written.

## 4. Run the loop

Run the Workflow tool with `scriptPath`
`${CLAUDE_PLUGIN_ROOT}/skills/gauntlet-loop/scripts/gauntlet-loop.js` (this
skill's own directory if that variable is unset). Invoking this skill is the
user's opt-in to the workflow. Pass `args`:

```json
{
  "product": "<product>",
  "workDir": "<work directory>",
  "brief": "...",
  "alwaysJudged": "<always-judged-criteria.md, unchanged>",
  "criteria": ["..."],
  "states": [{ "name": "...", "when": "..." }],
  "boardFormat": "...",
  "renderCommand": "...",
  "baseline": { "file": "<board source>", "png": "<render>" },
  "lanes": [
    {
      "key": "a",
      "name": "...",
      "stance": "...",
      "pattern": "...",
      "forProduct": "...",
      "references": [{ "app": "...", "screen": "...", "mobbin_url": "...", "image": "<local path>" }]
    }
  ]
}
```

It returns every round's boards (one per state, in the order given) and
critique for each lane, and a verdict ranking the finals. The step is done
when the workflow returns.

## 5. Lay it out on the canvas

Add to the research's page, in free space. Add new boards only; never move
or edit an existing board.

- **A title note** naming the question and the number of lanes, and **a
  method sticky** beside it with the baseline, the stop rule from the script
  and the criteria.
- **One row per lane**, rounds left to right, each round's boards stacked
  in state order.
- **Under each round's boards, a designer sticky**: "DESIGNER · A round 2 ·
  `<name>`", then the idea in round 1, or the numbered changes and anything
  declined after that.
- **Beside each round's first board, a critic sticky**: "CRITIC · A round 2 ·
  8/10", then "Works:" as a list and "Problems:" numbered, each as issue,
  where, why and fix. At 10/10 the problems read "Nothing more to add."
- **A verdict sticky** at the end of the first row: the ranking, what each
  lane does best and gets wrong, and the grafts.

The step is done when every round of every lane has all its boards and both
stickies, and the verdict is placed.

## 6. Report

Give the user each lane's score by round, the verdict's ranking and grafts,
and a link to the page.
