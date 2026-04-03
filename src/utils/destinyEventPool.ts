import { DestinyType, CardTier, Reputation } from '@/types/game';

/**
 * 天命卡事件池映射
 * 每种天命卡类型对应一组可以完成该卡的事件ID
 */
export const destinyEventPools: Record<DestinyType, Record<CardTier, string[]>> = {
  jianghu: {
    gold: [
      'event_7',   // 结拜兄弟
      'event_11',  // 江湖大会
      'event_12',  // 比武招亲
      'event_14',  // 武林盟主竞选
    ],
    silver: [
      'event_7',   // 结拜兄弟
      'event_13',  // 门派纷争调解
      'event_15',  // 侠客追杀令
    ],
    bronze: [
      'event_16',  // 招募江湖侠客
      'event_17',  // 江湖宴会
    ],
    stone: [
      'event_16',  // 招募江湖侠客
      'event_18',  // 市集招募
    ],
  },
  
  wealth: {
    gold: [
      'event_6',   // 王府盛宴
      'event_19',  // 修建府邸
      'event_20',  // 购买稀世珍宝
    ],
    silver: [
      'event_21',  // 商队押送
      'event_22',  // 赈灾百姓
      'event_23',  // 贿赂朝臣
    ],
    bronze: [
      'event_24',  // 地下赌场
      'event_25',  // 奢侈品购买
    ],
    stone: [
      'event_26',  // 日常挥霍
      'event_10',  // 市集消费
    ],
  },
  
  martial: {
    gold: [
      'event_27',  // 剑冢试炼
      'event_28',  // 挑战天下第一
      'event_29',  // 武当问道
    ],
    silver: [
      'event_30',  // 剿灭山贼
      'event_31',  // 夺取北莽据点
      'event_32',  // 秘籍争夺
    ],
    bronze: [
      'event_33',  // 闭关修炼
      'event_34',  // 实战历练
    ],
    stone: [
      'event_35',  // 基础修炼
      'event_36',  // 武学切磋
    ],
  },
  
  blood: {
    gold: [
      'event_37',  // 处决金品叛徒
      'event_38',  // 暗杀朝廷重臣
      'event_39',  // 杀母仇人复仇
    ],
    silver: [
      'event_8',   // 诛杀叛徒（银品）
      'event_40',  // 边境血战
      'event_41',  // 暗杀任务
    ],
    bronze: [
      'event_42',  // 战场指挥
      'event_43',  // 保护刺杀目标
    ],
    stone: [
      'event_44',  // 小规模冲突
      'event_45',  // 处决罪犯
    ],
  },
};

/**
 * 检查事件是否可以完成指定的天命卡
 */
export function canEventCompleteDestiny(
  eventId: string, 
  destinyType: DestinyType, 
  destinyTier: CardTier
): boolean {
  const pool = destinyEventPools[destinyType][destinyTier];
  return pool.includes(eventId);
}

/**
 * 获取可以完成指定天命卡的所有事件ID
 */
export function getDestinyEventPool(
  destinyType: DestinyType, 
  destinyTier: CardTier
): string[] {
  return destinyEventPools[destinyType][destinyTier];
}

/**
 * 获取事件可以完成的天命卡类型
 */
export function getEventDestinyTypes(eventId: string): Array<{ type: DestinyType; tier: CardTier }> {
  const result: Array<{ type: DestinyType; tier: CardTier }> = [];
  
  for (const type in destinyEventPools) {
    const destinyType = type as DestinyType;
    for (const tier in destinyEventPools[destinyType]) {
      const destinyTier = tier as CardTier;
      if (destinyEventPools[destinyType][destinyTier].includes(eventId)) {
        result.push({ type: destinyType, tier: destinyTier });
      }
    }
  }
  
  return result;
}

/**
 * 天命卡完成判定逻辑
 */
export interface DestinyCompletionCriteria {
  type: 'event' | 'attribute' | 'gold' | 'character' | 'reputation';
  value: number | string | string[];
  operator?: '>' | '<' | '=' | '>=' | '<=';
}

/**
 * 获取天命卡的完成条件
 */
export function getDestinyCompletionCriteria(
  destinyType: DestinyType,
  destinyTier: CardTier
): DestinyCompletionCriteria[] {
  const criteriaMap: Record<DestinyType, Record<CardTier, DestinyCompletionCriteria[]>> = {
    jianghu: {
      gold: [
        { type: 'character', value: ['lichungang', 'dengtaia', 'wangzhonglou'], operator: '>=' },
        { type: 'attribute', value: 80, operator: '>=' }, // affection >= 80
      ],
      silver: [
        { type: 'event', value: 'event_7' }, // 结拜事件完成
      ],
      bronze: [
        { type: 'character', value: 3, operator: '>=' }, // 至少3名铜品角色
      ],
      stone: [
        { type: 'character', value: 5, operator: '>=' }, // 至少5名任意角色
      ],
    },
    wealth: {
      gold: [
        { type: 'gold', value: -3000, operator: '<=' }, // 消耗3000两
        { type: 'event', value: 'event_6' },
      ],
      silver: [
        { type: 'gold', value: -1500, operator: '<=' },
      ],
      bronze: [
        { type: 'gold', value: -800, operator: '<=' },
      ],
      stone: [
        { type: 'gold', value: -300, operator: '<=' },
      ],
    },
    martial: {
      gold: [
        { type: 'event', value: ['event_27', 'event_28', 'event_29'] }, // 完成任一事件
      ],
      silver: [
        { type: 'event', value: ['event_30', 'event_31', 'event_32'] },
      ],
      bronze: [
        { type: 'event', value: ['event_33', 'event_34'] },
      ],
      stone: [
        { type: 'attribute', value: 5, operator: '>=' }, // 武功 >= 5
      ],
    },
    blood: {
      gold: [
        { type: 'event', value: ['event_37', 'event_38', 'event_39'] },
      ],
      silver: [
        { type: 'event', value: ['event_8', 'event_40', 'event_41'] },
      ],
      bronze: [
        { type: 'event', value: ['event_42', 'event_43'] },
      ],
      stone: [
        { type: 'event', value: ['event_44', 'event_45'] },
      ],
    },
  };
  
  return criteriaMap[destinyType][destinyTier] || [];
}

/**
 * 检查天命卡是否已完成
 */
export function checkDestinyCompletion(
  destinyType: DestinyType,
  destinyTier: CardTier,
  gameState: {
    completedEvents: string[];
    gold: number;
    characters: Array<{ tier: CardTier }>;
    protagonist: { attributes: { martial: number; strategy: number; virtue: number } };
    reputation: Reputation;
  }
): boolean {
  const criteria = getDestinyCompletionCriteria(destinyType, destinyTier);
  
  return criteria.every(criterion => {
    switch (criterion.type) {
      case 'event':
        if (Array.isArray(criterion.value)) {
          return criterion.value.some(eventId => gameState.completedEvents.includes(eventId));
        }
        return gameState.completedEvents.includes(criterion.value as string);
      
      case 'gold':
        // Check if enough gold was spent (negative value)
        return gameState.gold >= (criterion.value as number);
      
      case 'character':
        if (typeof criterion.value === 'number') {
          return gameState.characters.length >= criterion.value;
        }
        // Check if specific characters are recruited
        return Array.isArray(criterion.value);
      
      case 'attribute':
        return gameState.protagonist.attributes.martial >= (criterion.value as number);
      
      case 'reputation':
        return true; // Placeholder
      
      default:
        return false;
    }
  });
}
