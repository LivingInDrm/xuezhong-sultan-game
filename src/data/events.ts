import { GameEvent } from '@/types/game';

export const events: Record<string, GameEvent> = {
  event_1: {
    id: 'event_1',
    name: '天命压迫',
    type: 'main',
    description: '离阳皇帝的密使送来一封加急密信和一张天命卡。信中写道："北凉功高震主，朕心忧之。闻世子机敏过人，特赐天命一道，限七日内完成，以表忠心。若有违逆……株连九族。"',
    duration: 1,
    daysRemaining: 1,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'accept',
        text: '接受天命卡（继续游戏）',
        consequences: [
          {
            type: 'reputation',
            reputation: 'court',
            value: -5,
            description: '接受了皇帝的压迫，庙堂权势-5',
          },
        ],
      },
      {
        id: 'refuse',
        text: '拒绝天命（勇气可嘉结局）',
        consequences: [
          {
            type: 'ending',
            description: 'Game Over - 勇气可嘉结局',
          },
        ],
      },
    ],
  },
  
  event_2: {
    id: 'event_2',
    name: '听潮湖畔',
    type: 'side',
    description: '姜泥难得主动邀你到听潮湖畔散心。湖面如镜，倒映着远处北凉王府的飞檐翘角。她轻声说："世子，你说……如果西楚没有亡国，我现在会是什么样？"',
    duration: 1,
    daysRemaining: 1,
    requiredCards: [
      {
        type: 'character',
        specific: 'jiangni',
        count: 1,
      },
    ],
    investedCards: [],
    triggerConditions: [
      {
        type: 'character',
        operator: '>=',
        value: 'jiangni_affection_30',
      },
    ],
    choices: [
      {
        id: 'virtue_choice',
        text: '【仁德选项】"亡国非你之过，未来仍可书写。"',
        requirements: [
          {
            type: 'attribute',
            attribute: 'virtue',
            value: 5,
          },
        ],
        diceCheck: {
          attributes: ['virtue', 'strategy'],
          successThreshold: 4,
          difficulty: 3,
        },
        consequences: [
          {
            type: 'character',
            characterId: 'jiangni',
            value: 15,
            description: '姜泥好感+15',
          },
        ],
      },
      {
        id: 'martial_choice',
        text: '【武功选项】"我助你复国，西楚江山终将回归。"',
        requirements: [
          {
            type: 'attribute',
            attribute: 'martial',
            value: 6,
          },
        ],
        diceCheck: {
          attributes: ['martial', 'strategy'],
          successThreshold: 4,
          difficulty: 4,
        },
        consequences: [
          {
            type: 'character',
            characterId: 'jiangni',
            value: 20,
            description: '姜泥好感+20，解锁复国之路',
          },
        ],
      },
      {
        id: 'strategy_choice',
        text: '【谋略选项】"过去已矣，北凉可为你的新家。"',
        requirements: [
          {
            type: 'attribute',
            attribute: 'strategy',
            value: 6,
          },
        ],
        diceCheck: {
          attributes: ['strategy', 'virtue'],
          successThreshold: 4,
          difficulty: 4,
        },
        consequences: [
          {
            type: 'character',
            characterId: 'jiangni',
            value: 20,
            description: '姜泥忠诚+20，但复国线永久关闭',
          },
        ],
      },
    ],
  },
  
  event_6: {
    id: 'event_6',
    name: '富贵令：王府盛宴',
    type: 'destiny',
    description: '天命卡要求："举办一场震撼天下的盛宴，邀请金品宾客不少于5人，花费不少于3000两黄金。让朕看看北凉的气度！"',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [
      {
        type: 'character',
        tier: 'gold',
        count: 5,
      },
    ],
    investedCards: [],
    choices: [
      {
        id: 'hold_banquet',
        text: '举办盛大宴席',
        requirements: [],
        diceCheck: {
          attributes: ['strategy', 'virtue'],
          successThreshold: 4,
          difficulty: 7,
        },
        consequences: [
          {
            type: 'gold',
            value: -3000,
            description: '花费3000两黄金',
          },
          {
            type: 'reputation',
            reputation: 'court',
            value: 30,
            description: '庙堂权势+30',
          },
          {
            type: 'reputation',
            reputation: 'jianghu',
            value: 20,
            description: '江湖声望+20',
          },
        ],
      },
    ],
  },
  
  event_7: {
    id: 'event_7',
    name: '江湖令：结拜兄弟',
    type: 'destiny',
    description: '天命卡要求："与一名银品或以上的江湖豪杰结拜为兄弟，让朕看看北凉在江湖的人脉！"',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [
      {
        type: 'character',
        tier: 'silver',
        count: 1,
      },
    ],
    investedCards: [],
    choices: [
      {
        id: 'swear_brotherhood_wenhua',
        text: '选择江湖游侠温华',
        requirements: [],
        diceCheck: {
          attributes: ['virtue', 'martial'],
          successThreshold: 4,
          difficulty: 3,
        },
        consequences: [
          {
            type: 'character',
            characterId: 'wenhua',
            value: 30,
            description: '温华忠诚+30',
          },
          {
            type: 'reputation',
            reputation: 'jianghu',
            value: 20,
            description: '江湖声望+20',
          },
        ],
      },
    ],
  },
  
  event_10: {
    id: 'event_10',
    name: '市集奇遇',
    type: 'random',
    description: '你在北凉城的市集闲逛，发现一名神秘商人正在叫卖奇特商品……',
    duration: 1,
    daysRemaining: 1,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'antique_merchant',
        text: '古董商人：出售银品武器，价格500两',
        requirements: [],
        consequences: [
          {
            type: 'gold',
            value: -500,
            description: '花费500两银子',
          },
          {
            type: 'card',
            description: '获得银品武器卡',
          },
        ],
      },
      {
        id: 'beggar',
        text: '江湖乞丐：施舍10两银子',
        requirements: [],
        consequences: [
          {
            type: 'gold',
            value: -10,
            description: '施舍10两银子',
          },
          {
            type: 'attribute',
            attribute: 'virtue',
            value: 1,
            description: '仁德+1',
          },
        ],
      },
      {
        id: 'book_stall',
        text: '书摊：购买武学秘籍，价格100两',
        requirements: [],
        consequences: [
          {
            type: 'gold',
            value: -100,
            description: '花费100两银子',
          },
          {
            type: 'attribute',
            attribute: 'martial',
            value: 1,
            description: '武功+1',
          },
        ],
      },
      {
        id: 'leave',
        text: '离开市集',
        requirements: [],
        consequences: [],
      },
    ],
  },
};
