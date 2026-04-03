import { useState, useMemo } from 'react';
import { useGameStore } from '@/stores/gameStore';
import type { Reputation } from '@/types/game';

type ViewMode = 'radar' | 'bar';

const reputationConfig: Array<{
  key: keyof Reputation;
  label: string;
  color: string;
  icon: string;
}> = [
  { key: 'court', label: '庙堂权势', color: '#8B7355', icon: '朝' },
  { key: 'jianghu', label: '江湖声望', color: '#4A7C59', icon: '侠' },
  { key: 'chivalry', label: '侠名', color: '#D4AF37', icon: '义' },
  { key: 'benevolence', label: '民间善名', color: '#6B8E23', icon: '仁' },
  { key: 'military', label: '军中威望', color: '#8B4513', icon: '武' },
  { key: 'notoriety', label: '凶名', color: '#8B0000', icon: '凶' },
];

export default function ReputationPanel() {
  const reputation = useGameStore(state => state.reputation);
  const [viewMode, setViewMode] = useState<ViewMode>('radar');
  const [hoveredType, setHoveredType] = useState<keyof Reputation | null>(null);

  const maxValue = 100;

  // Calculate polygon points for radar chart
  const radarPoints = useMemo(() => {
    const centerX = 150;
    const centerY = 150;
    const maxRadius = 120;
    const angleStep = (Math.PI * 2) / reputationConfig.length;

    return reputationConfig
      .map((config, index) => {
        const angle = angleStep * index - Math.PI / 2;
        const value = reputation[config.key];
        const radius = (value / maxValue) * maxRadius;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        return `${x},${y}`;
      })
      .join(' ');
  }, [reputation]);

  // Calculate axis lines for radar chart
  const axisLines = useMemo(() => {
    const centerX = 150;
    const centerY = 150;
    const maxRadius = 120;
    const angleStep = (Math.PI * 2) / reputationConfig.length;

    return reputationConfig.map((config, index) => {
      const angle = angleStep * index - Math.PI / 2;
      const x = centerX + maxRadius * Math.cos(angle);
      const y = centerY + maxRadius * Math.sin(angle);
      return { x1: centerX, y1: centerY, x2: x, y2: y, config };
    });
  }, []);

  // Calculate label positions
  const labels = useMemo(() => {
    const centerX = 150;
    const centerY = 150;
    const labelRadius = 145;
    const angleStep = (Math.PI * 2) / reputationConfig.length;

    return reputationConfig.map((config, index) => {
      const angle = angleStep * index - Math.PI / 2;
      const x = centerX + labelRadius * Math.cos(angle);
      const y = centerY + labelRadius * Math.sin(angle);
      return { x, y, config };
    });
  }, []);

  return (
    <div className="relative w-full max-w-2xl mx-auto p-6">
      {/* Ink wash background texture */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-radial from-slate-800 via-transparent to-transparent"></div>
      </div>

      {/* Header */}
      <div className="relative mb-8 text-center">
        <h2 className="text-4xl font-serif text-slate-800 tracking-widest mb-2"
            style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}>
          声望谱系
        </h2>
        <div className="h-1 w-32 mx-auto bg-gradient-to-r from-transparent via-red-800 to-transparent opacity-40"></div>
        
        {/* View mode toggle */}
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            onClick={() => setViewMode('radar')}
            className={`px-6 py-2 rounded-sm border-2 transition-all duration-300 ${
              viewMode === 'radar'
                ? 'border-red-800 bg-red-50 text-red-900 shadow-lg'
                : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
            }`}
            style={{ fontFamily: "'Noto Serif SC', serif" }}
          >
            雷达图
          </button>
          <button
            onClick={() => setViewMode('bar')}
            className={`px-6 py-2 rounded-sm border-2 transition-all duration-300 ${
              viewMode === 'bar'
                ? 'border-red-800 bg-red-50 text-red-900 shadow-lg'
                : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
            }`}
            style={{ fontFamily: "'Noto Serif SC', serif" }}
          >
            柱状图
          </button>
        </div>
      </div>

      {/* Radar Chart View */}
      {viewMode === 'radar' && (
        <div className="relative">
          <svg
            width="300"
            height="300"
            className="mx-auto drop-shadow-xl"
            viewBox="0 0 300 300"
          >
            {/* Background concentric circles */}
            {[0.2, 0.4, 0.6, 0.8, 1.0].map((scale, i) => (
              <circle
                key={i}
                cx="150"
                cy="150"
                r={120 * scale}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeOpacity={0.3 + i * 0.1}
              />
            ))}

            {/* Axis lines */}
            {axisLines.map((line, index) => (
              <line
                key={index}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke="#cbd5e1"
                strokeWidth="1"
                strokeOpacity="0.4"
                className="transition-all duration-300"
              />
            ))}

            {/* Data polygon with ink-wash effect */}
            <defs>
              <filter id="ink-wash">
                <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" />
                <feColorMatrix type="saturate" values="0.3" />
                <feBlend in="SourceGraphic" mode="multiply" />
              </filter>
              <radialGradient id="reputation-gradient">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#dc2626" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.2" />
              </radialGradient>
            </defs>
            
            <polygon
              points={radarPoints}
              fill="url(#reputation-gradient)"
              stroke="#dc2626"
              strokeWidth="3"
              strokeLinejoin="round"
              filter="url(#ink-wash)"
              className="transition-all duration-500 ease-out"
              style={{
                animation: 'fadeInScale 1s ease-out',
              }}
            />

            {/* Data points */}
            {reputationConfig.map((config, index) => {
              const centerX = 150;
              const centerY = 150;
              const maxRadius = 120;
              const angleStep = (Math.PI * 2) / reputationConfig.length;
              const angle = angleStep * index - Math.PI / 2;
              const value = reputation[config.key];
              const radius = (value / maxValue) * maxRadius;
              const x = centerX + radius * Math.cos(angle);
              const y = centerY + radius * Math.sin(angle);

              return (
                <g key={config.key}>
                  <circle
                    cx={x}
                    cy={y}
                    r="6"
                    fill={config.color}
                    stroke="white"
                    strokeWidth="2"
                    className="transition-all duration-300 cursor-pointer hover:r-8"
                    onMouseEnter={() => setHoveredType(config.key)}
                    onMouseLeave={() => setHoveredType(null)}
                    style={{
                      animation: `pulse-${index} 2s ease-in-out infinite`,
                      animationDelay: `${index * 0.1}s`,
                    }}
                  />
                  {hoveredType === config.key && (
                    <text
                      x={x}
                      y={y - 15}
                      textAnchor="middle"
                      fill={config.color}
                      fontSize="14"
                      fontWeight="bold"
                      className="animate-fade-in"
                    >
                      {value}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Labels with icons */}
            {labels.map((label) => (
              <g key={label.config.key}>
                <circle
                  cx={label.x}
                  cy={label.y}
                  r="18"
                  fill="white"
                  stroke={label.config.color}
                  strokeWidth="2"
                  className="drop-shadow-md"
                />
                <text
                  x={label.x}
                  y={label.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={label.config.color}
                  fontSize="14"
                  fontWeight="bold"
                  style={{ fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif" }}
                >
                  {label.config.icon}
                </text>
              </g>
            ))}
          </svg>

          {/* Legend */}
          <div className="mt-8 grid grid-cols-2 gap-4 max-w-md mx-auto">
            {reputationConfig.map((config) => (
              <div
                key={config.key}
                className="flex items-center gap-3 p-2 rounded hover:bg-slate-50 transition-colors duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredType(config.key)}
                onMouseLeave={() => setHoveredType(null)}
              >
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: config.color }}
                ></div>
                <div className="flex-1">
                  <div
                    className="text-sm font-medium text-slate-700"
                    style={{ fontFamily: "'Noto Serif SC', serif" }}
                  >
                    {config.label}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    {reputation[config.key]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bar Chart View */}
      {viewMode === 'bar' && (
        <div className="space-y-4">
          {reputationConfig.map((config) => {
            const value = reputation[config.key];
            const percentage = (value / maxValue) * 100;

            return (
              <div
                key={config.key}
                className="group"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center text-white font-bold shadow-md"
                      style={{
                        backgroundColor: config.color,
                        fontFamily: "'Ma Shan Zheng', 'Noto Serif SC', serif",
                      }}
                    >
                      {config.icon}
                    </div>
                    <span
                      className="text-sm font-medium text-slate-700"
                      style={{ fontFamily: "'Noto Serif SC', serif" }}
                    >
                      {config.label}
                    </span>
                  </div>
                  <span className="text-lg font-bold text-slate-800 font-mono">
                    {value}
                  </span>
                </div>
                <div className="relative h-8 bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
                  {/* Ink texture background */}
                  <div className="absolute inset-0 opacity-10">
                    <div
                      className="w-full h-full"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.05' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                        backgroundSize: 'cover',
                      }}
                    ></div>
                  </div>

                  {/* Progress bar */}
                  <div
                    className="absolute inset-y-0 left-0 transition-all duration-1000 ease-out"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: config.color,
                      background: `linear-gradient(90deg, ${config.color}dd, ${config.color})`,
                      boxShadow: `0 0 20px ${config.color}40`,
                    }}
                  >
                    {/* Animated shimmer effect */}
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        background: 'linear-gradient(90deg, transparent, white, transparent)',
                        animation: 'shimmer 2s infinite',
                      }}
                    ></div>
                  </div>

                  {/* Ink droplet accent at the end */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full transition-all duration-1000 ease-out"
                    style={{
                      left: `calc(${percentage}% - 6px)`,
                      backgroundColor: config.color,
                      boxShadow: `0 0 10px ${config.color}`,
                    }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Decorative corner elements */}
      <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-red-800 opacity-30"></div>
      <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-red-800 opacity-30"></div>
      <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-red-800 opacity-30"></div>
      <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-red-800 opacity-30"></div>

      {/* Inline animations */}
      <style>{`
        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.8);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(200%);
          }
        }

        ${reputationConfig.map((_, i) => `
          @keyframes pulse-${i} {
            0%, 100% {
              transform: scale(1);
              opacity: 1;
            }
            50% {
              transform: scale(1.2);
              opacity: 0.8;
            }
          }
        `).join('\n')}

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
