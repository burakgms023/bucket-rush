import { defineConfig } from 'vite';
// base './' so the same build runs inside Capacitor (file/capacitor scheme) and on any static host
export default defineConfig({ base: './', build: { target: 'es2020', assetsInlineLimit: 0 } });
