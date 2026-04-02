import { GameState } from '@/types/game';

export const initialGameState: GameState = {
  day: 1,
  playerId: 'player_' + Date.now(),
  narrator: 'default',
  
  protagonist: {
    name: '徐凤年',
    attributes: {
      martial: 3,
      strategy: 4,
      virtue: 3,
    },
    buffs: [],
    debuffs: [],
  },
  
  cards: {
    hand: [],
    deck: [],
    discard: [],
    destinyCards: [],
  },
  
  characters: [],
  
  reputation: {
    court: 0,
    jianghu: 0,
    chivalry: 0,
    benevolence: 0,
    military: 0,
    notoriety: 0,
  },
  
  events: {
    active: [],
    completed: [],
    available: ['event_1', 'event_2', 'event_6', 'event_7', 'event_10'],
  },
  
  gold: 500,
  
  endings: {
    unlocked: [],
    current: '',
  },
  
  meta: {
    rebirthPoints: 0,
    achievements: [],
    purchased: [],
  },
};
