// Inside the iOS app (Capacitor) a few web assumptions stop holding: the page's own address
// (capacitor://localhost) means nothing to anyone else, and the home-screen tip makes no sense.
export const IN_APP = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

// Invites from the app point at the website, so a friend without the app can join from any browser.
export const WEB_HOME = 'https://goldenmaus.github.io/fort-flurry/';

// Typed chat is off in the App Store app, which neither sends it nor shows it: Apple asks apps where
// players type to each other for report and block tools, and the shouts cover what a match needs.
// The website keeps typed chat (SPEC 11.2).
export const TYPED_CHAT = !IN_APP;

// The help and privacy pages live on the website, and the app opens them there, in the browser.
// ?app tells the page it came from the app, so it points back to the app instead of the website game.
export const pageUrl = (file) => (IN_APP ? `${WEB_HOME}${file}?app` : file);

// Calls a native plugin through the bridge Capacitor injects into the page. Without a bundler the
// game can't import @capacitor/core, so there is no registerPlugin here, only nativePromise. A
// refusal is harmless: the game plays the same without the help.
function native(plugin, method, options) {
  try {
    window.Capacitor.nativePromise(plugin, method, options).catch(() => {});
  } catch { /* an older bridge without this plugin: nothing to do */ }
}

let played = '';

// awake: in a room, where the host's sleeping phone would end the game for everyone, so the screen
// stays on. match: a match is on screen, so the home indicator fades and edge swipes need a second
// try (ios/App/App/FortFlurryPlugin.swift and Capacitor's own SystemBars plugin).
export function setPlayState(awake, match) {
  const key = `${awake}/${match}`;
  if (!IN_APP || key === played) return;
  played = key;
  native('FortFlurry', 'setPlayState', { awake, match });
  native('SystemBars', match ? 'hide' : 'show', { bar: 'NavigationBar' });
}
