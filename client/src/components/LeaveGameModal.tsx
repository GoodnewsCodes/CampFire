import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  isEndless?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LeaveGameModal: React.FC<Props> = ({
  isOpen,
  isEndless = false,
  onCancel,
  onConfirm,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-zinc-900 border-2 border-white/15 border-b-[6px] border-b-zinc-950 p-6 text-center space-y-4 shadow-2xl text-white"
          >
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-400/40 text-orange-300 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-white">
                {isEndless ? 'Save & Leave Game?' : 'Leave Active Game?'}
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {isEndless
                  ? 'Your current points and streak will be saved to your profile.'
                  : 'Are you sure you want to leave? You will exit the current match.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="py-3 px-4 rounded-2xl bg-zinc-800 border-2 border-white/10 border-b-4 border-b-zinc-950 text-zinc-200 font-display font-bold text-sm hover:bg-zinc-700 active:translate-y-0.5 transition cursor-pointer"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="py-3 px-4 rounded-2xl bg-gradient-to-b from-rose-500 to-rose-600 border-b-4 border-rose-800 text-white font-display font-bold text-sm hover:brightness-110 active:translate-y-0.5 transition cursor-pointer"
              >
                {isEndless ? 'Save & Leave' : 'Leave Game'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
