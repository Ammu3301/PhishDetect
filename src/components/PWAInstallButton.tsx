import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="btn-black-shadow inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#60A5FA]/55 bg-[#172542] px-3 py-2 text-xs font-semibold text-[#E2E8F0] whitespace-nowrap hover:bg-[#2563EB] hover:text-white sm:px-3.5 sm:py-2.5"
      >
        <Download className="h-3.5 w-3.5 text-[#60A5FA]" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="btn-black-shadow inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#60A5FA]/45 bg-[#172542] px-3 py-2 text-xs font-semibold text-[#E2E8F0] whitespace-nowrap hover:bg-[#2563EB] hover:text-white sm:px-3.5 sm:py-2.5"
        >
          <Share className="h-3.5 w-3.5 text-[#60A5FA]" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install PhishDetect on iOS"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="glass-panel w-full max-w-sm rounded-2xl border border-[#3B82F6]/35 p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-[Outfit] text-lg font-bold text-white">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="text-[#94A3B8] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>3. Tap <strong>Add</strong> to launch PhishDetect offline like an app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-black-shadow mt-5 w-full rounded-lg border border-[#60A5FA]/55 bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6]"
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
