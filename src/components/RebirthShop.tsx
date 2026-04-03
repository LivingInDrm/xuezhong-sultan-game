import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShopItem, ShopCategory, MetaState } from '@/types/game';
import { getCategoryDisplayName } from '@/data/shopItems';
import { canPurchase } from '@/utils/rebirthShop';

interface RebirthShopProps {
  items: ShopItem[];
  metaState: MetaState;
  onPurchase: (itemId: string) => boolean;
  onClose: () => void;
  onStartGame: () => void;
}

const categories: ShopCategory[] = [
  'attribute_boost',
  'resource_start',
  'character_unlock',
  'rule_modify',
  'story_unlock',
  'collectible',
  'difficulty'
];

export const RebirthShop: React.FC<RebirthShopProps> = ({
  items,
  metaState,
  onPurchase,
  onClose,
  onStartGame
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>('attribute_boost');
  const [purchaseAnimation, setPurchaseAnimation] = useState<string | null>(null);

  const filteredItems = items.filter(item => item.category === selectedCategory);

  const handlePurchase = (itemId: string) => {
    const success = onPurchase(itemId);
    if (success) {
      setPurchaseAnimation(itemId);
      setTimeout(() => setPurchaseAnimation(null), 800);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink-deep/95 z-50 flex items-center justify-center p-4 overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-0 w-64 h-64 bg-gold rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-vermillion rounded-full blur-[120px]" />
      </div>

      {/* Main shop container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="relative w-full max-w-7xl h-[90vh] flex flex-col"
      >
        {/* Ornate header */}
        <div className="relative mb-6">
          <motion.div
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            className="paper-card bg-gradient-to-b from-paper-cream to-paper-white border-2 border-gold/40 shadow-2xl"
          >
            <div className="p-8 relative overflow-hidden">
              {/* Decorative corner elements */}
              <div className="absolute top-0 left-0 w-24 h-24 border-t-2 border-l-2 border-gold opacity-60" />
              <div className="absolute top-0 right-0 w-24 h-24 border-t-2 border-r-2 border-gold opacity-60" />
              <div className="absolute bottom-0 left-0 w-24 h-24 border-b-2 border-l-2 border-gold opacity-60" />
              <div className="absolute bottom-0 right-0 w-24 h-24 border-b-2 border-r-2 border-gold opacity-60" />
              
              <div className="flex items-center justify-between relative">
                <div className="flex-1 text-center">
                  <h1 className="text-6xl font-bold text-ink-deep mb-2 tracking-[0.3em] font-serif relative inline-block">
                    轮回商店
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-32 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent" />
                  </h1>
                  <p className="text-sm text-smoke-gray tracking-widest mt-4 font-serif">
                    万象更替 · 气运流转 · 福缘深种
                  </p>
                </div>
                
                {/* Points display */}
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="absolute right-6 top-1/2 -translate-y-1/2 bg-gradient-to-br from-amber-50 to-yellow-100 border-2 border-gold px-8 py-4 rounded-lg shadow-lg"
                >
                  <div className="text-xs text-smoke-gray tracking-wider mb-1 font-serif">轮回悟道点</div>
                  <div className="text-4xl font-bold text-gold tracking-wider font-serif flex items-baseline">
                    {metaState.rebirthPoints}
                    <span className="text-sm ml-2 text-amber-600">点</span>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Category tabs */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="mb-6"
        >
          <div className="flex gap-2 justify-center flex-wrap">
            {categories.map((category, index) => {
              const isSelected = category === selectedCategory;
              return (
                <motion.button
                  key={category}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + index * 0.05 }}
                  onClick={() => setSelectedCategory(category)}
                  className={`
                    relative px-6 py-3 transition-all duration-300 font-serif tracking-wider
                    ${isSelected
                      ? 'bg-gradient-to-b from-paper-cream to-paper-white text-ink-deep border-2 border-gold shadow-xl scale-105'
                      : 'bg-paper-white/40 text-smoke-gray border border-stone-gray/30 hover:border-gold/50 hover:bg-paper-cream/60'
                    }
                  `}
                  style={{
                    clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
                  }}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="categoryIndicator"
                      className="absolute inset-0 bg-gradient-to-r from-gold/20 via-amber-200/30 to-gold/20"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <span className="relative z-10 text-base">
                    {getCategoryDisplayName(category)}
                  </span>
                  {isSelected && (
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2/3 h-0.5 bg-gold"
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* Items grid */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredItems.map((item, index) => {
                const { canBuy: canBuyItem, reason: disabledReason } = canPurchase(item, metaState);
                const purchaseCount = metaState.purchased.filter(id => id === item.id).length;
                const isAnimating = purchaseAnimation === item.id;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.4 }}
                    className="relative"
                  >
                    <div
                      className={`
                        paper-card bg-gradient-to-br from-paper-white to-paper-cream 
                        border-2 transition-all duration-300 h-full flex flex-col
                        ${canBuyItem
                          ? 'border-stone-gray hover:border-gold hover:shadow-2xl hover:-translate-y-1 cursor-pointer'
                          : 'border-stone-gray/40 opacity-75'
                        }
                      `}
                    >
                      {/* Purchase animation overlay */}
                      <AnimatePresence>
                        {isAnimating && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 pointer-events-none z-20"
                          >
                            {[...Array(12)].map((_, i) => (
                              <motion.div
                                key={i}
                                initial={{
                                  opacity: 1,
                                  scale: 0,
                                  x: '50%',
                                  y: '50%',
                                }}
                                animate={{
                                  opacity: 0,
                                  scale: 1.5,
                                  x: `${50 + Math.cos((i / 12) * Math.PI * 2) * 100}%`,
                                  y: `${50 + Math.sin((i / 12) * Math.PI * 2) * 100}%`,
                                }}
                                transition={{ duration: 0.8, ease: 'easeOut' }}
                                className="absolute top-1/2 left-1/2 w-3 h-3 bg-gold rounded-full shadow-lg"
                                style={{
                                  boxShadow: '0 0 20px rgba(218, 165, 32, 0.8)',
                                }}
                              />
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Locked overlay */}
                      {!item.isUnlocked && (
                        <div className="absolute inset-0 bg-ink-deep/60 backdrop-blur-sm z-10 flex items-center justify-center">
                          <div className="text-center">
                            <div className="text-5xl mb-3">🔒</div>
                            <div className="text-paper-white font-serif tracking-wider">未解锁</div>
                            {item.unlockCondition && (
                              <div className="text-xs text-mist-gray mt-2 px-4">
                                {item.unlockCondition}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="p-6 flex-1 flex flex-col">
                        {/* Item header */}
                        <div className="flex items-start justify-between mb-4">
                          <h3 className="text-xl font-bold text-ink-deep font-serif tracking-wide flex-1">
                            {item.name}
                          </h3>
                          <div className="ml-3 text-right">
                            <div className="text-2xl font-bold text-gold font-serif flex items-baseline justify-end">
                              {item.cost}
                              <span className="text-xs ml-1 text-amber-600">点</span>
                            </div>
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-sm text-smoke-gray leading-relaxed mb-4 flex-1 font-serif">
                          {item.description}
                        </p>

                        {/* Purchase count */}
                        {item.maxPurchases && (
                          <div className="mb-4 flex items-center gap-2">
                            <div className="flex-1 h-2 bg-stone-gray/20 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(purchaseCount / item.maxPurchases) * 100}%` }}
                                className="h-full bg-gradient-to-r from-jade to-emerald-400"
                                transition={{ duration: 0.5, ease: 'easeOut' }}
                              />
                            </div>
                            <span className="text-xs text-smoke-gray font-serif whitespace-nowrap">
                              {purchaseCount} / {item.maxPurchases}
                            </span>
                          </div>
                        )}

                        {/* Purchase button */}
                        <div className="relative group">
                          <motion.button
                            onClick={() => handlePurchase(item.id)}
                            disabled={!canBuyItem || !item.isUnlocked}
                            whileHover={canBuyItem && item.isUnlocked ? { scale: 1.02 } : {}}
                            whileTap={canBuyItem && item.isUnlocked ? { scale: 0.98 } : {}}
                            className={`
                              w-full py-3 font-serif tracking-widest text-sm font-bold
                              transition-all duration-300 relative overflow-hidden
                              ${canBuyItem && item.isUnlocked
                                ? 'bg-gradient-to-r from-amber-600 via-gold to-amber-600 text-paper-white shadow-lg hover:shadow-xl'
                                : 'bg-stone-gray/30 text-mist-gray cursor-not-allowed'
                              }
                            `}
                            style={{
                              clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                            }}
                          >
                            {canBuyItem && item.isUnlocked && (
                              <motion.div
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                                animate={{ x: ['-100%', '200%'] }}
                                transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                              />
                            )}
                            <span className="relative z-10">
                              {canBuyItem && item.isUnlocked ? '购买' : '不可购买'}
                            </span>
                          </motion.button>

                          {/* Tooltip for disabled reason */}
                          {!canBuyItem && item.isUnlocked && disabledReason && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-30">
                              <div className="bg-ink-deep text-paper-white text-xs px-3 py-2 rounded whitespace-nowrap shadow-xl font-serif">
                                {disabledReason}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-ink-deep" />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom action bar */}
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="mt-6 paper-card bg-gradient-to-b from-paper-white to-paper-cream border-2 border-gold/40 shadow-2xl"
        >
          <div className="p-6 flex items-center justify-between gap-4">
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-10 py-4 bg-stone-gray/20 hover:bg-stone-gray/30 text-ink-deep font-serif tracking-widest text-lg font-bold transition-all duration-300 border-2 border-stone-gray relative overflow-hidden group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <span className="relative z-10">返回</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-stone-gray/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            </motion.button>

            <motion.button
              onClick={onStartGame}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-12 py-4 bg-gradient-to-r from-vermillion via-red-600 to-vermillion text-paper-white font-serif tracking-[0.3em] text-xl font-bold shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 0.5 }}
              />
              <span className="relative z-10 drop-shadow-lg">开始游戏</span>
            </motion.button>
          </div>
        </motion.div>
      </motion.div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, #d4af37, #c9a959);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, #daa520, #d4af37);
        }
      `}</style>
    </div>
  );
};
