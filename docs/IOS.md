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
| `docs/app-store-screenshots/` | Ready App Store screenshots, one folder per size. |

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

1. Xcode › Settings › Accounts: add your Apple Account.
2. Plug the iPhone in, unlock it and tap **Trust**.
3. In Xcode, choose Product › Destination › **Manage Devices** (⇧⌘2). Device Hub opens: select the iPhone and click **Pair** if it shows that button.
4. On the iPhone: Settings › Privacy & Security › **Developer Mode** on, then restart it. The switch only appears once the iPhone has been paired with a Mac.
5. Choose the iPhone at the top of Xcode. Select the **App** target › **Signing & Capabilities** › **Team**: your Personal Team. Then press Run.
6. If the iPhone asks you to trust the developer, do it in Settings › General › VPN & Device Management.

With a free account the app keeps working for 7 days; run it from Xcode again to renew. If Xcode says the bundle ID is taken, change it on your machine only and don't commit that change.

Things worth trying on a real phone, because the Simulator can't show them:

- sound, with Silent Mode off;
- the screen staying on while you wait in a room;
- a match turning sideways with Portrait Orientation Lock on, and the edge swipes during a match;
- a game controller (the App Store description says the game supports one);
- a match against a friend on the website, over Wi-Fi and over mobile data.

Also try it on an iPad. iPadOS 26 and later has Windowed Apps and Stage Manager instead of Split View: switch the iPad to each in turn, and resize the game's window to narrow, short and small shapes. And try the iPhone Duo simulator closed, open and half open. Apple asks for iPhone Duo screenshots from April 2027.

## Before the first App Store build

1. **Check the help and privacy pages.** App Store Connect checks the two URLs, and both pages are already live: open https://goldenmaus.github.io/fort-flurry/support.html and https://goldenmaus.github.io/fort-flurry/privacy.html and check they load. Before you submit, the help page must also show your contact email (APP_STORE.md).
2. **Join the Apple Developer Program** ($99 a year) at developer.apple.com/programs. Decide first how to enroll. As an individual, your legal name is shown on the App Store as the app's seller. As an organization, its name is shown instead, but you need a legal entity, a D-U-N-S number and a website.
3. **Accept the agreements.** As the Account Holder, sign in to App Store Connect and accept any pending agreement under **Business**. You can't add an app until you do. A free app needs no Paid Apps agreement, and no tax or banking details.
4. **Register the bundle ID.** In your developer account, open Certificates, Identifiers & Profiles › Identifiers › **+**, choose App IDs, then App, and register the explicit bundle ID `com.goldenmaus.fortflurry` without adding capabilities. Or pick your paid team in Xcode (step 2 of [Make an App Store build](#make-an-app-store-build)) and build once, so Xcode registers it for you.
5. **Create the app in App Store Connect** (Apps › + › New App): platform iOS, name **Fort Flurry**, primary language English, bundle ID `com.goldenmaus.fortflurry` from the list, and any SKU, such as `fortflurry`.
6. **Fill in the listing** from [APP_STORE.md](APP_STORE.md): text, screenshots, URLs, age rating, App Privacy, price and availability.

## Make an App Store build

1. If the checks in `public/js/net/net-settings.js` differ from the newest `test/fixtures/net-settings-app*.js`, copy them into a new fixture with the next number (or into the newest one, if its build never reached the App Store), so the deploy keeps checking `net.json` against what this build accepts. Then run the checks and copy the game into the app:

```bash
npm test
```

```bash
npm run ios:sync
```

2. In Xcode, select the **App** target, then **Signing & Capabilities** › **Team**: your paid team. Xcode writes your Team ID into the project file; commit that line, since a Team ID isn't secret and every checkout can then archive.
3. **General** › **Identity**: set **Version** (1.0 for the first release) and **Build** (1, then 2, 3 and so on). Every upload needs a higher build number than the one before, and every App Store update a higher version too (see [Updating the app](#updating-the-app)).
4. At the top, choose **Any iOS Device (arm64)**, then **Product** › **Archive**.
5. In the Organizer, select the archive. Click **Validate App** first if you like. Then click **Distribute App**, choose **App Store Connect**, the option for TestFlight and the App Store (some Xcode versions call it **TestFlight & App Store**), and let it upload. Never choose **TestFlight Internal Only**: its builds can't go to external testers or the App Store.
6. Export compliance is already answered: `ITSAppUsesNonExemptEncryption` is false in Info.plist, because the app uses only the encryption built into iOS (HTTPS and WebRTC in WebKit). If the app ever bundles encryption code of its own, that answer changes.
7. In App Store Connect, open **TestFlight**:
   - **Internal testing**: click **+** next to **Internal Testing**, name the group, tick automatic distribution so each new build reaches it, and invite yourself (and anyone on your App Store Connect team). A build is ready to install a few minutes after it finishes processing.
   - **External testing**, for friends: first fill in **Test Information**: the Beta App Description, a Feedback Email and your contact details. Then make a group, add the build with a **What to Test** note (each build needs its own), and invite friends by email or share a public link. Apple reviews the first build for external testing, usually within a day. Builds expire after 90 days.
   - Before submitting, play a room between the app and the website.
   - Before submitting, check that the app reads the website's `net.json`. Run the app from Xcode in the Simulator, open Safari › **Develop** › your Simulator › Fort Flurry (turn on **Show features for web developers** in Safari's Advanced settings if there is no Develop menu), and tap Host. The Network tab should show `GET https://goldenmaus.github.io/fort-flurry/net.json` with status 200 and no OPTIONS request, and the Console no `net.json` warning.
8. Add the build to the version, fill in **App Review Information** from APP_STORE.md (sign-in, contact and notes), and **Submit for Review**.

## Updating the app

Every App Store update needs a higher version than the release before it (1.0.1, 1.1, 2.0 and so on):

1. Change the game, freeze any changed `net.json` checks in a fixture (step 1 of [Make an App Store build](#make-an-app-store-build)), run the checks and `npm run ios:sync`.
2. In Xcode, raise **Version**, and **Build** as always.
3. In App Store Connect, create the same version (**+** next to **iOS App**) and fill in **What's New in This Version**.
4. Archive and upload as above, add the build to the new version, and submit it.

Raising only the build number is for extra TestFlight builds of a version that hasn't been released yet.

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

**When an online service moves or shuts down:** the PeerJS broker and the TURN relay are named in `public/net.json`, and every build reads that file from the website when it hosts or joins, installed apps included. So a dead service is swapped on the website alone: change the file, change the same values in its bundled fallback (`public/js/net/relays.js`, or `BUNDLED_BROKER` in `public/js/net/net-settings.js`; `npm test` checks the two match), update the services list in `public/privacy.html` (if the new service is one you run, or one whose logs you can see, also change the short version there, which says you run no servers, and change the App Privacy answers in App Store Connect before you merge; Apple lets you change those without an app update, see APP_STORE.md) and the services named in the review notes in APP_STORE.md, and merge into `main`. The deploy checks the file first and stops if it's broken. App players pick it up with no App Store update: at their first Host or Join after the app starts or, if they have already read the file, once one of their Hosts or Joins fails (a dead broker fails once, then the next try reads the file). A rejoin during a match always goes back to the broker its room is on. The fallback only reaches them with the next app update; it is what a device uses when it can't read the file. The file only ever names services: never put code, feature switches or player-facing text in it (App Store guidelines 2.5.2 and 2.5.19).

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
- **The Check bundled game step says "Operation not permitted", or that it couldn't read ios/App/App/public:** User Script Sandboxing got turned on. Set it back to **No** in the **App** target's **Build Settings**, then build again.
- **Xcode offers "Update to recommended settings":** if you accept, untick **Enable User Script Sandboxing** in its list, so sandboxing stays off. Never add the **Enhanced Security** capability either: it builds for arm64e, and Capacitor's prebuilt frameworks are arm64 only, so the build fails.
- **"No such module 'Capacitor'":** in Xcode, File › Packages › Resolve Package Versions.
- **Signing errors:** pick a Team under Signing & Capabilities. A free Personal Team can't use a bundle ID another account already registered.
