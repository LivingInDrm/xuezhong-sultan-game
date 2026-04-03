import { GameState, Ending, EndingCondition, EndingResult, EndingRank, MetaState } from '@/types/game';
import { endings, getEndingById } from '@/data/endings';

// ---------------------------------------------------------------------------
// Operator helper: compare a numeric or string left-hand value against the
// condition value using the condition's operator.
// ---------------------------------------------------------------------------
function applyOperator(
  lhs: number | string | boolean,
  operator: EndingCondition['operator'],
  rhs: number | string | boolean,
): boolean {
  switch (operator) {
    case '>':
      return (lhs as number) > (rhs as number);
    case '<':
      return (lhs as number) < (rhs as number);
    case '=':
      // eslint-disable-next-line eqeqeq
      return lhs == rhs;
    case '>=':
      return (lhs as number) >= (rhs as number);
    case '<=':
      return (lhs as number) <= (rhs as number);
    case '!=':
      // eslint-disable-next-line eqeqeq
      return lhs != rhs;
    case 'includes':
      // lhs should be an array-like string or the rhs is a substring
      if (typeof lhs === 'string') return lhs.includes(String(rhs));
      return false;
    case 'not_includes':
      if (typeof lhs === 'string') return !lhs.includes(String(rhs));
      return true;
    default:
      return false;
  }
}

// ---------------------------------------------------------------------------
// Check if a single EndingCondition is met given the current GameState.
// ---------------------------------------------------------------------------
export function checkCondition(
  condition: EndingCondition,
  state: GameState,
  metaState?: MetaState,
): boolean {
  const { type, target, operator, value } = condition;

  switch (type) {
    case 'attribute': {
      // target is one of 'martial' | 'strategy' | 'virtue'
      if (!target) return false;
      const attrValue = state.protagonist.attributes[target as keyof typeof state.protagonist.attributes];
      if (attrValue === undefined) return false;
      return applyOperator(attrValue, operator, value);
    }

    case 'reputation': {
      // target is one of the ReputationType keys
      if (!target) return false;
      const repValue = state.reputation[target as keyof typeof state.reputation];
      if (repValue === undefined) return false;
      return applyOperator(repValue, operator, value);
    }

    case 'character_affection': {
      // target is character id; value is affection threshold
      if (!target) return false;
      const char = state.characters.find(c => c.id === target);
      if (!char) return false;
      return applyOperator(char.affection, operator, value);
    }

    case 'character_loyalty': {
      // target is character id; value is loyalty threshold
      if (!target) return false;
      const char = state.characters.find(c => c.id === target);
      if (!char) return false;
      return applyOperator(char.loyalty, operator, value);
    }

    case 'event_completed': {
      // target is event id; operator is usually '=' and value true/false
      if (!target) return false;
      const isCompleted = state.events.completed.includes(target);
      // value is boolean-like: true means "must be completed"
      if (operator === '=' || operator === '>=') {
        return value === true ? isCompleted : !isCompleted;
      }
      if (operator === '!=') {
        return value === true ? !isCompleted : isCompleted;
      }
      // Fallback: compare boolean as 0/1
      return applyOperator(isCompleted ? 1 : 0, operator, value === true ? 1 : 0);
    }

    case 'event_choice': {
      // Specific choices are stored in events.completed with a suffix: "<eventId>_<choiceId>"
      // target is the compound key e.g. "event_39_choice_a", or target=eventId value=choiceId
      if (!target) return false;
      const key = value !== undefined && value !== true && value !== false
        ? `${target}_${value}`
        : target;
      const madeChoice = state.events.completed.includes(key);
      if (operator === '=' || operator === '>=') {
        return value === true || typeof value === 'string' ? madeChoice : !madeChoice;
      }
      if (operator === '!=') {
        return !madeChoice;
      }
      return madeChoice;
    }

    case 'destiny_completed': {
      // Count how many destiny cards are completed; no target needed
      const completedCount = state.cards.destinyCards.filter(dc => dc.completed).length;
      return applyOperator(completedCount, operator, value);
    }

    case 'day': {
      return applyOperator(state.day, operator, value);
    }

    case 'gold': {
      return applyOperator(state.gold, operator, value);
    }

    case 'character_count': {
      return applyOperator(state.characters.length, operator, value);
    }

    case 'narrator': {
      // target holds the expected narrator type, or value does
      const expected = target ?? value;
      if (operator === '=' || operator === '>=') {
        return state.narrator === expected;
      }
      if (operator === '!=') {
        return state.narrator !== expected;
      }
      return applyOperator(state.narrator, operator, expected);
    }

    case 'rebirth_purchased': {
      // value is the shop item id that must be in metaState.purchased
      if (!metaState) return false;
      const itemId = String(value);
      const isPurchased = metaState.purchased.includes(itemId);
      if (operator === '=' || operator === 'includes') return isPurchased;
      if (operator === '!=' || operator === 'not_includes') return !isPurchased;
      return isPurchased;
    }

    default:
      return false;
  }
}

// ---------------------------------------------------------------------------
// Check ALL conditions for an ending using its conditionLogic ('and' / 'or').
// ---------------------------------------------------------------------------
export function checkEndingConditions(
  ending: Ending,
  state: GameState,
  metaState?: MetaState,
): boolean {
  // An ending with no conditions should never auto-trigger
  if (ending.conditions.length === 0) return false;

  const logic = ending.conditionLogic ?? 'and';
  if (logic === 'and') {
    return ending.conditions.every(c => checkCondition(c, state, metaState));
  } else {
    return ending.conditions.some(c => checkCondition(c, state, metaState));
  }
}

// ---------------------------------------------------------------------------
// Find the single best matching ending (highest priority wins).
// ---------------------------------------------------------------------------
export function findBestEnding(
  state: GameState,
  metaState?: MetaState,
): Ending | null {
  const matchingEndings = Object.values(endings)
    .filter(ending => {
      // If we have narrator config via meta, skip endings blocked by the narrator.
      // GameState.meta.purchased can carry narrator-related restrictions indirectly,
      // but narrator-level blockedEndings live in NarratorConfig — not on GameState.
      // We rely on the caller to pre-filter or use GameStatePhase3.narratorConfig.
      return checkEndingConditions(ending, state, metaState);
    })
    .sort((a, b) => b.priority - a.priority);

  return matchingEndings[0] ?? null;
}

// ---------------------------------------------------------------------------
// Find ALL matching endings, sorted by priority descending (for collection).
// ---------------------------------------------------------------------------
export function findAllMatchingEndings(
  state: GameState,
  metaState?: MetaState,
): Ending[] {
  return Object.values(endings)
    .filter(ending => checkEndingConditions(ending, state, metaState))
    .sort((a, b) => b.priority - a.priority);
}

// ---------------------------------------------------------------------------
// Calculate a 0-100 raw score for one scoring dimension, then apply weight.
// Returns the weighted contribution (raw * weight / 100), NOT the final score.
// The caller multiplies by weight and later divides by totalWeight.
// ---------------------------------------------------------------------------
function calculateDimensionScore(
  state: GameState,
  dimension: string,
  _weight: number,
): number {
  const attrs = state.protagonist.attributes;
  const reps = state.reputation;

  switch (dimension) {
    case 'survival': {
      // More days survived → higher score (cap at day 120 = full score)
      const dayScore = Math.min(100, (state.day / 120) * 100);
      // Gold: log-scale up to 10 000
      const goldScore = state.gold <= 0
        ? 0
        : Math.min(100, (Math.log10(state.gold + 1) / Math.log10(10001)) * 100);
      // Characters: each recruited character contributes; cap at 10
      const charScore = Math.min(100, (state.characters.length / 10) * 100);
      // Weighted blend: survival time is most important
      return Math.round(dayScore * 0.5 + goldScore * 0.3 + charScore * 0.2);
    }

    case 'achievement': {
      // Events completed — cap at 30
      const eventScore = Math.min(100, (state.events.completed.length / 30) * 100);
      // Destiny cards completed — cap at 20
      const destinyCount = state.cards.destinyCards.filter(dc => dc.completed).length;
      const destinyScore = Math.min(100, (destinyCount / 20) * 100);
      // Total attribute points — martial+strategy+virtue, cap at 36 (each maxes ~12)
      const totalAttrs = attrs.martial + attrs.strategy + attrs.virtue;
      const attrScore = Math.min(100, (totalAttrs / 36) * 100);
      return Math.round(eventScore * 0.4 + destinyScore * 0.3 + attrScore * 0.3);
    }

    case 'emotion': {
      // Max affection across all characters (0-100)
      const maxAff = state.characters.length > 0
        ? Math.max(...state.characters.map(c => c.affection))
        : 0;
      // Average loyalty across all characters
      const avgLoyalty = state.characters.length > 0
        ? state.characters.reduce((sum, c) => sum + c.loyalty, 0) / state.characters.length
        : 0;
      // Character variety: having more characters improves emotion, cap at 8
      const charVarietyScore = Math.min(100, (state.characters.length / 8) * 100);
      return Math.round(maxAff * 0.4 + avgLoyalty * 0.4 + charVarietyScore * 0.2);
    }

    case 'morality': {
      // Virtue attribute — cap at 12
      const virtueScore = Math.min(100, (attrs.virtue / 12) * 100);
      // Positive reputation: benevolence (cap 100) + chivalry (cap 100)
      const posRepScore = Math.min(100, ((reps.benevolence + reps.chivalry) / 200) * 100);
      // Notoriety is a penalty — cap penalty at 100 points of notoriety
      const notorietyPenalty = Math.min(50, (reps.notoriety / 100) * 50);
      const raw = virtueScore * 0.4 + posRepScore * 0.4 + (100 - notorietyPenalty * 2) * 0.1 - notorietyPenalty * 0.1;
      return Math.round(Math.max(0, Math.min(100, raw)));
    }

    case 'influence': {
      // Combine court, military, jianghu — each capped at 100
      const totalRep = reps.court + reps.military + reps.jianghu;
      const repScore = Math.min(100, (totalRep / 300) * 100);
      // Overall reputation breadth: sum of all six rep types
      const allRep = reps.court + reps.military + reps.jianghu + reps.chivalry + reps.benevolence + reps.notoriety;
      const breadthScore = Math.min(100, (allRep / 400) * 100);
      return Math.round(repScore * 0.6 + breadthScore * 0.4);
    }

    default:
      return 50;
  }
}

// ---------------------------------------------------------------------------
// Map a 0-100 numeric score to an EndingRank letter grade.
// ---------------------------------------------------------------------------
function scoreToRank(score: number): EndingRank {
  if (score >= 90) return 'S';
  if (score >= 75) return 'A';
  if (score >= 55) return 'B';
  if (score >= 35) return 'C';
  return 'D';
}

// ---------------------------------------------------------------------------
// Build the full EndingResult for a given ending and game state.
// ---------------------------------------------------------------------------
export function calculateEndingResult(
  ending: Ending,
  state: GameState,
  metaState?: MetaState,
): EndingResult {
  const sw = ending.scoreWeights;

  const survivalScore    = calculateDimensionScore(state, 'survival',    sw.survival);
  const achievementScore = calculateDimensionScore(state, 'achievement', sw.achievement);
  const emotionScore     = calculateDimensionScore(state, 'emotion',     sw.emotion);
  const moralityScore    = calculateDimensionScore(state, 'morality',    sw.morality);
  const influenceScore   = calculateDimensionScore(state, 'influence',   sw.influence);

  const totalWeight =
    sw.survival + sw.achievement + sw.emotion + sw.morality + sw.influence;

  const overallScore = totalWeight > 0
    ? (
        survivalScore    * sw.survival    +
        achievementScore * sw.achievement +
        emotionScore     * sw.emotion     +
        moralityScore    * sw.morality    +
        influenceScore   * sw.influence
      ) / totalWeight
    : 50;

  const isFirstTime = !metaState?.endingsUnlocked.includes(ending.id);

  // --- stats helpers -------------------------------------------------------
  const attrs = state.protagonist.attributes;
  const attrEntries = Object.entries(attrs) as [string, number][];
  const maxAttr = attrEntries.reduce(
    (best, [name, val]) => (val > best.value ? { name, value: val } : best),
    { name: '', value: 0 },
  );

  const reps = state.reputation;
  const repEntries = Object.entries(reps) as [string, number][];
  const maxRep = repEntries.reduce(
    (best, [name, val]) => (val > best.value ? { name, value: val } : best),
    { name: '', value: 0 },
  );

  const destinyCompleted = state.cards.destinyCards.filter(dc => dc.completed).length;

  return {
    ending,
    score: {
      survival:    scoreToRank(survivalScore),
      achievement: scoreToRank(achievementScore),
      emotion:     scoreToRank(emotionScore),
      morality:    scoreToRank(moralityScore),
      influence:   scoreToRank(influenceScore),
      overall:     scoreToRank(overallScore),
    },
    totalPoints: Math.round(overallScore),
    // First-time clears earn an extra 20 rebirth points
    rebirthPointsEarned: ending.rewards.rebirthPoints + (isFirstTime ? 20 : 0),
    isFirstTime,
    stats: {
      daysPlayed:            state.day,
      eventsCompleted:       state.events.completed.length,
      charactersRecruited:   state.characters.length,
      destinyCardsCompleted: destinyCompleted,
      maxAttribute:          maxAttr,
      maxReputation:         maxRep,
    },
  };
}

// ---------------------------------------------------------------------------
// Return the default/tragedy fallback ending when no other ending fires.
// ending_59 is the "处决" (execution) tragedy ending with the lowest priority.
// ---------------------------------------------------------------------------
export function getDefaultEnding(): Ending {
  return getEndingById('ending_59') ?? Object.values(endings)[0];
}

// ---------------------------------------------------------------------------
// Chinese display name for each ending route.
// ---------------------------------------------------------------------------
export function getRouteDisplayName(route: string): string {
  const names: Record<string, string> = {
    jianghu_retire: '江湖归隐',
    beiliang_king:  '北凉王',
    liyang_minister:'离阳朝臣',
    wulin_leader:   '武林盟主',
    unify_world:    '统一天下',
    beimang:        '北莽',
    xishu_restore:  '西蜀复国',
    revenge:        '复仇',
    tragedy:        '悲剧',
    special:        '特殊',
    romance:        '红颜',
    brotherhood:    '兄弟情义',
    family:         '家族',
    commerce:       '商业',
    culture:        '文化',
    folk_hero:      '民间英雄',
    meta:           '命运',
  };
  return names[route] ?? route;
}

// ---------------------------------------------------------------------------
// Render a 1-5 star difficulty as filled/hollow star characters.
// ---------------------------------------------------------------------------
export function getDifficultyDisplay(difficulty: number): string {
  const clamped = Math.max(0, Math.min(5, difficulty));
  return '★'.repeat(clamped) + '☆'.repeat(5 - clamped);
}
