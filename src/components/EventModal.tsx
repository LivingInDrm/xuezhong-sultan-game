import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameEvent, EventChoice } from '@/types/game';
import { DiceRoll } from './DiceRoll';
import { useGameStore } from '@/stores/gameStore';
import { audioSystem } from '@/utils/audioSystem';
import { useFloatingEffect } from './FloatingEffect';

interface EventModalProps {
  event: GameEvent;
  onClose: () => void;
}

const ATTR_LABELS: Record<string, string> = {
  martial: '武功',
  strategy: '谋略',
  virtue: '仁德',
};

const REP_LABELS: Record<string, string> = {
  court: '庙堂',
  jianghu: '江湖',
  chivalry: '侠名',
  benevolence: '善名',
  military: '军望',
  notoriety: '凶名',
};

/** Build a short preview like "+5武功 -10江湖" from a choice's consequences */
function buildConsequencePreview(choice: EventChoice): string {
  const parts: string[] = [];
  for (const c of choice.consequences) {
    if (c.type === 'attribute' && c.attribute && c.value) {
      const sign = c.value > 0 ? '+' : '';
      parts.push(`${sign}${c.value}${ATTR_LABELS[c.attribute] ?? c.attribute}`);
    } else if (c.type === 'reputation' && c.reputation && c.value) {
      const sign = c.value > 0 ? '+' : '';
      parts.push(`${sign}${c.value}${REP_LABELS[c.reputation] ?? c.reputation}`);
    } else if (c.type === 'gold' && c.value) {
      const sign = c.value > 0 ? '+' : '';
      parts.push(`${sign}${c.value}两`);
    }
  }
  return parts.join(' ');
}

export const EventModal: React.FC<EventModalProps> = ({ event, onClose }) => {
  const [selectedChoice, setSelectedChoice] = useState<EventChoice | null>(null);
  const [showDiceRoll, setShowDiceRoll] = useState(false);
  const [eventResult, setEventResult] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const { protagonist, completeEvent, modifyAttribute, modifyReputation, addGold, spendGold } = useGameStore();
  const { triggerEffect } = useFloatingEffect();

  const canMeetRequirement = (choice: EventChoice): boolean => {
    if (!choice.requirements) return true;
    return choice.requirements.every(req => {
      if (req.type === 'attribute' && req.attribute) {
        return protagonist.attributes[req.attribute] >= (req.value || 0);
      }
      return true;
    });
  };

  const handleChoiceSelect = (choice: EventChoice) => {
    setSelectedChoice(choice);
    audioSystem.playSFX('eventStart');
    
    if (choice.diceCheck) {
      setShowDiceRoll(true);
    } else {
      applyConsequences(choice, true);
    }
  };

  const handleDiceComplete = (_rolls: number[], successes: number) => {
    if (!selectedChoice || !selectedChoice.diceCheck) return;
    const success = successes >= selectedChoice.diceCheck.successThreshold;
    applyConsequences(selectedChoice, success);
  };

  const applyConsequences = (choice: EventChoice, success: boolean) => {
    let resultText = success ? '✦ 成功！' : '✗ 失败！';
    setIsSuccess(success);
    
    if (success) {
      choice.consequences.forEach(consequence => {
        switch (consequence.type) {
          case 'attribute':
            if (consequence.attribute && consequence.value) {
              modifyAttribute(consequence.attribute, consequence.value);
              resultText += `\n${consequence.description}`;
              // Trigger floating effect
              const label = ATTR_LABELS[consequence.attribute] || consequence.attribute;
              triggerEffect(consequence.value, label, 'attribute', window.innerWidth / 2, window.innerHeight / 2);
            }
            break;
          case 'reputation':
            if (consequence.reputation && consequence.value) {
              modifyReputation(consequence.reputation, consequence.value);
              resultText += `\n${consequence.description}`;
              triggerEffect(consequence.value, '声望', 'reputation', window.innerWidth / 2, window.innerHeight * 0.4);
            }
            break;
          case 'gold':
            if (consequence.value) {
              if (consequence.value > 0) {
                addGold(consequence.value);
                audioSystem.playSFX('gold');
                triggerEffect(consequence.value, '两', 'gold', window.innerWidth / 2, window.innerHeight * 0.45);
              } else {
                spendGold(Math.abs(consequence.value));
                triggerEffect(consequence.value, '两', 'gold', window.innerWidth / 2, window.innerHeight * 0.45);
              }
              resultText += `\n${consequence.description}`;
            }
            break;
          case 'character':
            resultText += `\n${consequence.description}`;
            break;
          case 'ending':
            resultText = consequence.description;
            break;
        }
      });
    } else {
      resultText += '\n事件失败，没有获得奖励。';
    }

    setEventResult(resultText);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-ink-deep bg-opacity-70 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.88, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.88, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="paper-card border-2 border-stone-gray/30 max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 card-shadow animate-paper-fade"
        >
          {/* Event Header */}
          <div className="mb-6">
            <div className="flex items-start justify-between mb-2 gap-4">
              <motion.h2
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-2xl sm:text-3xl font-bold text-gold"
              >
                {event.name}
              </motion.h2>
              <button
                onClick={onClose}
                className="text-smoke-gray hover:text-ink-deep text-2xl transition-colors flex-shrink-0 w-8 h-8 flex items-center justify-center"
              >
                ×
              </button>
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-smoke-gray">
              <span className="px-2 py-0.5 bg-paper-cream border border-stone-gray/20 rounded text-xs">
                {event.type === 'main' ? '主线事件' : 
                 event.type === 'side' ? '支线事件' : 
                 event.type === 'destiny' ? '天命事件' : '随机事件'}
              </span>
              <span>需要 <strong className="text-gold">{event.duration}</strong> 天</span>
              {event.daysRemaining < event.duration && (
                <span className="text-vermillion">剩余 {event.daysRemaining} 天</span>
              )}
            </div>
          </div>

          {/* Event Description */}
          <div className="mb-6 p-4 bg-paper-cream rounded-sm border border-stone-gray/20">
            <p className="text-ink-deep leading-relaxed whitespace-pre-line text-sm sm:text-base">
              {event.description}
            </p>
          </div>

          {/* Invested Cards */}
          {event.investedCards.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-smoke-gray mb-2">已投入的卡牌：</h3>
              <div className="flex flex-wrap gap-2">
                {event.investedCards.map(card => (
                  <div key={card.id} className="px-3 py-1 bg-paper-cream border border-stone-gray/20 rounded-sm text-sm text-ink-deep">
                    {card.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dice Roll Section */}
          {showDiceRoll && selectedChoice && selectedChoice.diceCheck && (() => {
            const diceCount = selectedChoice.diceCheck.attributes.reduce((sum, attr) => {
              return sum + (protagonist.attributes[attr as keyof typeof protagonist.attributes] || 0);
            }, 0) - selectedChoice.diceCheck.difficulty;
            const insufficient = diceCount <= 0;
            return (
              <div className="mb-6">
                {/* Show dice breakdown */}
                <div className="mb-3 p-3 bg-paper-cream rounded-sm border border-stone-gray/20">
                  <div className="text-sm text-smoke-gray mb-2">判定属性：</div>
                  <div className="flex flex-wrap gap-2">
                    {selectedChoice.diceCheck.attributes.map(attr => {
                      const val = protagonist.attributes[attr as keyof typeof protagonist.attributes] || 0;
                      return (
                        <span key={attr} className="px-2 py-1 bg-jade/10 border border-jade/20 rounded text-xs">
                          {ATTR_LABELS[attr] || attr}
                          <strong className="text-jade ml-1">{val}</strong>
                        </span>
                      );
                    })}
                    {selectedChoice.diceCheck.difficulty > 0 && (
                      <span className="px-2 py-1 bg-vermillion/10 border border-vermillion/20 rounded text-xs">
                        难度 -<strong className="text-vermillion">{selectedChoice.diceCheck.difficulty}</strong>
                      </span>
                    )}
                    <span className="px-2 py-1 bg-gold/10 border border-gold/20 rounded text-xs font-bold">
                      = <strong className="text-gold">{Math.max(0, diceCount)}</strong> 骰
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-smoke-gray">
                    需要 <strong className="text-vermillion">{selectedChoice.diceCheck.successThreshold}</strong> 个成功 (≥4点)
                  </div>
                </div>

                {insufficient ? (
                  <div className="flex flex-col items-center gap-4 p-6 bg-ink-gray rounded-lg border border-stone-gray text-center">
                    <div className="text-vermillion font-bold text-lg">实力不足</div>
                    <div className="text-sm text-smoke-gray">当前属性不足以进行骰子判定</div>
                    <button
                      onClick={() => { setShowDiceRoll(false); setSelectedChoice(null); }}
                      className="px-6 py-2 rounded-lg font-bold bg-stone-gray text-mist-gray"
                    >
                      返回
                    </button>
                  </div>
                ) : (
                  <DiceRoll
                    count={diceCount}
                    successThreshold={4}
                    onComplete={handleDiceComplete}
                  />
                )}
              </div>
            );
          })()}

          {/* Event Result */}
          {eventResult && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300 }}
              className={`mb-6 p-4 rounded-sm border ${
                isSuccess 
                  ? 'bg-jade/10 border-jade/30' 
                  : 'bg-vermillion/10 border-vermillion/30'
              }`}
            >
              <div className={`text-lg font-semibold whitespace-pre-line ${
                isSuccess ? 'text-jade' : 'text-vermillion'
              }`}>
                {eventResult}
              </div>
              <button
                data-testid="event-result-confirm"
                onClick={() => { completeEvent(event.id); onClose(); }}
                className={`mt-4 w-full py-2 rounded-sm font-bold transition-all ${
                  isSuccess
                    ? 'bg-jade text-paper-white hover:bg-opacity-80'
                    : 'bg-vermillion/80 text-paper-white hover:bg-opacity-80'
                }`}
              >
                确认
              </button>
            </motion.div>
          )}

          {/* Event Choices */}
          {!showDiceRoll && !eventResult && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-ink-deep mb-4">选择你的行动：</h3>
              {event.choices.map((choice, idx) => {
                const canSelect = canMeetRequirement(choice);
                
                return (
                  <motion.button
                    key={choice.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.07 }}
                    whileHover={canSelect ? { scale: 1.01, x: 4 } : {}}
                    whileTap={canSelect ? { scale: 0.99 } : {}}
                    onClick={() => canSelect && handleChoiceSelect(choice)}
                    disabled={!canSelect}
                    className={`
                      w-full text-left p-4 rounded-sm border-2 transition-all
                      ${canSelect
                        ? 'border-jade/40 hover:border-gold bg-paper-cream hover:bg-paper-white cursor-pointer'
                        : 'border-stone-gray/20 bg-paper-cream/50 cursor-not-allowed opacity-50'
                      }
                    `}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="text-base sm:text-lg text-ink-deep mb-2">{choice.text}</div>
                        
                        {/* Attribute requirements with current/required display */}
                        {choice.requirements && choice.requirements.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {choice.requirements.map((req, ridx) => {
                              if (req.type === 'attribute' && req.attribute) {
                                const current = protagonist.attributes[req.attribute as keyof typeof protagonist.attributes] || 0;
                                const required = req.value || 0;
                                const met = current >= required;
                                return (
                                  <span
                                    key={ridx}
                                    className={`text-xs px-2 py-0.5 rounded border ${
                                      met 
                                        ? 'bg-jade/10 border-jade/30 text-jade' 
                                        : 'bg-vermillion/10 border-vermillion/30 text-vermillion'
                                    }`}
                                  >
                                    {ATTR_LABELS[req.attribute] || req.attribute}:
                                    <strong className="ml-1">{current}</strong>
                                    <span className="mx-1 opacity-60">/</span>
                                    <span>{required}</span>
                                    <span className="ml-1">{met ? '✓' : '✗'}</span>
                                  </span>
                                );
                              }
                              return null;
                            })}
                          </div>
                        )}
                        
                        {/* Dice check preview */}
                        {choice.diceCheck && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            <span className="text-xs text-smoke-gray">骰子判定：</span>
                            {choice.diceCheck.attributes.map(attr => {
                              const val = protagonist.attributes[attr as keyof typeof protagonist.attributes] || 0;
                              return (
                                <span key={attr} className="text-xs text-gold">
                                  {ATTR_LABELS[attr] || attr}({val})
                                </span>
                              );
                            })}
                            <span className="text-xs text-vermillion">
                              需{choice.diceCheck.successThreshold}成功
                            </span>
                          </div>
                        )}

                        {/* Consequence preview */}
                        {(() => {
                          const preview = buildConsequencePreview(choice);
                          return preview ? (
                            <div className="mt-1.5 text-xs text-mist-gray flex flex-wrap gap-1">
                              <span className="opacity-70">预计效果：</span>
                              {choice.consequences.map((c, cidx) => {
                                if (c.type === 'attribute' && c.attribute && c.value) {
                                  const pos = c.value > 0;
                                  return (
                                    <span key={cidx} className={`font-medium ${pos ? 'text-jade' : 'text-vermillion'}`}>
                                      {pos ? '+' : ''}{c.value}{ATTR_LABELS[c.attribute] ?? c.attribute}
                                    </span>
                                  );
                                }
                                if (c.type === 'reputation' && c.reputation && c.value) {
                                  const pos = c.value > 0;
                                  return (
                                    <span key={cidx} className={`font-medium ${pos ? 'text-jade' : 'text-vermillion'}`}>
                                      {pos ? '+' : ''}{c.value}{REP_LABELS[c.reputation] ?? c.reputation}
                                    </span>
                                  );
                                }
                                if (c.type === 'gold' && c.value) {
                                  const pos = c.value > 0;
                                  return (
                                    <span key={cidx} className={`font-medium ${pos ? 'text-gold' : 'text-vermillion'}`}>
                                      {pos ? '+' : ''}{c.value}两
                                    </span>
                                  );
                                }
                                return null;
                              })}
                            </div>
                          ) : null;
                        })()}
                      </div>
                      
                      {canSelect && (
                        <div className="text-jade text-lg flex-shrink-0">→</div>
                      )}
                    </div>
                  </motion.button>
                );
              })}

              {/* Fallback leave option when all choices are disabled */}
              {event.choices.every(c => !canMeetRequirement(c)) && (
                <motion.button
                  data-testid="event-leave-fallback"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => { completeEvent(event.id); onClose(); }}
                  className="w-full text-left p-4 rounded-sm border-2 border-jade/40 hover:border-gold bg-paper-cream hover:bg-paper-white cursor-pointer transition-all"
                >
                  <div className="text-base text-smoke-gray">【离开】此地不宜久留，先行离开。</div>
                </motion.button>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
