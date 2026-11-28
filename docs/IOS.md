# Fort Flurry for iPhone and iPad

The app wraps the same game as the website in a native iOS shell, using [Capacitor](https://capacitorjs.com). `npm run build:app` copies `public/` into `www/` (leaving out the developer test pages), and that copy ships inside the app. Solo play works offline. Online play uses the same PeerJS broker and relay as the website, so app players and website players can play together.

| Who | Step |
|---|---|
| You | 1. Install Xcode |
| Claude | 2. Run it in the Simulator and fix anything iOS needs |
| You + Claude | 3. Run it on your own iPhone, free |
| You + Claude | 4. Get it ready for the App Store |
| You | 5. Publish |

## 1. Install Xcode

1. Install **Xcode** from the Mac App Store. It is free, but a large download.
2. Open it once, accept the license, and let it install its components. When it offers platforms, include **iOS** so you get the iPhone Simulator.
3. Point the command-line tools at it. This asks for your Mac password:

```bash
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
```

## 2. Run it in the Simulator

```bash
npm install
```

```bash
npm run ios
```

That copies the game into the app and opens the project in Xcode. Pick an iPhone simulator at the top and press Run (⌘R).

## 3. Run it on your own iPhone

No paid account is needed for your own phone.

1. Xcode › Settings › Accounts: add your Apple ID.
2. On the iPhone: Settings › Privacy & Security › **Developer Mode** on, then restart it.
3. Plug the iPhone in and choose it at the top of Xcode.
4. In the App target's **Signing & Capabilities**, set **Team** to your Personal Team, then Run.

With a free account the app keeps working for 7 days; run it from Xcode again to renew.

## 4. Get it ready for the App Store

- **App icon** (1024 × 1024) and **launch screen**, made from the game's own art.
- **Privacy policy page**: Apple requires one for every app. It can live on the website.
- **Chat**: Apple requires report and block tools in apps where players can message each other. The simpler choice is turning off typed chat in the app and keeping the shouts.
- **Age rating**: answer Apple's questionnaire; snowball fights count as mild cartoon violence.
- **Screenshots** from the Simulator, plus a description and keywords.
- **Name**: check that "Fort Flurry" is free when you create the app in App Store Connect.

## 5. Publish

1. Join the **Apple Developer Program** ($99 a year) at developer.apple.com/programs.
2. In **App Store Connect**, create the app with the bundle ID `com.goldenmaus.fortflurry` (set in `capacitor.config.json`).
3. In Xcode, set **Team** to your paid team, then Product › **Archive**, and Distribute App › **App Store Connect**.
4. Invite friends through **TestFlight** to try it before release.
5. Submit for review.

## Updating the app

1. Change the game, then copy it into the app:

```bash
npm run ios:sync
```

2. Raise the version and build numbers in Xcode, archive, and upload again.

App players only get new versions through the App Store, while the website updates at once. Online games need both sides on the same `PROTOCOL_VERSION`, so change it only when a release really needs it, and ship the app update at the same time.
