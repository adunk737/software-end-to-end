import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base './' keeps every asset path relative, so the same build works on
// GitHub Pages (served from /software-end-to-end/) and locally.
export default defineConfig({
  base: './',
  plugins: [svelte()],
});
