import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { AttributesPanel } from '@/components/AttributesPanel';
import { DestinyCardsContainer } from '@/components/DestinyCardDisplay';
import { EventModal } from '@/components/EventModal';
import { CharactersGrid, CharacterDetailModal } from '@/components/CharacterCard';
import { Character, GameEvent } from '@/types/game';
import { events } from '@/data/events';
import { characters as characterData } from '@/data/characters';
import { generateDestinyCard } from '@/utils/destinyCardGenerator';

type GameScreen = 'main' | 'characters' | 'events';

function App() {
  const [currentScreen, setCurrentScreen] = useState<GameScreen>('main');
  const [selectedEvent, setSelectedEvent] = useState<GameEvent | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  
  const {
    day,
    gold,
    cards,
    characters,
    events: gameEvents,
    nextDay,
    startEvent,
    recruitCharacter,
    addDestinyCard,
    saveGame,
    loadGame,
  } = useGameStore();

  // Initialize game with some characters
  useEffect(() => {
    if (characters.length === 0) {
      // Start with Jiang Ni and Lao Huang
      recruitCharacter(characterData.jiangni);
      recruitCharacter(characterData.laohuang);
    }
    
    // Add initial destiny card if none
    if (cards.destinyCards.length === 0) {
      generateRandomDestinyCard();
    }
  }, []);

  const generateRandomDestinyCard = () => {
    const newDestinyCard = generateDestinyCard();
    addDestinyCard(newDestinyCard);
    console.log('Generated destiny card:', newDestinyCard);
  };

  const handleNextDay = () => {
    nextDay();
    
    // Every 7 days, draw a new destiny card
    if ((day + 1) % 7 === 0) {
      generateRandomDestinyCard();
    }
  };

  const handleEventClick = (eventId: string) => {
    const event = events[eventId];
    if (event) {
      setSelectedEvent(event);
    }
  };

  const handleStartEvent = (eventId: string) => {
    const event = events[eventId];
    if (event) {
      startEvent(event);
      setSelectedEvent(event);
    }
  };

  return (
    <div className="min-h-screen bg-paper-cream text-ink-deep">
      {/* Header */}
      <header className="bg-paper-white border-b-2 border-stone-gray/30 p-4 sticky top-0 z-40 shadow-paper">
        <div className="container mx-auto flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gold">雪中悍刀行：天命之局</h1>
          
          <div className="flex items-center gap-6">
            <div className="text-sm">
              <span className="text-smoke-gray">第</span>
              <span className="text-2xl font-bold text-gold mx-2">{day}</span>
              <span className="text-smoke-gray">天</span>
            </div>
            
            <div className="text-sm">
              <span className="text-smoke-gray">银两：</span>
              <span className="text-xl font-bold text-gold">{gold}</span>
            </div>
            
            <button
              onClick={handleNextDay}
              className="paper-card px-4 py-2 bg-jade hover:bg-opacity-80 text-paper-white rounded-sm font-semibold transition-all"
            >
              下一天
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-paper-white border-b border-stone-gray/20">
        <div className="container mx-auto flex gap-2 p-2">
          {(['main', 'characters', 'events'] as const).map((screen) => (
            <button
              key={screen}
              onClick={() => setCurrentScreen(screen)}
              className={`
                px-6 py-2 rounded-sm font-semibold transition-all
                ${currentScreen === screen
                  ? 'bg-jade text-paper-white'
                  : 'bg-paper-cream text-smoke-gray hover:bg-paper-white border border-stone-gray/20'
                }
              `}
            >
              {screen === 'main' ? '主界面' : screen === 'characters' ? '角色' : '事件'}
            </button>
          ))}
          
          <div className="flex-1" />
          
          <button
            onClick={() => saveGame(1)}
            className="paper-card px-4 py-2 hover:bg-paper-cream rounded-sm text-sm text-ink-deep transition-all"
          >
            保存
          </button>
          <button
            onClick={() => loadGame(1)}
            className="paper-card px-4 py-2 hover:bg-paper-cream rounded-sm text-sm text-ink-deep transition-all"
          >
            读取
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto p-6">
        <AnimatePresence mode="wait">
          {currentScreen === 'main' && (
            <motion.div
              key="main"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-4 gap-6"
            >
              {/* Left Sidebar - Attributes */}
              <div className="lg:col-span-1">
                <AttributesPanel />
              </div>

              {/* Main Content Area */}
              <div className="lg:col-span-3 space-y-6">
                {/* Destiny Cards */}
                <DestinyCardsContainer destinyCards={cards.destinyCards} />

                {/* Active Events */}
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2">
                    进行中的事件
                  </h2>
                  {gameEvents.active.length === 0 ? (
                    <div className="text-center py-8 text-smoke-gray">
                      暂无进行中的事件
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {gameEvents.active.map(event => (
                        <motion.div
                          key={event.id}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => setSelectedEvent(event)}
                          className="paper-card p-4 border-2 border-jade/40 cursor-pointer hover:border-gold transition-all"
                        >
                          <h3 className="text-lg font-bold text-ink-deep mb-2">{event.name}</h3>
                          <p className="text-sm text-smoke-gray line-clamp-2 mb-2">{event.description}</p>
                          <div className="text-xs text-mist-gray">
                            剩余 {event.daysRemaining} 天
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Available Events */}
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2">
                    可触发的事件
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {gameEvents.available.map(eventId => {
                      const event = events[eventId];
                      if (!event) return null;
                      
                      return (
                        <motion.div
                          key={eventId}
                          whileHover={{ scale: 1.05 }}
                          onClick={() => handleStartEvent(eventId)}
                          className="paper-card p-4 border border-stone-gray/20 cursor-pointer hover:border-jade/50 transition-all"
                        >
                          <h3 className="text-lg font-bold text-ink-deep mb-2">{event.name}</h3>
                          <p className="text-sm text-smoke-gray line-clamp-3">{event.description}</p>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {currentScreen === 'characters' && (
            <motion.div
              key="characters"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <CharactersGrid
                characters={characters}
                onCharacterClick={setSelectedCharacter}
              />
            </motion.div>
          )}

          {currentScreen === 'events' && (
            <motion.div
              key="events"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2 mb-4">
                    所有事件
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.values(events).map(event => (
                      <motion.div
                        key={event.id}
                        whileHover={{ scale: 1.05 }}
                        onClick={() => handleEventClick(event.id)}
                        className="paper-card p-4 border border-stone-gray/20 cursor-pointer hover:border-jade/50 transition-all"
                      >
                        <h3 className="text-lg font-bold text-ink-deep mb-2">{event.name}</h3>
                        <p className="text-sm text-smoke-gray line-clamp-3 mb-2">{event.description}</p>
                        <div className="text-xs text-mist-gray">
                          {event.type === 'main' ? '主线' : 
                           event.type === 'side' ? '支线' : 
                           event.type === 'destiny' ? '天命' : '随机'}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {selectedEvent && (
          <EventModal
            event={selectedEvent}
            onClose={() => setSelectedEvent(null)}
          />
        )}
        
        {selectedCharacter && (
          <CharacterDetailModal
            character={selectedCharacter}
            onClose={() => setSelectedCharacter(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
