/**
 * useServiceWorker hook - manages service worker lifecycle.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  registerServiceWorker,
  getServiceWorkerStatus,
  onStatusChange,
  skipWaiting,
  requestBackgroundSync,
  type ServiceWorkerStatus,
} from '../services/sw-registration';

interface UseServiceWorkerReturn extends ServiceWorkerStatus {
  register: () => Promise<void>;
  update: () => void;
  requestSync: () => Promise<void>;
  updateAvailable: boolean;
}

export function useServiceWorker(): UseServiceWorkerReturn {
  const [status, setStatus] = useState<ServiceWorkerStatus>(getServiceWorkerStatus);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  // Register on mount
  useEffect(() => {
    registerServiceWorker();

    // Subscribe to status changes
    const unsubscribe = onStatusChange(setStatus);

    // Listen for update events
    const handleUpdate = () => setUpdateAvailable(true);
    window.addEventListener('sw-update-available', handleUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('sw-update-available', handleUpdate);
    };
  }, []);

  const register = useCallback(async () => {
    await registerServiceWorker();
  }, []);

  const update = useCallback(() => {
    skipWaiting();
    setUpdateAvailable(false);
    window.location.reload();
  }, []);

  const requestSync = useCallback(async () => {
    await requestBackgroundSync();
  }, []);

  return {
    ...status,
    register,
    update,
    requestSync,
    updateAvailable,
  };
}
