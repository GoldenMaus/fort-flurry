// Inside the iOS app (Capacitor) a couple of web assumptions stop holding: the page's own address
// (capacitor://localhost) means nothing to anyone else, and the home-screen tip makes no sense.
export const IN_APP = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

// Invites from the app point at the website, so a friend without the app can join from any browser.
export const WEB_HOME = 'https://goldenmaus.github.io/fort-flurry/';
