export const meta = {
  name: 'gauntlet-loop',
  description: 'Loop each design lane through a designer and a fresh critic until 10/10 or three rounds, then judge the finals',
  phases: [
    { title: 'Design', detail: 'one designer per lane, revised each round' },
    { title: 'Critique', detail: 'a fresh critic per round, judging the render only' },
    { title: 'Judge', detail: 'rank the finals' },
  ],
}

const MAX_ROUNDS = 3
const TARGET_SCORE = 10

const DESIGN_SCHEMA = {
  type: 'object',
  properties: {
    boards: {
      type: 'array',
      minItems: 1,
      description: 'one board per state to draw, in the order given',
      items: {
        type: 'object',
        properties: {
          state: { type: 'string', description: 'the state this board shows, named as in the states to draw' },
          file: { type: 'string' },
          png: { type: 'string' },
          width: { type: 'integer' },
          height: { type: 'integer' },
        },
        required: ['state', 'file', 'png', 'width', 'height'],
      },
    },
    idea: { type: 'string', description: 'round 1: the lane idea as built, in a short paragraph' },
    changes: { type: 'array', items: { type: 'string' }, description: 'round 2 on: one entry per change made in answer to the critic' },
    declined: { type: 'array', items: { type: 'string' }, description: 'critic points not taken up, each with the reason' },
  },
  required: ['boards', 'idea', 'changes', 'declined'],
}

const CRITIC_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'integer', minimum: 1, maximum: 10 },
    works: { type: 'array', items: { type: 'string' } },
    problems: {
      type: 'array',
      items: {
        type: 'object',
        properties: { issue: { type: 'string' }, where: { type: 'string' }, why: { type: 'string' }, fix: { type: 'string' } },
        required: ['issue', 'where', 'why', 'fix'],
      },
    },
  },
  required: ['score', 'works', 'problems'],
}

const JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    ranking: {
      type: 'array',
      items: {
        type: 'object',
        properties: { lane: { type: 'string' }, best: { type: 'string' }, wrong: { type: 'string' } },
        required: ['lane', 'best', 'wrong'],
      },
    },
    grafts: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['ranking', 'grafts', 'summary'],
}

if (!args.alwaysJudged || args.alwaysJudged.trim() === '') {
  throw new Error('No always-judged criteria were passed')
}
if (!args.criteria || args.criteria.length === 0) {
  throw new Error('The brief names no criteria to judge on')
}

const CRITERIA = `${args.alwaysJudged.trim()}
${args.criteria.map((c) => `- ${c}`).join('\n')}`

const STATES = args.states.map((s) => `- ${s.name}: ${s.when}`).join('\n')

const SETUP = `PRODUCT: ${args.product}

BRIEF: ${args.brief}

BASELINE: the current design is ${args.baseline.file}, rendered at ${args.baseline.png}. Read both.

STATES TO DRAW, one board each:
${STATES}

JUDGED ON:
${CRITERIA}

BOARD FORMAT: Each board is a still: static markup showing one state, with no script logic. ${args.boardFormat}

RENDER: ${args.renderCommand}`

function boardList(design) {
  return design.boards.map((b) => `- ${b.state}: ${b.file}, rendered at ${b.png}`).join('\n')
}

function references(lane) {
  return lane.references.map((r) => `- ${r.app}: ${r.screen}. Image ${r.image} (Read it). Mobbin: ${r.mobbin_url}`).join('\n')
}

function designPrompt(lane, round, prev) {
  const dir = `${args.workDir}/${lane.key}`
  let p = `You are the designer for lane ${lane.key.toUpperCase()}, "${lane.name}", in a design gauntlet for ${args.product}.

${SETUP}

YOUR LANE: ${lane.stance}
It comes from this research pattern: ${lane.pattern}. For ${args.product}: ${lane.forProduct}
Reference screens from the research:
${references(lane)}

For each state, write ${dir}/r${round}-<state>.dc.html and render it to a PNG beside it (create the folder). List every board in boards, in the order of STATES TO DRAW. Look at each PNG as the person using the screen would, and fix whatever falls short of JUDGED ON before you return.
`
  if (round > 1) {
    p += `
Round ${round}. Your previous boards, each to read with its render:
${boardList(prev.design)}
A fresh critic scored them ${prev.critique.score}/10.
Works: ${JSON.stringify(prev.critique.works)}
Problems: ${JSON.stringify(prev.critique.problems)}
Fix every problem or decline it with a reason, and keep what works. Prefer removing to adding. Set idea to your round 1 idea, unchanged.`
  }
  return p
}

function critiquePrompt(lane, design, round, prev) {
  let p = `You are a fresh, demanding design critic: you know only what this prompt tells you. You judge one design for ${args.product}.

BRIEF: ${args.brief}

The design is these boards, one per state:
${boardList(design)}
The current design it should improve on: ${args.baseline.png}.

Judge from the renders alone, as the person using the screen sees them. Check that every state is drawn.

Judge it on:
${CRITERIA}

Score out of 10. Each problem says what is wrong, where, why it matters and the fix, all at the level of what the screen shows and says; exact sizes, colour values and code belong to whoever builds it. Score 10 with an empty problems list exactly when nothing is left to fix.`
  if (prev) {
    p += `

Round ${round}. The previous round's critic raised these problems; say in works which are fixed, and raise any that are not as problems again:
${JSON.stringify(prev.critique.problems)}`
  }
  return p
}

const lanes = await pipeline(args.lanes, async (lane) => {
  const rounds = []
  let prev = null
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const design = await agent(designPrompt(lane, round, prev), { label: `design:${lane.key}:r${round}`, phase: 'Design', schema: DESIGN_SCHEMA })
    if (!design) {
      log(`${lane.key}: designer failed in round ${round}`)
      break
    }
    const critique = await agent(critiquePrompt(lane, design, round, prev), { label: `critic:${lane.key}:r${round}`, phase: 'Critique', schema: CRITIC_SCHEMA })
    rounds.push({ round, design, critique })
    if (!critique) {
      log(`${lane.key}: critic failed in round ${round}`)
      break
    }
    log(`${lane.key} r${round}: ${critique.score}/10`)
    if (critique.score >= TARGET_SCORE) {
      break
    }
    if (round === MAX_ROUNDS) {
      log(`${lane.key}: ended at ${critique.score}/10 after ${MAX_ROUNDS} rounds`)
    }
    prev = { design, critique }
  }
  return { key: lane.key, name: lane.name, rounds }
})

const finished = lanes.filter(Boolean).filter((l) => l.rounds.length > 0)

phase('Judge')
const finals = finished
  .map((l) => {
    const last = l.rounds[l.rounds.length - 1]
    const renders = last.design.boards.map((b) => `  - ${b.state}: ${b.png}`).join('\n')
    return `${l.key.toUpperCase()} · ${l.name} (critic's last score ${last.critique ? last.critique.score : 'none'}/10):\n${renders}`
  })
  .join('\n')
const verdict = await agent(`You are judging the finals of a design gauntlet for ${args.product}. Each lane took a different idea through rounds of critique.

BRIEF: ${args.brief}

Read every final render, one per state:
${finals}
and the current design: ${args.baseline.png}. Judge from the renders alone.

Judge on:
${CRITERIA}

Rank the lanes. For each, say what it does best and what it gets wrong. Then name the ideas from the other lanes the winner should graft in.`, { label: 'judge', phase: 'Judge', schema: JUDGE_SCHEMA })

return { lanes: finished, verdict }
