import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import seoSnapshot from './seo-snapshot.js';

export default defineConfig({
  plugins: [react(), seoSnapshot()],
  base: '/precos-de-terras/',
});
