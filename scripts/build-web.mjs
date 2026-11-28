// Copies the website (public/) into www/, which is what the iOS app bundles. The developer test
// pages in public/dev stay out of the app, just as they stay out of the website.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
rmSync(`${root}www`, { recursive: true, force: true });
cpSync(`${root}public`, `${root}www`, {
  recursive: true,
  filter: (src) => !src.startsWith(`${root}public/dev`),
});
console.log('www/ is ready for the app');
