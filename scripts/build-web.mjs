// Copies the website (public/) into www/, which is what the iOS app bundles. The developer test
// pages in public/dev stay out of the app, just as they stay out of the website.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dev = `${root}public/dev`;
rmSync(`${root}www`, { recursive: true, force: true });
cpSync(`${root}public`, `${root}www`, {
  recursive: true,
  filter: (src) => src !== dev && !src.startsWith(`${dev}/`),
});
// The licenses of Capacitor and of the Apache Cordova bridge inside it travel with their binaries in
// the app. The website ships neither, so these stay out of public/.
cpSync(`${root}node_modules/@capacitor/ios/LICENSE`, `${root}www/vendor/capacitor.LICENSE`);
cpSync(`${root}ios/licenses/cordova.LICENSE`, `${root}www/vendor/cordova.LICENSE`);
console.log('www/ is ready for the app');
