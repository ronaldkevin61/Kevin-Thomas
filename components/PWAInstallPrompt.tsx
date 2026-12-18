import React, { useEffect, useState } from 'react';
import {
  Download,
  Smartphone,
  Monitor,
  Share,
  ExternalLink,
  CheckCircle2,
  X,
  WifiOff,
  Sparkles,
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isInIframe,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
      <WifiOff className="w-4 h-4 shrink-0 animate-pulse" />
      <span>Offline Mode — Changes will sync when reconnected.</span>
    </div>
  );
};

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'header' | 'card';
  onOpenFlutterExport?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onOpenFlutterExport,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled && variant !== 'card') {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      {variant === 'sidebar' && (
        <div className="mx-4 mb-3 p-3.5 rounded-2xl bg-gradient-to-br from-velaza-800 to-velaza-900 text-white shadow-md">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-velaza-200" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight">Install Separate App</p>
              <p className="text-[10px] text-velaza-200 truncate">
                Run standalone on Phone or PC
              </p>
            </div>
          </div>
          <button
            onClick={handleInstallClick}
            className="w-full py-2 px-3 rounded-xl bg-white text-velaza-900 hover:bg-velaza-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
        </div>
      )}

      {variant === 'header' && (
        <button
          onClick={handleInstallClick}
          className="flex items-center gap-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-700 dark:hover:bg-velaza-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all active:scale-95"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>
      )}

      {variant === 'card' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-velaza-800 text-white flex items-center justify-center shrink-0 shadow-md">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-velaza-900 dark:text-white">
                    Standalone App Installation
                  </h4>
                  {isInstalled && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Installed
                    </span>
                  )}
                </div>
                <p className="text-sm text-velaza-500 dark:text-slate-400 mt-1">
                  Install Church Fin Book as a separate native-style application on your Android
                  phone, iPhone, Windows PC, or Mac with offline caching and its own home-screen icon.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {!isInstalled && (
                <button
                  onClick={handleInstallClick}
                  className="px-5 py-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-sm font-bold flex items-center gap-2 shadow-md transition-transform active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Install Separate App</span>
                </button>
              )}
              {isInIframe && (
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 rounded-xl border border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-white text-sm font-semibold flex items-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Full Screen</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Guided Standalone Install Modal */}
      {showGuideModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/25 dark:bg-black/45 backdrop-blur-[2px] p-4 animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-velaza-800 text-white flex items-center justify-center shrink-0">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-velaza-900 dark:text-white">
                    Install Church Fin Book as a Separate App
                  </h3>
                  <p className="text-xs text-velaza-500 dark:text-slate-400">
                    Launch directly from your Home Screen or Desktop without a browser bar
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInIframe && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                    <p className="font-bold text-sm">Step 1: Open in a Standalone Browser Tab</p>
                    <p>
                      Because you are viewing this inside the preview workspace, click the button
                      below to open the app in its own tab—then click <strong>Install App</strong> or
                      the browser&apos;s address bar install icon.
                    </p>
                  </div>
                </div>
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Standalone App in New Tab</span>
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/70 border border-velaza-100 dark:border-neutral-800 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-velaza-900 dark:text-white">
                  <Smartphone className="w-4 h-4 text-velaza-700 dark:text-velaza-400" />
                  <span>Android &amp; iPhone</span>
                </div>
                {isIOS ? (
                  <p className="text-velaza-600 dark:text-slate-300 leading-relaxed">
                    1. Tap the <strong>Share</strong> <Share className="w-3 h-3 inline" /> button in
                    Safari.<br />
                    2. Tap <strong>Add to Home Screen</strong>.
                  </p>
                ) : (
                  <p className="text-velaza-600 dark:text-slate-300 leading-relaxed">
                    1. Open the standalone link in Chrome on Android.<br />
                    2. Tap the menu (⋮) and select <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong>.
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/70 border border-velaza-100 dark:border-neutral-800 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-velaza-900 dark:text-white">
                  <Monitor className="w-4 h-4 text-velaza-700 dark:text-velaza-400" />
                  <span>Windows, Mac &amp; Linux</span>
                </div>
                <p className="text-velaza-600 dark:text-slate-300 leading-relaxed">
                  1. Open the standalone link in Chrome or Edge.<br />
                  2. Click the <strong>Install Church Fin Book</strong> icon on the right side of the
                  address bar.
                </p>
              </div>
            </div>

            {onOpenFlutterExport && (
              <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                <span className="text-xs text-velaza-500 dark:text-slate-400">
                  Building a native Android APK with Flutter?
                </span>
                <button
                  onClick={() => {
                    setShowGuideModal(false);
                    onOpenFlutterExport();
                  }}
                  className="text-xs font-bold text-velaza-800 dark:text-velaza-300 underline hover:opacity-80"
                >
                  Open Flutter Export in Settings
                </button>
              </div>
            )}

            <button
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 text-xs font-bold hover:bg-velaza-200 dark:hover:bg-neutral-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
