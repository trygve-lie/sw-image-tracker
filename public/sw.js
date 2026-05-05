const FLUSH_INTERVAL_MS = 15_000;
const BATCH_SIZE = 5;

const failureQueue = [];

function flush() {
    if (!failureQueue.length) return;
    const batch = failureQueue.splice(0);
    fetch('/api/image-failures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-sw-internal': '1' },
        body: JSON.stringify(batch),
    }).catch((err) => {
        console.error('[SW] Failed to report batch:', err);
    });
}

function enqueue(pathname, status) {
    failureQueue.push({ pathname, status, timestamp: Date.now() });
    if (failureQueue.length >= BATCH_SIZE) flush();
}

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    setInterval(flush, FLUSH_INTERVAL_MS);
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    if (!url.pathname.startsWith('/images/')) return;

    // Prevent re-intercepting our own internal fetches.
    if (event.request.headers.get('x-sw-internal')) return;

    event.respondWith(
        fetch(event.request.url, { headers: { 'x-sw-internal': '1' } })
            .then((response) => {
                if (!response.ok) enqueue(url.pathname, response.status);
                return response;
            })
    );
});
