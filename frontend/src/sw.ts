/// <reference lib="webworker" />
import { clientsClaim } from "workbox-core";
import { ExpirationPlugin } from "workbox-expiration";
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst } from "workbox-strategies";

declare let self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// SPA navigation fallback when offline
registerRoute(
  new NavigationRoute(createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//, /^\/uploads\//],
  })
);

// Cache verified PAU/ICAR crop & disease API responses
registerRoute(
  ({ url }) => url.pathname.startsWith("/api/diseases") || url.pathname.startsWith("/api/crops"),
  new NetworkFirst({
    cacheName: "krishimitra-knowledge-cache",
    networkTimeoutSeconds: 4,
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 60 * 60 * 24 * 14,
      }),
    ],
  })
);

// Cache local ONNX model & WASM runtime assets aggressively
registerRoute(
  ({ url }) => url.pathname.startsWith("/models/") || url.pathname.startsWith("/ort/"),
  new CacheFirst({
    cacheName: "krishimitra-ml-assets",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  })
);
