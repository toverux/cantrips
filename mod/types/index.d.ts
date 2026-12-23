// The loop panel's state contract: the values the module keeps in `$.state`, declared under the
// plugin's name, and the types the pure core and the module share.

export type Stage =
  | 'grilling'
  | 'spec'
  | 'tickets'
  | 'implement'
  | 'simplify'
  | 'review'
  | 'commit'
  | 'compound'

export type Ticket = {
  /** The file name, `NN-<slug>.md`. */
  file: string
  /** The `NN` the file name opens with. */
  number: string
  /** The heading, its `NN:` or `NN —` prefix dropped. */
  title: string
  /**
   * The ticket numbers the "Blocked by" prose names; the feature view keeps those of the folder's
   * unresolved tickets.
   */
  blockedBy: string[]
  /** Whether a `Status: resolved` line stands under the title. */
  isResolved: boolean
  criteriaDone: number
  criteriaTotal: number
}

export type FeatureView = {
  slug: string
  hasSpec: boolean
  /** Dated lines under the spec's comments heading. */
  annotations: number
  tickets: Ticket[]
  /** The ticket file the session selected last, when it is one of the tickets. */
  litTicket: string | null
}

/** What the store keeps per repository root and feature slug. */
export type FeatureRecord = {
  /** The session that last worked on the feature. */
  session: string
  /** The stage the feature reached. */
  stage: Stage | null
  trail: Stage[]
  /** The ticket file the session selected last; absent from a record written before it was kept. */
  ticket?: string | null
  /** When the session last selected the feature or changed its stage, in epoch milliseconds. */
  touchedAt: number
}

/** One feature in flight, as the session-start list draws it. */
export type FlightRow = {
  slug: string
  stage: Stage | null
  /** The later of the store's last touch and the folder's newest file; 0 with neither. */
  touchedAt: number
  hasSpec: boolean
  tickets: number
  /** The stored ticket's number, while its file stands unresolved. */
  ticket: string | null
  /** The session a Resume press reopens; null where none is known or it is this one. */
  resume: string | null
}

/** Where an agent's loop stands: the engine's own `AgentStatus`, restated since this contract may import nothing. */
export type AgentStatus = 'pending' | 'running' | 'waiting' | 'idle' | 'completed' | 'failed' | 'killed'

/** A cantrips sub-agent, known by its scoped plugin name on spawn. */
export type AgentRole = 'finder' | 'verifier' | 'arbiter' | 'deputy'

/** One cantrips sub-agent of the session, from its spawn on. */
export type AgentRun = {
  /** The id the engine's agent list gives it. */
  id: string
  role: AgentRole
  /** The spawns of a group made while one of it had not ended share a batch. */
  batch: number
  /** The list's status at its last read; a run the list dropped is `completed`. */
  status: AgentStatus
  /** When its spawn was seen, in `$.clock.now()` milliseconds. */
  startedAt: number
  /** When it last began running; null while it does not run. */
  runningSince: number | null
  /** When it was first seen ended; null while it has not. */
  endedAt: number | null
  /** Whether the engine's agent list still holds it, which a view of it needs. */
  isListed: boolean
}

/** The deputy's mode, as the model reports it through the loop tool. */
export type DeputyMode = 'off' | 'deciding' | 'advisor'

/** What a gate run is doing, as the script recorded it at its last save. */
export type GatePhase = 'reviewing' | 'fixing' | 'waiting' | 'green' | 'stopped' | 'done'

/** The findings by where they stand; each finding counts once. */
export type GateCounts = {
  /** Fixed, or settled with no change or by a spec route. */
  done: number
  skipped: number
  declined: number
  /** Parked for the user, a reverted batch counting once. */
  forYou: number
  queued: number
  /**
   * Shown with no outcome yet and not queued: a report's findings, a one-shot fix's pending ones;
   * and under `--fsd` the questions of worth parked for the arbiter.
   */
  open: number
  /** Held back over a report's cap. */
  held: number
}

/** A `/ca-review` run, as its state file records it. */
export type GateView = {
  level: string
  mode: string
  /** A `--loop` run the user handed over with `--fsd`. */
  isAutonomous: boolean
  target: string
  phase: GatePhase
  /** The rounds a `--loop` run reported; 0 before its first and in any other mode. */
  round: number
  counts: GateCounts
  verdicts: { confirmed: number; plausible: number; unverified: number; refuted: number }
  /** The finding ids queued, the batch in flight at their head. */
  queue: number[]
  /** The parked findings waiting on the user, with their summaries, by id. */
  forYou: { id: number; summary: string }[]
  stop: { condition: string; tripped: string } | null
}

export type LoopState = {
  /** The session's id, as the store keys it. */
  session: string | null
  /** The session's project root, once read. */
  root: string | null
  /** Whether the root holds the loop config or a feature folder. */
  isLoopRepo: boolean
  /** Whether one of the plugin's skills expanded in this session. */
  sawSkill: boolean
  stage: Stage | null
  /** When the current stage began, in `$.clock.now()` milliseconds. */
  stageSince: number | null
  /** The stages visited for the feature in view, in the order first entered. */
  trail: Stage[]
  /** The stages entered before the session selected a feature, which join the first it selects. */
  pending: Stage[]
  /** The feature folder the session selected last, through the loop tool or its record. */
  touched: string | null
  /** A plugin skill outside the eight stages, while its turn runs. */
  activity: string | null
  feature: FeatureView | null
  /** Every feature in flight under the scratch folder, the last touched first. */
  inFlight: FlightRow[]
  /** What a rejected Resume press did instead, on its feature's row. */
  resumeNote: { slug: string; text: string } | null
  /** The cantrips sub-agents of the session, in spawn order. */
  agents: AgentRun[]
  /**
   * The roles offered to the model, as agent types without the plugin's scope, a trailing colon
   * taking a whole folder; every other role stays out of its agent listing.
   */
  offered: string[]
  /** The deputy's mode as the model last reported it; null before a report. */
  deputy: DeputyMode | null
  /** The engaged deputy's agent id: its latest spawn, cleared by a report of off. */
  deputyId: string | null
  /** Why the engine refused to show an agent's conversation, on that agent's row. */
  viewNote: { id: string; text: string } | null
  /** The gate's state file, as the script's start call printed it; null before one was seen. */
  gatePath: string | null
  /** The run that file holds; null where it is unread, gone or lacks a field the pane reads. */
  gate: GateView | null
}

declare module 'claude-code' {
  interface PluginState {
    cantrips: { loop: Shaped<LoopState> }
  }
}
