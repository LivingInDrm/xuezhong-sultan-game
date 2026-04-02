import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DestinyCard } from '@/types/game';

interface DestinyCardDisplayProps {
  destinyCard: DestinyCard;
}

export const DestinyCardDisplay: React.FC<DestinyCardDisplayProps> = ({ destinyCard }) => {
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'jianghu': return 'bg-jade-green';
      case 'wealth': return 'bg-gold';
      case 'martial': return 'bg-crimson-red';
      case 'blood': return 'bg-ink-black';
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

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'gold': return 'border-gold card-glow-gold';
      case 'silver': return 'border-silver card-glow-silver';
      case 'bronze': return 'border-bronze card-glow-bronze';
      case 'stone': return 'border-stone-gray';
      default: return 'border-stone-gray';
    }
  };

  const isUrgent = destinyCard.daysRemaining <= 2;
  const isExpiring = destinyCard.daysRemaining <= 1;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ 
        opacity: 1, 
        scale: 1,
        ...(isExpiring && {
          boxShadow: [
            '0 0 20px rgba(138, 42, 42, 0.5)',
            '0 0 40px rgba(138, 42, 42, 0.8)',
            '0 0 20px rgba(138, 42, 42, 0.5)',
          ],
        })
      }}
      transition={{ 
        duration: 0.5,
        ...(isExpiring && {
          repeat: Infinity,
          repeatType: 'reverse',
          duration: 1,
        })
      }}
      className={`
        relative p-6 rounded-lg border-2 card-shadow
        ${getTypeColor(destinyCard.type)} bg-opacity-10
        ${getTierColor(destinyCard.tier)}
        ${destinyCard.completed ? 'opacity-50' : ''}
      `}
    >
      {/* Card Type Badge */}
      <div className={`
        absolute -top-3 -right-3 px-4 py-1 rounded-full text-sm font-bold
        ${getTypeColor(destinyCard.type)} text-white shadow-lg
      `}>
        {getTypeName(destinyCard.type)}
      </div>

      {/* Tier Badge */}
      <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full border-2 flex items-center justify-center bg-ink-black">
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
        <div className={`
          text-4xl font-bold
          ${isExpiring ? 'text-crimson-red animate-pulse' : 
            isUrgent ? 'text-gold' : 
            'text-gray-200'}
        `}>
          {destinyCard.daysRemaining}
        </div>
        <div className="text-sm text-mist-gray">天后到期</div>
      </div>

      {/* Card Title */}
      <h3 className="text-xl font-bold text-center mb-3 text-gray-100">
        {destinyCard.title}
      </h3>

      {/* Card Description */}
      <p className="text-sm text-gray-300 text-center mb-3 leading-relaxed">
        {destinyCard.description}
      </p>

      {/* Requirement */}
      <div className="mt-4 p-3 bg-ink-black bg-opacity-50 rounded border border-stone-gray">
        <div className="text-xs text-mist-gray mb-1">要求：</div>
        <div className="text-sm text-gray-200">{destinyCard.requirement}</div>
      </div>

      {/* Completed Badge */}
      {destinyCard.completed && (
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70 rounded-lg"
        >
          <div className="text-3xl font-bold text-jade-green">
            已完成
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
      <h2 className="text-2xl font-bold text-gold border-b border-stone-gray pb-2">
        天命卡
      </h2>
      
      <AnimatePresence mode="popLayout">
        {destinyCards.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 text-mist-gray"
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
