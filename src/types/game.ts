// Core card types
export type CardType = 'character' | 'equipment' | 'intelligence' | 'item' | 'location';
export type CardTier = 'gold' | 'silver' | 'bronze' | 'stone';

export interface Card {
  id: string;
  name: string;
  type: CardType;
  tier: CardTier;
  description: string;
  image?: string;
  attributes?: {
    martial?: number;
    strategy?: number;
    virtue?: number;
  };
  abilities?: Ability[];
  // For character cards
  loyalty?: number;
  affection?: number;
  tags?: string[];
}

export interface Ability {
  id: string;
  name: string;
  description: string;
  effect: string;
}

// Destiny Card types (天命卡)
export type DestinyType = 'jianghu' | 'wealth' | 'martial' | 'blood';

export interface DestinyCard {
  id: string;
  type: DestinyType;
  tier: CardTier;
  title: string;
  description: string;
  requirement: string;
  daysRemaining: number;
  completed: boolean;
}

// Character types
export interface Character extends Card {
  type: 'character';
  loyalty: number;
  affection: number;
  level: number;
  tags: string[];
  specialAbility?: string;
}

// Event types
export type EventType = 'destiny' | 'main' | 'side' | 'random' | 'ritual';

export interface EventChoice {
  id: string;
  text: string;
  requirements?: Requirement[];
  diceCheck?: DiceCheck;
  consequences: EventConsequence[];
}

export interface DiceCheck {
  attributes: ('martial' | 'strategy' | 'virtue')[];
  successThreshold: number;
  difficulty: number;
}

export interface Requirement {
  type: 'attribute' | 'reputation' | 'card' | 'character';
  attribute?: 'martial' | 'strategy' | 'virtue';
  reputation?: ReputationType;
  value?: number;
  cardId?: string;
}

export interface EventConsequence {
  type: 'attribute' | 'reputation' | 'card' | 'character' | 'gold' | 'ending';
  attribute?: 'martial' | 'strategy' | 'virtue';
  reputation?: ReputationType;
  value?: number;
  cardId?: string;
  characterId?: string;
  description: string;
}

export interface GameEvent {
  id: string;
  name: string;
  type: EventType;
  description: string;
  duration: number;
  daysRemaining: number;
  requiredCards: CardRequirement[];
  investedCards: Card[];
  choices: EventChoice[];
  triggerConditions?: Condition[];
  stage?: number;
}

export interface CardRequirement {
  type: CardType;
  tier?: CardTier;
  count: number;
  specific?: string; // specific card ID
}

export interface Condition {
  type: 'day' | 'attribute' | 'reputation' | 'character' | 'event';
  operator: '>' | '<' | '=' | '>=' | '<=';
  value: number | string;
}

// Reputation types
export type ReputationType = 'court' | 'jianghu' | 'chivalry' | 'benevolence' | 'military' | 'notoriety';

export interface Reputation {
  court: number;          // 庙堂权势
  jianghu: number;        // 江湖声望
  chivalry: number;       // 侠名
  benevolence: number;    // 民间善名
  military: number;       // 军中威望
  notoriety: number;      // 凶名
}

// Game state
export interface Protagonist {
  name: string;
  attributes: {
    martial: number;
    strategy: number;
    virtue: number;
  };
  buffs: Buff[];
  debuffs: Debuff[];
}

export interface Buff {
  id: string;
  name: string;
  description: string;
  duration: number;
  effect: string;
}

export interface Debuff extends Buff {
  severity: 'minor' | 'major' | 'critical';
}

export interface GameState {
  // Basic info
  day: number;
  playerId: string;
  narrator: NarratorType;
  
  // Protagonist
  protagonist: Protagonist;
  
  // Cards
  cards: {
    hand: Card[];
    deck: Card[];
    discard: Card[];
    destinyCards: DestinyCard[];
  };
  
  // Characters
  characters: Character[];
  
  // Reputation
  reputation: Reputation;
  
  // Events
  events: {
    active: GameEvent[];
    completed: string[];
    available: string[];
  };
  
  // Resources
  gold: number;
  
  // Endings
  endings: {
    unlocked: string[];
    current: string;
  };
  
  // Meta (for multi-playthrough)
  meta: {
    rebirthPoints: number;
    achievements: string[];
    purchased: string[];
  };
}

export type NarratorType = 'default' | 'laohuang' | 'xuxiao' | 'lichungang' | 'jiangni' | 'emperor' | 'wenhua';

// Save data
export interface SaveData {
  version: string;
  saveDate: Date;
  saveSlot: number;
  gameState: GameState;
  screenshot?: string;
}

// Dice roll result
export interface DiceRollResult {
  rolls: number[];
  successes: number;
  required: number;
  success: boolean;
}

// ==================== Phase 3: Ending System ====================

export type EndingRoute = 
  | 'jianghu_retire'     // 江湖归隐线
  | 'beiliang_king'      // 北凉王线
  | 'liyang_minister'    // 离阳朝臣线
  | 'wulin_leader'       // 武林盟主线
  | 'unify_world'        // 统一天下线
  | 'beimang'            // 北莽线
  | 'xishu_restore'      // 西蜀复国线
  | 'revenge'            // 复仇线
  | 'tragedy'            // 悲剧线
  | 'special'            // 特殊/隐藏线
  | 'romance'            // 红颜结局
  | 'brotherhood'        // 兄弟情义
  | 'family'             // 家族线
  | 'commerce'           // 商业线
  | 'culture'            // 文化线
  | 'folk_hero'          // 民间英雄
  | 'meta';              // 多周目特殊

export type EndingRank = 'S' | 'A' | 'B' | 'C' | 'D';

export interface EndingCondition {
  type: 'attribute' | 'reputation' | 'character_affection' | 'character_loyalty' | 'event_completed' | 'event_choice' | 'destiny_completed' | 'day' | 'gold' | 'character_count' | 'narrator' | 'rebirth_purchased';
  target?: string;          // attribute name, reputation type, character id, event id
  operator: '>' | '<' | '=' | '>=' | '<=' | '!=' | 'includes' | 'not_includes';
  value: number | string | boolean;
}

export interface Ending {
  id: string;
  name: string;
  route: EndingRoute;
  title: string;             // Display title like 【小酒馆老板】
  description: string;       // Ending narrative text
  epilogue: string;          // Extended ending story
  conditions: EndingCondition[];
  conditionLogic?: 'and' | 'or';  // Default: 'and'
  priority: number;          // Higher priority endings checked first (1-100)
  difficulty: number;        // 1-5 stars
  hidden: boolean;           // Whether shown in collection before unlocked
  scoreWeights: {
    survival: number;        // 0-100 weight for survival score
    achievement: number;     // 0-100 weight for achievement score
    emotion: number;         // 0-100 weight for relationship score
    morality: number;        // 0-100 weight for virtue score
    influence: number;       // 0-100 weight for world impact score
  };
  rewards: {
    rebirthPoints: number;
    achievements?: string[];
    unlocks?: string[];      // Unlocked items/narrators/endings
  };
}

export interface EndingResult {
  ending: Ending;
  score: {
    survival: EndingRank;
    achievement: EndingRank;
    emotion: EndingRank;
    morality: EndingRank;
    influence: EndingRank;
    overall: EndingRank;
  };
  totalPoints: number;
  rebirthPointsEarned: number;
  isFirstTime: boolean;
  stats: {
    daysPlayed: number;
    eventsCompleted: number;
    charactersRecruited: number;
    destinyCardsCompleted: number;
    maxAttribute: { name: string; value: number };
    maxReputation: { name: string; value: number };
  };
}

// ==================== Phase 3: Narrator System ====================

export interface NarratorConfig {
  id: NarratorType;
  name: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'normal' | 'hard' | 'very_hard' | 'demon';
  openingLine: string;
  unlockCondition?: string;  // Description of unlock condition
  isUnlocked: boolean;       // Default unlock state
  rules: NarratorRules;
  recommendedRoutes: string[];
}

export interface NarratorRules {
  // Attribute modifiers (multiplier, e.g., 1.2 = +20%)
  attributeMultipliers: {
    martial: number;
    strategy: number;
    virtue: number;
  };
  // Reputation modifiers
  reputationMultipliers: {
    court: number;
    jianghu: number;
    chivalry: number;
    benevolence: number;
    military: number;
    notoriety: number;
  };
  // Initial bonuses
  initialAttributeBonus: {
    martial: number;
    strategy: number;
    virtue: number;
  };
  initialReputationBonus: {
    court: number;
    jianghu: number;
    chivalry: number;
    benevolence: number;
    military: number;
    notoriety: number;
  };
  initialGoldBonus: number;
  // Destiny card modifications
  destinyCardInterval: number;  // Days between cards (default 7)
  destinyCardTierBonus: number; // Tier upgrade count (0 = normal, 1 = bronze→silver, etc.)
  // Event difficulty modifier
  eventDifficultyModifier: number;  // Added to all dice checks
  // Event weight modifiers (multiplier for event type probability)
  eventWeightModifiers: Partial<Record<DestinyType, number>>;
  // Reward multiplier
  rewardMultiplier: number;
  // Special rules
  specialRules: string[];
  // Blocked endings (cannot unlock)
  blockedEndings?: string[];
  // Bonus characters (start with these)
  bonusCharacters?: string[];
  // Initial character bonuses
  characterLoyaltyBonus: number;
  characterAffectionBonus: number;
}

// ==================== Phase 3: Rebirth Shop ====================

export type ShopCategory = 
  | 'attribute_boost'    // 属性强化
  | 'resource_start'     // 资源起始
  | 'character_unlock'   // 角色解锁
  | 'rule_modify'        // 规则修改
  | 'story_unlock'       // 剧情解锁
  | 'collectible'        // 收藏品
  | 'difficulty';        // 难度调整

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  description: string;
  cost: number;
  maxPurchases: number;    // 0 = unlimited
  currentPurchases: number;
  effect: ShopEffect;
  unlockCondition?: string;
  isUnlocked: boolean;
}

export interface ShopEffect {
  type: 'attribute_bonus' | 'reputation_bonus' | 'gold_bonus' | 'card_bonus' | 'character_start' | 'destiny_interval' | 'dice_bonus' | 'revival' | 'preview_destiny' | 'difficulty_modifier' | 'reward_multiplier' | 'event_unlock' | 'ending_unlock' | 'cosmetic';
  target?: string;
  value: number | string | boolean;
}

// ==================== Phase 3: Extended Meta State ====================

export interface MetaState {
  rebirthPoints: number;
  totalRebirthPoints: number; // Lifetime earned
  achievements: string[];
  purchased: string[];       // Shop item IDs
  endingsUnlocked: string[]; // All endings ever unlocked
  totalPlaythroughs: number;
  narratorsUnlocked: string[];
  bestEnding?: {
    endingId: string;
    rank: EndingRank;
    points: number;
  };
}

// Extended GameState for Phase 3
export interface GameStatePhase3 extends GameState {
  // Phase 3 additions
  gamePhase: 'narrator_select' | 'playing' | 'ending' | 'shop';
  endingResult?: EndingResult;
  narratorConfig?: NarratorConfig;
  shopItems?: ShopItem[];
  metaProgress: MetaState;
}
