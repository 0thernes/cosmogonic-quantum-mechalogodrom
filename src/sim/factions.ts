/**
 * Faction archetypes (CONTRACTS V9 — "more things, not just Shoggoths and Puppeteers").
 *
 * Eight cosmic-horror/cosmogonic kinds, and — the point of the exercise — EACH thinks with a
 * DIFFERENT pre-2016 AI technique from {@link './ai/brains'}, so they behave recognizably unlike
 * one another even though they share the same percepts:
 *
 *   Watchers   → finite-state machine     (reactive sentry)
 *   Weavers    → behaviour-tree           (prioritised maintenance)
 *   Wardens    → utility / needs scoring  (deliberative argmax)
 *   Heralds    → GOAP-flavoured planning  (means-end: gather then commune)
 *   Leviathans → rule/expert system       (apex predator priorities)
 *   SwarmMinds → boids/flocking heuristics (cohesion-seeking)
 *   Oracles    → Markov chain             (seeded, oblique, prophetic)
 *   Devourers  → tiny fixed-weight MLP    (learned-shaped hunger)
 *
 * `decideFaction` is a PURE function of (faction, percept, rng) → an {@link Intent}; the seeded
 * Markov/fixed-MLP weights are built ONCE at module load from a fixed seed (no per-call alloc, no
 * clock). Leaf module (depends only on Rng + the leaf brains.ts), so it stays acyclic + testable.
 * The composition root assigns a faction per entity (e.g. from its genome) and translates the
 * returned intent into steering — but that wiring is the integrator's, kept out of this leaf.
 */
import type { Rng } from '../math/rng';
import { mulberry32 } from '../math/rng';
import { utilityPick, fsmStep, TinyMLP, MarkovChain, type FsmEdge } from './ai/brains';

/** What an organism wants to do this tick — the common output vocabulary across all factions. */
export const INTENTS = [
  'wander',
  'seek',
  'flee',
  'gather',
  'socialize',
  'hunt',
  'guard',
  'rest',
] as const;
export type Intent = (typeof INTENTS)[number];

/** The classical-AI technique a faction's mind is built on. */
type FactionTechnique =
  'fsm' | 'behaviortree' | 'utility' | 'goap' | 'rule' | 'boids' | 'markov' | 'mlp';

/** A faction's economy posture in the social web (extends the titan {energy,matter,entropy}). */
type EconomyRole = 'producer' | 'consumer' | 'predator' | 'broker' | 'catalyst';

/** Normalized [0,1] world readings an organism's mind reacts to. */
export interface FactionPercept {
  /** Nearby danger. */
  threat: number;
  /** Local crowding. */
  crowd: number;
  /** Own energy reserve. */
  energy: number;
  /** Fraction of nearby kin. */
  kin: number;
  /** Nearby exploitable resource. */
  resource: number;
  /** Unexpectedness of the surroundings. */
  novelty: number;
}

interface FactionArchetype {
  id: number;
  name: string;
  technique: FactionTechnique;
  /** Identity hue [0,1). */
  hue: number;
  /** Base aggression / sociality [0,1] — colour the techniques' thresholds. */
  aggression: number;
  sociality: number;
  economyRole: EconomyRole;
  blurb: string;
}

/** The eight archetypes. Order is the contract — `id` indexes this array. */
export const FACTIONS: readonly FactionArchetype[] = [
  {
    id: 0,
    name: 'Watchers',
    technique: 'fsm',
    hue: 0.58,
    aggression: 0.3,
    sociality: 0.2,
    economyRole: 'broker',
    blurb: 'Sentinels that snap between watch, pursue, and guard.',
  },
  {
    id: 1,
    name: 'Weavers',
    technique: 'behaviortree',
    hue: 0.83,
    aggression: 0.25,
    sociality: 0.7,
    economyRole: 'producer',
    blurb: 'Tend the web: feed first, then bind kin together.',
  },
  {
    id: 2,
    name: 'Wardens',
    technique: 'utility',
    hue: 0.12,
    aggression: 0.5,
    sociality: 0.4,
    economyRole: 'broker',
    blurb: 'Weigh every need and do the most valuable thing.',
  },
  {
    id: 3,
    name: 'Heralds',
    technique: 'goap',
    hue: 0.45,
    aggression: 0.35,
    sociality: 0.6,
    economyRole: 'catalyst',
    blurb: 'Plan means to ends — gather power, then commune.',
  },
  {
    id: 4,
    name: 'Leviathans',
    technique: 'rule',
    hue: 0.0,
    aggression: 0.9,
    sociality: 0.1,
    economyRole: 'predator',
    blurb: 'Apex rules: when prey is near, the rest is noise.',
  },
  {
    id: 5,
    name: 'SwarmMinds',
    technique: 'boids',
    hue: 0.66,
    aggression: 0.2,
    sociality: 0.95,
    economyRole: 'consumer',
    blurb: 'No leader — cohere, align, and move as one.',
  },
  {
    id: 6,
    name: 'Oracles',
    technique: 'markov',
    hue: 0.75,
    aggression: 0.3,
    sociality: 0.5,
    economyRole: 'catalyst',
    blurb: 'Walk a chain only they can read; act obliquely.',
  },
  {
    id: 7,
    name: 'Devourers',
    technique: 'mlp',
    hue: 0.02,
    aggression: 0.8,
    sociality: 0.3,
    economyRole: 'predator',
    blurb: 'A small wired hunger that maps the world to appetite.',
  },
];

/** Faction count. */
export const FACTION_COUNT = FACTIONS.length;

const intentIndex = (i: number): Intent =>
  INTENTS[((i % INTENTS.length) + INTENTS.length) % INTENTS.length] ?? 'wander';

// ── Fixed, deterministic weights built ONCE at module load (no per-call alloc) ──

/** Devourers' tiny predatory net: 6 percepts → 6 hidden → 4 appetite outputs. Fixed seed. */
const DEVOURER_NET = (() => {
  const rng = mulberry32(0xde7011); // fixed → identical every run
  const w = new Float32Array(TinyMLP.weightCount(6, 6, 4));
  for (let i = 0; i < w.length; i++) w[i] = rng() * 2 - 1;
  return new TinyMLP(6, 6, 4, w);
})();
const DEVOURER_IN = new Float32Array(6);
const DEVOURER_HIDDEN = new Float32Array(6);
const DEVOURER_OUT = new Float32Array(4);
/** Devourer output index → intent. */
const DEVOURER_INTENTS: readonly Intent[] = ['hunt', 'seek', 'gather', 'flee'];

/** Preallocated scratch buffers keeping {@link decideFactionInto} 100% allocation-free. */
const UTILITY_SCORES = new Float64Array(8);
const WATCH_SIGNAL_SCRATCH: WatchSignal = { threat: 0, novelty: 0, energy: 0 };

/** Result of a single faction decision (`intent` + next persistent FSM state). */
export interface FactionDecision {
  intent: Intent;
  nextState: number;
}

const DECIDE_SCRATCH: FactionDecision = { intent: 'wander', nextState: 0 };

/** Oracles' Markov chain over the 8 intents, with a fixed seeded transition matrix. */
const ORACLE_CHAIN = (() => {
  const rng = mulberry32(0x0deac1e);
  const n = INTENTS.length;
  const w = new Float32Array(n * n);
  for (let i = 0; i < w.length; i++) w[i] = rng();
  return new MarkovChain(n, w);
})();

/** Watchers' FSM edges over a coarse signal derived from the percept. */
interface WatchSignal {
  threat: number;
  novelty: number;
  energy: number;
}
const WATCHER_EDGES: readonly FsmEdge<WatchSignal>[] = [
  { from: 0, to: 2, guard: (s) => s.threat > 0.55 }, // watch → guard
  { from: 0, to: 1, guard: (s) => s.novelty > 0.6 }, // watch → seek
  { from: 0, to: 3, guard: (s) => s.energy < 0.3 }, // watch → rest
  { from: 2, to: 0, guard: (s) => s.threat <= 0.4 }, // guard → watch
  { from: 1, to: 0, guard: (s) => s.novelty <= 0.4 }, // seek → watch
  { from: 3, to: 0, guard: (s) => s.energy > 0.55 }, // rest → watch
];
/** Watcher FSM state → intent. */
const WATCH_STATE_INTENT: readonly Intent[] = ['guard', 'seek', 'guard', 'rest'];

/**
 * Decide a faction member's intent from its percept, writing directly into `out`. Pure +
 * deterministic given `rng` state. Truly allocation-free across all 8 faction techniques
 * (reuses module-level scratch for Watchers FSM signal, Wardens utility vector, and Devourers
 * MLP input/hidden/output). O(small).
 */
export function decideFactionInto(
  out: FactionDecision,
  factionId: number,
  p: FactionPercept,
  rng: Rng,
  fsmState = 0,
): FactionDecision {
  const f = FACTIONS[((factionId % FACTION_COUNT) + FACTION_COUNT) % FACTION_COUNT];
  if (!f) {
    out.intent = 'wander';
    out.nextState = 0;
    return out;
  }

  switch (f.technique) {
    case 'fsm': {
      WATCH_SIGNAL_SCRATCH.threat = p.threat;
      WATCH_SIGNAL_SCRATCH.novelty = p.novelty;
      WATCH_SIGNAL_SCRATCH.energy = p.energy;
      const next = fsmStep(fsmState, WATCHER_EDGES, WATCH_SIGNAL_SCRATCH);
      out.intent = WATCH_STATE_INTENT[next] ?? 'guard';
      out.nextState = next;
      return out;
    }
    case 'behaviortree': {
      // Selector: survive → tend kin → explore (Weavers maintain the web).
      out.nextState = fsmState;
      if (p.energy < 0.4) out.intent = 'gather';
      else if (p.crowd > 0.5 || p.kin > 0.4) out.intent = 'socialize';
      else out.intent = 'seek';
      return out;
    }
    case 'utility': {
      // Score every intent from the percept + faction disposition; argmax (Wardens deliberate).
      UTILITY_SCORES[0] = 0.15 + p.novelty * 0.2; // wander
      UTILITY_SCORES[1] = p.novelty * 0.6 + p.resource * 0.2; // seek
      UTILITY_SCORES[2] = p.threat * (1 - f.aggression); // flee
      UTILITY_SCORES[3] = (1 - p.energy) * 0.9 + p.resource * 0.3; // gather
      UTILITY_SCORES[4] = p.crowd * f.sociality; // socialize
      UTILITY_SCORES[5] = p.resource * f.aggression * 0.5; // hunt (driven by prey/resource × aggression)
      UTILITY_SCORES[6] = p.threat * (0.4 + f.aggression * 0.4); // guard
      UTILITY_SCORES[7] = (1 - p.energy) * 0.2 + (p.threat < 0.2 ? 0.2 : 0); // rest
      out.intent = intentIndex(utilityPick(UTILITY_SCORES));
      out.nextState = fsmState;
      return out;
    }
    case 'goap': {
      // Means-end (Heralds): goal = commune; precondition = enough energy. Plan one step.
      out.nextState = fsmState;
      if (p.threat > 0.7) out.intent = 'flee';
      else if (p.energy < 0.5)
        out.intent = 'gather'; // satisfy precondition
      else out.intent = 'socialize'; // goal reached → commune
      return out;
    }
    case 'rule': {
      // Apex predator priorities (Leviathans): prey > resource > territory; never flee.
      out.nextState = fsmState;
      if (p.resource > 0.4 || p.crowd > 0.5) out.intent = 'hunt';
      else if (p.energy < 0.35) out.intent = 'gather';
      else if (p.novelty > 0.6) out.intent = 'seek';
      else out.intent = 'guard';
      return out;
    }
    case 'boids': {
      // Flock (SwarmMinds): cohere toward kin/crowd unless real danger scatters them.
      out.nextState = fsmState;
      if (p.threat > 0.75) out.intent = 'flee';
      else if (p.crowd > 0.35 || p.kin > 0.3) out.intent = 'socialize';
      else out.intent = 'seek'; // cohere toward distant others
      return out;
    }
    case 'markov': {
      // Oracles walk a seeded chain; current state biased by novelty so they read the "omens".
      const start = Math.min(INTENTS.length - 1, Math.floor(p.novelty * INTENTS.length));
      const next = ORACLE_CHAIN.next(start, rng);
      out.intent = intentIndex(next);
      out.nextState = fsmState;
      return out;
    }
    case 'mlp': {
      // Devourers: a fixed wired hunger maps percepts → appetite; argmax output → intent.
      DEVOURER_IN[0] = p.threat;
      DEVOURER_IN[1] = p.crowd;
      DEVOURER_IN[2] = p.energy;
      DEVOURER_IN[3] = p.kin;
      DEVOURER_IN[4] = p.resource;
      DEVOURER_IN[5] = p.novelty;
      DEVOURER_NET.forward(DEVOURER_IN, DEVOURER_HIDDEN, DEVOURER_OUT);
      const k = utilityPick(DEVOURER_OUT);
      out.intent = DEVOURER_INTENTS[k] ?? 'hunt';
      out.nextState = fsmState;
      return out;
    }
    default:
      out.intent = 'wander';
      out.nextState = fsmState;
      return out;
  }
}

/**
 * Decide a faction member's intent from its percept. Pure + deterministic given `rng` state.
 * `fsmState` is an optional persistent FSM state (Watchers) the caller threads across frames; pass
 * 0 for stateless use. Returns a fresh decision object for callers that retain results across calls;
 * hot loops should use {@link decideFactionInto} for zero heap allocation. O(small).
 */
export function decideFaction(
  factionId: number,
  p: FactionPercept,
  rng: Rng,
  fsmState = 0,
): { intent: Intent; nextState: number } {
  decideFactionInto(DECIDE_SCRATCH, factionId, p, rng, fsmState);
  return { intent: DECIDE_SCRATCH.intent, nextState: DECIDE_SCRATCH.nextState };
}

/** Shared readout for {@link intentSteerXZ} — the caller must consume `.x`/`.z` before the next call
 *  (it does, synchronously). Reusing it keeps the hot per-entity faction step allocation-free. */
const STEER_SCRATCH = { x: 0, z: 0 };

/**
 * Map a faction Intent to planar steering impulse. Pure in its inputs and allocation-free (ADR 0016):
 * writes into (and returns) the shared {@link STEER_SCRATCH} readout rather than a fresh literal, so
 * the sole hot caller (`EntityManager.applyAmbientSocial`, once per entity per frame) pays no GC. The
 * returned values are byte-identical to the old per-case literals — same operands, same order.
 */
export function intentSteerXZ(
  intent: Intent,
  toCrowdX: number,
  toCrowdZ: number,
  toKinX: number,
  toKinZ: number,
  awayX: number,
  awayZ: number,
): { x: number; z: number } {
  let x: number;
  let z: number;
  switch (intent) {
    case 'socialize':
      x = toKinX * 0.75 + toCrowdX * 0.45;
      z = toKinZ * 0.75 + toCrowdZ * 0.45;
      break;
    case 'seek':
      x = toCrowdX * 0.9 + toKinX * 0.25;
      z = toCrowdZ * 0.9 + toKinZ * 0.25;
      break;
    case 'hunt':
      x = toCrowdX * 1.15 - toKinX * 0.25;
      z = toCrowdZ * 1.15 - toKinZ * 0.25;
      break;
    case 'gather':
      x = toKinX * 0.65 + toCrowdX * 0.35;
      z = toKinZ * 0.65 + toCrowdZ * 0.35;
      break;
    case 'guard':
      x = toKinX * 0.5 - awayX * 0.15;
      z = toKinZ * 0.5 - awayZ * 0.15;
      break;
    case 'flee':
      x = awayX * 1.1;
      z = awayZ * 1.1;
      break;
    case 'rest':
      x = toKinX * 0.15;
      z = toKinZ * 0.15;
      break;
    case 'wander':
    default:
      x = toCrowdX * 0.2;
      z = toCrowdZ * 0.2;
      break;
  }
  STEER_SCRATCH.x = x;
  STEER_SCRATCH.z = z;
  return STEER_SCRATCH;
}
