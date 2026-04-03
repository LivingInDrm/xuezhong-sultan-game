import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { audioSystem } from '@/utils/audioSystem';

interface AudioControlsProps {
  className?: string;
}

export const AudioControls: React.FC<AudioControlsProps> = ({ className = '' }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const [bgmVolume, setBgmVolume] = useState(0.25);
  const [showPanel, setShowPanel] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    // Auto-start BGM on first user interaction
    const startAudio = () => {
      if (!started) {
        setStarted(true);
        audioSystem.startBGM();
        document.removeEventListener('click', startAudio);
        document.removeEventListener('keydown', startAudio);
      }
    };
    document.addEventListener('click', startAudio, { once: true });
    document.addEventListener('keydown', startAudio, { once: true });
    return () => {
      document.removeEventListener('click', startAudio);
      document.removeEventListener('keydown', startAudio);
    };
  }, [started]);

  const handleToggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    audioSystem.setMuted(newMuted);
    if (!started && !newMuted) {
      setStarted(true);
      audioSystem.startBGM();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    audioSystem.setVolume(val);
  };

  const handleBGMVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setBgmVolume(val);
    audioSystem.setBGMVolume(val);
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={(e) => { e.stopPropagation(); setShowPanel(v => !v); }}
        className="paper-card px-3 py-2 hover:bg-paper-cream transition-all text-lg"
        title={isMuted ? '点击开启音效' : '音效设置'}
        aria-label="音效控制"
      >
        {isMuted ? '🔇' : '🎵'}
      </button>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -8 }}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-full mt-2 z-50 paper-card p-4 min-w-[200px] shadow-lg border border-stone-gray/30"
          >
            <h4 className="text-sm font-bold text-gold mb-3">音效设置</h4>

            {/* Mute toggle */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-ink-deep">静音</span>
              <button
                onClick={handleToggleMute}
                className={`
                  w-10 h-5 rounded-full transition-all relative
                  ${isMuted ? 'bg-stone-gray' : 'bg-jade'}
                `}
                aria-pressed={isMuted}
              >
                <div className={`
                  absolute top-0.5 w-4 h-4 bg-paper-white rounded-full shadow transition-all
                  ${isMuted ? 'left-0.5' : 'left-5'}
                `} />
              </button>
            </div>

            {/* Master volume */}
            <div className="mb-3">
              <div className="flex justify-between text-xs text-smoke-gray mb-1">
                <span>总音量</span>
                <span>{Math.round(volume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                className="w-full accent-jade"
                disabled={isMuted}
              />
            </div>

            {/* BGM volume */}
            <div>
              <div className="flex justify-between text-xs text-smoke-gray mb-1">
                <span>背景音乐</span>
                <span>{Math.round(bgmVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.5"
                step="0.02"
                value={bgmVolume}
                onChange={handleBGMVolumeChange}
                className="w-full accent-jade"
                disabled={isMuted}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
