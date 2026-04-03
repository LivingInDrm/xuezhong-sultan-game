import { GameEvent } from '@/types/game';

export const events: Record<string, GameEvent> = {
  // === 主线事件 (event_1-event_2) ===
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

  // === 天命卡事件 - 富贵令 ===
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

  // === 天命卡事件 - 江湖令 ===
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
          successThreshold: 2,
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

  // === 天命卡事件 - 血刃令 ===
  event_8: {
    id: 'event_8',
    name: '血刃令：诛杀叛徒',
    type: 'destiny',
    description: '天命卡要求："王府中出现叛徒，勾结北莽，意图谋反。将其诛杀，以儆效尤！目标：银品人物一名。"',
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
        id: 'sacrifice_innocent',
        text: '【牺牲无辜】选择一名忠诚低下的银品人物作为替罪羊',
        requirements: [],
        diceCheck: {
          attributes: ['strategy'],
          successThreshold: 4,
          difficulty: 5,
        },
        consequences: [
          {
            type: 'reputation',
            reputation: 'notoriety',
            value: 20,
            description: '凶名+20',
          },
          {
            type: 'attribute',
            attribute: 'virtue',
            value: -20,
            description: '仁德-20',
          },
        ],
      },
      {
        id: 'find_real_traitor',
        text: '【寻找真凶】花时间调查真正的叛徒',
        requirements: [],
        diceCheck: {
          attributes: ['strategy'],
          successThreshold: 4,
          difficulty: 6,
        },
        consequences: [
          {
            type: 'reputation',
            reputation: 'court',
            value: 10,
            description: '庙堂权势+10',
          },
        ],
      },
    ],
  },

  // === 随机事件 ===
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

  // === 新增事件 (event_11-event_55) ===
  
  // 江湖令事件 (5个)
  event_11: {
    id: 'event_11',
    name: '江湖大会',
    type: 'destiny',
    description: '武林各派在听潮亭举办江湖大会，邀请北凉参与。这是展示实力、结交豪杰的好机会。',
    duration: 5,
    daysRemaining: 5,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'participate',
        text: '参加大会',
        requirements: [{ type: 'attribute', attribute: 'martial', value: 6 }],
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'reputation', reputation: 'jianghu', value: 25, description: '江湖声望+25' },
          { type: 'reputation', reputation: 'chivalry', value: 15, description: '侠名+15' },
        ],
      },
    ],
  },

  event_12: {
    id: 'event_12',
    name: '比武招亲',
    type: 'side',
    description: '某世家小姐举办比武招亲，吸引了无数江湖好手。',
    duration: 3,
    daysRemaining: 3,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'participate',
        text: '参加比武',
        diceCheck: { attributes: ['martial'], successThreshold: 4, difficulty: 6 },
        consequences: [
          { type: 'reputation', reputation: 'jianghu', value: 20, description: '江湖声望+20' },
        ],
      },
    ],
  },

  event_13: {
    id: 'event_13',
    name: '门派纷争调解',
    type: 'side',
    description: '武当与华山两派因秘籍争端即将开战，需要有声望的人调解。',
    duration: 4,
    daysRemaining: 4,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'mediate',
        text: '出面调解',
        requirements: [{ type: 'reputation', reputation: 'jianghu', value: 40 }],
        diceCheck: { attributes: ['strategy', 'virtue'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'reputation', reputation: 'jianghu', value: 30, description: '江湖声望+30' },
        ],
      },
    ],
  },

  event_14: {
    id: 'event_14',
    name: '武林盟主竞选',
    type: 'main',
    description: '武林各派推举新任盟主，北凉有资格参选。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'reputation', operator: '>=', value: 80 }],
    choices: [
      {
        id: 'compete',
        text: '参与竞选',
        requirements: [
          { type: 'reputation', reputation: 'jianghu', value: 80 },
          { type: 'attribute', attribute: 'martial', value: 8 },
        ],
        diceCheck: { attributes: ['martial', 'strategy', 'virtue'], successThreshold: 4, difficulty: 8 },
        consequences: [
          { type: 'reputation', reputation: 'jianghu', value: 50, description: '江湖声望+50' },
        ],
      },
    ],
  },

  event_15: {
    id: 'event_15',
    name: '侠客追杀令',
    type: 'destiny',
    description: '江湖发布追杀令，悬赏捉拿一名臭名昭著的恶徒。',
    duration: 5,
    daysRemaining: 5,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'hunt',
        text: '接受追杀令',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 6 },
        consequences: [
          { type: 'reputation', reputation: 'chivalry', value: 25, description: '侠名+25' },
        ],
      },
    ],
  },

  // 富贵令事件 (5个)
  event_19: {
    id: 'event_19',
    name: '修建府邸',
    type: 'destiny',
    description: '皇帝要求北凉王府扩建，展示藩王气度。',
    duration: 10,
    daysRemaining: 10,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'build',
        text: '开始修建',
        diceCheck: { attributes: ['strategy'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'gold', value: -2000, description: '花费2000两' },
          { type: 'reputation', reputation: 'court', value: 25, description: '庙堂权势+25' },
        ],
      },
    ],
  },

  event_21: {
    id: 'event_21',
    name: '商队押送',
    type: 'destiny',
    description: '护送价值千金的商队穿越险境。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'escort',
        text: '护送商队',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'gold', value: 500, description: '获得500两报酬' },
        ],
      },
    ],
  },

  event_22: {
    id: 'event_22',
    name: '赈灾百姓',
    type: 'side',
    description: '北凉遭遇旱灾，百姓急需救济。',
    duration: 5,
    daysRemaining: 5,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'relief',
        text: '开仓赈灾',
        consequences: [
          { type: 'gold', value: -1000, description: '花费1000两' },
          { type: 'reputation', reputation: 'benevolence', value: 40, description: '民间善名+40' },
        ],
      },
    ],
  },

  event_23: {
    id: 'event_23',
    name: '贿赂朝臣',
    type: 'destiny',
    description: '朝中某位大员暗示可以疏通关系，但需要重金。',
    duration: 3,
    daysRemaining: 3,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'bribe',
        text: '送上贿赂',
        consequences: [
          { type: 'gold', value: -800, description: '花费800两' },
          { type: 'reputation', reputation: 'court', value: 20, description: '庙堂权势+20' },
          { type: 'attribute', attribute: 'virtue', value: -5, description: '仁德-5' },
        ],
      },
    ],
  },

  event_24: {
    id: 'event_24',
    name: '地下赌场',
    type: 'random',
    description: '发现一个暗中经营的地下赌场，赌注惊人。',
    duration: 1,
    daysRemaining: 1,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'gamble',
        text: '参与赌局',
        diceCheck: { attributes: ['strategy'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'gold', value: 1000, description: '获得1000两（成功）或失去500两（失败）' },
        ],
      },
    ],
  },

  // 武功令事件 (5个)
  event_27: {
    id: 'event_27',
    name: '剑冢试炼',
    type: 'destiny',
    description: '前往吴家剑冢接受试炼，证明剑道天赋。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'trial',
        text: '接受试炼',
        requirements: [{ type: 'attribute', attribute: 'martial', value: 7 }],
        diceCheck: { attributes: ['martial'], successThreshold: 4, difficulty: 8 },
        consequences: [
          { type: 'attribute', attribute: 'martial', value: 3, description: '武功+3' },
          { type: 'reputation', reputation: 'jianghu', value: 30, description: '江湖声望+30' },
        ],
      },
    ],
  },

  event_28: {
    id: 'event_28',
    name: '挑战天下第一',
    type: 'main',
    description: '挑战王仙芝，争夺天下第一之名。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'attribute', operator: '>=', value: 10 }],
    choices: [
      {
        id: 'challenge',
        text: '发起挑战',
        requirements: [{ type: 'attribute', attribute: 'martial', value: 10 }],
        diceCheck: { attributes: ['martial'], successThreshold: 4, difficulty: 10 },
        consequences: [
          { type: 'reputation', reputation: 'jianghu', value: 100, description: '江湖声望+100' },
        ],
      },
    ],
  },

  event_29: {
    id: 'event_29',
    name: '武当问道',
    type: 'destiny',
    description: '上武当山参悟大黄庭心法。',
    duration: 5,
    daysRemaining: 5,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'learn',
        text: '虔心求学',
        requirements: [{ type: 'reputation', reputation: 'jianghu', value: 40 }],
        diceCheck: { attributes: ['martial', 'virtue'], successThreshold: 4, difficulty: 6 },
        consequences: [
          { type: 'attribute', attribute: 'martial', value: 2, description: '武功+2' },
        ],
      },
    ],
  },

  event_30: {
    id: 'event_30',
    name: '剿灭山贼',
    type: 'destiny',
    description: '北凉边境山贼猖獗，需要出兵剿灭。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'suppress',
        text: '率军剿灭',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'reputation', reputation: 'military', value: 25, description: '军中威望+25' },
        ],
      },
    ],
  },

  event_31: {
    id: 'event_31',
    name: '夺取北莽据点',
    type: 'destiny',
    description: '北莽在边境建立据点，需要夺取。',
    duration: 10,
    daysRemaining: 10,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'capture',
        text: '发起进攻',
        requirements: [{ type: 'reputation', reputation: 'military', value: 40 }],
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 7 },
        consequences: [
          { type: 'reputation', reputation: 'military', value: 35, description: '军中威望+35' },
        ],
      },
    ],
  },

  // 血刃令事件 (5个)
  event_37: {
    id: 'event_37',
    name: '处决金品叛徒',
    type: 'destiny',
    description: '发现王府核心人物暗通敌国，必须处决。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'execute',
        text: '当众处决',
        diceCheck: { attributes: ['strategy'], successThreshold: 4, difficulty: 7 },
        consequences: [
          { type: 'reputation', reputation: 'notoriety', value: 30, description: '凶名+30' },
          { type: 'reputation', reputation: 'military', value: 20, description: '军中威望+20' },
        ],
      },
    ],
  },

  event_39: {
    id: 'event_39',
    name: '杀母仇人复仇',
    type: 'main',
    description: '找到杀母真凶韩貂寺，复仇时刻到来。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'day', operator: '>=', value: 50 }],
    choices: [
      {
        id: 'revenge',
        text: '刺杀韩貂寺',
        requirements: [{ type: 'attribute', attribute: 'martial', value: 8 }],
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 9 },
        consequences: [
          { type: 'reputation', reputation: 'chivalry', value: 40, description: '侠名+40' },
        ],
      },
    ],
  },

  event_40: {
    id: 'event_40',
    name: '边境血战',
    type: 'destiny',
    description: '北莽大军入侵，必须血战到底。',
    duration: 10,
    daysRemaining: 10,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'fight',
        text: '死战不退',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 8 },
        consequences: [
          { type: 'reputation', reputation: 'military', value: 40, description: '军中威望+40' },
          { type: 'reputation', reputation: 'notoriety', value: 25, description: '凶名+25' },
        ],
      },
    ],
  },

  event_41: {
    id: 'event_41',
    name: '暗杀任务',
    type: 'destiny',
    description: '接受暗杀朝中奸臣的任务。',
    duration: 5,
    daysRemaining: 5,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'assassinate',
        text: '执行暗杀',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 7 },
        consequences: [
          { type: 'reputation', reputation: 'notoriety', value: 20, description: '凶名+20' },
        ],
      },
    ],
  },

  event_42: {
    id: 'event_42',
    name: '战场指挥',
    type: 'destiny',
    description: '指挥大军与敌军决战。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'command',
        text: '指挥作战',
        requirements: [{ type: 'reputation', reputation: 'military', value: 30 }],
        diceCheck: { attributes: ['strategy'], successThreshold: 4, difficulty: 6 },
        consequences: [
          { type: 'reputation', reputation: 'military', value: 30, description: '军中威望+30' },
        ],
      },
    ],
  },

  // 主线事件 (5个)
  event_46: {
    id: 'event_46',
    name: '北莽入侵',
    type: 'main',
    description: '北莽三十万铁骑压境，北凉面临生死存亡。',
    duration: 14,
    daysRemaining: 14,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'day', operator: '>=', value: 30 }],
    choices: [
      {
        id: 'defend',
        text: '率军防守',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 9 },
        consequences: [
          { type: 'reputation', reputation: 'military', value: 50, description: '军中威望+50' },
        ],
      },
    ],
  },

  event_47: {
    id: 'event_47',
    name: '皇帝召见',
    type: 'main',
    description: '离阳皇帝召见，可能是鸿门宴。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'day', operator: '>=', value: 60 }],
    choices: [
      {
        id: 'attend',
        text: '进京觐见',
        diceCheck: { attributes: ['strategy', 'virtue'], successThreshold: 4, difficulty: 8 },
        consequences: [
          { type: 'reputation', reputation: 'court', value: 30, description: '庙堂权势+30' },
        ],
      },
    ],
  },

  event_48: {
    id: 'event_48',
    name: '老黄之死',
    type: 'main',
    description: '老黄在武帝城一战中为护主而亡。',
    duration: 1,
    daysRemaining: 1,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'day', operator: '>=', value: 80 }],
    choices: [
      {
        id: 'mourn',
        text: '悲痛送别',
        consequences: [
          { type: 'attribute', attribute: 'martial', value: 2, description: '武功+2（化悲痛为力量）' },
        ],
      },
    ],
  },

  event_49: {
    id: 'event_49',
    name: '天下第一战',
    type: 'main',
    description: '离阳朝廷围困北凉，生死之战。',
    duration: 14,
    daysRemaining: 14,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'day', operator: '>=', value: 90 }],
    choices: [
      {
        id: 'fight_to_end',
        text: '战至最后',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 10 },
        consequences: [
          { type: 'reputation', reputation: 'military', value: 100, description: '军中威望+100' },
        ],
      },
    ],
  },

  event_50: {
    id: 'event_50',
    name: '西蜀复国',
    type: 'main',
    description: '助姜泥复国西蜀，开启新的征程。',
    duration: 14,
    daysRemaining: 14,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'character', operator: '>=', value: 'jiangni_affection_80' }],
    choices: [
      {
        id: 'help_restore',
        text: '全力相助',
        diceCheck: { attributes: ['martial', 'strategy'], successThreshold: 4, difficulty: 9 },
        consequences: [
          { type: 'reputation', reputation: 'jianghu', value: 50, description: '江湖声望+50' },
        ],
      },
    ],
  },

  // 角色支线事件 (5个)
  event_51: {
    id: 'event_51',
    name: '李淳罡传剑',
    type: 'side',
    description: '剑神李淳罡愿意传授两袖青蛇剑意。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [
      { type: 'character', operator: '>=', value: 'lichungang_affection_60' },
    ],
    choices: [
      {
        id: 'learn_sword',
        text: '虔心学剑',
        diceCheck: { attributes: ['martial'], successThreshold: 4, difficulty: 8 },
        consequences: [
          { type: 'attribute', attribute: 'martial', value: 4, description: '武功+4' },
        ],
      },
    ],
  },

  event_52: {
    id: 'event_52',
    name: '温华患难',
    type: 'side',
    description: '温华遭遇危难，需要援手。',
    duration: 3,
    daysRemaining: 3,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'rescue',
        text: '火速救援',
        diceCheck: { attributes: ['martial'], successThreshold: 4, difficulty: 5 },
        consequences: [
          { type: 'character', characterId: 'wenhua', value: 40, description: '温华忠诚MAX' },
        ],
      },
    ],
  },

  event_53: {
    id: 'event_53',
    name: '鱼幼薇救赎',
    type: 'side',
    description: '鱼幼薇面临生死抉择，需要你的决断。',
    duration: 5,
    daysRemaining: 5,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [
      { type: 'character', operator: '>=', value: 'yuyouwei_affection_70' },
    ],
    choices: [
      {
        id: 'save',
        text: '拼死相救',
        diceCheck: { attributes: ['martial', 'virtue'], successThreshold: 4, difficulty: 7 },
        consequences: [
          { type: 'character', characterId: 'yuyouwei', value: 50, description: '鱼幼薇好感MAX' },
        ],
      },
    ],
  },

  event_54: {
    id: 'event_54',
    name: '北莽和亲',
    type: 'side',
    description: '北莽公主洛阳提出和亲请求。',
    duration: 7,
    daysRemaining: 7,
    requiredCards: [],
    investedCards: [],
    triggerConditions: [{ type: 'day', operator: '>=', value: 70 }],
    choices: [
      {
        id: 'accept',
        text: '接受和亲',
        diceCheck: { attributes: ['strategy'], successThreshold: 4, difficulty: 6 },
        consequences: [
          { type: 'character', characterId: 'luoyang', value: 80, description: '洛阳加入' },
          { type: 'reputation', reputation: 'court', value: -20, description: '庙堂权势-20' },
        ],
      },
    ],
  },

  event_55: {
    id: 'event_55',
    name: '青鸟情报',
    type: 'side',
    description: '青鸟带来关键情报，朝廷密谋对北凉不利。',
    duration: 3,
    daysRemaining: 3,
    requiredCards: [],
    investedCards: [],
    choices: [
      {
        id: 'prepare',
        text: '提前准备',
        consequences: [
          { type: 'reputation', reputation: 'court', value: 10, description: '庙堂权势+10' },
        ],
      },
    ],
  },
};
