import { ShopItem, ShopEffect, MetaState, GameState } from '@/types/game';
import { shopItems, getShopItemsByCategory, getCategoryDisplayName } from '@/data/shopItems';

// Get a fresh copy of shop items with purchase status from metaState
export function getShopItemsWithStatus(metaState: MetaState): ShopItem[] {
  return shopItems.map(item => ({
    ...item,
    currentPurchases: metaState.purchased.filter(id => id === item.id).length,
    isUnlocked: item.isUnlocked || checkShopItemUnlock(item, metaState),
  }));
}

function checkShopItemUnlock(item: ShopItem, metaState: MetaState): boolean {
  // Check if unlock condition is met based on achievements, endings, playthroughs
  if (!item.unlockCondition) return item.isUnlocked;
  // Simple checks based on condition string patterns
  if (item.unlockCondition.includes('通关') && metaState.totalPlaythroughs >= 1) return true;
  if (item.unlockCondition.includes('结局') && metaState.endingsUnlocked.length >= 5) return true;
  return item.isUnlocked;
}

// Check if player can buy an item
export function canPurchase(item: ShopItem, metaState: MetaState): { canBuy: boolean; reason?: string } {
  if (!item.isUnlocked) return { canBuy: false, reason: '尚未解锁' };
  if (item.maxPurchases > 0 && item.currentPurchases >= item.maxPurchases) return { canBuy: false, reason: '已达购买上限' };
  if (metaState.rebirthPoints < item.cost) return { canBuy: false, reason: '轮回悟道点不足' };
  return { canBuy: true };
}

// Purchase an item - returns updated metaState
export function purchaseItem(itemId: string, metaState: MetaState): MetaState {
  const item = shopItems.find(i => i.id === itemId);
  if (!item) return metaState;

  const check = canPurchase(
    { ...item, currentPurchases: metaState.purchased.filter(id => id === itemId).length },
    metaState
  );
  if (!check.canBuy) return metaState;

  return {
    ...metaState,
    rebirthPoints: metaState.rebirthPoints - item.cost,
    purchased: [...metaState.purchased, itemId],
  };
}

// Apply all purchased shop effects to a new game's initial state
export function applyShopEffects(baseState: GameState, metaState: MetaState): GameState {
  let state = { ...baseState };
  // Deep clone nested objects
  state.protagonist = {
    ...state.protagonist,
    attributes: { ...state.protagonist.attributes },
  };
  state.reputation = { ...state.reputation };
  state.cards = { ...state.cards, destinyCards: [...state.cards.destinyCards] };

  // Group purchased items
  const purchasedItems = metaState.purchased
    .map(id => shopItems.find(item => item.id === id))
    .filter((item): item is ShopItem => item !== undefined);

  for (const item of purchasedItems) {
    state = applySingleEffect(state, item.effect);
  }

  return state;
}

function applySingleEffect(state: GameState, effect: ShopEffect): GameState {
  switch (effect.type) {
    case 'attribute_bonus': {
      if (effect.target === 'all') {
        state.protagonist.attributes.martial += Number(effect.value);
        state.protagonist.attributes.strategy += Number(effect.value);
        state.protagonist.attributes.virtue += Number(effect.value);
      } else if (effect.target && effect.target in state.protagonist.attributes) {
        (state.protagonist.attributes as any)[effect.target] += Number(effect.value);
      }
      break;
    }
    case 'gold_bonus': {
      state.gold += Number(effect.value);
      break;
    }
    case 'reputation_bonus': {
      if (effect.target && effect.target in state.reputation) {
        (state.reputation as any)[effect.target] += Number(effect.value);
      }
      break;
    }
    case 'dice_bonus': {
      // Store as buff
      state.protagonist.buffs.push({
        id: 'shop_dice_bonus',
        name: '运势之子',
        description: '骰子判定+1',
        duration: -1, // permanent
        effect: `dice_bonus:${effect.value}`,
      });
      break;
    }
    case 'destiny_interval': {
      // Store as buff for later use
      state.protagonist.buffs.push({
        id: 'shop_destiny_interval',
        name: '天命宽限',
        description: `天命卡间隔+${effect.value}天`,
        duration: -1,
        effect: `destiny_interval:${effect.value}`,
      });
      break;
    }
    case 'revival': {
      state.protagonist.buffs.push({
        id: 'shop_revival',
        name: '起死回生',
        description: '天命卡失败时有一次复活机会',
        duration: 1,
        effect: 'revival:1',
      });
      break;
    }
    case 'preview_destiny': {
      state.protagonist.buffs.push({
        id: 'shop_preview',
        name: '窥视天命',
        description: '可以预览下一张天命卡',
        duration: -1,
        effect: 'preview_destiny:1',
      });
      break;
    }
    case 'character_start': {
      // Will be handled by the game initialization logic
      break;
    }
    case 'difficulty_modifier': {
      state.protagonist.buffs.push({
        id: 'shop_difficulty',
        name: Number(effect.value) < 0 ? '降低难度' : '提升难度',
        description: `全局难度${Number(effect.value) > 0 ? '+' : ''}${effect.value}`,
        duration: -1,
        effect: `difficulty:${effect.value}`,
      });
      break;
    }
    case 'reward_multiplier': {
      state.protagonist.buffs.push({
        id: 'shop_reward',
        name: '提升奖励',
        description: `奖励+${(Number(effect.value) - 1) * 100}%`,
        duration: -1,
        effect: `reward_multiplier:${effect.value}`,
      });
      break;
    }
    default:
      break;
  }
  return state;
}

// Calculate rebirth points earned at end of game
export function calculateRebirthPoints(
  daysPlayed: number,
  endingRebirthPoints: number,
  isFirstEnding: boolean,
  eventsCompleted: number,
  destinyCardsCompleted: number,
  endingRank: string
): number {
  let points = endingRebirthPoints;

  // First-time ending bonus
  if (isFirstEnding) points += 20;

  // Day bonus (1 point per 10 days)
  points += Math.floor(daysPlayed / 10);

  // Events bonus (1 point per 5 events)
  points += Math.floor(eventsCompleted / 5);

  // Destiny cards bonus (5 points per completed card)
  points += destinyCardsCompleted * 5;

  // Rank bonus
  const rankBonus: Record<string, number> = { S: 30, A: 20, B: 10, C: 5, D: 0 };
  points += rankBonus[endingRank] || 0;

  return points;
}

// Re-export helpers
export { getShopItemsByCategory, getCategoryDisplayName };
