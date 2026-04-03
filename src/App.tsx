import { useState, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { AttributesPanel } from '@/components/AttributesPanel';
import { DestinyCardsContainer } from '@/components/DestinyCardDisplay';
import { EventModal } from '@/components/EventModal';
import { AudioControls } from '@/components/AudioControls';
import { FloatingEffectProvider } from '@/components/FloatingEffect';
import { audioSystem } from '@/utils/audioSystem';
import { Character, GameEvent, NarratorType } from '@/types/game';
import { events } from '@/data/events';
import { characters as characterData } from '@/data/characters';
import { generateDestinyCard } from '@/utils/destinyCardGenerator';
import { getDestinyCardInterval } from '@/utils/narratorSystem';

// Lazy load heavy components
const CharactersGrid = lazy(() =>
  import('@/components/CharacterCard').then(m => ({ default: m.CharactersGrid }))
);
const CharacterDetailModal = lazy(() =>
  import('@/components/CharacterCard').then(m => ({ default: m.CharacterDetailModal }))
);
const EndingScreen = lazy(() => import('@/components/EndingScreen'));
const NarratorSelect = lazy(() => import('@/components/NarratorSelect'));
const RebirthShop = lazy(() =>
  import('@/components/RebirthShop').then(m => ({ default: m.RebirthShop }))
);
const EndingCollection = lazy(() => import('@/components/EndingCollection'));

type GameScreen = 'main' | 'characters' | 'events';

// Loading skeleton for lazy components
const LoadingSkeleton = () => (
  <div className="flex items-center justify-center min-h-[200px]">
    <motion.div
      animate={{ opacity: [0.4, 0.8, 0.4] }}
      transition={{ duration: 1.2, repeat: Infinity }}
      className="text-smoke-gray text-lg"
    >
      载入中...
    </motion.div>
  </div>
);

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 16, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -12, filter: 'blur(2px)' },
};

const pageTransition = {
  duration: 0.35,
  ease: [0.4, 0, 0.2, 1],
};

function App() {
  const [currentScreen, setCurrentScreen] = useState<GameScreen>('main');
  const [selectedEvent, setSelectedEvent] = useState<GameEvent | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [showCollection, setShowCollection] = useState(false);
  const [showShopOverlay, setShowShopOverlay] = useState(false);
  
  const {
    day,
    gold,
    cards,
    characters,
    events: gameEvents,
    narrator,
    nextDay,
    startEvent,
    recruitCharacter,
    addDestinyCard,
    saveGame,
    loadGame,
    gamePhase,
    setGamePhase,
    endingResult,
    metaProgress,
    startNewGame,
    purchaseShopItem,
    getShopItems,
    checkForEndings,
    triggerEnding,
  } = useGameStore();

  // Initialize game
  useEffect(() => {
    if (gamePhase === 'playing' && characters.length === 0) {
      recruitCharacter(characterData.jiangni);
      recruitCharacter(characterData.laohuang);
    }
    
    if (gamePhase === 'playing' && cards.destinyCards.length === 0) {
      generateRandomDestinyCard();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamePhase]);

  // Start BGM when game enters playing phase
  useEffect(() => {
    if (gamePhase === 'playing') {
      audioSystem.startBGM();
    }
  }, [gamePhase]);

  const generateRandomDestinyCard = () => {
    const newDestinyCard = generateDestinyCard();
    addDestinyCard(newDestinyCard);
  };

  const handleNextDay = () => {
    nextDay();
    audioSystem.playSFX('cardFlip');
    
    const interval = getDestinyCardInterval(narrator);
    if ((day + 1) % interval === 0) {
      generateRandomDestinyCard();
    }
    
    checkForEndings();
  };

  const handleEventClick = (eventId: string) => {
    const event = events[eventId];
    if (event) {
      audioSystem.playSFX('eventStart');
      setSelectedEvent(event);
    }
  };

  const handleStartEvent = (eventId: string) => {
    const event = events[eventId];
    if (event) {
      audioSystem.playSFX('eventStart');
      startEvent(event);
      setSelectedEvent(event);
    }
  };

  const handleSelectNarrator = (narratorId: NarratorType) => {
    startNewGame(narratorId);
  };

  const handleNewGameFromEnding = () => {
    setGamePhase('narrator_select');
  };

  const handleShopFromEnding = () => {
    setGamePhase('shop');
  };

  const handleEndGame = () => {
    triggerEnding();
  };

  const handleScreenChange = (screen: GameScreen) => {
    audioSystem.playSFX('cardFlip');
    setCurrentScreen(screen);
  };

  // ==================== Narrator Selection Phase ====================
  if (gamePhase === 'narrator_select') {
    return (
      <FloatingEffectProvider>
        <Suspense fallback={<LoadingSkeleton />}>
          <NarratorSelect
            metaState={metaProgress}
            onSelect={handleSelectNarrator}
            onShop={() => setGamePhase('shop')}
          />
          <AnimatePresence>
            {showCollection && (
              <EndingCollection
                unlockedEndingIds={metaProgress.endingsUnlocked}
                onClose={() => setShowCollection(false)}
              />
            )}
          </AnimatePresence>
        </Suspense>
      </FloatingEffectProvider>
    );
  }

  // ==================== Shop Phase ====================
  if (gamePhase === 'shop' || showShopOverlay) {
    return (
      <FloatingEffectProvider>
        <Suspense fallback={<LoadingSkeleton />}>
          <RebirthShop
            items={getShopItems()}
            metaState={metaProgress}
            onPurchase={purchaseShopItem}
            onClose={() => {
              if (showShopOverlay) {
                setShowShopOverlay(false);
              } else {
                setGamePhase('narrator_select');
              }
            }}
            onStartGame={() => setGamePhase('narrator_select')}
          />
        </Suspense>
      </FloatingEffectProvider>
    );
  }

  // ==================== Ending Phase ====================
  if (gamePhase === 'ending' && endingResult) {
    return (
      <FloatingEffectProvider>
        <Suspense fallback={<LoadingSkeleton />}>
          <EndingScreen
            result={endingResult}
            totalUnlocked={metaProgress.endingsUnlocked.length}
            onNewGame={handleNewGameFromEnding}
            onShop={handleShopFromEnding}
            onCollection={() => setShowCollection(true)}
          />
          <AnimatePresence>
            {showCollection && (
              <EndingCollection
                unlockedEndingIds={metaProgress.endingsUnlocked}
                onClose={() => setShowCollection(false)}
              />
            )}
          </AnimatePresence>
        </Suspense>
      </FloatingEffectProvider>
    );
  }

  // ==================== Playing Phase ====================
  const hasUrgentCard = cards.destinyCards.some(c => c.daysRemaining <= 3 && !c.completed);

  return (
    <FloatingEffectProvider className="min-h-screen">
      <div className="min-h-screen bg-paper-cream text-ink-deep">
        {/* Header */}
        <header className="bg-paper-white border-b-2 border-stone-gray/30 sticky top-0 z-40 shadow-paper">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-3">
            {/* Title */}
            <h1 className="text-base sm:text-2xl lg:text-3xl font-bold text-gold leading-tight whitespace-nowrap">
              雪中悍刀行：天命之局
            </h1>
            
            {/* Stats row */}
            <div className="flex items-center gap-2 sm:gap-6 flex-shrink-0">
              <div className="text-sm sm:text-base">
                <span className="text-smoke-gray">第</span>
                <motion.span
                  key={day}
                  initial={{ scale: 1.3, color: '#c9a961' }}
                  animate={{ scale: 1, color: '#c9a961' }}
                  transition={{ duration: 0.3 }}
                  className="text-xl sm:text-2xl font-bold text-gold mx-0.5"
                >
                  {day}
                </motion.span>
                <span className="text-smoke-gray">天</span>
              </div>
              
              <div className="text-sm sm:text-base">
                <span className="text-smoke-gray">银两：</span>
                <motion.span
                  key={gold}
                  initial={{ scale: 1.2 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.25 }}
                  className="text-base sm:text-xl font-bold text-gold"
                >
                  {gold}
                </motion.span>
              </div>
              
              <motion.button
                onClick={handleNextDay}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`
                  paper-card px-3 sm:px-4 py-2 font-semibold transition-all text-sm sm:text-base touch-target whitespace-nowrap
                  ${hasUrgentCard 
                    ? 'bg-vermillion/10 border-vermillion/40 text-vermillion animate-urgency-pulse' 
                    : 'bg-jade hover:bg-opacity-80 text-paper-white'
                  }
                `}
              >
                下一天 →
              </motion.button>
            </div>
          </div>
        </header>

        {/* Navigation — single bar, no duplicate buttons */}
        <nav className="bg-paper-white border-b border-stone-gray/20 sticky top-[60px] z-30">
          <div className="container mx-auto px-4">
            <div className="flex items-center gap-1 sm:gap-2 py-2 flex-wrap">
              {/* Primary screen navigation — ONE set of buttons */}
              {(['main', 'characters', 'events'] as const).map((screen) => (
                <button
                  key={screen}
                  onClick={() => handleScreenChange(screen)}
                  className={`
                    px-3 sm:px-5 py-1.5 sm:py-2 rounded-sm font-semibold transition-all text-xs sm:text-sm
                    ${currentScreen === screen
                      ? 'bg-jade text-paper-white shadow-sm'
                      : 'bg-paper-cream text-smoke-gray hover:bg-paper-white border border-stone-gray/20'
                    }
                  `}
                >
                  {screen === 'main' ? '主界面' : screen === 'characters' ? '角色' : '事件'}
                </button>
              ))}
              
              <div className="flex-1" />
              
              {/* Secondary actions */}
              <button
                onClick={() => setShowCollection(true)}
                className="paper-card px-2 sm:px-3 py-1.5 sm:py-2 hover:bg-paper-cream rounded-sm text-xs text-gold transition-all"
              >
                结局({metaProgress.endingsUnlocked.length})
              </button>
              <button
                onClick={handleEndGame}
                className="paper-card px-2 sm:px-3 py-1.5 sm:py-2 hover:bg-paper-cream rounded-sm text-xs text-vermillion transition-all"
              >
                结算
              </button>
              <button
                onClick={() => saveGame(1)}
                className="paper-card px-2 sm:px-3 py-1.5 sm:py-2 hover:bg-paper-cream rounded-sm text-xs text-ink-deep transition-all"
              >
                保存
              </button>
              <button
                onClick={() => loadGame(1)}
                className="paper-card px-2 sm:px-3 py-1.5 sm:py-2 hover:bg-paper-cream rounded-sm text-xs text-ink-deep transition-all"
              >
                读取
              </button>
              <AudioControls />
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="container mx-auto px-4 pt-[120px] pb-6">
          <AnimatePresence mode="wait">
            {currentScreen === 'main' && (
              <motion.div
                key="main"
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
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
                    <h2 className="text-xl sm:text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2">
                      进行中的事件
                    </h2>
                    {gameEvents.active.length === 0 ? (
                      <div className="text-center py-8 text-smoke-gray text-sm">
                        暂无进行中的事件
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {gameEvents.active.map((event, idx) => (
                          <motion.div
                            key={event.id}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            whileHover={{ scale: 1.02, y: -2 }}
                            onClick={() => { audioSystem.playSFX('cardFlip'); setSelectedEvent(event); }}
                            className="paper-card p-4 border-2 border-jade/40 cursor-pointer hover:border-gold transition-all"
                          >
                            <h3 className="text-base sm:text-lg font-bold text-ink-deep mb-2">{event.name}</h3>
                            <p className="text-sm text-smoke-gray line-clamp-2 mb-2">{event.description}</p>
                            <div className={`text-xs font-medium ${
                              event.daysRemaining <= 2 ? 'text-vermillion' :
                              event.daysRemaining <= 4 ? 'text-gold' : 'text-mist-gray'
                            }`}>
                              剩余 {event.daysRemaining} 天
                              {event.daysRemaining <= 2 && ' ⚠'}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Available Events */}
                  <div className="space-y-4">
                    <h2 className="text-xl sm:text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2">
                      可触发的事件
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {gameEvents.available.map((eventId, idx) => {
                        const event = events[eventId];
                        if (!event) return null;
                        
                        return (
                          <motion.div
                            key={eventId}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.04 }}
                            whileHover={{ scale: 1.04, y: -3 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleStartEvent(eventId)}
                            className="paper-card p-4 border border-stone-gray/20 cursor-pointer hover:border-jade/50 transition-all"
                          >
                            <h3 className="text-base font-bold text-ink-deep mb-2">{event.name}</h3>
                            <p className="text-sm text-smoke-gray line-clamp-3">{event.description}</p>
                            <div className="mt-2 text-xs text-mist-gray">
                              {event.type === 'main' ? '主线' : 
                               event.type === 'side' ? '支线' : 
                               event.type === 'destiny' ? '天命' : '随机'}
                            </div>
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
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
              >
                <Suspense fallback={<LoadingSkeleton />}>
                  <CharactersGrid
                    characters={characters}
                    onCharacterClick={(char) => {
                      audioSystem.playSFX('cardFlip');
                      setSelectedCharacter(char);
                    }}
                  />
                </Suspense>
              </motion.div>
            )}

            {currentScreen === 'events' && (
              <motion.div
                key="events"
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
              >
                <div className="space-y-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-gold border-b border-stone-gray/30 pb-2">
                    所有事件
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.values(events).map((event, idx) => (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.03, 0.5) }}
                        whileHover={{ scale: 1.04, y: -2 }}
                        onClick={() => handleEventClick(event.id)}
                        className="paper-card p-4 border border-stone-gray/20 cursor-pointer hover:border-jade/50 transition-all"
                      >
                        <h3 className="text-base font-bold text-ink-deep mb-2">{event.name}</h3>
                        <p className="text-sm text-smoke-gray line-clamp-3 mb-2">{event.description}</p>
                        <div className="text-xs text-mist-gray">
                          {event.type === 'main' ? '主线' : 
                           event.type === 'side' ? '支线' : 
                           event.type === 'destiny' ? '天命' : '随机'}
                          <span className="ml-2">{event.duration}天</span>
                        </div>
                      </motion.div>
                    ))}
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
            <Suspense fallback={null}>
              <CharacterDetailModal
                character={selectedCharacter}
                onClose={() => setSelectedCharacter(null)}
              />
            </Suspense>
          )}
        </AnimatePresence>

        {/* Ending Collection Modal */}
        <AnimatePresence>
          {showCollection && (
            <Suspense fallback={null}>
              <EndingCollection
                unlockedEndingIds={metaProgress.endingsUnlocked}
                onClose={() => setShowCollection(false)}
              />
            </Suspense>
          )}
        </AnimatePresence>
      </div>
    </FloatingEffectProvider>
  );
}

export default App;
