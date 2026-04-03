import type { Reputation, ReputationType, EventChoice } from '@/types/game';

/**
 * 声望系统工具函数
 * 用于处理事件选项解锁、角色招募条件等声望相关逻辑
 */

// 声望阈值常量
export const REPUTATION_THRESHOLDS = {
  VERY_LOW: -50,
  LOW: -20,
  NEUTRAL: 0,
  MODERATE: 20,
  HIGH: 50,
  VERY_HIGH: 80,
  LEGENDARY: 100,
};

/**
 * 获取声望等级描述
 */
export function getReputationLevel(value: number): {
  level: string;
  description: string;
  color: string;
} {
  if (value >= REPUTATION_THRESHOLDS.LEGENDARY) {
    return { level: '传奇', description: '天下皆知', color: '#FFD700' };
  } else if (value >= REPUTATION_THRESHOLDS.VERY_HIGH) {
    return { level: '极高', description: '名动四方', color: '#FFA500' };
  } else if (value >= REPUTATION_THRESHOLDS.HIGH) {
    return { level: '高', description: '小有名气', color: '#32CD32' };
  } else if (value >= REPUTATION_THRESHOLDS.MODERATE) {
    return { level: '中', description: '略有所闻', color: '#87CEEB' };
  } else if (value >= REPUTATION_THRESHOLDS.NEUTRAL) {
    return { level: '中立', description: '默默无闻', color: '#A9A9A9' };
  } else if (value >= REPUTATION_THRESHOLDS.LOW) {
    return { level: '低', description: '名声不佳', color: '#FFA07A' };
  } else {
    return { level: '极低', description: '臭名昭著', color: '#DC143C' };
  }
}

/**
 * 检查事件选项是否因声望不足而被锁定
 */
export function isChoiceUnlockedByReputation(
  choice: EventChoice,
  reputation: Reputation
): { unlocked: boolean; reason?: string } {
  if (!choice.requirements) {
    return { unlocked: true };
  }

  for (const req of choice.requirements) {
    if (req.type === 'reputation' && req.reputation && req.value !== undefined) {
      const currentValue = reputation[req.reputation];
      
      if (currentValue < req.value) {
        const reputationType = getReputationDisplayName(req.reputation);
        return {
          unlocked: false,
          reason: `需要${reputationType} ≥ ${req.value}（当前: ${currentValue}）`,
        };
      }
    }
  }

  return { unlocked: true };
}

/**
 * 获取声望类型的中文显示名称
 */
export function getReputationDisplayName(type: ReputationType): string {
  const displayNames: Record<ReputationType, string> = {
    court: '庙堂权势',
    jianghu: '江湖声望',
    chivalry: '侠名',
    benevolence: '民间善名',
    military: '军中威望',
    notoriety: '凶名',
  };
  return displayNames[type];
}

/**
 * 检查角色招募条件（基于声望）
 */
export function canRecruitCharacter(
  characterId: string,
  reputation: Reputation
): { canRecruit: boolean; reason?: string } {
  const recruitmentRequirements: Record<string, Array<{
    reputation: ReputationType;
    value: number;
  }>> = {
    // 武当派系 - 需要江湖声望
    lichungang: [
      { reputation: 'jianghu', value: 80 },
      { reputation: 'chivalry', value: 60 },
    ],
    wangzhonglou: [
      { reputation: 'jianghu', value: 60 },
      { reputation: 'chivalry', value: 50 },
    ],
    hongxixiang: [
      { reputation: 'jianghu', value: 40 },
    ],
    wangxiaoping: [
      { reputation: 'jianghu', value: 20 },
    ],

    // 江湖剑客 - 需要侠名或江湖声望
    dengtaia: [
      { reputation: 'jianghu', value: 70 },
      { reputation: 'chivalry', value: 60 },
    ],
    shuxiu: [
      { reputation: 'chivalry', value: 40 },
    ],

    // 庙堂权臣 - 需要庙堂权势
    zhangjulu: [
      { reputation: 'court', value: 60 },
    ],
    songzhaoxi: [
      { reputation: 'court', value: 40 },
      { reputation: 'military', value: 30 },
    ],

    // 北莽势力 - 需要特殊条件或凶名
    luoyang: [
      { reputation: 'court', value: 50 },
    ],
    tuobapusa: [
      { reputation: 'military', value: 80 },
    ],
    hongjia: [
      { reputation: 'notoriety', value: 40 },
    ],

    // 西蜀势力 - 需要姜泥好感度或侠名
    caochangqing: [
      { reputation: 'chivalry', value: 50 },
    ],

    // 江湖门派
    xuanyuanjingcheng: [
      { reputation: 'court', value: 50 },
      { reputation: 'jianghu', value: 50 },
    ],
    wujiajianzhong: [
      { reputation: 'jianghu', value: 70 },
    ],
    longhushanshi: [
      { reputation: 'jianghu', value: 40 },
      { reputation: 'benevolence', value: 30 },
    ],

    // 北凉军将 - 需要军中威望
    zhulushan: [
      { reputation: 'military', value: 40 },
    ],
    ningemei: [
      { reputation: 'military', value: 20 },
    ],

    // 红颜知己 - 需要侠名或江湖声望
    yuyouwei: [
      { reputation: 'jianghu', value: 50 },
    ],
    nangongpushe: [
      { reputation: 'chivalry', value: 40 },
    ],
    peinanwei: [
      { reputation: 'benevolence', value: 30 },
    ],
    baihuerilian: [
      { reputation: 'jianghu', value: 40 },
    ],

    // 奇人异士
    wuliuding: [
      { reputation: 'benevolence', value: 20 },
    ],

    // 孤傲剑客
    yulangya: [
      { reputation: 'jianghu', value: 50 },
    ],
  };

  const requirements = recruitmentRequirements[characterId];
  
  if (!requirements) {
    // 没有声望要求的角色可以直接招募
    return { canRecruit: true };
  }

  // 检查所有声望要求（AND逻辑）
  for (const req of requirements) {
    const currentValue = reputation[req.reputation];
    if (currentValue < req.value) {
      const reputationType = getReputationDisplayName(req.reputation);
      return {
        canRecruit: false,
        reason: `需要${reputationType} ≥ ${req.value}（当前: ${currentValue}）`,
      };
    }
  }

  return { canRecruit: true };
}

/**
 * 计算声望对结局的影响
 */
export function getEndingReputationInfluence(reputation: Reputation): {
  availableEndingTypes: string[];
  bonuses: Record<string, number>;
} {
  const availableEndingTypes: string[] = [];
  const bonuses: Record<string, number> = {};

  // 江湖归隐线 - 需要高江湖声望或侠名
  if (reputation.jianghu >= 60 || reputation.chivalry >= 60) {
    availableEndingTypes.push('jianghu_retire');
    bonuses['jianghu_retire'] = (reputation.jianghu + reputation.chivalry) / 2;
  }

  // 北凉王线 - 需要高军中威望
  if (reputation.military >= 70) {
    availableEndingTypes.push('beiliang_king');
    bonuses['beiliang_king'] = reputation.military;
  }

  // 离阳朝臣线 - 需要高庙堂权势
  if (reputation.court >= 60) {
    availableEndingTypes.push('court_minister');
    bonuses['court_minister'] = reputation.court;
  }

  // 武林盟主线 - 需要极高江湖声望和侠名
  if (reputation.jianghu >= 80 && reputation.chivalry >= 70) {
    availableEndingTypes.push('wulin_leader');
    bonuses['wulin_leader'] = (reputation.jianghu + reputation.chivalry) / 2;
  }

  // 统一天下线 - 需要多维度高声望
  if (
    reputation.court >= 60 &&
    reputation.military >= 70 &&
    reputation.jianghu >= 50
  ) {
    availableEndingTypes.push('unify_world');
    bonuses['unify_world'] = (reputation.court + reputation.military + reputation.jianghu) / 3;
  }

  // 北莽线 - 需要特殊条件
  if (reputation.military >= 60 || reputation.notoriety >= 50) {
    availableEndingTypes.push('beimang_route');
  }

  // 复仇线 - 需要高凶名或极高侠名
  if (reputation.notoriety >= 60 || reputation.chivalry >= 80) {
    availableEndingTypes.push('revenge_route');
  }

  // 民间英雄 - 需要高民间善名
  if (reputation.benevolence >= 70) {
    availableEndingTypes.push('folk_hero');
    bonuses['folk_hero'] = reputation.benevolence;
  }

  return { availableEndingTypes, bonuses };
}

/**
 * 声望达到阈值后的特殊奖励
 */
export function getReputationMilestoneRewards(
  reputation: Reputation
): Array<{
  type: ReputationType;
  milestone: number;
  reward: string;
  unlocked: boolean;
}> {
  const milestones: Array<{
    type: ReputationType;
    milestone: number;
    reward: string;
  }> = [
    { type: 'court', milestone: 50, reward: '解锁朝廷高级事件，获得皇帝召见' },
    { type: 'jianghu', milestone: 60, reward: '解锁武林大会事件，可竞选武林盟主' },
    { type: 'chivalry', milestone: 70, reward: '江湖侠客自愿追随，招募成功率+20%' },
    { type: 'benevolence', milestone: 60, reward: '民心所向，获得「仁者无敌」称号' },
    { type: 'military', milestone: 70, reward: '军中将士拥戴，军事行动成功率+30%' },
    { type: 'notoriety', milestone: 60, reward: '凶名远扬，敌人闻风丧胆' },
  ];

  return milestones.map(milestone => ({
    ...milestone,
    unlocked: reputation[milestone.type] >= milestone.milestone,
  }));
}

/**
 * 计算声望变化时的连锁反应
 */
export function calculateReputationSideEffects(
  reputationType: ReputationType,
  change: number
): Array<{ type: ReputationType; change: number; reason: string }> {
  const sideEffects: Array<{ type: ReputationType; change: number; reason: string }> = [];

  // 庙堂权势和江湖声望往往相冲突
  if (reputationType === 'court' && change > 0) {
    sideEffects.push({
      type: 'jianghu',
      change: -Math.floor(change * 0.3),
      reason: '朝廷走得太近，江湖人士有所疏远',
    });
  }

  // 凶名和侠名相冲突
  if (reputationType === 'notoriety' && change > 0) {
    sideEffects.push({
      type: 'chivalry',
      change: -Math.floor(change * 0.5),
      reason: '凶名远扬，侠名受损',
    });
    sideEffects.push({
      type: 'benevolence',
      change: -Math.floor(change * 0.3),
      reason: '杀戮过重，民间评价下降',
    });
  }

  // 侠名提升有助于江湖声望
  if (reputationType === 'chivalry' && change > 0) {
    sideEffects.push({
      type: 'jianghu',
      change: Math.floor(change * 0.2),
      reason: '侠义之举传遍江湖',
    });
  }

  // 民间善名提升有助于侠名
  if (reputationType === 'benevolence' && change > 0) {
    sideEffects.push({
      type: 'chivalry',
      change: Math.floor(change * 0.1),
      reason: '善行义举，侠名渐增',
    });
  }

  // 军中威望过高可能引起朝廷猜忌
  if (reputationType === 'military' && change > 10) {
    sideEffects.push({
      type: 'court',
      change: -Math.floor(change * 0.2),
      reason: '功高震主，朝廷警惕',
    });
  }

  return sideEffects;
}

/**
 * 获取声望对事件成功率的修正
 */
export function getReputationBonus(
  eventType: string,
  reputation: Reputation
): number {
  let bonus = 0;

  // 根据事件类型和相关声望给予加成
  const bonusMap: Record<string, Array<{ type: ReputationType; weight: number }>> = {
    negotiation: [
      { type: 'court', weight: 0.2 },
      { type: 'jianghu', weight: 0.1 },
    ],
    combat: [
      { type: 'military', weight: 0.3 },
      { type: 'notoriety', weight: 0.2 },
    ],
    chivalry: [
      { type: 'chivalry', weight: 0.3 },
      { type: 'jianghu', weight: 0.2 },
    ],
    benevolence: [
      { type: 'benevolence', weight: 0.3 },
      { type: 'chivalry', weight: 0.1 },
    ],
  };

  const relevantBonuses = bonusMap[eventType] || [];
  for (const { type, weight } of relevantBonuses) {
    bonus += reputation[type] * weight;
  }

  return Math.floor(bonus / 10); // 每10点声望提供1点成功率加成
}
