// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Change this to your real domain before deploying (used for canonical URLs).
  site: 'https://jinnxanimations.com',
  build: {
    inlineStylesheets: 'auto',
  },
});
