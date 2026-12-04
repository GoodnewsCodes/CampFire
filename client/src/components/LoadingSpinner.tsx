import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { GameBackgroundParticles } from './GameIllustrations';

interface LoadingSpinnerProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  label = 'Loading...',
  sublabel,
  fullScreen = false,
}) => {
  const spinner = (
    <div className="relative z-10 flex flex-col items-center justify-center gap-5 text-center px-6">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Ambient glow */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-orange-500/30 via-amber-400/20 to-purple-500/30 blur-xl animate-pulse" />

        {/* Outer rotating ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-4 border-transparent border-t-orange-400 border-r-amber-300 shadow-[0_0_20px_rgba(251,146,60,0.35)]"
        />

        {/* Inner counter-rotating ring */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-2.5 rounded-full border-4 border-transparent border-b-purple-400 border-l-fuchsia-400/80"
        />

        {/* Center clay badge */}
        <motion.div
          animate={{ scale: [0.95, 1.06, 0.95] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 border-2 border-orange-200/80 border-b-4 border-b-orange-700 flex items-center justify-center shadow-lg"
        >
          <Sparkles className="w-6 h-6 text-zinc-950" />
        </motion.div>
      </div>

      <div className="space-y-1">
        <p className="font-display text-xl sm:text-2xl font-bold text-orange-300 tracking-wide">
          {label}
        </p>
        {sublabel && <p className="text-xs sm:text-sm text-zinc-400 font-medium">{sublabel}</p>}
      </div>
    </div>
  );

  if (!fullScreen) return spinner;

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-zinc-950 text-white select-none overflow-hidden">
      <GameBackgroundParticles />
      {spinner}
    </div>
  );
};
