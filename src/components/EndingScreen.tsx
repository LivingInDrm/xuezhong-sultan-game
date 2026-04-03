import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EndingResult, EndingRank } from '@/types/game';
import { getRouteDisplayName } from '@/utils/endingEngine';
import { getTotalEndingsCount } from '@/data/endings';

interface EndingScreenProps {
  result: EndingResult;
  totalUnlocked: number;
  onNewGame: () => void;
  onShop: () => void;
  onCollection: () => void;
}

const EndingScreen: React.FC<EndingScreenProps> = ({
  result,
  totalUnlocked,
  onNewGame,
  onShop,
  onCollection,
}) => {
  const [phase, setPhase] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [displayedEpilogue, setDisplayedEpilogue] = useState('');
  const totalEndings = getTotalEndingsCount();

  // Phase progression — shortened to ensure all content appears within 3s
  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),    // Title -> Story
      setTimeout(() => setPhase(2), 800),    // Story -> Scores
      setTimeout(() => setPhase(3), 1300),   // Scores -> Stats
      setTimeout(() => setPhase(4), 1800),   // Stats -> Complete
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  // Typewriter effect for description
  useEffect(() => {
    if (phase >= 1) {
      let index = 0;
      const text = result.ending.description;
      const timer = setInterval(() => {
        if (index <= text.length) {
          setDisplayedText(text.slice(0, index));
          index++;
        } else {
          clearInterval(timer);
        }
      }, 50);
      return () => clearInterval(timer);
    }
  }, [phase, result.ending.description]);

  // Typewriter effect for epilogue
  useEffect(() => {
    if (phase >= 1 && displayedText === result.ending.description) {
      let index = 0;
      const text = result.ending.epilogue || '';
      const timer = setInterval(() => {
        if (index <= text.length) {
          setDisplayedEpilogue(text.slice(0, index));
          index++;
        } else {
          clearInterval(timer);
        }
      }, 50);
      return () => clearInterval(timer);
    }
  }, [phase, displayedText, result.ending.description, result.ending.epilogue]);

  const getRankColor = (rank: EndingRank): string => {
    switch (rank) {
      case 'S': return 'text-gold border-gold bg-gold/10';
      case 'A': return 'text-jade border-jade bg-jade/10';
      case 'B': return 'text-blue-400 border-blue-400 bg-blue-400/10';
      case 'C': return 'text-smoke-gray border-smoke-gray bg-smoke-gray/10';
      case 'D': return 'text-vermillion border-vermillion bg-vermillion/10';
      default: return 'text-mist-gray border-mist-gray bg-mist-gray/10';
    }
  };

  const getDimensionName = (key: string): string => {
    const names: Record<string, string> = {
      survival: '生存',
      achievement: '成就',
      emotion: '情缘',
      morality: '道义',
      influence: '威势',
    };
    return names[key] || key;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep bg-opacity-95 overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-0 left-1/4 w-96 h-96 bg-gold/5 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-0 right-1/4 w-96 h-96 bg-vermillion/5 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      {/* Decorative scroll borders */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold to-transparent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.5, delay: 0.5 }}
        />
        <motion.div
          className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold to-transparent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.5, delay: 0.5 }}
        />
      </div>

      {/* Main content container */}
      <motion.div
        className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto px-8 py-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        {/* Phase 1: Title Reveal */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        >
          {/* Route tag */}
          <motion.div
            className="inline-block mb-4"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <span className="px-4 py-1 text-sm border border-jade text-jade bg-jade/5 rounded-full font-medium tracking-wider">
              {getRouteDisplayName(result.ending.route)}
            </span>
          </motion.div>

          {/* Main title */}
          <motion.h1
            className="text-6xl font-bold text-gold mb-4 tracking-widest"
            style={{ fontFamily: "'Ma Shan Zheng', cursive" }}
            initial={{ opacity: 0, scale: 0.5, rotateX: 90 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0 }}
            transition={{ delay: 0.8, duration: 1, ease: "easeOut" }}
          >
            {result.ending.title}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            className="text-xl text-mist-gray tracking-wide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5, duration: 1 }}
          >
            {result.ending.name}
          </motion.p>

          {/* First time unlock badge */}
          <AnimatePresence>
            {result.isFirstTime && (
              <motion.div
                className="inline-block mt-4"
                initial={{ opacity: 0, scale: 0, rotate: -180 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ delay: 1.8, duration: 0.8, type: "spring" }}
              >
                <div className="px-6 py-2 bg-gradient-to-r from-gold/20 to-vermillion/20 border-2 border-gold rounded-lg">
                  <span className="text-gold font-bold text-lg flex items-center gap-2">
                    <span className="text-2xl">✦</span>
                    首次解锁
                    <span className="text-2xl">✦</span>
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Phase 2: Story Text */}
        <AnimatePresence>
          {phase >= 1 && (
            <motion.div
              className="mb-12 max-w-3xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
            >
              <div className="paper-card bg-paper-cream/50 backdrop-blur-sm p-8 rounded-lg border border-stone-gray shadow-2xl">
                <div className="prose prose-lg text-ink-deep leading-relaxed space-y-4">
                  <p className="text-lg leading-loose tracking-wide whitespace-pre-wrap">
                    {displayedText}
                    {displayedText !== result.ending.description && (
                      <motion.span
                        className="inline-block w-1 h-5 bg-ink-deep ml-1"
                        animate={{ opacity: [1, 0, 1] }}
                        transition={{ duration: 0.8, repeat: Infinity }}
                      />
                    )}
                  </p>
                  {result.ending.epilogue && displayedEpilogue && (
                    <p className="text-base text-smoke-gray leading-loose tracking-wide whitespace-pre-wrap border-t border-stone-gray pt-4 mt-4">
                      {displayedEpilogue}
                      {displayedEpilogue !== result.ending.epilogue && (
                        <motion.span
                          className="inline-block w-1 h-4 bg-smoke-gray ml-1"
                          animate={{ opacity: [1, 0, 1] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                        />
                      )}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase 3: Score Display */}
        <AnimatePresence>
          {phase >= 2 && (
            <motion.div
              className="mb-12"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
            >
              <h2 className="text-3xl font-bold text-center text-jade mb-8 tracking-widest">
                评价维度
              </h2>
              <div className="grid grid-cols-5 gap-4 max-w-4xl mx-auto">
                {Object.entries(result.score).filter(([key]) => key !== 'overall').map(([key, rank], index) => (
                  <motion.div
                    key={key}
                    className={`paper-card p-6 rounded-lg border-2 ${getRankColor(rank as EndingRank)} text-center relative overflow-hidden`}
                    initial={{ opacity: 0, y: 50, rotateY: 90 }}
                    animate={{ opacity: 1, y: 0, rotateY: 0 }}
                    transition={{ delay: index * 0.1, duration: 0.6, type: "spring" }}
                    whileHover={{ scale: 1.05, y: -5 }}
                  >
                    {/* Rank badge */}
                    <motion.div
                      className="text-5xl font-bold mb-2"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.1 + 0.3, type: "spring", stiffness: 200 }}
                    >
                      {rank}
                    </motion.div>
                    <div className="text-sm font-medium tracking-wider mb-1">
                      {getDimensionName(key)}
                    </div>
                    <div className="text-xs opacity-60">
                      {rank}级
                    </div>
                    {/* Decorative corner */}
                    <div className="absolute top-0 right-0 w-8 h-8 opacity-20">
                      <div className="absolute top-1 right-1 w-6 h-px bg-current" />
                      <div className="absolute top-1 right-1 w-px h-6 bg-current" />
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase 3.5: Overall Rank */}
        <AnimatePresence>
          {phase >= 2 && (
            <motion.div
              className="mb-12 flex justify-center"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, duration: 1, type: "spring" }}
            >
              <div className={`paper-card p-8 rounded-2xl border-4 ${getRankColor(result.score.overall)} relative overflow-hidden shadow-2xl`}>
                <motion.div
                  className="absolute inset-0 opacity-5"
                  animate={{
                    background: [
                      'radial-gradient(circle at 0% 0%, currentColor 0%, transparent 50%)',
                      'radial-gradient(circle at 100% 100%, currentColor 0%, transparent 50%)',
                      'radial-gradient(circle at 0% 0%, currentColor 0%, transparent 50%)',
                    ],
                  }}
                  transition={{ duration: 4, repeat: Infinity }}
                />
                <div className="text-center relative z-10">
                  <div className="text-sm tracking-widest mb-2 opacity-80">综合评价</div>
                  <motion.div
                    className="text-8xl font-bold mb-2"
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    {result.score.overall}
                  </motion.div>
                  <div className="text-lg tracking-wider font-medium">
                    {result.score.overall === 'S' && '完美'}
                    {result.score.overall === 'A' && '优秀'}
                    {result.score.overall === 'B' && '良好'}
                    {result.score.overall === 'C' && '及格'}
                    {result.score.overall === 'D' && '需要努力'}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phase 4: Stats */}
        <AnimatePresence>
          {phase >= 3 && (
            <motion.div
              className="mb-12 max-w-3xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h2 className="text-3xl font-bold text-center text-jade mb-8 tracking-widest">
                轮回记录
              </h2>
              <div className="grid grid-cols-2 gap-6">
                {[
                  { label: '历经天数', value: `${result.stats.daysPlayed} 天`, icon: '🌙' },
                  { label: '完成事件', value: `${result.stats.eventsCompleted} 件`, icon: '📜' },
                  { label: '招募角色', value: `${result.stats.charactersRecruited} 人`, icon: '⚔️' },
                  { label: '天命卡牌', value: `${result.stats.destinyCardsCompleted} 张`, icon: '🎴' },
                ].map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    className="paper-card bg-paper-white/80 backdrop-blur-sm p-6 rounded-lg border border-stone-gray flex items-center gap-4"
                    initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1, duration: 0.6 }}
                    whileHover={{ scale: 1.02, borderColor: 'rgb(212, 175, 55)' }}
                  >
                    <div className="text-4xl">{stat.icon}</div>
                    <div className="flex-1">
                      <div className="text-sm text-smoke-gray tracking-wide mb-1">{stat.label}</div>
                      <div className="text-2xl font-bold text-ink-deep">{stat.value}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Rebirth Points */}
        <AnimatePresence>
          {phase >= 3 && (
            <motion.div
              className="mb-12 text-center"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, duration: 0.8 }}
            >
              <div className="inline-block paper-card bg-gradient-to-br from-gold/20 to-vermillion/20 border-2 border-gold px-10 py-6 rounded-xl shadow-lg">
                <div className="text-sm text-smoke-gray tracking-widest mb-2">轮回点数获得</div>
                <motion.div
                  className="text-5xl font-bold text-gold"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.6, type: "spring", stiffness: 200 }}
                >
                  +{result.rebirthPointsEarned}
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Collection Progress */}
        <AnimatePresence>
          {phase >= 3 && (
            <motion.div
              className="mb-8 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              <div className="text-mist-gray tracking-wider">
                已解锁 <span className="text-jade font-bold text-xl mx-1">{totalUnlocked}</span> / {totalEndings} 个结局
              </div>
              {/* Progress bar */}
              <div className="w-64 h-2 bg-smoke-gray/20 rounded-full mx-auto mt-3 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-jade to-gold rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${(totalUnlocked / totalEndings) * 100}%` }}
                  transition={{ delay: 0.8, duration: 1.5, ease: "easeOut" }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Buttons */}
        <AnimatePresence>
          {phase >= 4 && (
            <motion.div
              className="flex justify-center gap-6 flex-wrap"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <motion.button
                onClick={onNewGame}
                className="px-10 py-4 bg-gradient-to-br from-gold to-gold/80 text-ink-deep font-bold text-lg rounded-lg border-2 border-gold shadow-lg tracking-widest relative overflow-hidden group"
                whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(212, 175, 55, 0.5)' }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <motion.div
                  className="absolute inset-0 bg-white/20"
                  initial={{ x: '-100%' }}
                  whileHover={{ x: '100%' }}
                  transition={{ duration: 0.6 }}
                />
                <span className="relative z-10">新的轮回</span>
              </motion.button>

              <motion.button
                onClick={onShop}
                className="px-10 py-4 bg-paper-cream border-2 border-jade text-jade font-bold text-lg rounded-lg shadow-lg tracking-widest relative overflow-hidden group"
                whileHover={{ scale: 1.05, backgroundColor: 'rgba(106, 168, 79, 0.1)' }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <span className="relative z-10">轮回商店</span>
              </motion.button>

              <motion.button
                onClick={onCollection}
                className="px-10 py-4 bg-paper-cream border-2 border-vermillion text-vermillion font-bold text-lg rounded-lg shadow-lg tracking-widest relative overflow-hidden group"
                whileHover={{ scale: 1.05, backgroundColor: 'rgba(208, 88, 66, 0.1)' }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <span className="relative z-10">结局收集</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Decorative footer */}
        <motion.div
          className="mt-12 text-center text-mist-gray/50 text-sm tracking-widest"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 5, duration: 2 }}
        >
          ── 天命已定，江湖再见 ──
        </motion.div>
      </motion.div>
    </div>
  );
};

export default EndingScreen;
