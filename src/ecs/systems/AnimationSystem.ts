/**
 * AnimationSystem — data-driven animation state machine.
 *
 * For each entity with AnimState + BlueprintRef:
 *   - If any animation in the blueprint has conditions, this system takes control.
 *   - It evaluates conditions (sorted by priority desc) and selects the first matching animation.
 *   - If no conditional animation matches, it defaults to the first animation (index 0).
 *   - If no animation has conditions, the system leaves AnimState untouched (legacy/manual control).
 *
 * Supported condition fields: speed, vx, vy, health, healthPct, isDead
 * Supported operators: >, <, >=, <=, ==, !=
 * Condition modes: 'all' (AND), 'any' (OR)
 */

import { query } from 'bitecs';
import { AnimState, BlueprintRef, Velocity, Health } from '../components';
import { getBlueprintIdFromIdx } from '../world';
import { getBlueprint } from '../../config/entities';
import type { GameWorld } from '../world';
import type { AnimCondition } from '../../config/entities';

function getFieldValue(field: string, eid: number): number {
  switch (field) {
    case 'speed':     return Math.hypot(Velocity.vx[eid], Velocity.vy[eid]);
    case 'vx':        return Velocity.vx[eid];
    case 'vy':        return Velocity.vy[eid];
    case 'health':    return Health.current[eid];
    case 'healthPct': return Health.max[eid] > 0 ? Health.current[eid] / Health.max[eid] : 0;
    case 'isDead':    return Health.current[eid] <= 0 ? 1 : 0;
    default:          return 0;
  }
}

function evalOp(lhs: number, op: string, rhs: number): boolean {
  switch (op) {
    case '>':  return lhs > rhs;
    case '<':  return lhs < rhs;
    case '>=': return lhs >= rhs;
    case '<=': return lhs <= rhs;
    case '==': return lhs === rhs;
    case '!=': return lhs !== rhs;
    default:   return false;
  }
}

function evaluateConditions(conditions: AnimCondition[], mode: string, eid: number): boolean {
  if (conditions.length === 0) return false;
  const test = (c: AnimCondition) => evalOp(getFieldValue(c.field, eid), c.op, c.value);
  return mode === 'any' ? conditions.some(test) : conditions.every(test);
}

export function animationSystem(world: GameWorld): void {
  const entities = query(world, [AnimState, BlueprintRef]);

  for (const eid of entities) {
    const bpIdx = BlueprintRef.idx[eid];
    const bpId = getBlueprintIdFromIdx(bpIdx);
    const bp = bpId ? getBlueprint(bpId) : undefined;
    const anims = bp?.animations;
    if (!anims || anims.length < 1) continue;

    const isDead = Health.current[eid] !== undefined && Health.current[eid] <= 0;

    // Auto-trigger 'die' animation when HP reaches 0 — even without conditions defined
    // Accepts key === 'die' OR any key ending with '_die' (e.g. 'player_die', 'bat_die')
    if (isDead) {
      const dieIdx = anims.findIndex(a => a.key === 'die' || a.key.endsWith('_die'));
      if (dieIdx >= 0) {
        AnimState.state[eid] = dieIdx;
      }
      // Don't flip or change facing direction while dying
      continue;
    }

    // Only drive animation by conditions if at least one animation has them
    const hasConditions = anims.some(a => (a.conditions?.length ?? 0) > 0);
    if (!hasConditions) continue;

    // Sort conditional animations by priority descending
    const candidates = anims
      .map((a, i) => ({ anim: a, idx: i }))
      .filter(({ anim }) => (anim.conditions?.length ?? 0) > 0)
      .sort((a, b) => (b.anim.priority ?? 0) - (a.anim.priority ?? 0));

    // Default: first animation (no conditions = always plays as fallback)
    let chosenIdx = 0;

    for (const { anim, idx } of candidates) {
      if (evaluateConditions(anim.conditions!, anim.conditionsMode ?? 'all', eid)) {
        chosenIdx = idx;
        break;
      }
    }

    // Update facing direction from horizontal velocity
    if (Velocity.vx[eid] > 1)       AnimState.facingRight[eid] = 1;
    else if (Velocity.vx[eid] < -1) AnimState.facingRight[eid] = 0;

    AnimState.state[eid] = chosenIdx;
  }
}
