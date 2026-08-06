'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Check } from 'lucide-react';
import { usePlayerStore } from '@/stores/playerStore';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/utils/helpers';

export function AudioTracksModal() {
  const {
    showAudioTracks,
    setShowAudioTracks,
    audioTracks,
    selectedAudioTrack,
    setSelectedAudioTrack,
    showOSD,
  } = usePlayerStore();

  const handleTrackSelect = (trackId: number) => {
    setSelectedAudioTrack(trackId);
    if (trackId === -1) {
      showOSD('Audio: Disabled');
    } else {
      const track = audioTracks.find((t) => t.id === trackId);
      showOSD(`Audio: ${track?.label || `Track ${trackId + 1}`}`);
    }
  };

  // If no audio tracks detected yet, generate default Track 1 for normal audio playback
  const displayTracks = audioTracks.length > 0
    ? audioTracks
    : [{ id: 0, label: 'Track 1 (Default Audio)', language: 'Stereo' }];

  return (
    <Modal
      isOpen={showAudioTracks}
      onClose={() => setShowAudioTracks(false)}
      title="Audio Tracks"
      size="sm"
    >
      <div className="space-y-3">
        {/* Disable Audio / Off Option */}
        <motion.button
          onClick={() => handleTrackSelect(-1)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={cn(
            'w-full flex items-center justify-between p-4 rounded-xl transition-all border-2 text-left',
            selectedAudioTrack === -1
              ? 'border-primary-500 bg-primary-500/10'
              : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center',
                selectedAudioTrack === -1 ? 'bg-primary-500 text-white' : 'bg-white/10 text-white/60'
              )}
            >
              <VolumeX className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-white">Disable Audio Track</p>
              <p className="text-xs text-white/50">Mute / turn off audio stream</p>
            </div>
          </div>
          {selectedAudioTrack === -1 && <Check className="w-5 h-5 text-primary-500" />}
        </motion.button>

        {/* Audio Track List */}
        {displayTracks.map((track) => (
          <motion.button
            key={track.id}
            onClick={() => handleTrackSelect(track.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
              'w-full flex items-center justify-between p-4 rounded-xl transition-all border-2 text-left',
              selectedAudioTrack === track.id
                ? 'border-primary-500 bg-primary-500/10'
                : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
            )}
          >
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  selectedAudioTrack === track.id ? 'bg-primary-500 text-white' : 'bg-white/10 text-white/60'
                )}
              >
                {selectedAudioTrack === track.id ? (
                  <Check className="w-5 h-5 text-white" />
                ) : (
                  <Volume2 className="w-5 h-5 text-white/60" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-white">{track.label}</p>
                {track.language && <p className="text-xs text-white/50">{track.language}</p>}
              </div>
            </div>
          </motion.button>
        ))}

        <div className="pt-3 border-t border-white/10">
          <p className="text-xs text-white/40 text-center">
            {audioTracks.length > 1
              ? `${audioTracks.length} audio tracks detected in video stream`
              : 'Multi-audio track switching supported for MKV and MP4 files'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
