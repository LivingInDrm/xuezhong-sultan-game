import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { useFloatingEffect } from './FloatingEffect';

const ATTR_LABELS: Record<string, string> = {
  martial: '武功',
  strategy: '谋略',
  virtue: '仁德',
};

export const AttributesPanel: React.FC = () => {
  const { protagonist, reputation } = useGameStore();
  const { triggerEffect } = useFloatingEffect();
  const prevAttrsRef = useRef(protagonist.attributes);
  const panelRef = useRef<HTMLDivElement>(null);

  // Detect attribute changes and trigger floating effects
  useEffect(() => {
    const prev = prevAttrsRef.current;
    const curr = protagonist.attributes;
    
    Object.entries(curr).forEach(([key, val]) => {
      const prevVal = prev[key as keyof typeof prev];
      if (val !== prevVal && panelRef.current) {
        const rect = panelRef.current.getBoundingClientRect();
        triggerEffect(val - prevVal, ATTR_LABELS[key] || key, 'attribute',
          rect.left + rect.width * 0.5,
          rect.top + rect.height * 0.3
        );
      }
    });
    
    prevAttrsRef.current = curr;
  }, [protagonist.attributes, triggerEffect]);

  return (
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="paper-card p-4 space-y-4 animate-paper-fade"
    >
      <h2 className="text-xl font-bold text-gold border-b border-stone-gray/30 pb-2">
        {protagonist.name}
      </h2>

      {/* Attributes */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-smoke-gray uppercase tracking-wide">三维修为</h3>
        <AttributeBar
          label="武功"
          value={protagonist.attributes.martial}
          max={15}
          color="vermillion"
        />
        <AttributeBar
          label="谋略"
          value={protagonist.attributes.strategy}
          max={15}
          color="jade"
        />
        <AttributeBar
          label="仁德"
          value={protagonist.attributes.virtue}
          max={15}
          color="gold"
        />
      </div>

      {/* Reputation Radar */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-smoke-gray uppercase tracking-wide">名望</h3>
        <ReputationRadar reputation={reputation} />
      </div>

      {/* Reputation list */}
      <div className="space-y-1">
        <ReputationItem label="庙堂权势" value={reputation.court} icon="👑" />
        <ReputationItem label="江湖声望" value={reputation.jianghu} icon="⚔" />
        <ReputationItem label="侠名" value={reputation.chivalry} icon="✦" />
        <ReputationItem label="民间善名" value={reputation.benevolence} icon="☯" />
        <ReputationItem label="军中威望" value={reputation.military} icon="🏹" />
        <ReputationItem label="凶名" value={reputation.notoriety} icon="⚡" />
      </div>
    </motion.div>
  );
};

interface AttributeBarProps {
  label: string;
  value: number;
  max: number;
  color: string;
}

const AttributeBar: React.FC<AttributeBarProps> = ({ label, value, max, color }) => {
  const percentage = (value / max) * 100;
  const [prevValue, setPrevValue] = useState(value);
  const [showDelta, setShowDelta] = useState(false);
  const [delta, setDelta] = useState(0);

  useEffect(() => {
    if (value !== prevValue) {
      setDelta(value - prevValue);
      setShowDelta(true);
      setPrevValue(value);
      const t = setTimeout(() => setShowDelta(false), 1200);
      return () => clearTimeout(t);
    }
  }, [value, prevValue]);

  const colorMap: Record<string, string> = {
    vermillion: '#c73e1d',
    jade: '#3d5a50',
    gold: '#c9a961',
  };

  const tierLabel = value >= 13 ? '陆地神仙' : value >= 10 ? '宗师' : value >= 7 ? '一流' : value >= 4 ? '小成' : '凡人';

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center text-sm">
        <span className="text-ink-deep font-medium">{label}</span>
        <div className="flex items-center gap-1">
          {showDelta && (
            <motion.span
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 0, y: -12 }}
              transition={{ duration: 1.1 }}
              className={`text-xs font-bold ${delta > 0 ? 'text-jade' : 'text-vermillion'}`}
            >
              {delta > 0 ? '+' : ''}{delta}
            </motion.span>
          )}
          <span className="text-smoke-gray font-mono">{value}</span>
          <span className="text-mist-gray text-xs">/{max}</span>
        </div>
      </div>
      <div className="relative h-2.5 bg-paper-cream rounded-full overflow-hidden border border-stone-gray/20">
        <motion.div
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: colorMap[color] || colorMap.jade }}
        />
        {/* Milestone marks */}
        {[4, 7, 10, 13].map(mark => (
          <div
            key={mark}
            className="absolute top-0 bottom-0 w-px bg-stone-gray/30"
            style={{ left: `${(mark / max) * 100}%` }}
          />
        ))}
      </div>
      <div className="text-xs text-mist-gray text-right">{tierLabel}</div>
    </div>
  );
};

// Hexagon radar chart for reputation
interface ReputationRadarProps {
  reputation: {
    court: number;
    jianghu: number;
    chivalry: number;
    benevolence: number;
    military: number;
    notoriety: number;
  };
}

const ReputationRadar: React.FC<ReputationRadarProps> = ({ reputation }) => {
  const size = 120;
  const center = size / 2;
  const maxVal = 100;
  
  const axes = [
    { key: 'court', label: '庙堂', val: reputation.court },
    { key: 'jianghu', label: '江湖', val: reputation.jianghu },
    { key: 'chivalry', label: '侠名', val: reputation.chivalry },
    { key: 'benevolence', label: '善名', val: reputation.benevolence },
    { key: 'military', label: '军威', val: reputation.military },
    { key: 'notoriety', label: '凶名', val: reputation.notoriety },
  ];

  const getPoint = (index: number, radius: number) => {
    const angle = (index * 2 * Math.PI) / axes.length - Math.PI / 2;
    return {
      x: center + radius * Math.cos(angle),
      y: center + radius * Math.sin(angle),
    };
  };

  // Background hexagon rings
  const rings = [0.2, 0.4, 0.6, 0.8, 1.0];

  // Data polygon
  const dataPoints = axes.map((axis, i) => {
    const norm = Math.min(Math.max(axis.val, -50), maxVal);
    const radius = ((norm + 50) / (maxVal + 50)) * (center - 12);
    return getPoint(i, radius);
  });
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto">
      {/* Background rings */}
      {rings.map((r, ri) => {
        const pts = axes.map((_, i) => {
          const p = getPoint(i, (center - 12) * r);
          return `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`;
        });
        return (
          <path
            key={ri}
            d={pts.join(' ') + ' Z'}
            fill="none"
            stroke="rgba(120,110,100,0.2)"
            strokeWidth="0.5"
          />
        );
      })}

      {/* Axis lines */}
      {axes.map((_, i) => {
        const outerPt = getPoint(i, center - 12);
        return (
          <line
            key={i}
            x1={center} y1={center}
            x2={outerPt.x} y2={outerPt.y}
            stroke="rgba(120,110,100,0.2)"
            strokeWidth="0.5"
          />
        );
      })}

      {/* Data area */}
      <motion.path
        d={dataPath}
        fill="rgba(61,90,80,0.25)"
        stroke="#3d5a50"
        strokeWidth="1.5"
        animate={{ d: dataPath }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />

      {/* Data points */}
      {dataPoints.map((p, i) => (
        <motion.circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="2.5"
          fill="#c9a961"
          animate={{ cx: p.x, cy: p.y }}
          transition={{ duration: 0.5 }}
        />
      ))}

      {/* Axis labels */}
      {axes.map((axis, i) => {
        const labelPt = getPoint(i, center - 3);
        return (
          <text
            key={i}
            x={labelPt.x}
            y={labelPt.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="7"
            fill="#6b6b6b"
          >
            {axis.label}
          </text>
        );
      })}
    </svg>
  );
};

interface ReputationItemProps {
  label: string;
  value: number;
  icon?: string;
}

const ReputationItem: React.FC<ReputationItemProps> = ({ label, value, icon }) => {
  const [prevValue, setPrevValue] = useState(value);
  const [showDelta, setShowDelta] = useState(false);
  const [delta, setDelta] = useState(0);

  useEffect(() => {
    if (value !== prevValue) {
      setDelta(value - prevValue);
      setShowDelta(true);
      setPrevValue(value);
      const t = setTimeout(() => setShowDelta(false), 1200);
      return () => clearTimeout(t);
    }
  }, [value, prevValue]);

  const getColor = (val: number) => {
    if (val > 50) return 'text-jade font-semibold';
    if (val > 20) return 'text-gold';
    if (val > 0) return 'text-ink-deep';
    if (val > -20) return 'text-smoke-gray';
    return 'text-vermillion';
  };

  return (
    <div className="flex justify-between items-center text-sm py-0.5">
      <span className="text-ink-deep flex items-center gap-1">
        <span className="text-xs opacity-60">{icon}</span>
        {label}
      </span>
      <div className="flex items-center gap-1">
        {showDelta && (
          <motion.span
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -10 }}
            transition={{ duration: 1.1 }}
            className={`text-xs font-bold ${delta > 0 ? 'text-jade' : 'text-vermillion'}`}
          >
            {delta > 0 ? '+' : ''}{delta}
          </motion.span>
        )}
        <span className={getColor(value)}>
          {value > 0 ? '+' : ''}{value}
        </span>
      </div>
    </div>
  );
};
