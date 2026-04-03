import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NarratorConfig, NarratorType, MetaState } from '@/types/game';
import { getAllNarrators, isNarratorUnlocked, getDifficultyLabel, getDifficultyColor } from '@/utils/narratorSystem';

interface NarratorSelectProps {
  metaState: MetaState;
  onSelect: (narratorId: NarratorType) => void;
  onShop: () => void;
}

// Chinese labels for special rule keys
const SPECIAL_RULES_LABELS: Record<string, string> = {
  combat_success_bonus_20:              '战斗成功额外奖励+20%',
  martial_cap_raised:                   '武功上限提升至200',
  virtue_dice_check_minus_1:            '品德骰子判定-1',
  guaranteed_blood_destiny_cards_3:     '保证3张血刃令天命卡',
};

// Chinese labels for recommended route keys
const ROUTE_LABELS: Record<string, string> = {
  wulin_leader:    '武林盟主',
  jianghu_retire:  '江湖归隐',
  beiliang_king:   '北凉王',
  unify_world:     '统一天下',
  xishu_restore:   '西蜀复国',
  revenge:         '复仇',
  tragedy:         '悲剧',
  brotherhood:     '兄弟情义',
  romance:         '红颜结局',
  folk_hero:       '民间英雄',
  commerce:        '商业线',
  culture:         '文化线',
  family:          '家族线',
  liyang_minister: '离阳朝臣',
  beimang:         '北莽线',
  special:         '特殊线',
  meta:            '多周目特殊',
};

const NarratorSelect: React.FC<NarratorSelectProps> = ({ metaState, onSelect, onShop }) => {
  const [selectedNarrator, setSelectedNarrator] = useState<NarratorType | null>(null);
  const [hoveredNarrator, setHoveredNarrator] = useState<NarratorType | null>(null);
  
  const narrators = getAllNarrators();

  const formatEffect = (narrator: NarratorConfig): string[] => {
    const effects: string[] = [];
    
    // Attribute multipliers
    if (narrator.rules.attributeMultipliers) {
      const mults = narrator.rules.attributeMultipliers;
      if (mults.martial !== 1.0) {
        const pct = ((mults.martial - 1) * 100).toFixed(0);
        effects.push(`武力成长 ${pct > '0' ? '+' : ''}${pct}%`);
      }
      if (mults.strategy !== 1.0) {
        const pct = ((mults.strategy - 1) * 100).toFixed(0);
        effects.push(`谋略成长 ${pct > '0' ? '+' : ''}${pct}%`);
      }
      if (mults.virtue !== 1.0) {
        const pct = ((mults.virtue - 1) * 100).toFixed(0);
        effects.push(`品德成长 ${pct > '0' ? '+' : ''}${pct}%`);
      }
    }
    
    // Destiny card interval
    if (narrator.rules.destinyCardInterval) {
      effects.push(`天命卡间隔: ${narrator.rules.destinyCardInterval}天`);
    }
    
    // Reward multiplier
    if (narrator.rules.rewardMultiplier && narrator.rules.rewardMultiplier !== 1.0) {
      const pct = ((narrator.rules.rewardMultiplier - 1) * 100).toFixed(0);
      effects.push(`奖励倍率 ${pct > '0' ? '+' : ''}${pct}%`);
    }
    
    // Special rules (map keys to Chinese labels)
    if (narrator.rules.specialRules && narrator.rules.specialRules.length > 0) {
      effects.push(...narrator.rules.specialRules.map(
        key => SPECIAL_RULES_LABELS[key] ?? key
      ));
    }
    
    return effects;
  };

  const handleCardClick = (narratorId: NarratorType) => {
    const unlocked = isNarratorUnlocked(narratorId, metaState);
    if (unlocked) {
      setSelectedNarrator(narratorId);
    }
  };

  const handleStartGame = () => {
    if (selectedNarrator) {
      onSelect(selectedNarrator);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-deep via-stone-900 to-ink-deep relative overflow-hidden">
      {/* Atmospheric background effects */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-gold rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-jade rounded-full blur-[120px]" />
      </div>
      
      {/* Ink wash texture overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' /%3E%3C/svg%3E")`,
        }}
      />

      <div className="relative z-10 container mx-auto px-4 py-12 max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12"
        >
          <div className="inline-block relative">
            <h1 className="text-6xl font-bold text-gold mb-3 tracking-wider" style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}>
              选择说书人
            </h1>
            <motion.div
              className="absolute -bottom-2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.3, duration: 0.8 }}
            />
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-smoke-gray text-lg mt-6 tracking-wide"
          >
            每个说书人都会用不同的方式讲述你的故事
          </motion.p>
        </motion.div>

        {/* Narrator Grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8"
        >
          {narrators.map((narrator, index) => {
            const unlocked = isNarratorUnlocked(narrator.id, metaState);
            const isSelected = selectedNarrator === narrator.id;
            const isHovered = hoveredNarrator === narrator.id;
            const effects = formatEffect(narrator);
            const difficultyColor = getDifficultyColor(narrator.difficulty);
            const difficultyLabel = getDifficultyLabel(narrator.difficulty);

            return (
              <motion.div
                key={narrator.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ 
                  delay: 0.6 + index * 0.08,
                  duration: 0.6,
                  ease: [0.22, 1, 0.36, 1]
                }}
                onHoverStart={() => setHoveredNarrator(narrator.id)}
                onHoverEnd={() => setHoveredNarrator(null)}
                onClick={() => handleCardClick(narrator.id)}
                className={`relative cursor-pointer group ${!unlocked ? 'cursor-not-allowed' : ''}`}
              >
                {/* Card container */}
                <motion.div
                  animate={{
                    scale: isSelected ? 1.02 : 1,
                    y: isHovered && unlocked ? -4 : 0,
                  }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className={`
                    relative bg-gradient-to-br from-paper-cream to-amber-50 
                    rounded-lg overflow-hidden
                    border-2 transition-all duration-300
                    ${isSelected 
                      ? 'border-gold shadow-[0_0_30px_rgba(212,175,55,0.4)]' 
                      : unlocked 
                        ? 'border-stone-gray hover:border-gold/60' 
                        : 'border-stone-gray/30'
                    }
                    ${!unlocked ? 'opacity-60' : ''}
                  `}
                  style={{
                    backgroundImage: `
                      linear-gradient(135deg, rgba(0,0,0,0.02) 0%, rgba(0,0,0,0) 100%),
                      url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")
                    `,
                  }}
                >
                  {/* Decorative corner elements */}
                  <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-gold/20 rounded-tl-lg" />
                  <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-gold/20 rounded-br-lg" />

                  {/* Selected indicator glow */}
                  <AnimatePresence>
                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-gradient-radial from-gold/10 via-transparent to-transparent pointer-events-none"
                      />
                    )}
                  </AnimatePresence>

                  <div className="relative p-6 h-full flex flex-col">
                    {/* Header with name and difficulty */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold text-ink-deep mb-1" style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif", textShadow: '0 1px 2px rgba(255,255,255,0.6)' }}>
                          {narrator.name}
                        </h3>
                        <p className="text-sm text-stone-600 italic">
                          {narrator.title}
                        </p>
                      </div>
                      
                      {/* Difficulty badge */}
                      <motion.div
                        animate={{
                          scale: isHovered ? 1.05 : 1,
                        }}
                        className={`
                          px-3 py-1.5 rounded-full text-xs font-bold tracking-wider
                          ${difficultyColor} border border-current/30
                          shadow-sm
                        `}
                      >
                        {difficultyLabel}
                      </motion.div>
                    </div>

                    {/* Opening line */}
                    <div className="mb-4 relative">
                      <div className="absolute -left-2 top-0 text-3xl text-gold/30 leading-none">"</div>
                      <p className="text-stone-700 italic text-sm leading-relaxed pl-4 pr-2">
                        {narrator.openingLine}
                      </p>
                      <div className="absolute -right-1 bottom-0 text-3xl text-gold/30 leading-none">"</div>
                    </div>

                    {/* Description */}
                    <p className="text-stone-600 text-sm leading-relaxed mb-4 flex-grow">
                      {narrator.description}
                    </p>

                    {/* Effects list */}
                    {effects.length > 0 && (
                      <div className="mb-4 space-y-1.5">
                        {effects.map((effect, idx) => (
                          <div key={idx} className="flex items-start text-xs">
                            <span className="text-vermillion mr-2 mt-0.5">▪</span>
                            <span className="text-stone-700 leading-tight">{effect}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Recommended routes */}
                    {narrator.recommendedRoutes && narrator.recommendedRoutes.length > 0 && (
                      <div className="pt-3 border-t border-stone-300/50">
                        <p className="text-xs text-stone-500 mb-2">推荐路线:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {narrator.recommendedRoutes.map((route, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-jade/10 text-jade text-xs rounded border border-jade/30"
                            >
                              {ROUTE_LABELS[route] ?? route}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Selected indicator */}
                    <AnimatePresence>
                      {isSelected && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gold flex items-center justify-center shadow-lg"
                        >
                          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Lock overlay */}
                  {!unlocked && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute inset-0 bg-stone-900/80 backdrop-blur-sm flex flex-col items-center justify-center"
                    >
                      <motion.div
                        animate={{
                          y: [0, -4, 0],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      >
                        <svg className="w-12 h-12 text-gold/60 mb-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                        </svg>
                      </motion.div>
                      <p className="text-smoke-gray text-sm text-center px-6 leading-relaxed">
                        {narrator.unlockCondition}
                      </p>
                    </motion.div>
                  )}
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.6 }}
          className="flex items-center justify-center gap-6 mt-12"
        >
          {/* Shop button */}
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={onShop}
            className="
              px-8 py-4 rounded-lg
              bg-gradient-to-br from-jade to-emerald-600
              text-white font-bold text-lg tracking-wide
              border-2 border-jade/50
              shadow-lg hover:shadow-jade/30
              transition-all duration-300
              flex items-center gap-3
            "
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span>轮回商店</span>
            <span className="text-xs bg-white/20 px-2 py-1 rounded">
              {metaState.rebirthPoints} 点
            </span>
          </motion.button>

          {/* Start button */}
          <motion.button
            whileHover={selectedNarrator ? { scale: 1.05, y: -2 } : {}}
            whileTap={selectedNarrator ? { scale: 0.98 } : {}}
            onClick={handleStartGame}
            disabled={!selectedNarrator}
            className={`
              px-12 py-4 rounded-lg
              font-bold text-xl tracking-wide
              border-2 
              shadow-lg
              transition-all duration-300
              flex items-center gap-3
              relative overflow-hidden
              ${selectedNarrator 
                ? 'bg-gradient-to-br from-gold to-amber-600 text-white border-gold/50 hover:shadow-gold/40 cursor-pointer' 
                : 'bg-stone-700 text-stone-400 border-stone-600 cursor-not-allowed'
              }
            `}
          >
            {selectedNarrator && (
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                animate={{
                  x: ['-200%', '200%'],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  repeatDelay: 1,
                  ease: 'easeInOut',
                }}
              />
            )}
            <span className="relative z-10">开始游戏</span>
            <motion.svg
              className="w-6 h-6 relative z-10"
              animate={selectedNarrator ? {
                x: [0, 4, 0],
              } : {}}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </motion.svg>
          </motion.button>
        </motion.div>

        {/* Meta info footer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 0.6 }}
          className="text-center mt-12 text-smoke-gray/60 text-sm space-y-1"
        >
          <p>总游戏次数: {metaState.totalPlaythroughs} 次</p>
          <p>已解锁结局: {metaState.endingsUnlocked.length} 个</p>
        </motion.div>
      </div>
    </div>
  );
};

export default NarratorSelect;
