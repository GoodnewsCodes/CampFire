import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { toggleSoundMuted, useSoundMuted } from '../sound';

interface SoundToggleButtonProps {
  className?: string;
}

export const SoundToggleButton: React.FC<SoundToggleButtonProps> = ({ className = '' }) => {
  const muted = useSoundMuted();

  return (
    <button
      type="button"
      onClick={() => toggleSoundMuted()}
      title={muted ? 'Unmute Sound' : 'Mute Sound'}
      aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
      data-no-click-sound="true"
      className={`p-2 rounded-xl bg-zinc-800/90 border border-white/10 text-zinc-200 hover:text-white active:scale-95 transition cursor-pointer shrink-0 ${className}`}
    >
      {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-orange-300" />}
    </button>
  );
};
