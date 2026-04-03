import { NarratorConfig, NarratorType, GameState, MetaState } from '@/types/game';
import { narrators } from '@/data/narrators';

// ─── Basic lookups ────────────────────────────────────────────────────────────

export function getNarrator(id: NarratorType): NarratorConfig {
  return narrators[id];
}

export function getAllNarrators(): NarratorConfig[] {
  return Object.values(narrators);
}

// ─── Unlock check ─────────────────────────────────────────────────────────────

/**
 * Returns true when the narrator with the given id is available to play.
 *
 * Hard rules (regardless of metaState.narratorsUnlocked):
 *   default, laohuang, xuxiao, jiangni, wenhua  → always unlocked
 *   lichungang                                   → requires totalPlaythroughs >= 1
 *   emperor                                      → requires totalPlaythroughs >= 3
 *
 * Additionally, if metaState.narratorsUnlocked explicitly includes the id the
 * narrator is considered unlocked (e.g. unlocked via the rebirth shop).
 */
export function isNarratorUnlocked(id: NarratorType, metaState: MetaState): boolean {
  // Always-unlocked narrators
  const alwaysUnlocked: NarratorType[] = ['default', 'laohuang', 'xuxiao', 'jiangni', 'wenhua'];
  if (alwaysUnlocked.includes(id)) {
    return true;
  }

  // Explicitly unlocked via meta progress (e.g. rebirth shop)
  if (metaState.narratorsUnlocked.includes(id)) {
    return true;
  }

  // Playthrough-gated narrators
  if (id === 'lichungang') {
    return metaState.totalPlaythroughs >= 1;
  }

  if (id === 'emperor') {
    return metaState.totalPlaythroughs >= 3;
  }

  // Unknown narrator ids default to locked
  return false;
}

// ─── Apply narrator to initial state ─────────────────────────────────────────

/**
 * Takes a base GameState (typically initialGameState) and returns a new
 * GameState with all narrator-specific bonuses applied without mutating the
 * original object.
 *
 * Applied modifications:
 *   - narrator field set to narratorId
 *   - protagonist attributes += initialAttributeBonus (clamped to >= 0)
 *   - reputation         += initialReputationBonus
 *   - gold               += initialGoldBonus
 *   - existing characters: loyalty  += characterLoyaltyBonus  (clamped 0–100)
 *                           affection += characterAffectionBonus (clamped 0–100)
 */
export function applyNarratorToInitialState(
  narratorId: NarratorType,
  baseState: GameState,
): GameState {
  const narrator = getNarrator(narratorId);
  const rules = narrator.rules;

  // Protagonist attributes with initial bonuses
  const baseAttrs = baseState.protagonist.attributes;
  const updatedAttributes = {
    martial: Math.max(0, baseAttrs.martial + rules.initialAttributeBonus.martial),
    strategy: Math.max(0, baseAttrs.strategy + rules.initialAttributeBonus.strategy),
    virtue: Math.max(0, baseAttrs.virtue + rules.initialAttributeBonus.virtue),
  };

  // Reputation with initial bonuses
  const baseRep = baseState.reputation;
  const updatedReputation = {
    court: baseRep.court + rules.initialReputationBonus.court,
    jianghu: baseRep.jianghu + rules.initialReputationBonus.jianghu,
    chivalry: baseRep.chivalry + rules.initialReputationBonus.chivalry,
    benevolence: baseRep.benevolence + rules.initialReputationBonus.benevolence,
    military: baseRep.military + rules.initialReputationBonus.military,
    notoriety: baseRep.notoriety + rules.initialReputationBonus.notoriety,
  };

  // Gold with initial bonus
  const updatedGold = baseState.gold + rules.initialGoldBonus;

  // Characters with loyalty / affection bonuses
  const updatedCharacters = baseState.characters.map((character) => ({
    ...character,
    loyalty: Math.max(0, Math.min(100, character.loyalty + rules.characterLoyaltyBonus)),
    affection: Math.max(0, Math.min(100, character.affection + rules.characterAffectionBonus)),
  }));

  return {
    ...baseState,
    narrator: narratorId,
    protagonist: {
      ...baseState.protagonist,
      attributes: updatedAttributes,
    },
    reputation: updatedReputation,
    gold: updatedGold,
    characters: updatedCharacters,
  };
}

// ─── Attribute / reputation / dice modifiers ──────────────────────────────────

/**
 * Scales an attribute gain by the narrator's multiplier for that attribute,
 * rounding to the nearest integer.
 */
export function modifyAttributeGain(
  baseGain: number,
  attribute: 'martial' | 'strategy' | 'virtue',
  narratorId: NarratorType,
): number {
  const narrator = getNarrator(narratorId);
  return Math.round(baseGain * narrator.rules.attributeMultipliers[attribute]);
}

/**
 * Scales a reputation gain by the narrator's multiplier for that reputation
 * type.  Falls back to 1 if the key is not present in the multiplier map.
 */
export function modifyReputationGain(
  baseGain: number,
  repType: string,
  narratorId: NarratorType,
): number {
  const narrator = getNarrator(narratorId);
  const key = repType as keyof typeof narrator.rules.reputationMultipliers;
  const multiplier = narrator.rules.reputationMultipliers[key] ?? 1;
  return Math.round(baseGain * multiplier);
}

/**
 * Adjusts a dice-check difficulty threshold by adding the narrator's
 * eventDifficultyModifier (positive = harder, negative = easier).
 */
export function modifyDiceCheck(baseDifficulty: number, narratorId: NarratorType): number {
  const narrator = getNarrator(narratorId);
  return baseDifficulty + narrator.rules.eventDifficultyModifier;
}

// ─── Destiny card helpers ─────────────────────────────────────────────────────

/** Number of in-game days between destiny card draws for this narrator. */
export function getDestinyCardInterval(narratorId: NarratorType): number {
  return getNarrator(narratorId).rules.destinyCardInterval;
}

/**
 * How many tier levels destiny cards are upgraded for this narrator
 * (0 = normal, 1 = bronze→silver, etc.).
 */
export function getDestinyCardTierBonus(narratorId: NarratorType): number {
  return getNarrator(narratorId).rules.destinyCardTierBonus;
}

// ─── Reward / event weight helpers ───────────────────────────────────────────

/** Multiplier applied to all rewards earned during this narrator's playthrough. */
export function getRewardMultiplier(narratorId: NarratorType): number {
  return getNarrator(narratorId).rules.rewardMultiplier;
}

/**
 * Returns the weight modifier for a given event type under this narrator.
 * Defaults to 1 if the event type has no explicit modifier configured.
 */
export function getEventWeightModifier(eventType: string, narratorId: NarratorType): number {
  const narrator = getNarrator(narratorId);
  return (
    narrator.rules.eventWeightModifiers[
      eventType as keyof typeof narrator.rules.eventWeightModifiers
    ] ?? 1
  );
}

// ─── Difficulty display helpers ───────────────────────────────────────────────

/** Returns the Chinese display label for a difficulty key. */
export function getDifficultyLabel(difficulty: string): string {
  const labels: Record<string, string> = {
    easy: '简单',
    normal: '普通',
    hard: '困难',
    very_hard: '极难',
    demon: '恶魔',
  };
  return labels[difficulty] || difficulty;
}

/** Returns the hex colour associated with a difficulty key. */
export function getDifficultyColor(difficulty: string): string {
  const colors: Record<string, string> = {
    easy: '#4ade80',
    normal: '#fbbf24',
    hard: '#f97316',
    very_hard: '#ef4444',
    demon: '#7c3aed',
  };
  return colors[difficulty] || '#ffffff';
}
