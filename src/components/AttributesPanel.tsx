import React from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export const AttributesPanel: React.FC = () => {
  const { protagonist, reputation } = useGameStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="paper-card p-4 space-y-4 animate-paper-fade"
    >
      <h2 className="text-xl font-bold text-gold border-b border-stone-gray/30 pb-2">
        {protagonist.name}
      </h2>

      {/* Attributes */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-smoke-gray">属性</h3>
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

      {/* Reputation */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-smoke-gray">声望</h3>
        <ReputationItem label="庙堂权势" value={reputation.court} />
        <ReputationItem label="江湖声望" value={reputation.jianghu} />
        <ReputationItem label="侠名" value={reputation.chivalry} />
        <ReputationItem label="民间善名" value={reputation.benevolence} />
        <ReputationItem label="军中威望" value={reputation.military} />
        <ReputationItem label="凶名" value={reputation.notoriety} />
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

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-ink-deep">{label}</span>
        <span className="text-smoke-gray">{value}/{max}</span>
      </div>
      <div className="h-2 bg-paper-cream rounded-full overflow-hidden border border-stone-gray/20">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5 }}
          className={`h-full bg-${color} rounded-full`}
          style={{
            backgroundColor: color === 'vermillion' ? '#c73e1d' : 
                           color === 'jade' ? '#3d5a50' : 
                           color === 'gold' ? '#c9a961' : undefined
          }}
        />
      </div>
    </div>
  );
};

interface ReputationItemProps {
  label: string;
  value: number;
}

const ReputationItem: React.FC<ReputationItemProps> = ({ label, value }) => {
  const getColor = (val: number) => {
    if (val > 50) return 'text-jade';
    if (val > 20) return 'text-gold';
    if (val > 0) return 'text-ink-deep';
    if (val > -20) return 'text-smoke-gray';
    return 'text-vermillion';
  };

  return (
    <div className="flex justify-between text-sm">
      <span className="text-ink-deep">{label}</span>
      <span className={`font-semibold ${getColor(value)}`}>
        {value > 0 ? '+' : ''}{value}
      </span>
    </div>
  );
};
