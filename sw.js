self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Δεν κρατάει cache, ώστε το live ραδιόφωνο και οι αλλαγές στο GitHub να περνούν πάντα άμεσα.
});
