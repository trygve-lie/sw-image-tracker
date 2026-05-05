import { serveStatic } from '@hono/node-server/serve-static';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';

import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { resolve } from 'node:path';

const app = new Hono();

app.get('/images/alpaca.webp', (c) => {
    const stream = createReadStream(resolve('./images/alpaca.webp'));
    return new Response(Readable.toWeb(stream), {
        headers: { 'Content-Type': 'image/webp' },
    });
});

app.get('/images/missing.webp', (c) => {
    return c.text('Not found', 404);
});

app.get('/images/error.webp', (c) => {
    return c.text('Internal server error', 500);
});

app.post('/api/image-failures', async (c) => {
    const failures = await c.req.json();
    console.log(`Received batch of image failure(s) - These ${failures.length} image(s) failed to load:`);
    for (const { pathname, status, timestamp } of failures) {
        console.log(`  ${new Date(timestamp).toISOString()}  HTTP ${status}  ${pathname}`);
    }
    return c.json({ received: failures.length });
});

app.use('/*', serveStatic({ root: './public' }));

serve({ fetch: app.fetch, port: 5000 }, () => {
    console.info('Server running at http://localhost:5000');
});
