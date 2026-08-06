'use client';

import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Subtitles, Check, Upload, Trash2, Plus, Minus, Type } from 'lucide-react';
import { usePlayerStore } from '@/stores/playerStore';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/utils/helpers';
import { parseSubtitleFile } from '@/utils/subtitleParser';

export function SubtitlesModal() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    showSubtitlesModal,
    setShowSubtitlesModal,
    subtitles,
    setSubtitles,
    clearSubtitles,
    subtitleDelay,
    setSubtitleDelay,
    selectedSubtitleTrack,
    setSelectedSubtitleTrack,
    availableSubtitleTracks,
    settings,
    updateSettings,
    showOSD,
  } = usePlayerStore();

  const handleTrackSelect = (trackId: string) => {
    setSelectedSubtitleTrack(trackId);
    if (trackId === 'none') {
      showOSD('Subtitles: Disabled');
    } else if (trackId === 'external') {
      showOSD('Subtitles: External Track');
    } else {
      const found = availableSubtitleTracks.find((t) => String(t.id) === trackId);
      showOSD(`Subtitles: ${found?.label || 'Embedded Track'}`);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const parsed = await parseSubtitleFile(file);
      setSubtitles(parsed);
      setSelectedSubtitleTrack('external');
      showOSD(`Loaded ${parsed.length} subtitles from ${file.name}`);
    }
    e.target.value = '';
  };

  return (
    <Modal
      isOpen={showSubtitlesModal}
      onClose={() => setShowSubtitlesModal(false)}
      title="Subtitles"
      size="md"
    >
      <div className="space-y-6">
        {/* Track Selection Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-white flex items-center gap-2">
              <Subtitles className="w-4 h-4 text-primary-500" />
              Subtitle Tracks
            </span>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-500 hover:bg-primary-600 rounded-lg text-white text-xs font-medium transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Load Subtitle File
            </button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {/* Disable / Off Option */}
            <motion.button
              onClick={() => handleTrackSelect('none')}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className={cn(
                'w-full flex items-center justify-between p-3.5 rounded-xl transition-all border-2 text-left',
                selectedSubtitleTrack === 'none'
                  ? 'border-primary-500 bg-primary-500/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold',
                    selectedSubtitleTrack === 'none' ? 'bg-primary-500 text-white' : 'bg-white/10 text-white/60'
                  )}
                >
                  OFF
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Disable Subtitles</p>
                  <p className="text-xs text-white/50">Turn off all subtitle overlays</p>
                </div>
              </div>
              {selectedSubtitleTrack === 'none' && <Check className="w-5 h-5 text-primary-500" />}
            </motion.button>

            {/* External Subtitles Option */}
            {subtitles.length > 0 && (
              <motion.button
                onClick={() => handleTrackSelect('external')}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={cn(
                  'w-full flex items-center justify-between p-3.5 rounded-xl transition-all border-2 text-left',
                  selectedSubtitleTrack === 'external'
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center',
                      selectedSubtitleTrack === 'external' ? 'bg-primary-500 text-white' : 'bg-white/10 text-white/60'
                    )}
                  >
                    <Subtitles className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">External Subtitle File</p>
                    <p className="text-xs text-white/50">{subtitles.length} cues loaded</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      clearSubtitles();
                    }}
                    className="p-1.5 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                    title="Remove external subtitle"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {selectedSubtitleTrack === 'external' && <Check className="w-5 h-5 text-primary-500" />}
                </div>
              </motion.button>
            )}

            {/* Embedded Text Tracks */}
            {availableSubtitleTracks.map((track) => (
              <motion.button
                key={track.id}
                onClick={() => handleTrackSelect(String(track.id))}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={cn(
                  'w-full flex items-center justify-between p-3.5 rounded-xl transition-all border-2 text-left',
                  selectedSubtitleTrack === String(track.id)
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold',
                      selectedSubtitleTrack === String(track.id) ? 'bg-primary-500 text-white' : 'bg-white/10 text-white/60'
                    )}
                  >
                    {track.language ? track.language.toUpperCase().slice(0, 3) : 'SUB'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{track.label}</p>
                    {track.language && <p className="text-xs text-white/50">Language: {track.language}</p>}
                  </div>
                </div>
                {selectedSubtitleTrack === String(track.id) && <Check className="w-5 h-5 text-primary-500" />}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Subtitle Delay Sync Offset */}
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white">Subtitle Sync Delay</p>
              <p className="text-xs text-white/50">Adjust timing (+ forward / - backward)</p>
            </div>
            <span className="text-sm font-mono text-primary-500 font-semibold">{subtitleDelay} ms</span>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => setSubtitleDelay(subtitleDelay - 100)}
              className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-xs font-medium transition-colors"
            >
              -100ms
            </button>
            <button
              onClick={() => setSubtitleDelay(subtitleDelay - 50)}
              className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-xs font-medium transition-colors"
            >
              -50ms
            </button>
            <button
              onClick={() => setSubtitleDelay(0)}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-xs font-mono font-medium transition-colors"
            >
              Reset
            </button>
            <button
              onClick={() => setSubtitleDelay(subtitleDelay + 50)}
              className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-xs font-medium transition-colors"
            >
              +50ms
            </button>
            <button
              onClick={() => setSubtitleDelay(subtitleDelay + 100)}
              className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-xs font-medium transition-colors"
            >
              +100ms
            </button>
          </div>
        </div>

        {/* Styling Options */}
        <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-primary-500" />
            <p className="text-sm font-medium text-white">Subtitle Styling</p>
          </div>

          {/* Size */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/60">Font Size</span>
            <div className="flex gap-1.5">
              {(['small', 'medium', 'large'] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => updateSettings({ subtitleSize: size })}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors',
                    settings.subtitleSize === size
                      ? 'bg-primary-500 text-white'
                      : 'bg-white/10 text-white/60 hover:bg-white/20'
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/60">Text Color</span>
            <div className="flex gap-2">
              {['#ffffff', '#ffff00', '#00ff00', '#00ffff', '#ff00ff'].map((color) => (
                <button
                  key={color}
                  onClick={() => updateSettings({ subtitleColor: color })}
                  className={cn(
                    'w-6 h-6 rounded-md border transition-all',
                    settings.subtitleColor === color ? 'border-primary-500 scale-110' : 'border-transparent hover:scale-105'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Background */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/60">Dark Background Box</span>
            <button
              onClick={() => updateSettings({ subtitleBackground: !settings.subtitleBackground })}
              className={cn(
                'w-10 h-5 rounded-full transition-colors relative',
                settings.subtitleBackground ? 'bg-primary-500' : 'bg-white/20'
              )}
            >
              <motion.div
                animate={{ x: settings.subtitleBackground ? 20 : 2 }}
                className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow"
              />
            </button>
          </div>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".srt,.vtt,.ass,.ssa,.sub"
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>
    </Modal>
  );
}
