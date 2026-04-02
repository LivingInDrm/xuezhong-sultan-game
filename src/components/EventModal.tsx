import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameEvent, EventChoice } from '@/types/game';
import { DiceRoll } from './DiceRoll';
import { useGameStore } from '@/stores/gameStore';

interface EventModalProps {
  event: GameEvent;
  onClose: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onClose }) => {
  const [selectedChoice, setSelectedChoice] = useState<EventChoice | null>(null);
  const [showDiceRoll, setShowDiceRoll] = useState(false);
  const [eventResult, setEventResult] = useState<string | null>(null);
  
  const { protagonist, completeEvent, modifyAttribute, modifyReputation, addGold, spendGold } = useGameStore();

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
    
    if (choice.diceCheck) {
      setShowDiceRoll(true);
    } else {
      // No dice check, apply consequences directly
      applyConsequences(choice, true);
    }
  };

  const handleDiceComplete = (_rolls: number[], successes: number) => {
    if (!selectedChoice || !selectedChoice.diceCheck) return;

    const success = successes >= selectedChoice.diceCheck.successThreshold;
    applyConsequences(selectedChoice, success);
  };

  const applyConsequences = (choice: EventChoice, success: boolean) => {
    let resultText = success ? '成功！' : '失败！';
    
    if (success) {
      choice.consequences.forEach(consequence => {
        switch (consequence.type) {
          case 'attribute':
            if (consequence.attribute && consequence.value) {
              modifyAttribute(consequence.attribute, consequence.value);
              resultText += `\n${consequence.description}`;
            }
            break;
          case 'reputation':
            if (consequence.reputation && consequence.value) {
              modifyReputation(consequence.reputation, consequence.value);
              resultText += `\n${consequence.description}`;
            }
            break;
          case 'gold':
            if (consequence.value) {
              if (consequence.value > 0) {
                addGold(consequence.value);
              } else {
                spendGold(Math.abs(consequence.value));
              }
              resultText += `\n${consequence.description}`;
            }
            break;
          case 'character':
            // Handle character changes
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
    
    setTimeout(() => {
      completeEvent(event.id);
      onClose();
    }, 3000);
  };

  return (
    <AnimatePresence>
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
          className="bg-ink-gray border-2 border-stone-gray rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 card-shadow"
        >
          {/* Event Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-3xl font-bold text-gold">{event.name}</h2>
              <button
                onClick={onClose}
                className="text-mist-gray hover:text-white text-2xl"
              >
                ×
              </button>
            </div>
            <div className="text-sm text-mist-gray">
              需要 {event.duration} 天 | 剩余 {event.daysRemaining} 天
            </div>
          </div>

          {/* Event Description */}
          <div className="mb-6 p-4 bg-ink-black bg-opacity-50 rounded-lg border border-stone-gray">
            <p className="text-gray-200 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          {/* Invested Cards */}
          {event.investedCards.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-200 mb-2">已投入的卡牌：</h3>
              <div className="flex flex-wrap gap-2">
                {event.investedCards.map(card => (
                  <div key={card.id} className="px-3 py-1 bg-stone-gray rounded text-sm">
                    {card.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dice Roll Section */}
          {showDiceRoll && selectedChoice && selectedChoice.diceCheck && (
            <div className="mb-6">
              <DiceRoll
                count={
                  selectedChoice.diceCheck.attributes.reduce((sum, attr) => {
                    return sum + protagonist.attributes[attr];
                  }, 0) - selectedChoice.diceCheck.difficulty
                }
                successThreshold={4}
                onComplete={handleDiceComplete}
              />
            </div>
          )}

          {/* Event Result */}
          {eventResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-jade-green bg-opacity-20 border border-jade-green rounded-lg"
            >
              <div className="text-lg font-semibold text-jade-green whitespace-pre-line">
                {eventResult}
              </div>
            </motion.div>
          )}

          {/* Event Choices */}
          {!showDiceRoll && !eventResult && (
            <div className="space-y-3">
              <h3 className="text-xl font-semibold text-gray-200 mb-4">选择你的行动：</h3>
              {event.choices.map(choice => {
                const canSelect = canMeetRequirement(choice);
                
                return (
                  <motion.button
                    key={choice.id}
                    whileHover={canSelect ? { scale: 1.02 } : {}}
                    whileTap={canSelect ? { scale: 0.98 } : {}}
                    onClick={() => canSelect && handleChoiceSelect(choice)}
                    disabled={!canSelect}
                    className={`
                      w-full text-left p-4 rounded-lg border-2 transition-all
                      ${canSelect
                        ? 'border-jade-green hover:border-gold bg-ink-black bg-opacity-50 hover:bg-opacity-70 cursor-pointer'
                        : 'border-stone-gray bg-stone-gray bg-opacity-30 cursor-not-allowed opacity-50'
                      }
                    `}
                  >
                    <div className="text-lg text-gray-200 mb-2">{choice.text}</div>
                    
                    {choice.requirements && choice.requirements.length > 0 && (
                      <div className="text-sm text-mist-gray">
                        要求：
                        {choice.requirements.map((req, idx) => (
                          <span key={idx} className={canSelect ? 'text-jade-green' : 'text-crimson-red'}>
                            {req.type === 'attribute' && req.attribute && (
                              ` ${req.attribute === 'martial' ? '武功' : req.attribute === 'strategy' ? '谋略' : '仁德'}≥${req.value}`
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    {choice.diceCheck && (
                      <div className="text-sm text-gold mt-2">
                        需要骰子判定：{choice.diceCheck.successThreshold} 个成功
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
