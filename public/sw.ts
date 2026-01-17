/// <reference lib="webworker" />

/**
 * TacWrite Service Worker - enables offline functionality.
 * 
 * Handles:
 * - Caching of app shell and static assets
 * - Offline document access
 * - Background sync for pending operations
 * - Push notifications for sync status
 */

declare const self: ServiceWorkerGlobalScope;

const CACHE_NAME = 'tacwrite-v1';
const STATIC_CACHE_NAME = 'tacwrite-static-v1';
const DOCUMENT_CACHE_NAME = 'tacwrite-documents-v1';

// Assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/offline.html',
];

// API routes that should use network-first strategy
const API_ROUTES = [
  '/api/',
  '/graphql',
];

// Assets that can be cached with cache-first strategy
const CACHEABLE_EXTENSIONS = [
  '.js',
  '.css',
  '.woff',
  '.woff2',
  '.png',
  '.jpg',
  '.svg',
  '.ico',
];

/**
 * Install event - cache static assets.
 */
self.addEventListener('install', (event: ExtendableEvent) => {
  console.log('[ServiceWorker] Installing...');
  
  event.waitUntil(
    Promise.all([
      // Cache static assets
      caches.open(STATIC_CACHE_NAME).then((cache) => {
        console.log('[ServiceWorker] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      }),
    ]).then(() => {
      // Skip waiting to activate immediately
      return self.skipWaiting();
    })
  );
});

/**
 * Activate event - clean up old caches.
 */
self.addEventListener('activate', (event: ExtendableEvent) => {
  console.log('[ServiceWorker] Activating...');
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => {
              return name.startsWith('tacwrite-') && 
                     name !== CACHE_NAME &&
                     name !== STATIC_CACHE_NAME &&
                     name !== DOCUMENT_CACHE_NAME;
            })
            .map((name) => {
              console.log('[ServiceWorker] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      }),
      // Claim all clients
      self.clients.claim(),
    ])
  );
});

/**
 * Fetch event - handle requests with appropriate caching strategies.
 */
self.addEventListener('fetch', (event: FetchEvent) => {
  const url = new URL(event.request.url);
  
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other non-http requests
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  // Handle API requests with network-first strategy
  if (isApiRequest(url.pathname)) {
    event.respondWith(networkFirst(event.request));
    return;
  }
  
  // Handle static assets with cache-first strategy
  if (isCacheableAsset(url.pathname)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }
  
  // Handle navigation requests (SPA)
  if (event.request.mode === 'navigate') {
    event.respondWith(navigationHandler(event.request));
    return;
  }
  
  // Default: network-first
  event.respondWith(networkFirst(event.request));
});

/**
 * Check if request is an API request.
 */
function isApiRequest(pathname: string): boolean {
  return API_ROUTES.some((route) => pathname.startsWith(route));
}

/**
 * Check if request is for a cacheable static asset.
 */
function isCacheableAsset(pathname: string): boolean {
  return CACHEABLE_EXTENSIONS.some((ext) => pathname.endsWith(ext));
}

/**
 * Cache-first strategy - try cache, then network.
 */
async function cacheFirst(request: Request): Promise<Response> {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    // Refresh cache in background
    refreshCache(request);
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[ServiceWorker] Cache-first failed:', error);
    throw error;
  }
}

/**
 * Network-first strategy - try network, then cache.
 */
async function networkFirst(request: Request): Promise<Response> {
  try {
    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    // Try cache on network failure
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return offline response for API requests
    if (isApiRequest(new URL(request.url).pathname)) {
      return new Response(
        JSON.stringify({ 
          error: 'offline',
          message: 'You are offline. Changes will be synced when you reconnect.',
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
    
    throw error;
  }
}

/**
 * Handle navigation requests for SPA.
 */
async function navigationHandler(request: Request): Promise<Response> {
  try {
    // Try network first
    const networkResponse = await fetch(request);
    return networkResponse;
  } catch (error) {
    // Try to serve cached index.html
    const cachedResponse = await caches.match('/index.html');
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Serve offline page
    const offlineResponse = await caches.match('/offline.html');
    
    if (offlineResponse) {
      return offlineResponse;
    }
    
    // Last resort: return basic offline message
    return new Response(
      `<!DOCTYPE html>
      <html>
        <head>
          <title>TacWrite - Offline</title>
          <style>
            body { font-family: system-ui, sans-serif; text-align: center; padding: 2rem; }
            h1 { color: #333; }
            p { color: #666; }
          </style>
        </head>
        <body>
          <h1>You're Offline</h1>
          <p>TacWrite is offline. Your changes are saved locally and will sync when you reconnect.</p>
        </body>
      </html>`,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    );
  }
}

/**
 * Refresh cache in background.
 */
async function refreshCache(request: Request): Promise<void> {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE_NAME);
      await cache.put(request, networkResponse);
    }
  } catch (error) {
    // Ignore errors during background refresh
  }
}

/**
 * Background sync event - sync pending operations.
 */
self.addEventListener('sync', (event: SyncEvent) => {
  console.log('[ServiceWorker] Background sync:', event.tag);
  
  if (event.tag === 'sync-documents') {
    event.waitUntil(syncDocuments());
  }
});

/**
 * Sync pending document operations.
 */
async function syncDocuments(): Promise<void> {
  try {
    // Notify clients to process pending sync queue
    const clients = await self.clients.matchAll();
    
    for (const client of clients) {
      client.postMessage({
        type: 'SYNC_REQUESTED',
        timestamp: Date.now(),
      });
    }
  } catch (error) {
    console.error('[ServiceWorker] Sync failed:', error);
    throw error;
  }
}

/**
 * Message event - handle messages from main thread.
 */
self.addEventListener('message', (event: ExtendableMessageEvent) => {
  const { type, data } = event.data;
  
  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
      
    case 'CACHE_DOCUMENT':
      event.waitUntil(cacheDocument(data));
      break;
      
    case 'CLEAR_CACHE':
      event.waitUntil(clearCache(data.cacheName));
      break;
      
    case 'GET_CACHE_SIZE':
      event.waitUntil(
        getCacheSize().then((size) => {
          event.source?.postMessage({
            type: 'CACHE_SIZE',
            size,
          });
        })
      );
      break;
  }
});

/**
 * Cache a document for offline access.
 */
async function cacheDocument(data: { id: string; content: any }): Promise<void> {
  const cache = await caches.open(DOCUMENT_CACHE_NAME);
  const response = new Response(JSON.stringify(data.content), {
    headers: { 'Content-Type': 'application/json' },
  });
  await cache.put(`/documents/${data.id}`, response);
}

/**
 * Clear a specific cache.
 */
async function clearCache(cacheName: string): Promise<void> {
  await caches.delete(cacheName);
}

/**
 * Get total cache size.
 */
async function getCacheSize(): Promise<number> {
  const cacheNames = await caches.keys();
  let totalSize = 0;
  
  for (const cacheName of cacheNames) {
    if (cacheName.startsWith('tacwrite-')) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      
      for (const key of keys) {
        const response = await cache.match(key);
        if (response) {
          const blob = await response.blob();
          totalSize += blob.size;
        }
      }
    }
  }
  
  return totalSize;
}

/**
 * Push notification event.
 */
self.addEventListener('push', (event: PushEvent) => {
  const data = event.data?.json() ?? { title: 'TacWrite', body: 'You have updates' };
  
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'tacwrite-sync',
      renotify: false,
    })
  );
});

/**
 * Notification click event.
 */
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      // Focus existing window if available
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      
      // Open new window
      return self.clients.openWindow('/');
    })
  );
});

export {};
