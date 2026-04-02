import { create } from 'zustand';
import { GameState, Card, GameEvent, DestinyCard, Character, DiceRollResult } from '@/types/game';
import { initialGameState } from '@/data/initialState';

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
}

type GameStore = GameState & GameActions;

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialGameState,
  
  // Day management
  nextDay: () => set((state) => {
    const newDay = state.day + 1;
    
    // Update destiny cards countdown
    const updatedDestinyCards = state.cards.destinyCards.map(dc => ({
      ...dc,
      daysRemaining: dc.daysRemaining - 1,
    }));
    
    // Check for expired destiny cards (Game Over)
    const expiredCards = updatedDestinyCards.filter(dc => dc.daysRemaining <= 0 && !dc.completed);
    if (expiredCards.length > 0) {
      // TODO: Trigger game over
      console.log('Game Over: Destiny card expired');
    }
    
    // Update active events
    const updatedEvents = state.events.active.map(event => ({
      ...event,
      daysRemaining: event.daysRemaining - 1,
    }));
    
    return {
      day: newDay,
      cards: {
        ...state.cards,
        destinyCards: updatedDestinyCards,
      },
      events: {
        ...state.events,
        active: updatedEvents,
      },
    };
  }),
  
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
  
  modifyReputation: (reputation, value) => set((state) => ({
    reputation: {
      ...state.reputation,
      [reputation]: state.reputation[reputation] + value,
    },
  })),
  
  // Character management
  recruitCharacter: (character) => set((state) => ({
    characters: [...state.characters, character],
  })),
  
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
      set(saveData.gameState);
      console.log(`Game loaded from slot ${slot}`);
    }
  },
  
  // Reset
  resetGame: () => set(initialGameState),
}));
