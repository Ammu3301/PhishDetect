import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#F59E0B]/55 bg-[#1B1406]/95 px-3.5 py-2 text-xs font-semibold text-[#FDE68A] shadow-[0_12px_28px_rgba(0,0,0,0.85)] backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
      <span>Offline Mode — On-device Random Forest scanner active</span>
    </div>
  );
}
