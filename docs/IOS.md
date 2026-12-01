# Fort Flurry for iPhone and iPad

The app is the same game as the website, bundled into a native iOS shell with [Capacitor](https://capacitorjs.com). Solo play works offline, and online rooms mix app and website players. SPEC section 11.5 lists everything that differs in the app. In short:

- the app has no typed chat, only the six shouts, because of Apple's rules for player-to-player text;
- Settings links to the help and privacy pages;
- the app keeps the screen on in a room, and in a match it fades the home indicator, makes the top and bottom edge swipes take two tries, and turns an iPhone sideways, even with Portrait Orientation Lock on;
- the app needs iOS 18 or newer (iPhone XS and XR, and later). The website keeps working down to iOS 16.4.

| Where | What |
|---|---|
| `ios/App/App.xcodeproj` | The Xcode project. Open it with `npm run ios`. |
| `ios/App/App/` | Native code and settings: `GameViewController.swift`, `FortFlurryPlugin.swift`, `Info.plist`, `PrivacyInfo.xcprivacy`, the icon and the launch screen. |
| `ios/App/App/public/` | A copy of the game, made by `npm run ios:sync`. Git ignores it, like `www/`. |
| `capacitor.config.json` | App name, bundle ID `com.goldenmaus.fortflurry`, background color. |
| `scripts/build-web.mjs` | Copies `public/` into `www/`, leaving out `public/dev/`. |
| `scripts/make-app-icon.mjs` | Draws the app icon from code. |
| `public/js/native.js` | `IN_APP` and the app-only switches. |
| `public/privacy.html`, `public/support.html` | The privacy policy and help pages Apple asks for. They are part of the website. |
| `docs/APP_STORE.md` | Everything App Store Connect asks for, ready to paste. |

## Run it in the Simulator

The iOS commands need Node 22 or newer, because the Capacitor command-line tool does. The rest of the project runs on Node 20.

```bash
npm install
```

```bash
npm run ios
```

That copies the game into the app and opens Xcode. Pick an iPhone or iPad simulator at the top and press Run (⌘R). Run `npm run ios:sync` after every change to `public/`; the app only sees the copy.

## Run it on your own iPhone

No paid account is needed for your own phone.

1. Xcode › Settings › Accounts: add your Apple ID.
2. On the iPhone: Settings › Privacy & Security › **Developer Mode** on, then restart it.
3. Plug the iPhone in, unlock it, tap **Trust**, and choose it at the top of Xcode.
4. Select the **App** target › **Signing & Capabilities** › **Team**: your Personal Team. Then press Run.
5. The first time, the iPhone asks you to trust the developer: Settings › General › VPN & Device Management.

With a free account the app keeps working for 7 days; run it from Xcode again to renew. If Xcode says the bundle ID is taken, change it on your machine only and don't commit that change.

Things worth trying on a real phone, because the Simulator can't show them:

- sound, with Silent Mode off;
- the screen staying on while you wait in a room;
- a match turning sideways with Portrait Orientation Lock on, and the edge swipes during a match;
- a game controller (the App Store description says the game supports one);
- a match against a friend on the website, over Wi-Fi and over mobile data.

Also try it on an iPad in Split View and Stage Manager, and in the iPhone Duo simulator closed, open and half open. Apple asks for iPhone Duo screenshots from April 2027.

## Before the first App Store build

1. **Put the help and privacy pages online.** App Store Connect checks the two URLs, so this branch has to reach `main` first. Its website changes are safe on their own: the website keeps typed chat, and it gains clearer version messages, a filter that turns rude names into Snowkid, and layout fixes.
2. **Join the Apple Developer Program** ($99 a year) at developer.apple.com/programs.
3. **Create the app in App Store Connect** (My Apps › + › New App): platform iOS, name **Fort Flurry**, primary language English, bundle ID `com.goldenmaus.fortflurry`, and any SKU, such as `fortflurry`.
4. **Fill in the listing** from [APP_STORE.md](APP_STORE.md): text, screenshots, URLs, age rating, App Privacy, price and availability.

## Make an App Store build

1. If the checks in `public/js/net/net-settings.js` differ from the newest `test/fixtures/net-settings-app*.js`, copy them into a new fixture with the next number (or into the newest one, if its build never reached the App Store), so the deploy keeps checking `net.json` against what this build accepts. Then run the checks and copy the game into the app:

```bash
npm test
```

```bash
npm run ios:sync
```

2. In Xcode, select the **App** target, then **Signing & Capabilities** › **Team**: your paid team. Xcode writes your Team ID into the project file; commit that line, since a Team ID isn't secret and every checkout can then archive.
3. **General** › **Identity**: set **Version** (1.0 for the first release) and **Build** (1, then 2, 3 and so on). Every upload needs a higher build number than the one before.
4. At the top, choose **Any iOS Device (arm64)**, then **Product** › **Archive**.
5. In the Organizer: **Distribute App** › **App Store Connect** › **Upload**.
6. Export compliance is already answered: `ITSAppUsesNonExemptEncryption` is false in Info.plist, because the app only uses standard encryption.
7. In App Store Connect, open **TestFlight**:
   - **Internal testing**: add yourself (and anyone on your App Store Connect team). The build is ready to install in a few minutes.
   - **External testing**, for friends: make a group, fill in Test Information (what to test, and a feedback email), and add the build. Apple reviews the first build for external testing, usually within a day. Then invite friends by email or share a public link. Builds expire after 90 days.
   - Before submitting, play a room between the app and the website.
   - Before submitting, check that the app reads the website's `net.json`. Run the app from Xcode in the Simulator, open Safari › **Develop** › your Simulator › Fort Flurry (turn on **Show features for web developers** in Safari's Advanced settings if there is no Develop menu), and tap Host. The Network tab should show `GET https://goldenmaus.github.io/fort-flurry/net.json` with status 200 and no OPTIONS request, and the Console no `net.json` warning.
8. Add the build to the version, fill in **App Review Information** from APP_STORE.md, and **Submit for Review**.

## Updating the app

Change the game, freeze any changed `net.json` checks in a fixture (step 1 above), run the checks, `npm run ios:sync`, raise the build number, archive and upload. Raise the version too when players will notice the change.

The website updates within a minute of a push to `main`. The app waits for review, usually a day or two, and then for each player to update. So the two can run different builds for days, and they can only play together while they agree on everything both sides run:

- `PROTOCOL_VERSION` in `public/shared/schema.js`;
- the shared files that both host and players run: `schema.js`, `constants.js`, `protocol.js`, `physics.js`, `maps.js` and `cards.js`;
- the PeerJS broker: the one `public/net.json` names, or the bundled one on a device that can't read it.

A change to any of those is a change for app players too, even without a version raise. It is safest to ship it in an app update at the same time as on the website.

**Release order when PROTOCOL_VERSION rises:**

1. Archive the app from the release branch, not from `main`. Upload it with **Manually release this version** chosen and phased release off.
2. Keep the branch out of `main` until App Store Connect shows **Pending Developer Release**. Never merge a raise into `main` while a build is in review: the reviewer's test game against the website would fail.
3. Merge into `main` and press **Release** within the same hour.
4. Anyone who hasn't updated yet gets a message that names the side that has to update (SPEC 11.2).

Never change the room code format or the `P2P_ID_PREFIX`, or older builds can't find any room at all. Never move or rename `public/net.json` or its keys either, or older builds lose their way to the online services. `test/app.test.mjs` pins them. Never rename or delete the GoldenMaus GitHub account while any app build is installed: someone else could claim the name and serve `net.json` to every installed app. Never rename or transfer the fort-flurry repository either: GitHub doesn't redirect a project site, so the apps' `net.json`, invites and Help and Privacy links would point at a missing page. And give no custom domain to the site, nor to a GoldenMaus user site (a `GoldenMaus/goldenmaus.github.io` repository), whose domain GitHub uses for every project site of the account: GitHub would then redirect the old address, and the apps refuse a redirect, so they would lose `net.json` and stay on their bundled values.

**When an online service moves or shuts down:** the PeerJS broker and the TURN relay are named in `public/net.json`, and every build reads that file from the website when it hosts or joins, installed apps included. So a dead service is swapped on the website alone: change the file, change the same values in its bundled fallback (`public/js/net/relays.js`, or `BUNDLED_BROKER` in `public/js/net/net-settings.js`; `npm test` checks the two match), update the services list in `public/privacy.html` (if the new service is one you run, or one whose logs you can see, also change the short version there, which says you run no servers, and change the App Privacy answers in App Store Connect before you merge; Apple lets you change those without an app update, see APP_STORE.md), and merge into `main`. The deploy checks the file first and stops if it's broken. App players pick it up with no App Store update: at their first Host or Join after the app starts or, if they have already read the file, once one of their Hosts or Joins fails (a dead broker fails once, then the next try reads the file). A rejoin during a match always goes back to the broker its room is on. The fallback only reaches them with the next app update; it is what a device uses when it can't read the file. The file only ever names services: never put code, feature switches or player-facing text in it (App Store guidelines 2.5.2 and 2.5.19).

Moving the broker splits rooms between the new broker and every device still on the old one: one that can't read the file (on its bundled broker), and one that read the file before the change (it keeps that read until one of its Hosts or Joins fails, or the app restarts). A joiner on the other broker sees "Can't find room", not a version message. So switch brokers only once the old one is gone.

## The app icon

The icon is drawn by code, like the rest of the game's art: Colonel Carrot in his star bucket, on the title screen's evening sky. To redraw it after changing the script:

```bash
node scripts/make-app-icon.mjs
```

To preview it, with the iOS rounded corners, without touching the project, pass a folder:

```bash
node scripts/make-app-icon.mjs ~/Desktop/icon-preview
```

## Troubleshooting

- **The app shows an old version of the game, or a blank screen:** run `npm run ios:sync`. The app's copy of the game is generated, not committed.
- **A Release build or archive stops with "ios/App/App/public is not the current game":** that is the Check bundled game step catching an out-of-date copy. Run `npm run ios:sync` and archive again. Debug builds only warn.
- **"No such module 'Capacitor'":** in Xcode, File › Packages › Resolve Package Versions.
- **Signing errors:** pick a Team under Signing & Capabilities. A free Personal Team can't use a bundle ID another account already registered.
