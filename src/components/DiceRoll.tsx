import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { audioSystem } from '@/utils/audioSystem';

interface DiceRollProps {
  count: number;
  successThreshold?: number;
  onComplete: (rolls: number[], successes: number) => void;
  disabled?: boolean;
}

export const DiceRoll: React.FC<DiceRollProps> = ({
  count,
  successThreshold = 4,
  onComplete,
  disabled = false,
}) => {
  const [isRolling, setIsRolling] = useState(false);
  const [rolls, setRolls] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [finalRolls, setFinalRolls] = useState<number[]>([]);

  const rollDice = () => {
    if (isRolling || disabled) return;

    setIsRolling(true);
    setShowResult(false);
    setFinalRolls([]);
    audioSystem.playSFX('dice');

    const rollDuration = 1500;
    const rollInterval = 120;
    let elapsed = 0;

    // Initialize with random rolls immediately
    setRolls(Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1));

    const intervalId = setInterval(() => {
      const tempRolls = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
      setRolls(tempRolls);

      elapsed += rollInterval;
      if (elapsed >= rollDuration) {
        clearInterval(intervalId);

        const final = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
        setRolls(final);
        setFinalRolls(final);

        const successes = final.filter(roll => roll >= successThreshold).length;

        setTimeout(() => {
          setIsRolling(false);
          setShowResult(true);
          if (successes >= (count * 0.5)) {
            audioSystem.playSFX('success');
          } else {
            audioSystem.playSFX('failure');
          }
          onComplete(final, successes);
        }, 400);
      }
    }, rollInterval);
  };

  const displayRolls = isRolling ? rolls : (showResult ? finalRolls : rolls);
  const successes = displayRolls.filter(roll => roll >= successThreshold).length;

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-ink-gray rounded-lg border border-stone-gray">
      <div className="text-lg text-mist-gray text-center">
        投掷 <span className="text-gold font-bold">{count}</span> 个骰子
        <span className="text-smoke-gray text-sm ml-2">(成功值: {successThreshold}+)</span>
      </div>

      {/* Dice Grid */}
      <div className="flex flex-wrap gap-3 justify-center min-h-[80px] items-center">
        <AnimatePresence mode="popLayout">
          {displayRolls.map((roll, index) => (
            <motion.div
              key={`${index}`}
              initial={{ scale: 0, rotateY: 0 }}
              animate={{
                scale: 1,
                rotateY: isRolling ? [0, 180, 360, 540, 720] : 0,
                rotateZ: isRolling ? [0, 15, -15, 10, -10, 0] : 0,
              }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{
                scale: { duration: 0.3 },
                rotateY: isRolling ? { duration: 0.3, repeat: Infinity, ease: 'linear' } : { duration: 0.5 },
                rotateZ: isRolling ? { duration: 0.15, repeat: Infinity } : { duration: 0.3 },
              }}
              className={`
                w-16 h-16 rounded-lg flex items-center justify-center
                shadow-lg transition-colors
                ${showResult
                  ? roll >= successThreshold
                    ? 'bg-jade text-paper-white ring-2 ring-jade/50'
                    : 'bg-stone-gray/60 text-mist-gray'
                  : 'bg-ink-deep text-paper-white'
                }
              `}
              style={{ perspective: '400px' }}
            >
              <DiceFace 
                value={roll} 
                isSuccess={showResult && roll >= successThreshold}
                isRolling={isRolling}
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {displayRolls.length === 0 && (
          <div className="text-smoke-gray text-sm">点击投掷</div>
        )}
      </div>

      {/* Result Display */}
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="text-center"
          >
            <div className="text-2xl font-bold">
              <span className="text-jade">{successes}</span>
              <span className="text-mist-gray text-lg"> / {count} 次成功</span>
            </div>
            {successes >= (count * 0.7) && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-gold mt-1"
              >
                ✦ 气运加身！
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={rollDice}
        disabled={isRolling || disabled}
        whileHover={!isRolling && !disabled ? { scale: 1.05 } : {}}
        whileTap={!isRolling && !disabled ? { scale: 0.95 } : {}}
        className={`
          px-10 py-3 rounded-lg font-bold text-lg transition-all shadow-lg
          ${isRolling || disabled
            ? 'bg-stone-gray text-mist-gray cursor-not-allowed opacity-60'
            : 'bg-jade hover:bg-opacity-80 text-paper-white cursor-pointer hover:shadow-xl'
          }
        `}
      >
        {isRolling ? (
          <span className="flex items-center gap-2">
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
            >⚄</motion.span>
            投掷中...
          </span>
        ) : '⚄ 投掷骰子'}
      </motion.button>
    </div>
  );
};

// Enhanced DiceFace component with SVG pip visualization
interface DiceFaceProps {
  value: number;
  isSuccess?: boolean;
  isRolling?: boolean;
}

export const DiceFace: React.FC<DiceFaceProps> = ({ value, isSuccess = false, isRolling = false }) => {
  const pipPositions: Record<number, { cx: number; cy: number }[]> = {
    1: [{ cx: 50, cy: 50 }],
    2: [{ cx: 28, cy: 28 }, { cx: 72, cy: 72 }],
    3: [{ cx: 28, cy: 28 }, { cx: 50, cy: 50 }, { cx: 72, cy: 72 }],
    4: [
      { cx: 28, cy: 28 }, { cx: 72, cy: 28 },
      { cx: 28, cy: 72 }, { cx: 72, cy: 72 }
    ],
    5: [
      { cx: 28, cy: 28 }, { cx: 72, cy: 28 },
      { cx: 50, cy: 50 },
      { cx: 28, cy: 72 }, { cx: 72, cy: 72 }
    ],
    6: [
      { cx: 28, cy: 25 }, { cx: 72, cy: 25 },
      { cx: 28, cy: 50 }, { cx: 72, cy: 50 },
      { cx: 28, cy: 75 }, { cx: 72, cy: 75 }
    ],
  };

  const pips = pipPositions[value] || [];
  const pipColor = isSuccess ? 'white' : isRolling ? '#c9a961' : '#e8e0d0';
  const bgColor = isSuccess ? '#3d5a50' : isRolling ? '#1a1a1a' : '#0a0a0a';
  const borderColor = isSuccess ? '#5a8a70' : isRolling ? '#c9a961' : '#333';

  return (
    <svg width="52" height="52" viewBox="0 0 100 100" className="drop-shadow-sm">
      {/* Dice body */}
      <rect
        x="4" y="4" width="92" height="92" rx="16"
        fill={bgColor}
        stroke={borderColor}
        strokeWidth="2"
      />
      {/* Inner highlight */}
      <rect
        x="8" y="8" width="84" height="84" rx="13"
        fill="none"
        stroke={isSuccess ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)'}
        strokeWidth="1"
      />
      {/* Pips */}
      {pips.map((pip, i) => (
        <circle
          key={i}
          cx={pip.cx}
          cy={pip.cy}
          r="9"
          fill={pipColor}
          className={isSuccess ? 'drop-shadow' : ''}
        />
      ))}
      {/* Success glow overlay */}
      {isSuccess && (
        <rect
          x="4" y="4" width="92" height="92" rx="16"
          fill="none"
          stroke="#7ac99a"
          strokeWidth="3"
          opacity="0.6"
        />
      )}
    </svg>
  );
};
