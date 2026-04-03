import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ending, EndingRoute } from '@/types/game';
import { endings, getEndingsByRoute, getTotalEndingsCount } from '@/data/endings';
import { getRouteDisplayName } from '@/utils/endingEngine';

interface EndingCollectionProps {
  unlockedEndingIds: string[];
  onClose: () => void;
}

const EndingCollection: React.FC<EndingCollectionProps> = ({ unlockedEndingIds, onClose }) => {
  const [selectedRoute, setSelectedRoute] = useState<EndingRoute | 'all'>('all');
  const [selectedEnding, setSelectedEnding] = useState<Ending | null>(null);

  // Get all visible endings (exclude hidden ones that aren't unlocked)
  const visibleEndings = Object.values(endings).filter(
    (ending: Ending) => !ending.hidden || unlockedEndingIds.includes(ending.id)
  );

  // Filter endings by route
  const filteredEndings =
    selectedRoute === 'all'
      ? visibleEndings
      : visibleEndings.filter((ending: Ending) => ending.route === selectedRoute);

  // Calculate progress
  const totalEndings = getTotalEndingsCount();
  const unlockedCount = unlockedEndingIds.length;
  const progressPercent = (unlockedCount / totalEndings) * 100;

  // Get route list with progress
  const routes: EndingRoute[] = [
    'jianghu_retire',
    'beiliang_king',
    'liyang_minister',
    'wulin_leader',
    'unify_world',
    'beimang',
    'xishu_restore',
    'revenge',
    'tragedy',
    'special',
    'romance',
    'brotherhood',
    'family',
    'commerce',
    'culture',
    'folk_hero',
    'meta',
  ];

  const getRouteProgress = (route: EndingRoute) => {
    const routeEndings = getEndingsByRoute(route);
    const unlockedInRoute = routeEndings.filter(e => unlockedEndingIds.includes(e.id)).length;
    return { unlocked: unlockedInRoute, total: routeEndings.length };
  };

  const renderDifficultyStars = (difficulty: number) => {
    return (
      <div className="flex gap-1">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className={`w-3 h-3 ${
              i < difficulty ? 'text-gold' : 'text-mist-gray'
            }`}
          >
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </motion.div>
        ))}
      </div>
    );
  };

  const renderCircularProgress = () => {
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

    return (
      <div className="relative w-32 h-32">
        <svg className="transform -rotate-90 w-full h-full">
          {/* Background circle */}
          <circle
            cx="64"
            cy="64"
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-stone-gray opacity-20"
          />
          {/* Progress circle */}
          <motion.circle
            cx="64"
            cy="64"
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            className="text-gold"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            style={{
              strokeDasharray: circumference,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold text-gold"
          >
            {Math.round(progressPercent)}%
          </motion.div>
          <div className="text-xs text-smoke-gray mt-1">完成度</div>
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/90 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: 'spring', damping: 25 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-7xl max-h-[90vh] bg-paper-cream rounded-lg shadow-2xl overflow-hidden flex flex-col"
        style={{
          backgroundImage: `
            linear-gradient(rgba(250, 245, 235, 0.95), rgba(250, 245, 235, 0.95)),
            url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")
          `,
        }}
      >
        {/* Header */}
        <div className="border-b-2 border-stone-gray/30 bg-gradient-to-b from-paper-white to-paper-cream px-8 py-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <motion.h2
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-4xl font-bold text-ink-deep mb-2"
                style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}
              >
                结局收集
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-smoke-gray"
              >
                已解锁 <span className="text-gold font-bold text-lg">{unlockedCount}</span> /{' '}
                {totalEndings} 个结局
              </motion.p>
            </div>
            <div className="flex items-center gap-6">
              {renderCircularProgress()}
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-paper-white border-2 border-stone-gray/30 
                         flex items-center justify-center text-smoke-gray hover:text-ink-deep 
                         hover:border-stone-gray transition-all hover:rotate-90 duration-300"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="w-full h-2 bg-stone-gray/20 rounded-full overflow-hidden"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
              className="h-full bg-gradient-to-r from-gold via-vermillion to-gold rounded-full"
              style={{
                boxShadow: '0 0 10px rgba(218, 165, 32, 0.5)',
              }}
            />
          </motion.div>
        </div>

        {/* Route Filter Tabs */}
        <div className="border-b border-stone-gray/30 bg-paper-white/50 overflow-x-auto">
          <div className="flex gap-2 px-8 py-4 min-w-max">
            <motion.button
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              onClick={() => setSelectedRoute('all')}
              className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
                selectedRoute === 'all'
                  ? 'bg-gold text-paper-cream shadow-lg border-2 border-gold'
                  : 'bg-paper-cream text-smoke-gray hover:text-ink-deep border-2 border-stone-gray/30 hover:border-stone-gray/50'
              }`}
            >
              全部 ({visibleEndings.length})
            </motion.button>
            {routes.map((route, index) => {
              const progress = getRouteProgress(route);
              return (
                <motion.button
                  key={route}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + index * 0.02 }}
                  onClick={() => setSelectedRoute(route)}
                  className={`px-4 py-2 rounded-lg transition-all whitespace-nowrap group ${
                    selectedRoute === route
                      ? 'bg-jade text-paper-cream shadow-lg border-2 border-jade'
                      : 'bg-paper-cream text-smoke-gray hover:text-ink-deep border-2 border-stone-gray/30 hover:border-jade/30'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{getRouteDisplayName(route)}</span>
                    <span
                      className={`text-xs ${
                        selectedRoute === route ? 'text-paper-cream/80' : 'text-mist-gray'
                      }`}
                    >
                      {progress.unlocked}/{progress.total}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Endings Grid */}
        <div className="flex-1 overflow-y-auto p-8">
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredEndings.map((ending, index) => {
                const isUnlocked = unlockedEndingIds.includes(ending.id);
                return (
                  <motion.div
                    key={ending.id}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ delay: index * 0.03, type: 'spring', damping: 20 }}
                    onClick={() => isUnlocked && setSelectedEnding(ending)}
                    className={`paper-card p-5 rounded-lg border-2 transition-all ${
                      isUnlocked
                        ? 'border-stone-gray/30 hover:border-gold hover:shadow-xl cursor-pointer group'
                        : 'border-stone-gray/20 bg-stone-gray/5'
                    }`}
                    whileHover={isUnlocked ? { y: -4 } : {}}
                  >
                    {isUnlocked ? (
                      <>
                        {/* Route Tag */}
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs px-2 py-1 rounded bg-jade/10 text-jade border border-jade/30">
                            {getRouteDisplayName(ending.route)}
                          </span>
                          {renderDifficultyStars(ending.difficulty)}
                        </div>

                        {/* Ending Name */}
                        <h3
                          className="text-xl font-bold text-ink-deep mb-1 group-hover:text-gold transition-colors"
                          style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}
                        >
                          {ending.name}
                        </h3>

                        {/* Title */}
                        <p className="text-sm text-vermillion mb-3 italic">{ending.title}</p>

                        {/* Description */}
                        <p className="text-sm text-smoke-gray leading-relaxed line-clamp-3">
                          {ending.description}
                        </p>

                        {/* Decorative corner */}
                        <div className="absolute top-0 right-0 w-12 h-12 opacity-0 group-hover:opacity-100 transition-opacity">
                          <svg
                            viewBox="0 0 100 100"
                            className="w-full h-full text-gold/20"
                            fill="currentColor"
                          >
                            <path d="M100,0 L100,100 L0,0 Z" />
                          </svg>
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Locked State */}
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs px-2 py-1 rounded bg-stone-gray/10 text-mist-gray border border-stone-gray/20">
                            {getRouteDisplayName(ending.route)}
                          </span>
                        </div>
                        <div className="flex flex-col items-center justify-center py-8 opacity-30">
                          <div className="w-16 h-16 mb-3">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              className="w-full h-full text-stone-gray"
                            >
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                          </div>
                          <div
                            className="text-2xl font-bold text-stone-gray"
                            style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}
                          >
                            ???
                          </div>
                          <p className="text-xs text-mist-gray mt-2">未解锁</p>
                        </div>
                      </>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>
      </motion.div>

      {/* Ending Detail Modal */}
      <AnimatePresence>
        {selectedEnding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-ink-deep/80 backdrop-blur-sm p-4"
            onClick={() => setSelectedEnding(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[80vh] bg-paper-cream rounded-lg shadow-2xl overflow-hidden"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.9)),
                  url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='%23000000' fill-opacity='0.02' fill-rule='evenodd'/%3E%3C/svg%3E")
                `,
              }}
            >
              <div className="overflow-y-auto max-h-[80vh] p-8">
                {/* Header */}
                <div className="border-b-2 border-stone-gray/30 pb-6 mb-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="text-sm px-3 py-1 rounded bg-jade/10 text-jade border border-jade/30">
                          {getRouteDisplayName(selectedEnding.route)}
                        </span>
                        {renderDifficultyStars(selectedEnding.difficulty)}
                      </div>
                      <h3
                        className="text-4xl font-bold text-ink-deep mb-2"
                        style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}
                      >
                        {selectedEnding.name}
                      </h3>
                      <p className="text-lg text-vermillion italic">{selectedEnding.title}</p>
                    </div>
                    <button
                      onClick={() => setSelectedEnding(null)}
                      className="w-10 h-10 rounded-full bg-paper-white border-2 border-stone-gray/30 
                               flex items-center justify-center text-smoke-gray hover:text-ink-deep 
                               hover:border-stone-gray transition-all hover:rotate-90 duration-300"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-gold uppercase tracking-wider mb-3">
                    结局描述
                  </h4>
                  <p className="text-smoke-gray leading-relaxed">{selectedEnding.description}</p>
                </div>

                {/* Epilogue */}
                <div className="mb-6 p-5 bg-paper-white/50 rounded-lg border border-stone-gray/20">
                  <h4 className="text-sm font-bold text-gold uppercase tracking-wider mb-3">
                    尾声
                  </h4>
                  <p className="text-ink-deep leading-relaxed italic">{selectedEnding.epilogue}</p>
                </div>

                {/* Score Weights */}
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-gold uppercase tracking-wider mb-3">
                    达成条件
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(selectedEnding.scoreWeights).map(([key, value]) => {
                      const labels: Record<string, string> = {
                        military: '武力',
                        strategy: '谋略',
                        charisma: '魅力',
                        fortune: '财富',
                        reputation: '声望',
                        cultivation: '修为',
                      };
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between p-3 bg-paper-white rounded border border-stone-gray/20"
                        >
                          <span className="text-sm text-smoke-gray">{labels[key]}</span>
                          <span className="text-lg font-bold text-jade">{value}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rewards */}
                {selectedEnding.rewards && (
                  <div>
                    <h4 className="text-sm font-bold text-gold uppercase tracking-wider mb-3">
                      解锁奖励
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedEnding.rewards.achievements?.map((achievement: string, i: number) => (
                        <span
                          key={i}
                          className="px-3 py-1 bg-vermillion/10 text-vermillion rounded-full text-sm border border-vermillion/30"
                        >
                          {achievement}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default EndingCollection;
