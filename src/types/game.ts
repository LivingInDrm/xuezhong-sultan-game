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
