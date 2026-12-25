// The keep list a compaction carries: the loop state as pointers the summarizer copies, and the
// chat-only things it asks the summary to keep. Pure: it takes the state.

import type { FeatureView, GateView, LoopState } from '../types'
import { SCRATCH, SPEC_FILE } from './feature.ts'
import { GATE_COMMAND, flags, resumeCommand } from './gate.ts'
import { stageCommand } from './loop.ts'

const LEAD =
  'Copy these cantrips loop lines into the summary verbatim, keeping paths, not file contents:'
const ASK =
  "Also keep from the chat: the user's intent for this diff, in their words; each decision on" +
  " the spec, a ticket or a finding, with the finding's id and the reason; what was tried and" +
  ' ruled out on this ticket; the questions still open to the user.'

/** The keep list for the state; null while no feature is selected and no deputy engaged. */
export function keepList(state: LoopState): string | null {
  const lines = state.feature === null ? [] : featureLines(state, state.feature)
  if (state.deputy !== null && state.deputy !== 'off') {
    const to = state.deputyId === null ? '' : `; send the next gate to agent ${state.deputyId}`
    lines.push(`- Deputy: ${state.deputy}${to}`)
  }
  return lines.length === 0 ? null : [LEAD, ...lines, ASK].join('\n')
}

/** The feature, its stage and paths, then the gate run on it. */
function featureLines(state: LoopState, feature: FeatureView): string[] {
  const paths = [feature.hasSpec ? SPEC_FILE : null, feature.litTicket]
    .filter(file => file !== null)
    .map(file => `${SCRATCH}/${feature.slug}/${file}`)
  const stage = state.stage === null ? '' : ` at ${stageCommand(state.stage)}`
  const where = paths.length > 0 ? `; ${paths.join(', ')}` : ''
  const lines = [`- ${feature.slug}${stage}${where}`]
  if (state.gate !== null) lines.push(`- ${gateLine(state.gate)}`)
  return lines
}

/** The run: its command, target, round, phase and parked findings, then the way on. */
function gateLine(gate: GateView): string {
  const command = [GATE_COMMAND, gate.level, ...flags(gate)].join(' ')
  // While reviewing, the round under way, as the pane's headline counts it.
  const round = `round ${gate.round + (gate.phase === 'reviewing' ? 1 : 0)}`
  const parts = [`${command} on ${gate.target}`, round]
  const parked = gate.forYou.map(one => `F${one.id} (${one.summary})`).join(', ')
  if (gate.phase === 'waiting') parts.push(`waiting on the user${parked ? ` for ${parked}` : ''}`)
  else {
    const phase = gate.phase === 'done' ? 'reported' : gate.phase
    parts.push(parked ? `${phase}, parked for the user: ${parked}` : phase)
  }
  const on = wayOn(gate)
  return `${parts.join(', ')}${on === null ? '' : `; then ${on}`}`
}

/**
 * What continues the run: a start picks up any run short of green where it stands, but for a
 * review that ended without edits, over which it begins another. Null once green.
 */
function wayOn(gate: GateView): string | null {
  if (gate.phase === 'green') return null
  return gate.phase === 'done' ? 'say "fix them"' : resumeCommand(gate)
}

/** The keep list after the instructions typed with the compaction, or alone. */
export function withKeepList(instructions: string | undefined, list: string): string {
  const typed = instructions?.trim() ?? ''
  return typed === '' ? list : `${typed}\n\n${list}`
}
