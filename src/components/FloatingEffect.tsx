import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface FloatingNumber {
  id: number;
  value: number;
  label: string;
  x: number;
  y: number;
  type: 'attribute' | 'reputation' | 'gold' | 'damage';
}

let nextId = 0;

interface FloatingEffectContainerProps {
  children: React.ReactNode;
  className?: string;
}

// Context for triggering floating effects
const FloatingEffectContext = React.createContext<{
  triggerEffect: (value: number, label: string, type: FloatingNumber['type'], x?: number, y?: number) => void;
}>({ triggerEffect: () => {} });

export const useFloatingEffect = () => React.useContext(FloatingEffectContext);

export const FloatingEffectProvider: React.FC<FloatingEffectContainerProps> = ({ children, className }) => {
  const [effects, setEffects] = useState<FloatingNumber[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const triggerEffect = useCallback((
    value: number,
    label: string,
    type: FloatingNumber['type'],
    x = 50,
    y = 50
  ) => {
    const id = nextId++;
    // Add some randomness to x position so multiple effects don't stack
    const jitterX = x + (Math.random() - 0.5) * 60;
    setEffects(prev => [...prev, { id, value, label, x: jitterX, y, type }]);
    setTimeout(() => {
      setEffects(prev => prev.filter(e => e.id !== id));
    }, 1600);
  }, []);

  return (
    <FloatingEffectContext.Provider value={{ triggerEffect }}>
      <div ref={containerRef} className={`relative ${className || ''}`}>
        {children}
        {/* Floating effects overlay */}
        <div className="fixed inset-0 pointer-events-none z-[100]" aria-hidden="true">
          <AnimatePresence>
            {effects.map(effect => (
              <FloatingNumberItem key={effect.id} effect={effect} />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </FloatingEffectContext.Provider>
  );
};

const FloatingNumberItem: React.FC<{ effect: FloatingNumber }> = ({ effect }) => {
  const isPositive = effect.value > 0;

  const colorMap: Record<FloatingNumber['type'], { pos: string; neg: string }> = {
    attribute: { pos: '#7ac99a', neg: '#e87c5a' },
    reputation: { pos: '#c9a961', neg: '#888' },
    gold: { pos: '#c9a961', neg: '#e87c5a' },
    damage: { pos: '#e87c5a', neg: '#c73e1d' },
  };

  const color = isPositive ? colorMap[effect.type].pos : colorMap[effect.type].neg;

  return (
    <motion.div
      initial={{ opacity: 1, y: 0, scale: 0.8 }}
      animate={{ opacity: 0, y: -80, scale: 1.1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.4, ease: 'easeOut' }}
      className="absolute pointer-events-none select-none"
      style={{
        left: `${effect.x}px`,
        top: `${effect.y}px`,
        color,
        fontWeight: 'bold',
        fontSize: '1.25rem',
        fontFamily: 'var(--font-title, serif)',
        textShadow: `0 2px 8px rgba(0,0,0,0.5), 0 0 12px ${color}80`,
        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))',
        whiteSpace: 'nowrap',
      }}
    >
      {isPositive ? '+' : ''}{effect.value} {effect.label}
    </motion.div>
  );
};

// Simpler hook for triggering effects from a specific DOM element
export const useElementFloatingEffect = (ref: React.RefObject<HTMLElement | null>) => {
  const { triggerEffect } = useFloatingEffect();

  return useCallback((value: number, label: string, type: FloatingNumber['type']) => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      triggerEffect(value, label, type, x, y);
    } else {
      triggerEffect(value, label, type);
    }
  }, [triggerEffect, ref]);
};
