import { DestinyCard, DestinyType, CardTier } from '@/types/game';

const destinyDescriptions: Record<DestinyType, Record<CardTier, { title: string; description: string; requirement: string }>> = {
  jianghu: {
    gold: {
      title: '江湖令（金）',
      description: '皇帝要求你结交天下顶尖的江湖豪杰，展示北凉在武林的影响力。',
      requirement: '招募一名金品江湖侠客，并使其好感度达到80以上',
    },
    silver: {
      title: '江湖令（银）',
      description: '皇帝要求你与江湖人士建立联系，增强北凉的江湖声望。',
      requirement: '与一名银品或以上的江湖豪杰结拜为兄弟',
    },
    bronze: {
      title: '江湖令（铜）',
      description: '皇帝要求你在江湖中展现北凉的风范。',
      requirement: '招募三名铜品或以上的江湖侠客',
    },
    stone: {
      title: '江湖令（石）',
      description: '皇帝要求你在江湖中建立基本人脉。',
      requirement: '招募五名任意品级的江湖侠客',
    },
  },
  wealth: {
    gold: {
      title: '富贵令（金）',
      description: '皇帝要求你举办一场震撼天下的盛宴，彰显北凉的富庶与气度。',
      requirement: '举办盛大宴席，花费3000两黄金，邀请至少5名金品宾客',
    },
    silver: {
      title: '富贵令（银）',
      description: '皇帝要求你展示北凉的财富，修建府邸楼阁。',
      requirement: '消耗1500两黄金用于修建或购买珍宝',
    },
    bronze: {
      title: '富贵令（铜）',
      description: '皇帝要求你挥霍财富，显示北凉的繁荣。',
      requirement: '消耗800两黄金用于奢侈品或宴会',
    },
    stone: {
      title: '富贵令（石）',
      description: '皇帝要求你展示一定的财富。',
      requirement: '消耗300两黄金',
    },
  },
  martial: {
    gold: {
      title: '武功令（金）',
      description: '皇帝要求你证明北凉的武力，完成极其危险的征战任务。',
      requirement: '前往吴家剑冢通过试炼，或挑战一品高手并获胜',
    },
    silver: {
      title: '武功令（银）',
      description: '皇帝要求你率军征讨敌对势力，展示北凉的武力。',
      requirement: '剿灭山贼巢穴或夺取北莽据点',
    },
    bronze: {
      title: '武功令（铜）',
      description: '皇帝要求你完成一次冒险任务。',
      requirement: '完成任意一个武力判定成功率高的事件',
    },
    stone: {
      title: '武功令（石）',
      description: '皇帝要求你展示基本的武力。',
      requirement: '将主角武功属性提升至5以上',
    },
  },
  blood: {
    gold: {
      title: '血刃令（金）',
      description: '皇帝要求你处决一名金品人物，以儆效尤。此令极其残酷……',
      requirement: '处决一名金品人物（可以是敌对或叛徒）',
    },
    silver: {
      title: '血刃令（银）',
      description: '皇帝怀疑王府中有叛徒，要求你清除内奸。',
      requirement: '处决一名银品人物（寻找叛徒或选择替罪羊）',
    },
    bronze: {
      title: '血刃令（铜）',
      description: '皇帝要求你展示雷霆手段，处决罪人。',
      requirement: '处决一名铜品人物或完成暗杀任务',
    },
    stone: {
      title: '血刃令（石）',
      description: '皇帝要求你展示决断之力。',
      requirement: '完成任意一个涉及杀戮的事件选项',
    },
  },
};

export function generateDestinyCard(type?: DestinyType, tier?: CardTier): DestinyCard {
  const types: DestinyType[] = ['jianghu', 'wealth', 'martial', 'blood'];
  const tiers: CardTier[] = ['gold', 'silver', 'bronze', 'stone'];
  
  const selectedType = type || types[Math.floor(Math.random() * types.length)];
  const selectedTier = tier || tiers[Math.floor(Math.random() * tiers.length)];
  
  const cardData = destinyDescriptions[selectedType][selectedTier];
  
  return {
    id: `destiny_${selectedType}_${selectedTier}_${Date.now()}`,
    type: selectedType,
    tier: selectedTier,
    title: cardData.title,
    description: cardData.description,
    requirement: cardData.requirement,
    daysRemaining: 14,
    completed: false,
  };
}

export function getDestinyTypeWeight(day: number): Record<DestinyType, number> {
  // As days progress, more dangerous destiny cards appear
  const baseDays = Math.floor(day / 10);
  
  return {
    jianghu: Math.max(0.3 - baseDays * 0.05, 0.1),
    wealth: Math.max(0.3 - baseDays * 0.05, 0.1),
    martial: Math.min(0.2 + baseDays * 0.05, 0.4),
    blood: Math.min(0.2 + baseDays * 0.05, 0.4),
  };
}

export function getTierWeight(day: number): Record<CardTier, number> {
  // As days progress, higher tier cards appear more frequently
  const baseDays = Math.floor(day / 14);
  
  return {
    stone: Math.max(0.4 - baseDays * 0.1, 0.1),
    bronze: Math.max(0.3 - baseDays * 0.05, 0.15),
    silver: Math.min(0.2 + baseDays * 0.05, 0.35),
    gold: Math.min(0.1 + baseDays * 0.1, 0.4),
  };
}
