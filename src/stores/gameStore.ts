import { create } from 'zustand';
import { GameState, Card, GameEvent, DestinyCard, Character, DiceRollResult, NarratorType, MetaState, EndingResult, ShopItem, Condition } from '@/types/game';
import { initialGameState } from '@/data/initialState';
import { findBestEnding, calculateEndingResult, getDefaultEnding } from '@/utils/endingEngine';
import { applyNarratorToInitialState } from '@/utils/narratorSystem';
import { applyShopEffects, purchaseItem, getShopItemsWithStatus } from '@/utils/rebirthShop';
import { getEndingById } from '@/data/endings';
import { calculateReputationSideEffects } from '@/utils/reputationSystem';
import { events as allEvents } from '@/data/events';

// ---------------------------------------------------------------------------
// Helper: evaluate a single trigger condition against the current game state
// ---------------------------------------------------------------------------
function checkTriggerCondition(condition: Condition, state: GameState): boolean {
  const compare = (lhs: number, op: string, rhs: number): boolean => {
    switch (op) {
      case '>':  return lhs > rhs;
      case '<':  return lhs < rhs;
      case '=':  return lhs === rhs;
      case '>=': return lhs >= rhs;
      case '<=': return lhs <= rhs;
      default:   return false;
    }
  };

  switch (condition.type) {
    case 'day':
      return compare(state.day, condition.operator, condition.value as number);
    case 'attribute': {
      // Check max attribute value when no specific attribute is named
      const maxAttr = Math.max(
        state.protagonist.attributes.martial,
        state.protagonist.attributes.strategy,
        state.protagonist.attributes.virtue,
      );
      return compare(maxAttr, condition.operator, condition.value as number);
    }
    case 'reputation': {
      // Check max reputation when no specific type is named
      const maxRep = Math.max(...Object.values(state.reputation) as number[]);
      return compare(maxRep, condition.operator, condition.value as number);
    }
    case 'character': {
      // Format: "{charId}_{affection|loyalty}_{threshold}"
      const valStr = String(condition.value);
      const parts = valStr.split('_');
      if (parts.length >= 3) {
        const threshold = parseInt(parts[parts.length - 1], 10);
        const propType = parts[parts.length - 2] as 'affection' | 'loyalty';
        const charId = parts.slice(0, parts.length - 2).join('_');
        const char = state.characters.find(c => c.id === charId);
        if (!char) return false;
        const val = char[propType] ?? 0;
        return compare(val, condition.operator, threshold);
      }
      return false;
    }
    default:
      return false;
  }
}

// Default meta state
const defaultMetaState: MetaState = {
  rebirthPoints: 0,
  totalRebirthPoints: 0,
  achievements: [],
  purchased: [],
  endingsUnlocked: [],
  totalPlaythroughs: 0,
  narratorsUnlocked: [],
};

// Load meta state from localStorage
function loadMetaState(): MetaState {
  try {
    const saved = localStorage.getItem('meta_state');
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return { ...defaultMetaState };
}

// Save meta state to localStorage
function saveMetaState(meta: MetaState) {
  localStorage.setItem('meta_state', JSON.stringify(meta));
}

interface GameActions {
  // Day management
  nextDay: () => void;
  
  // Card management
  addCard: (card: Card) => void;
  removeCard: (cardId: string) => void;
  investCard: (eventId: string, card: Card) => void;
  returnCard: (eventId: string, cardId: string) => void;
  
  // Destiny card management
  addDestinyCard: (destinyCard: DestinyCard) => void;
  drawDestinyCard: () => void;
  completeDestinyCard: (destinyId: string) => void;
  
  // Event management
  startEvent: (event: GameEvent) => void;
  completeEvent: (eventId: string) => void;
  updateEventProgress: (eventId: string) => void;
  
  // Attribute management
  modifyAttribute: (attribute: 'martial' | 'strategy' | 'virtue', value: number) => void;
  modifyReputation: (reputation: keyof GameState['reputation'], value: number) => void;
  
  // Character management
  recruitCharacter: (character: Character) => void;
  modifyAffection: (characterId: string, value: number) => void;
  modifyLoyalty: (characterId: string, value: number) => void;
  
  // Gold management
  addGold: (amount: number) => void;
  spendGold: (amount: number) => boolean;
  
  // Dice roll
  rollDice: (count: number, successThreshold?: number) => DiceRollResult;
  
  // Save/Load
  saveGame: (slot: number) => void;
  loadGame: (slot: number) => void;
  
  // Reset
  resetGame: () => void;
  
  // Phase 3: Game Phase management
  gamePhase: 'narrator_select' | 'playing' | 'ending' | 'shop';
  setGamePhase: (phase: 'narrator_select' | 'playing' | 'ending' | 'shop') => void;
  
  // Phase 3: Narrator
  selectNarrator: (narratorId: NarratorType) => void;
  
  // Phase 3: Ending System
  endingResult: EndingResult | null;
  triggerEnding: () => void;
  triggerSpecificEnding: (endingId: string) => void;
  
  // Phase 3: Meta / Rebirth
  metaProgress: MetaState;
  purchaseShopItem: (itemId: string) => boolean;
  getShopItems: () => ShopItem[];
  
  // Phase 3: New Game with narrator/shop applied
  startNewGame: (narratorId: NarratorType) => void;
  
  // Phase 3: Check endings (called each day)
  checkForEndings: () => boolean;
}

type GameStore = GameState & GameActions;

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialGameState,
  
  // Day management
  nextDay: () => {
    set((state) => {
      const newDay = state.day + 1;
      
      // Update destiny cards countdown
      const updatedDestinyCards = state.cards.destinyCards.map(dc => ({
        ...dc,
        daysRemaining: dc.daysRemaining - 1,
      }));
      
      // Update active events
      const updatedEvents = state.events.active.map(event => ({
        ...event,
        daysRemaining: event.daysRemaining - 1,
      }));

      // P1#4: Check triggerConditions for all events and auto-add triggered ones
      const newStateForTrigger = {
        ...state,
        day: newDay,
        cards: { ...state.cards, destinyCards: updatedDestinyCards },
        events: { ...state.events, active: updatedEvents },
      };

      const newlyAvailable: string[] = [];
      for (const eventId of Object.keys(allEvents)) {
        const ev = allEvents[eventId];
        if (
          state.events.available.includes(eventId) ||
          state.events.active.some(e => e.id === eventId) ||
          state.events.completed.includes(eventId)
        ) continue;

        if (ev.triggerConditions && ev.triggerConditions.length > 0) {
          const allMet = ev.triggerConditions.every(cond =>
            checkTriggerCondition(cond, newStateForTrigger)
          );
          if (allMet) newlyAvailable.push(eventId);
        }
      }

      // P1#7: Event refresh — when available list is small, inject random unconditioned events
      const combinedAvailable = [...state.events.available, ...newlyAvailable];
      const rotatedEvents: string[] = [];
      if (combinedAvailable.length < 3 && newDay % 3 === 0) {
        // Collect events with no trigger conditions that haven't been used
        const candidates = Object.keys(allEvents).filter(id => {
          const ev = allEvents[id];
          return (
            !combinedAvailable.includes(id) &&
            !state.events.active.some(e => e.id === id) &&
            !state.events.completed.includes(id) &&
            (!ev.triggerConditions || ev.triggerConditions.length === 0)
          );
        });
        // Pick up to 2 random candidates
        for (let i = 0; i < Math.min(2, candidates.length); i++) {
          const idx = Math.floor(Math.random() * candidates.length);
          const picked = candidates.splice(idx, 1)[0];
          rotatedEvents.push(picked);
        }
      }
      
      return {
        day: newDay,
        cards: { ...state.cards, destinyCards: updatedDestinyCards },
        events: {
          ...state.events,
          active: updatedEvents,
          available: newlyAvailable.length > 0 || rotatedEvents.length > 0
            ? [...state.events.available, ...newlyAvailable, ...rotatedEvents]
            : state.events.available,
        },
      };
    });

    // P0#1: After updating state, trigger game over if destiny cards expired
    get().checkForEndings();
  },
  
  // Card management
  addCard: (card) => set((state) => ({
    cards: {
      ...state.cards,
      hand: [...state.cards.hand, card],
    },
  })),
  
  removeCard: (cardId) => set((state) => ({
    cards: {
      ...state.cards,
      hand: state.cards.hand.filter(c => c.id !== cardId),
      discard: [...state.cards.discard, state.cards.hand.find(c => c.id === cardId)!],
    },
  })),
  
  investCard: (eventId, card) => set((state) => {
    const event = state.events.active.find(e => e.id === eventId);
    if (!event) return state;
    
    const updatedEvents = state.events.active.map(e => 
      e.id === eventId 
        ? { ...e, investedCards: [...e.investedCards, card] }
        : e
    );
    
    return {
      cards: {
        ...state.cards,
        hand: state.cards.hand.filter(c => c.id !== card.id),
      },
      events: {
        ...state.events,
        active: updatedEvents,
      },
    };
  }),
  
  returnCard: (eventId, cardId) => set((state) => {
    const event = state.events.active.find(e => e.id === eventId);
    if (!event) return state;
    
    const card = event.investedCards.find(c => c.id === cardId);
    if (!card) return state;
    
    const updatedEvents = state.events.active.map(e => 
      e.id === eventId 
        ? { ...e, investedCards: e.investedCards.filter(c => c.id !== cardId) }
        : e
    );
    
    return {
      cards: {
        ...state.cards,
        hand: [...state.cards.hand, card],
      },
      events: {
        ...state.events,
        active: updatedEvents,
      },
    };
  }),
  
  // Destiny card management
  addDestinyCard: (destinyCard) => set((state) => ({
    cards: {
      ...state.cards,
      destinyCards: [...state.cards.destinyCards, destinyCard],
    },
  })),
  
  drawDestinyCard: () => {
    // TODO: Implement destiny card drawing logic with weighted random
    console.log('Drawing destiny card');
  },
  
  completeDestinyCard: (destinyId) => set((state) => ({
    cards: {
      ...state.cards,
      destinyCards: state.cards.destinyCards.map(dc => 
        dc.id === destinyId ? { ...dc, completed: true } : dc
      ),
    },
  })),
  
  // Event management
  startEvent: (event) => set((state) => ({
    events: {
      ...state.events,
      active: [...state.events.active, event],
      available: state.events.available.filter(id => id !== event.id),
    },
  })),
  
  completeEvent: (eventId) => set((state) => {
    const event = state.events.active.find(e => e.id === eventId);
    if (!event) return state;
    
    // Return invested cards to hand
    const returnedCards = event.investedCards;
    
    return {
      cards: {
        ...state.cards,
        hand: [...state.cards.hand, ...returnedCards],
      },
      events: {
        ...state.events,
        active: state.events.active.filter(e => e.id !== eventId),
        completed: [...state.events.completed, eventId],
      },
    };
  }),
  
  updateEventProgress: (eventId) => {
    // TODO: Implement event progress update
    console.log('Updating event progress:', eventId);
  },
  
  // Attribute management
  modifyAttribute: (attribute, value) => set((state) => ({
    protagonist: {
      ...state.protagonist,
      attributes: {
        ...state.protagonist.attributes,
        [attribute]: Math.max(0, state.protagonist.attributes[attribute] + value),
      },
    },
  })),
  
  modifyReputation: (reputation, value) => set((state) => {
    // P1#8: Clamp reputation to [-100, 100]
    const newVal = Math.max(-100, Math.min(100, state.reputation[reputation] + value));
    const updatedReputation = { ...state.reputation, [reputation]: newVal };

    // P0#3: Apply chain reactions (side effects)
    const sideEffects = calculateReputationSideEffects(reputation, value);
    for (const effect of sideEffects) {
      const current = updatedReputation[effect.type];
      updatedReputation[effect.type] = Math.max(-100, Math.min(100, current + effect.change));
    }

    return { reputation: updatedReputation };
  }),
  
  // Character management
  recruitCharacter: (character) => set((state) => {
    // P1#9: Prevent duplicate recruitment
    if (state.characters.some(c => c.id === character.id)) return state;
    return { characters: [...state.characters, character] };
  }),
  
  modifyAffection: (characterId, value) => set((state) => ({
    characters: state.characters.map(c => 
      c.id === characterId 
        ? { ...c, affection: Math.max(0, Math.min(100, c.affection + value)) }
        : c
    ),
  })),
  
  modifyLoyalty: (characterId, value) => set((state) => ({
    characters: state.characters.map(c => 
      c.id === characterId 
        ? { ...c, loyalty: Math.max(0, Math.min(100, c.loyalty + value)) }
        : c
    ),
  })),
  
  // Gold management
  addGold: (amount) => set((state) => ({
    gold: state.gold + amount,
  })),
  
  spendGold: (amount) => {
    const state = get();
    if (state.gold >= amount) {
      set({ gold: state.gold - amount });
      return true;
    }
    return false;
  },
  
  // Dice roll
  rollDice: (count, successThreshold = 4) => {
    const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    const successes = rolls.filter(roll => roll >= successThreshold).length;
    
    return {
      rolls,
      successes,
      required: 0, // Will be set by the event
      success: false, // Will be determined by the event
    };
  },
  
  // Save/Load
  saveGame: (slot) => {
    const state = get();
    const saveData = {
      version: '1.0.0',
      saveDate: new Date(),
      saveSlot: slot,
      gamePhase: state.gamePhase,
      gameState: {
        day: state.day,
        playerId: state.playerId,
        narrator: state.narrator,
        protagonist: state.protagonist,
        cards: state.cards,
        characters: state.characters,
        reputation: state.reputation,
        events: state.events,
        gold: state.gold,
        endings: state.endings,
        meta: state.meta,
      },
    };
    
    localStorage.setItem(`save_slot_${slot}`, JSON.stringify(saveData));
    console.log(`Game saved to slot ${slot}`);
  },
  
  loadGame: (slot) => {
    const saveDataStr = localStorage.getItem(`save_slot_${slot}`);
    if (saveDataStr) {
      const saveData = JSON.parse(saveDataStr);
      // Restore game state and phase; default to 'playing' if not persisted
      const restoredPhase: 'narrator_select' | 'playing' | 'ending' | 'shop' =
        saveData.gamePhase === 'playing' || saveData.gamePhase === 'ending' ||
        saveData.gamePhase === 'shop' || saveData.gamePhase === 'narrator_select'
          ? saveData.gamePhase
          : 'playing';
      set({ ...saveData.gameState, gamePhase: restoredPhase });
      console.log(`Game loaded from slot ${slot}`);
    }
  },
  
  // Reset
  resetGame: () => set(initialGameState),
  
  // Phase 3: Game Phase management
  gamePhase: 'narrator_select' as const,
  setGamePhase: (phase) => set({ gamePhase: phase }),
  
  // Phase 3: Narrator selection
  selectNarrator: (narratorId) => set(() => {
    const baseState = { ...initialGameState };
    const modifiedState = applyNarratorToInitialState(narratorId, baseState);
    return { ...modifiedState, narrator: narratorId };
  }),
  
  // Phase 3: Ending system
  endingResult: null as EndingResult | null,
  
  triggerEnding: () => {
    const state = get();
    const meta = state.metaProgress;
    const ending = findBestEnding(state, meta);
    
    if (ending) {
      const result = calculateEndingResult(ending, state, meta);
      
      // Update meta state
      const updatedMeta: MetaState = {
        ...meta,
        rebirthPoints: meta.rebirthPoints + result.rebirthPointsEarned,
        totalRebirthPoints: meta.totalRebirthPoints + result.rebirthPointsEarned,
        endingsUnlocked: meta.endingsUnlocked.includes(ending.id)
          ? meta.endingsUnlocked
          : [...meta.endingsUnlocked, ending.id],
        totalPlaythroughs: meta.totalPlaythroughs + 1,
        achievements: [
          ...meta.achievements,
          ...(ending.rewards.achievements || []).filter(a => !meta.achievements.includes(a)),
        ],
        narratorsUnlocked: [
          ...meta.narratorsUnlocked,
          ...(ending.rewards.unlocks || []).filter(u => u.startsWith('narrator_') && !meta.narratorsUnlocked.includes(u.replace('narrator_', ''))),
        ],
        bestEnding: !meta.bestEnding || result.totalPoints > meta.bestEnding.points
          ? { endingId: ending.id, rank: result.score.overall, points: result.totalPoints }
          : meta.bestEnding,
      };
      
      saveMetaState(updatedMeta);
      
      set({
        endingResult: result,
        gamePhase: 'ending',
        metaProgress: updatedMeta,
        endings: {
          ...state.endings,
          current: ending.id,
          unlocked: updatedMeta.endingsUnlocked,
        },
      });
    } else {
      // Default ending (tragedy)
      const defaultEnding = getDefaultEnding();
      const result = calculateEndingResult(defaultEnding, state, meta);
      
      const updatedMeta: MetaState = {
        ...meta,
        totalPlaythroughs: meta.totalPlaythroughs + 1,
        endingsUnlocked: meta.endingsUnlocked.includes(defaultEnding.id)
          ? meta.endingsUnlocked
          : [...meta.endingsUnlocked, defaultEnding.id],
        rebirthPoints: meta.rebirthPoints + result.rebirthPointsEarned,
        totalRebirthPoints: meta.totalRebirthPoints + result.rebirthPointsEarned,
      };
      
      saveMetaState(updatedMeta);
      
      set({
        endingResult: result,
        gamePhase: 'ending',
        metaProgress: updatedMeta,
      });
    }
  },
  
  triggerSpecificEnding: (endingId) => {
    const state = get();
    const meta = state.metaProgress;
    const ending = getEndingById(endingId);
    
    if (ending) {
      const result = calculateEndingResult(ending, state, meta);
      
      const updatedMeta: MetaState = {
        ...meta,
        rebirthPoints: meta.rebirthPoints + result.rebirthPointsEarned,
        totalRebirthPoints: meta.totalRebirthPoints + result.rebirthPointsEarned,
        endingsUnlocked: meta.endingsUnlocked.includes(ending.id)
          ? meta.endingsUnlocked
          : [...meta.endingsUnlocked, ending.id],
        totalPlaythroughs: meta.totalPlaythroughs + 1,
      };
      
      saveMetaState(updatedMeta);
      
      set({
        endingResult: result,
        gamePhase: 'ending',
        metaProgress: updatedMeta,
      });
    }
  },
  
  // Phase 3: Meta / Rebirth
  metaProgress: loadMetaState(),
  
  purchaseShopItem: (itemId) => {
    const state = get();
    const newMeta = purchaseItem(itemId, state.metaProgress);
    if (newMeta !== state.metaProgress) {
      saveMetaState(newMeta);
      set({ metaProgress: newMeta });
      return true;
    }
    return false;
  },
  
  getShopItems: () => {
    const state = get();
    return getShopItemsWithStatus(state.metaProgress);
  },
  
  // Phase 3: Start new game with narrator + shop effects
  startNewGame: (narratorId) => {
    const state = get();
    const meta = state.metaProgress;
    
    // Start from base state
    let newState = { ...initialGameState, playerId: 'player_' + Date.now() };
    
    // Apply narrator rules
    newState = applyNarratorToInitialState(narratorId, newState);
    
    // Apply shop effects
    newState = applyShopEffects(newState, meta);
    
    set({
      ...newState,
      gamePhase: 'playing',
      endingResult: null,
      metaProgress: meta,
    });
  },
  
  // Phase 3: Check for ending triggers (called on day advance)
  checkForEndings: () => {
    const state = get();
    const meta = state.metaProgress;

    // Guard: don't re-trigger if already in ending phase
    if (state.gamePhase !== 'playing') return false;
    
    // Check for expired destiny cards first (game over)
    const expiredCards = state.cards.destinyCards.filter(dc => dc.daysRemaining <= 0 && !dc.completed);
    if (expiredCards.length > 0) {
      // Check if player has revival buff
      const revivalBuff = state.protagonist.buffs.find(b => b.id === 'shop_revival' && b.duration > 0);
      if (revivalBuff) {
        // Use revival: remove the buff and give 7 more days
        set({
          protagonist: {
            ...state.protagonist,
            buffs: state.protagonist.buffs.map(b => 
              b.id === 'shop_revival' ? { ...b, duration: 0 } : b
            ),
          },
          cards: {
            ...state.cards,
            destinyCards: state.cards.destinyCards.map(dc => 
              dc.daysRemaining <= 0 && !dc.completed
                ? { ...dc, daysRemaining: 7 }
                : dc
            ),
          },
        });
        return false;
      }
      
      // Game over - trigger default ending
      get().triggerEnding();
      return true;
    }
    
    // Check for max day (150 days = game end)
    if (state.day >= 150) {
      get().triggerEnding();
      return true;
    }
    
    // Normal ending check
    const ending = findBestEnding(state, meta);
    if (ending && ending.priority >= 70) {
      // High-priority endings trigger automatically
      get().triggerEnding();
      return true;
    }
    
    return false;
  },
}));
