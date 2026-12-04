import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, MoreVertical, PlusSquare, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INSTALLED_STORAGE_KEY = 'campfire_pwa_installed';
const DISMISSED_SESSION_KEY = 'campfire_install_prompt_dismissed';

function isAppInstalled(): boolean {
  if (typeof window === 'undefined') return true;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true ||
    document.referrer.includes('android-app://') ||
    localStorage.getItem(INSTALLED_STORAGE_KEY) === 'true'
  );
}

function isMobileOrPhone(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  const isPhoneViewport = window.matchMedia('(max-width: 768px)').matches;
  return isMobileUA || isIPadOS || isPhoneViewport;
}

function isIOSDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return (
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  );
}

/**
 * Prompts mobile/phone users on startup to add the web app to their home screen
 * if it is not already running as an installed PWA.
 */
export const InstallPromptModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isAppInstalled()) return;

    const alreadyDismissed = sessionStorage.getItem(DISMISSED_SESSION_KEY) === 'true';
    if (!alreadyDismissed && isMobileOrPhone()) {
      setIsOpen(true);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      if (sessionStorage.getItem(DISMISSED_SESSION_KEY) !== 'true' && isMobileOrPhone()) {
        setIsOpen(true);
      }
    };

    const handleAppInstalled = () => {
      localStorage.setItem(INSTALLED_STORAGE_KEY, 'true');
      setDeferredPrompt(null);
      setIsOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem(DISMISSED_SESSION_KEY, 'true');
    setIsOpen(false);
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        localStorage.setItem(INSTALLED_STORAGE_KEY, 'true');
        setIsOpen(false);
      }
    } finally {
      setDeferredPrompt(null);
      setInstalling(false);
    }
  };

  const ios = isIOSDevice();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
          onClick={handleDismiss}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-modal-title"
            className="relative w-full max-w-sm rounded-3xl bg-zinc-900 border-2 border-white/15 border-b-[6px] border-b-zinc-950 p-6 text-center space-y-4 shadow-2xl text-white"
          >
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close install prompt"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-800/90 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-16 h-16 rounded-2xl overflow-hidden mx-auto border-2 border-orange-400/50 shadow-lg shadow-orange-500/20 bg-zinc-950">
              <img
                src={`${import.meta.env.BASE_URL}apple-icon-180x180.png`}
                alt="CampFire app icon"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <h3 id="install-modal-title" className="font-display text-xl font-bold text-white">
                Add CampFire to Home Screen
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Install this web app on your phone for instant one-tap launch and a full-screen game experience.
              </p>
            </div>

            {deferredPrompt ? (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="py-3 px-4 rounded-2xl bg-zinc-800 border-2 border-white/10 border-b-4 border-b-zinc-950 text-zinc-200 font-display font-bold text-sm hover:bg-zinc-700 active:translate-y-0.5 transition cursor-pointer"
                >
                  Not Now
                </button>
                <button
                  type="button"
                  onClick={handleInstallClick}
                  disabled={installing}
                  className="py-3 px-4 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-600 border-b-4 border-orange-800 text-white font-display font-bold text-sm hover:brightness-110 active:translate-y-0.5 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  {installing ? 'Installing...' : 'Install App'}
                </button>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="rounded-2xl bg-zinc-800/80 border border-white/10 p-3.5 text-left space-y-2.5 text-xs text-zinc-200">
                  {ios ? (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-orange-500/20 text-orange-300 flex items-center justify-center shrink-0">
                          <Share className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          Tap the <strong className="text-white">Share</strong> button in your browser bar.
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-orange-500/20 text-orange-300 flex items-center justify-center shrink-0">
                          <PlusSquare className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-orange-500/20 text-orange-300 flex items-center justify-center shrink-0">
                          <MoreVertical className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          Tap the browser <strong className="text-white">menu</strong> button.
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-orange-500/20 text-orange-300 flex items-center justify-center shrink-0">
                          <PlusSquare className="w-3.5 h-3.5" />
                        </span>
                        <span>
                          Select <strong className="text-white">Add to Home screen</strong> or <strong className="text-white">Install app</strong>.
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDismiss}
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-600 border-b-4 border-orange-800 text-white font-display font-bold text-sm hover:brightness-110 active:translate-y-0.5 transition cursor-pointer"
                >
                  Got It
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
