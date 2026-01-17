/**
 * Offline detection hook.
 * 
 * Monitors network connectivity and provides offline status.
 */

import { useState, useEffect, useCallback } from 'react';
import { useSyncStore } from '../../stores/sync';

interface UseOfflineReturn {
  isOnline: boolean;
  isOffline: boolean;
  wasOffline: boolean;
  checkConnection: () => Promise<boolean>;
}

export function useOffline(): UseOfflineReturn {
  const { setOnline, isOnline: storeIsOnline } = useSyncStore();
  const [wasOffline, setWasOffline] = useState(false);

  /**
   * Check actual connectivity by pinging the server.
   */
  const checkConnection = useCallback(async (): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch('/api/health', {
        method: 'HEAD',
        signal: controller.signal,
        cache: 'no-store',
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch {
      return false;
    }
  }, []);

  // Handle online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      // Check if we were offline before
      if (!storeIsOnline) {
        setWasOffline(true);
        // Clear the "was offline" flag after a delay
        setTimeout(() => setWasOffline(false), 5000);
      }
    };

    const handleOffline = () => {
      setOnline(false);
    };

    // Set initial state
    setOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline, storeIsOnline]);

  // Periodic connectivity check
  useEffect(() => {
    const checkInterval = setInterval(async () => {
      if (navigator.onLine) {
        const isReachable = await checkConnection();
        setOnline(isReachable);
      }
    }, 30000); // Check every 30 seconds

    return () => clearInterval(checkInterval);
  }, [checkConnection, setOnline]);

  return {
    isOnline: storeIsOnline,
    isOffline: !storeIsOnline,
    wasOffline,
    checkConnection,
  };
}
