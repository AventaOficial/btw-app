import { preview } from 'vite';
const server = await preview({ preview: { port: 4173, strictPort: true } });
try { await import('./overflow.mjs'); } finally { server.httpServer.close(); }
