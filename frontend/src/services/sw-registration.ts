/**
 * Service Worker registration and management.
 */

export interface ServiceWorkerStatus {
  isSupported: boolean;
  isRegistered: boolean;
  isActive: boolean;
  isWaiting: boolean;
  registration: ServiceWorkerRegistration | null;
}

let registration: ServiceWorkerRegistration | null = null;
let statusChangeCallbacks: Set<(status: ServiceWorkerStatus) => void> = new Set();

/**
 * Check if service workers are supported.
 */
export function isServiceWorkerSupported(): boolean {
  return 'serviceWorker' in navigator;
}

/**
 * Register the service worker.
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) {
    console.warn('[SW] Service workers not supported');
    return null;
  }

  try {
    registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });

    console.log('[SW] Registered:', registration.scope);

    // Handle updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration?.installing;
      
      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          notifyStatusChange();
          
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version available
            console.log('[SW] New version available');
            dispatchUpdateEvent();
          }
        });
      }
    });

    // Check for updates periodically
    setInterval(() => {
      registration?.update();
    }, 60 * 60 * 1000); // Every hour

    notifyStatusChange();
    return registration;
  } catch (error) {
    console.error('[SW] Registration failed:', error);
    return null;
  }
}

/**
 * Unregister the service worker.
 */
export async function unregisterServiceWorker(): Promise<boolean> {
  if (!registration) {
    return false;
  }

  try {
    const result = await registration.unregister();
    registration = null;
    notifyStatusChange();
    return result;
  } catch (error) {
    console.error('[SW] Unregistration failed:', error);
    return false;
  }
}

/**
 * Get the current service worker status.
 */
export function getServiceWorkerStatus(): ServiceWorkerStatus {
  return {
    isSupported: isServiceWorkerSupported(),
    isRegistered: !!registration,
    isActive: !!registration?.active,
    isWaiting: !!registration?.waiting,
    registration,
  };
}

/**
 * Skip waiting and activate the new service worker.
 */
export function skipWaiting(): void {
  registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}

/**
 * Send a message to the service worker.
 */
export function sendMessage(message: any): void {
  navigator.serviceWorker.controller?.postMessage(message);
}

/**
 * Cache a document for offline access.
 */
export function cacheDocument(id: string, content: any): void {
  sendMessage({
    type: 'CACHE_DOCUMENT',
    data: { id, content },
  });
}

/**
 * Request background sync.
 */
export async function requestBackgroundSync(tag = 'sync-documents'): Promise<void> {
  if (!registration) return;

  try {
    await registration.sync.register(tag);
    console.log('[SW] Background sync registered:', tag);
  } catch (error) {
    console.warn('[SW] Background sync not supported:', error);
  }
}

/**
 * Subscribe to service worker status changes.
 */
export function onStatusChange(callback: (status: ServiceWorkerStatus) => void): () => void {
  statusChangeCallbacks.add(callback);
  return () => statusChangeCallbacks.delete(callback);
}

/**
 * Notify all status change callbacks.
 */
function notifyStatusChange(): void {
  const status = getServiceWorkerStatus();
  statusChangeCallbacks.forEach((callback) => callback(status));
}

/**
 * Dispatch update available event.
 */
function dispatchUpdateEvent(): void {
  window.dispatchEvent(new CustomEvent('sw-update-available', {
    detail: { registration },
  }));
}

/**
 * Listen for messages from the service worker.
 */
export function onMessage(callback: (event: MessageEvent) => void): () => void {
  navigator.serviceWorker.addEventListener('message', callback);
  return () => navigator.serviceWorker.removeEventListener('message', callback);
}

/**
 * Get the cache size.
 */
export async function getCacheSize(): Promise<number> {
  return new Promise((resolve) => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'CACHE_SIZE') {
        navigator.serviceWorker.removeEventListener('message', handleMessage);
        resolve(event.data.size);
      }
    };

    navigator.serviceWorker.addEventListener('message', handleMessage);
    sendMessage({ type: 'GET_CACHE_SIZE' });

    // Timeout after 5 seconds
    setTimeout(() => {
      navigator.serviceWorker.removeEventListener('message', handleMessage);
      resolve(0);
    }, 5000);
  });
}

/**
 * Clear all service worker caches.
 */
export async function clearAllCaches(): Promise<void> {
  const cacheNames = await caches.keys();
  
  await Promise.all(
    cacheNames
      .filter((name) => name.startsWith('tacwrite-'))
      .map((name) => caches.delete(name))
  );
}
