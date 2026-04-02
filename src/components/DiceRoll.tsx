import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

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

  const rollDice = () => {
    if (isRolling || disabled) return;

    setIsRolling(true);
    setShowResult(false);
    setRolls([]);

    // Simulate rolling animation
    const rollDuration = 1500;
    const rollInterval = 100;
    let elapsed = 0;

    const intervalId = setInterval(() => {
      const tempRolls = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
      setRolls(tempRolls);

      elapsed += rollInterval;
      if (elapsed >= rollDuration) {
        clearInterval(intervalId);

        // Final rolls
        const finalRolls = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
        setRolls(finalRolls);

        const successes = finalRolls.filter(roll => roll >= successThreshold).length;

        setTimeout(() => {
          setIsRolling(false);
          setShowResult(true);
          onComplete(finalRolls, successes);
        }, 500);
      }
    }, rollInterval);
  };

  const successes = rolls.filter(roll => roll >= successThreshold).length;

  return (
    <div className="flex flex-col items-center gap-4 p-6 bg-ink-gray rounded-lg border border-stone-gray">
      <div className="text-lg text-mist-gray">
        投掷 {count} 个骰子 (成功值: {successThreshold}+)
      </div>

      <div className="flex flex-wrap gap-3 justify-center min-h-[80px]">
        <AnimatePresence mode="popLayout">
          {rolls.map((roll, index) => (
            <motion.div
              key={`${index}-${roll}`}
              initial={{ scale: 0, rotate: 0 }}
              animate={{
                scale: isRolling ? [1, 1.2, 1] : 1,
                rotate: isRolling ? [0, 360, 720] : 0,
              }}
              exit={{ scale: 0 }}
              transition={{
                duration: isRolling ? 0.3 : 0.5,
                repeat: isRolling ? Infinity : 0,
              }}
              className={`
                w-16 h-16 flex items-center justify-center text-2xl font-bold rounded-lg
                ${roll >= successThreshold 
                  ? 'bg-jade-green text-white shadow-lg' 
                  : 'bg-stone-gray text-mist-gray'
                }
                ${isRolling ? 'animate-pulse' : ''}
              `}
            >
              {roll}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {showResult && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xl font-bold"
        >
          <span className="text-jade-green">{successes}</span> 次成功
        </motion.div>
      )}

      <button
        onClick={rollDice}
        disabled={isRolling || disabled}
        className={`
          px-8 py-3 rounded-lg font-bold text-lg transition-all
          ${isRolling || disabled
            ? 'bg-stone-gray text-mist-gray cursor-not-allowed'
            : 'bg-jade-green hover:bg-opacity-80 text-white cursor-pointer shadow-lg hover:shadow-xl'
          }
        `}
      >
        {isRolling ? '投掷中...' : '投掷骰子'}
      </button>
    </div>
  );
};

// Dice face component for visual representation
export const DiceFace: React.FC<{ value: number }> = ({ value }) => {
  const dots: Record<number, { x: number; y: number }[]> = {
    1: [{ x: 50, y: 50 }],
    2: [{ x: 30, y: 30 }, { x: 70, y: 70 }],
    3: [{ x: 30, y: 30 }, { x: 50, y: 50 }, { x: 70, y: 70 }],
    4: [{ x: 30, y: 30 }, { x: 70, y: 30 }, { x: 30, y: 70 }, { x: 70, y: 70 }],
    5: [{ x: 30, y: 30 }, { x: 70, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 70 }, { x: 70, y: 70 }],
    6: [{ x: 30, y: 30 }, { x: 70, y: 30 }, { x: 30, y: 50 }, { x: 70, y: 50 }, { x: 30, y: 70 }, { x: 70, y: 70 }],
  };

  return (
    <svg width="64" height="64" viewBox="0 0 100 100" className="rounded-lg">
      <rect width="100" height="100" rx="10" fill="currentColor" opacity="0.1" />
      {dots[value]?.map((dot, i) => (
        <circle key={i} cx={dot.x} cy={dot.y} r="8" fill="currentColor" />
      ))}
    </svg>
  );
};
