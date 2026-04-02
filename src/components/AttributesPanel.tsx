import React from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export const AttributesPanel: React.FC = () => {
  const { protagonist, reputation } = useGameStore();

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-ink-gray p-4 rounded-lg border border-stone-gray space-y-4"
    >
      <h2 className="text-xl font-bold text-gold border-b border-stone-gray pb-2">
        {protagonist.name}
      </h2>

      {/* Attributes */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-mist-gray">属性</h3>
        <AttributeBar
          label="武功"
          value={protagonist.attributes.martial}
          max={15}
          color="crimson-red"
        />
        <AttributeBar
          label="谋略"
          value={protagonist.attributes.strategy}
          max={15}
          color="jade-green"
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
        <h3 className="text-lg font-semibold text-mist-gray">声望</h3>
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
        <span className="text-gray-300">{label}</span>
        <span className="text-gray-400">{value}/{max}</span>
      </div>
      <div className="h-2 bg-stone-gray rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5 }}
          className={`h-full bg-${color} rounded-full`}
          style={{
            backgroundColor: color === 'crimson-red' ? '#8a2a2a' : 
                           color === 'jade-green' ? '#3a6a5a' : 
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
    if (val > 50) return 'text-jade-green';
    if (val > 20) return 'text-gold';
    if (val > 0) return 'text-gray-300';
    if (val > -20) return 'text-mist-gray';
    return 'text-crimson-red';
  };

  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-300">{label}</span>
      <span className={`font-semibold ${getColor(value)}`}>
        {value > 0 ? '+' : ''}{value}
      </span>
    </div>
  );
};
