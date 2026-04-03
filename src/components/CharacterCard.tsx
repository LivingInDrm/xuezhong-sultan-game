import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Character } from '@/types/game';

interface CharacterCardProps {
  character: Character;
  onClick?: () => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({ character, onClick }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'gold': return 'border-gold card-glow-gold';
      case 'silver': return 'border-silver card-glow-silver';
      case 'bronze': return 'border-bronze card-glow-bronze';
      case 'stone': return 'border-stone-gray/40';
      default: return 'border-stone-gray/40';
    }
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'gold': return { text: '金', color: 'text-gold' };
      case 'silver': return { text: '银', color: 'text-silver' };
      case 'bronze': return { text: '铜', color: 'text-bronze' };
      case 'stone': return { text: '石', color: 'text-stone-gray' };
      default: return { text: '?', color: 'text-smoke-gray' };
    }
  };

  const badge = getTierBadge(character.tier);
  const portraitSrc = `/assets/characters/${character.id}.webp`;

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`
        paper-card relative border-2 card-shadow cursor-pointer
        hover:shadow-paper transition-all overflow-hidden
        ${getTierColor(character.tier)}
      `}
    >
      {/* Tier Badge */}
      <div className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full border-2 border-stone-gray/30 flex items-center justify-center bg-paper-white/90 shadow-sm">
        <span className={`text-xs font-bold ${badge.color}`}>
          {badge.text}
        </span>
      </div>

      {/* Portrait Image */}
      {!imgFailed ? (
        <div className="w-full h-40 overflow-hidden bg-paper-cream border-b border-stone-gray/20 relative">
          <img
            src={portraitSrc}
            alt={character.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
          />
          {/* Ink fade at bottom for seamless blend */}
          <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-paper-white/80 to-transparent pointer-events-none" />
        </div>
      ) : (
        /* Fallback: decorative ink-style placeholder */
        <div className="w-full h-16 bg-paper-cream border-b border-stone-gray/20 flex items-center justify-center text-stone-gray/40 text-3xl select-none">
          人
        </div>
      )}

      {/* Card Body */}
      <div className="p-4">
        {/* Character Name */}
        <h3 className="text-lg font-bold text-ink-deep mb-2 pr-6">{character.name}</h3>

        {/* Attributes */}
        <div className="grid grid-cols-3 gap-2 mb-3 text-sm">
          <div className="text-center">
            <div className="text-vermillion font-bold">{character.attributes?.martial || 0}</div>
            <div className="text-mist-gray text-xs">武功</div>
          </div>
          <div className="text-center">
            <div className="text-jade font-bold">{character.attributes?.strategy || 0}</div>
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
              <span className="text-smoke-gray">忠诚度</span>
              <span className="text-ink-deep">{character.loyalty}</span>
            </div>
            <div className="h-1 bg-paper-cream rounded-full overflow-hidden border border-stone-gray/10">
              <div
                className="h-full bg-jade rounded-full transition-all"
                style={{ width: `${character.loyalty}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-smoke-gray">好感度</span>
              <span className="text-ink-deep">{character.affection}</span>
            </div>
            <div className="h-1 bg-paper-cream rounded-full overflow-hidden border border-stone-gray/10">
              <div
                className="h-full bg-vermillion rounded-full transition-all"
                style={{ width: `${character.affection}%` }}
              />
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mb-2">
          {character.tags?.map((tag, idx) => (
            <span key={idx} className="text-xs px-2 py-0.5 bg-paper-cream border border-stone-gray/20 rounded-sm text-smoke-gray">
              {tag}
            </span>
          ))}
        </div>

        {/* Description */}
        <p className="text-xs text-smoke-gray leading-relaxed line-clamp-2">
          {character.description}
        </p>
      </div>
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
      <h2 className="text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2">
        角色 ({characters.length})
      </h2>

      {characters.length === 0 ? (
        <div className="text-center py-8 text-smoke-gray">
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
  const [imgFailed, setImgFailed] = useState(false);
  const portraitSrc = `/assets/characters/${character.id}.webp`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-ink-deep bg-opacity-60 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="paper-card border-2 border-gold max-w-2xl w-full card-glow-gold overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        {/* Portrait Header */}
        {!imgFailed ? (
          <div className="relative w-full h-64 bg-paper-cream overflow-hidden">
            <img
              src={portraitSrc}
              alt={character.name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top"
            />
            {/* Gradient overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-paper-white via-transparent to-transparent" />
            {/* Name overlaid on portrait */}
            <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between">
              <h2 className="text-3xl font-bold text-ink-deep drop-shadow-sm">{character.name}</h2>
              <button
                onClick={onClose}
                className="text-smoke-gray hover:text-ink-deep text-2xl transition-colors bg-paper-white/80 rounded-full w-9 h-9 flex items-center justify-center"
              >
                ×
              </button>
            </div>
          </div>
        ) : (
          /* Fallback header without portrait */
          <div className="p-8 pb-0">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gold">{character.name}</h2>
              <button
                onClick={onClose}
                className="text-smoke-gray hover:text-ink-deep text-2xl transition-colors"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <div className="p-8 space-y-6">
          {/* Attributes */}
          <div>
            <h3 className="text-xl font-semibold text-ink-deep mb-3">属性</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-paper-cream rounded-sm border border-stone-gray/20">
                <div className="text-3xl font-bold text-vermillion mb-1">
                  {character.attributes?.martial || 0}
                </div>
                <div className="text-sm text-smoke-gray">武功</div>
              </div>
              <div className="text-center p-4 bg-paper-cream rounded-sm border border-stone-gray/20">
                <div className="text-3xl font-bold text-jade mb-1">
                  {character.attributes?.strategy || 0}
                </div>
                <div className="text-sm text-smoke-gray">谋略</div>
              </div>
              <div className="text-center p-4 bg-paper-cream rounded-sm border border-stone-gray/20">
                <div className="text-3xl font-bold text-gold mb-1">
                  {character.attributes?.virtue || 0}
                </div>
                <div className="text-sm text-smoke-gray">仁德</div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xl font-semibold text-ink-deep mb-3">简介</h3>
            <p className="text-smoke-gray leading-relaxed">{character.description}</p>
          </div>

          {/* Special Ability */}
          {character.specialAbility && (
            <div>
              <h3 className="text-xl font-semibold text-ink-deep mb-3">特殊能力</h3>
              <div className="p-4 bg-jade/10 border border-jade/30 rounded-sm">
                <p className="text-jade">{character.specialAbility}</p>
              </div>
            </div>
          )}

          {/* Tags */}
          <div>
            <h3 className="text-xl font-semibold text-ink-deep mb-3">标签</h3>
            <div className="flex flex-wrap gap-2">
              {character.tags?.map((tag, idx) => (
                <span key={idx} className="px-3 py-1 bg-paper-cream border border-stone-gray/20 rounded-sm text-ink-deep">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div>
            <h3 className="text-xl font-semibold text-ink-deep mb-3">状态</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-smoke-gray">忠诚度</span>
                  <span className="text-ink-deep font-semibold">{character.loyalty}/100</span>
                </div>
                <div className="h-2 bg-paper-cream rounded-full overflow-hidden border border-stone-gray/20">
                  <div
                    className="h-full bg-jade rounded-full"
                    style={{ width: `${character.loyalty}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-smoke-gray">好感度</span>
                  <span className="text-ink-deep font-semibold">{character.affection}/100</span>
                </div>
                <div className="h-2 bg-paper-cream rounded-full overflow-hidden border border-stone-gray/20">
                  <div
                    className="h-full bg-vermillion rounded-full"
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
