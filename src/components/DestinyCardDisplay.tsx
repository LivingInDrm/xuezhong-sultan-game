import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DestinyCard } from '@/types/game';
import { useGameStore } from '@/stores/gameStore';
import { audioSystem } from '@/utils/audioSystem';
import { checkDestinyCompletion } from '@/utils/destinyEventPool';

interface DestinyCardDisplayProps {
  destinyCard: DestinyCard;
}

export const DestinyCardDisplay: React.FC<DestinyCardDisplayProps> = ({ destinyCard }) => {
  const completeDestinyCard = useGameStore(s => s.completeDestinyCard);
  const events = useGameStore(s => s.events);
  const gold = useGameStore(s => s.gold);
  const characters = useGameStore(s => s.characters);
  const protagonist = useGameStore(s => s.protagonist);
  const reputation = useGameStore(s => s.reputation);

  const isUrgent = destinyCard.daysRemaining <= 3;
  const isCritical = destinyCard.daysRemaining <= 1;

  // Check if destiny card completion conditions are met
  const canComplete = !destinyCard.completed && checkDestinyCompletion(
    destinyCard.type,
    destinyCard.tier,
    {
      completedEvents: events.completed,
      gold,
      characters,
      protagonist,
      reputation,
    }
  );

  // Play urgency sound when hitting <=3 days
  useEffect(() => {
    if (isUrgent && !destinyCard.completed) {
      audioSystem.playSFX('urgency');
    }
  }, [isUrgent, destinyCard.completed]);

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'jianghu': return 'bg-jade';
      case 'wealth': return 'bg-gold';
      case 'martial': return 'bg-vermillion';
      case 'blood': return 'bg-ink-deep';
      default: return 'bg-stone-gray';
    }
  };

  const getTypeName = (type: string) => {
    switch (type) {
      case 'jianghu': return '江湖令';
      case 'wealth': return '富贵令';
      case 'martial': return '武功令';
      case 'blood': return '血刃令';
      default: return '未知';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'jianghu': return '⚔';
      case 'wealth': return '💰';
      case 'martial': return '🔥';
      case 'blood': return '⚡';
      default: return '✦';
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'gold': return 'border-gold card-glow-gold';
      case 'silver': return 'border-silver card-glow-silver';
      case 'bronze': return 'border-bronze card-glow-bronze';
      case 'stone': return 'border-stone-gray';
      default: return 'border-stone-gray';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, rotateY: -20 }}
      animate={{ 
        opacity: 1, 
        scale: 1,
        rotateY: 0,
      }}
      transition={{ duration: 0.5, type: 'spring', stiffness: 200 }}
      className={`
        paper-card animate-paper-fade
        relative p-6 border-2 card-shadow
        ${getTierColor(destinyCard.tier)}
        ${destinyCard.completed ? 'opacity-50' : ''}
        ${isUrgent && !destinyCard.completed ? 'destiny-urgent' : ''}
      `}
      style={{
        perspective: '800px',
      }}
    >
      {/* Urgency pulse background overlay */}
      {isUrgent && !destinyCard.completed && (
        <motion.div
          className="absolute inset-0 rounded-sm pointer-events-none"
          animate={{
            boxShadow: isCritical
              ? [
                  '0 0 0px rgba(199, 62, 29, 0)',
                  '0 0 30px rgba(199, 62, 29, 0.7)',
                  '0 0 0px rgba(199, 62, 29, 0)',
                ]
              : [
                  '0 0 0px rgba(199, 62, 29, 0)',
                  '0 0 16px rgba(199, 62, 29, 0.4)',
                  '0 0 0px rgba(199, 62, 29, 0)',
                ],
          }}
          transition={{
            duration: isCritical ? 0.7 : 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}

      {/* Card Type Badge */}
      <div className={`
        absolute -top-3 -right-3 px-4 py-1 rounded-full text-sm font-bold
        ${getTypeColor(destinyCard.type)} text-paper-white shadow-lg
        flex items-center gap-1
      `}>
        <span>{getTypeIcon(destinyCard.type)}</span>
        <span>{getTypeName(destinyCard.type)}</span>
      </div>

      {/* Tier Badge */}
      <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full border-2 border-stone-gray/40 flex items-center justify-center bg-paper-white shadow">
        <span className={`text-xs font-bold ${
          destinyCard.tier === 'gold' ? 'text-gold' :
          destinyCard.tier === 'silver' ? 'text-silver' :
          destinyCard.tier === 'bronze' ? 'text-bronze' :
          'text-stone-gray'
        }`}>
          {destinyCard.tier === 'gold' ? '金' :
           destinyCard.tier === 'silver' ? '银' :
           destinyCard.tier === 'bronze' ? '铜' :
           '石'}
        </span>
      </div>

      {/* Days Remaining */}
      <div className="text-center mb-4">
        <motion.div
          className={`
            text-5xl font-bold
            ${isCritical ? 'text-vermillion' : 
              isUrgent ? 'text-amber-500' : 
              'text-ink-deep'}
          `}
          animate={isUrgent && !destinyCard.completed ? {
            scale: [1, 1.08, 1],
          } : {}}
          transition={isUrgent ? {
            duration: isCritical ? 0.6 : 1.2,
            repeat: Infinity,
            ease: 'easeInOut',
          } : {}}
        >
          {destinyCard.daysRemaining}
        </motion.div>
        <div className="text-sm text-smoke-gray mt-1">天后到期</div>

        {/* Urgency indicator */}
        {isUrgent && !destinyCard.completed && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-xs font-bold mt-1 ${isCritical ? 'text-vermillion' : 'text-amber-500'}`}
          >
            {isCritical ? '⚠ 命悬一线！' : '⚠ 时日不多'}
          </motion.div>
        )}
      </div>

      {/* Card Title */}
      <h3 className="text-xl font-bold text-center mb-3 text-ink-deep">
        {destinyCard.title}
      </h3>

      {/* Card Description */}
      <p className="text-sm text-smoke-gray text-center mb-3 leading-relaxed">
        {destinyCard.description}
      </p>

      {/* Requirement */}
      <div className="mt-4 p-3 bg-paper-cream rounded border border-stone-gray/20">
        <div className="text-xs text-mist-gray mb-1">天命要求：</div>
        <div className="text-sm text-ink-deep">{destinyCard.requirement}</div>
      </div>

      {/* Complete button */}
      {!destinyCard.completed && (
        <>
          <motion.button
            whileHover={canComplete ? { scale: 1.03 } : {}}
            whileTap={canComplete ? { scale: 0.97 } : {}}
            onClick={() => {
              if (!canComplete) return;
              audioSystem.playSFX('success');
              completeDestinyCard(destinyCard.id);
            }}
            disabled={!canComplete}
            data-testid="complete-destiny-btn"
            className={`mt-4 w-full py-2 rounded-sm font-bold text-sm transition-all ${
              canComplete
                ? 'bg-jade text-paper-white hover:bg-opacity-80 cursor-pointer'
                : 'bg-stone-gray/30 text-mist-gray cursor-not-allowed'
            }`}
          >
            完成天命
          </motion.button>
          {!canComplete && (
            <p className="text-xs text-vermillion text-center mt-1">
              条件未满足，需完成对应事件或达到要求
            </p>
          )}
        </>
      )}

      {/* Completed Badge */}
      {destinyCard.completed && (
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className="absolute inset-0 flex items-center justify-center bg-paper-cream bg-opacity-80 rounded-sm"
        >
          <div className="text-3xl font-bold text-jade text-center">
            <div>✓</div>
            <div className="text-xl">已完成</div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

interface DestinyCardsContainerProps {
  destinyCards: DestinyCard[];
}

export const DestinyCardsContainer: React.FC<DestinyCardsContainerProps> = ({ destinyCards }) => {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2 flex items-center gap-2">
        <span>天命卡</span>
        {destinyCards.some(c => c.daysRemaining <= 3 && !c.completed) && (
          <motion.span
            className="text-vermillion text-lg"
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          >
            ⚠
          </motion.span>
        )}
      </h2>
      
      <AnimatePresence mode="popLayout">
        {destinyCards.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 text-smoke-gray"
          >
            暂无天命卡
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {destinyCards.map(card => (
              <DestinyCardDisplay key={card.id} destinyCard={card} />
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
