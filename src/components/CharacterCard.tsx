import React from 'react';
import { motion } from 'framer-motion';
import { Character } from '@/types/game';

interface CharacterCardProps {
  character: Character;
  onClick?: () => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({ character, onClick }) => {
  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'gold': return 'border-gold card-glow-gold';
      case 'silver': return 'border-silver card-glow-silver';
      case 'bronze': return 'border-bronze card-glow-bronze';
      case 'stone': return 'border-stone-gray';
      default: return 'border-stone-gray';
    }
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'gold': return { text: '金', color: 'text-gold' };
      case 'silver': return { text: '银', color: 'text-silver' };
      case 'bronze': return { text: '铜', color: 'text-bronze' };
      case 'stone': return { text: '石', color: 'text-stone-gray' };
      default: return { text: '?', color: 'text-gray-400' };
    }
  };

  const badge = getTierBadge(character.tier);

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`
        relative p-4 rounded-lg border-2 card-shadow cursor-pointer
        bg-ink-gray hover:bg-opacity-80 transition-all
        ${getTierColor(character.tier)}
      `}
    >
      {/* Tier Badge */}
      <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full border-2 flex items-center justify-center bg-ink-black">
        <span className={`text-xs font-bold ${badge.color}`}>
          {badge.text}
        </span>
      </div>

      {/* Character Name */}
      <h3 className="text-lg font-bold text-gray-100 mb-2 pr-6">{character.name}</h3>

      {/* Attributes */}
      <div className="grid grid-cols-3 gap-2 mb-3 text-sm">
        <div className="text-center">
          <div className="text-crimson-red font-bold">{character.attributes?.martial || 0}</div>
          <div className="text-mist-gray text-xs">武功</div>
        </div>
        <div className="text-center">
          <div className="text-jade-green font-bold">{character.attributes?.strategy || 0}</div>
          <div className="text-mist-gray text-xs">谋略</div>
        </div>
        <div className="text-center">
          <div className="text-gold font-bold">{character.attributes?.virtue || 0}</div>
          <div className="text-mist-gray text-xs">仁德</div>
        </div>
      </div>

      {/* Loyalty and Affection */}
      <div className="space-y-2 mb-3">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">忠诚度</span>
            <span className="text-gray-300">{character.loyalty}</span>
          </div>
          <div className="h-1 bg-stone-gray rounded-full overflow-hidden">
            <div 
              className="h-full bg-jade-green rounded-full transition-all"
              style={{ width: `${character.loyalty}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-400">好感度</span>
            <span className="text-gray-300">{character.affection}</span>
          </div>
          <div className="h-1 bg-stone-gray rounded-full overflow-hidden">
            <div 
              className="h-full bg-crimson-red rounded-full transition-all"
              style={{ width: `${character.affection}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-1 mb-2">
        {character.tags?.map((tag, idx) => (
          <span key={idx} className="text-xs px-2 py-0.5 bg-stone-gray rounded text-mist-gray">
            {tag}
          </span>
        ))}
      </div>

      {/* Description */}
      <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
        {character.description}
      </p>
    </motion.div>
  );
};

interface CharactersGridProps {
  characters: Character[];
  onCharacterClick?: (character: Character) => void;
}

export const CharactersGrid: React.FC<CharactersGridProps> = ({ characters, onCharacterClick }) => {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gold border-b border-stone-gray pb-2">
        角色 ({characters.length})
      </h2>
      
      {characters.length === 0 ? (
        <div className="text-center py-8 text-mist-gray">
          暂无招募的角色
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {characters.map(character => (
            <CharacterCard
              key={character.id}
              character={character}
              onClick={() => onCharacterClick?.(character)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface CharacterDetailModalProps {
  character: Character;
  onClose: () => void;
}

export const CharacterDetailModal: React.FC<CharacterDetailModalProps> = ({ character, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-ink-gray border-2 border-gold rounded-lg max-w-2xl w-full p-8 card-shadow"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gold">{character.name}</h2>
          <button
            onClick={onClose}
            className="text-mist-gray hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        <div className="space-y-6">
          {/* Attributes */}
          <div>
            <h3 className="text-xl font-semibold text-gray-200 mb-3">属性</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-ink-black rounded-lg">
                <div className="text-3xl font-bold text-crimson-red mb-1">
                  {character.attributes?.martial || 0}
                </div>
                <div className="text-sm text-mist-gray">武功</div>
              </div>
              <div className="text-center p-4 bg-ink-black rounded-lg">
                <div className="text-3xl font-bold text-jade-green mb-1">
                  {character.attributes?.strategy || 0}
                </div>
                <div className="text-sm text-mist-gray">谋略</div>
              </div>
              <div className="text-center p-4 bg-ink-black rounded-lg">
                <div className="text-3xl font-bold text-gold mb-1">
                  {character.attributes?.virtue || 0}
                </div>
                <div className="text-sm text-mist-gray">仁德</div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xl font-semibold text-gray-200 mb-3">简介</h3>
            <p className="text-gray-300 leading-relaxed">{character.description}</p>
          </div>

          {/* Special Ability */}
          {character.specialAbility && (
            <div>
              <h3 className="text-xl font-semibold text-gray-200 mb-3">特殊能力</h3>
              <div className="p-4 bg-jade-green bg-opacity-10 border border-jade-green rounded-lg">
                <p className="text-jade-green">{character.specialAbility}</p>
              </div>
            </div>
          )}

          {/* Tags */}
          <div>
            <h3 className="text-xl font-semibold text-gray-200 mb-3">标签</h3>
            <div className="flex flex-wrap gap-2">
              {character.tags?.map((tag, idx) => (
                <span key={idx} className="px-3 py-1 bg-stone-gray rounded text-gray-200">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div>
            <h3 className="text-xl font-semibold text-gray-200 mb-3">状态</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">忠诚度</span>
                  <span className="text-gray-300 font-semibold">{character.loyalty}/100</span>
                </div>
                <div className="h-2 bg-stone-gray rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-jade-green rounded-full"
                    style={{ width: `${character.loyalty}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">好感度</span>
                  <span className="text-gray-300 font-semibold">{character.affection}/100</span>
                </div>
                <div className="h-2 bg-stone-gray rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-crimson-red rounded-full"
                    style={{ width: `${character.affection}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
