import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { validateProjects } from './scripts/projects.ts';

// Miniflare must not fetch external request metadata during development or preview.
process.env.CLOUDFLARE_CF_FETCH_ENABLED = 'false';
validateProjects();
const host = { host: '0.0.0.0', allowedHosts: ['.e2b.app'] };

export default defineConfig({
  plugins: [react(), cloudflare({ remoteBindings: false, inspectorPort: false, persistState: false })],
  server: { ...host, port: 5173 },
  preview: { ...host, port: 4173 },
  build: { sourcemap: false },
});
