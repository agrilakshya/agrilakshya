import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center gap-2 font-semibold transition-colors whitespace-nowrap shrink-0 rounded-lg border ${
          compact
            ? 'px-3 py-2 text-xs text-[#2E7D20] bg-[#EEF7EC] border-[#2E7D20]/30 hover:bg-[#2E7D20] hover:text-white'
            : 'px-5 py-3 text-sm text-[#1A2327] bg-white border-slate-300 hover:bg-slate-50'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center gap-2 font-semibold transition-colors whitespace-nowrap shrink-0 rounded-lg border ${
            compact
              ? 'px-3 py-2 text-xs text-[#2E7D20] bg-[#EEF7EC] border-[#2E7D20]/30'
              : 'px-5 py-3 text-sm text-[#1A2327] bg-white border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Install on iPhone</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-6 shadow-xl relative">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold text-[#1A2327]">
                Install Agri Lakshya App (iOS)
              </h3>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                1. Safari के नीचे <strong>Share</strong> बटन पर टैप करें।
                <br />
                2. नीचे स्क्रॉल करके <strong>Add to Home Screen</strong> चुनें।
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#1A2327] py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#1A2327] px-3.5 py-2 text-xs font-medium text-white shadow-lg border border-slate-700">
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Offline Mode — Free starter tests &amp; saved scores remain available</span>
    </div>
  );
}
