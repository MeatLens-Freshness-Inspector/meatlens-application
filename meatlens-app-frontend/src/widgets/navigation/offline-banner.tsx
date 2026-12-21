import React, { useState, useEffect } from "react";
import { WifiOff } from "lucide-react";

export type OfflineBannerProps = {
  initialIsOnline?: boolean;
};

export function OfflineBanner({ initialIsOnline }: OfflineBannerProps = {}) {
  const [isOnline, setIsOnline] = useState(initialIsOnline ?? navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 border-b border-warning/30 bg-warning px-4 py-1.5 text-xs font-medium text-warning-foreground">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>You're offline — showing cached data. New inspections won't be available.</span>
    </div>
  );
}
