import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { buildCourse } from './src/lib/parse.js';

// The whole course is parsed here, at build time, and handed to the app as
// ready-made data (`virtual:course`). The phone never parses Markdown or
// YAML, so the app opens fast however many lessons there are.
function coursePlugin() {
  const id = 'virtual:course';
  const resolved = '\0' + id;
  const root = path.resolve('content');
  return {
    name: 'course',
    resolveId: (source) => (source === id ? resolved : null),
    load(loadId) {
      if (loadId !== resolved) return null;
      const files = [];
      const read = (p) => {
        files.push(p);
        return fs.readFileSync(p, 'utf8');
      };
      const unitsDir = path.join(root, 'units');
      const course = buildCourse({
        course: read(path.join(root, 'course.yaml')),
        units: fs
          .readdirSync(unitsDir)
          .sort()
          .map((dir) => ({
            dir,
            unit: read(path.join(unitsDir, dir, 'unit.yaml')),
            bites: fs
              .readdirSync(path.join(unitsDir, dir, 'bites'))
              .filter((f) => f.endsWith('.md'))
              .map((f) => ({ path: f, src: read(path.join(unitsDir, dir, 'bites', f)) })),
          })),
      });
      for (const f of files) this.addWatchFile(f);
      // Sets don't survive JSON; send page word lists as arrays.
      // Only parts and exams are sent: units, lessons and terms all live inside
      // parts, and the app derives the flat lists from there (no duplicates).
      return 'export default ' + JSON.stringify({ parts: course.parts, exams: course.exams }, (k, v) => (DROP.has(k) ? undefined : v));
    },
  };
}

// Build-only fields the app doesn't need: raw Markdown, word sets (the app
// works them out from the HTML when it needs them) and file paths.
const DROP = new Set(['md', 'tokens', 'path']);

// base './' keeps every asset path relative, so the same build works on
// GitHub Pages (served from /software-end-to-end/) and locally.
export default defineConfig({
  base: './',
  plugins: [coursePlugin(), svelte()],
});
