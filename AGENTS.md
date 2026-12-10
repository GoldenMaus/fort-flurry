# AGENTS.md

Instructions for AI coding agents (Codex, Claude Code and others) working on Fort Flurry, a build-then-battle snowball game for up to 8 friends that runs in the browser. Live site: https://goldenmaus.github.io/fort-flurry/

`docs/SPEC.md` is the design document and the contract between modules. Read its section 0 (ground rules) before your first change, and the section for whatever you are changing. If a change alters something SPEC describes, update SPEC in the same change.

## Commands

Node 20 or newer; the iOS commands need Node 22, because the Capacitor command-line tool does. The project often lives in a folder whose path has spaces, so quote paths in shell commands and scripts.

| Command | What it does |
|---|---|
| `npm install` | Installs the server and test dependencies. The game in `public/` needs no install. |
| `npm test` | The unit tests, Node only, in about 15 seconds. Run it before every commit; it must pass. |
| `npm start` | The optional Node server on http://localhost:3000, which hosts matches centrally ("server mode"). `PORT`, `HOST` and `TRUST_PROXY=1` configure it. |
| `npm run ios:sync` | Copies the game into the iOS app: `public/` (without `public/dev/`) into `www/`, then into `ios/App/App/public`. Run it after every change to `public/` that the app should get. `npm run ios` also opens Xcode. |
| `npm run test:e2e` | Plays the whole game in real Google Chrome. A full run takes about 20 minutes, so run it in the background or run only the stages you need. |

To play it locally:

- **Server mode:** `npm start`, then open http://localhost:3000.
- **Static site mode**, the way GitHub Pages runs it: serve `public/` with any static server, for example `python3 -m http.server 8000 --directory public`, then open http://localhost:8000. Multiplayer is peer to peer through the public PeerJS broker, so it needs the internet.
- Solo works in both.

### End-to-end tests

Google Chrome must be installed: the tests use `playwright-core` with `channel: 'chrome'`, which never downloads a browser. Without Chrome, run `node test/e2e/run.mjs static unit`, the two stages that need no browser, and say which stages you could not run.

Run chosen stages with `node test/e2e/run.mjs <stage ...>`, picked by what you touched:

| Stage | What it covers |
|---|---|
| `static` | Every relative import names a real file and a real export, and the word placeholder never appears in capital letters. It reads every file in the folder, tracked or not. |
| `unit` | `npm test`. |
| `solo` | A solo Siege, from the title screen to the results. |
| `server`, `p2p` | The same multiplayer script (joining, chat, reloads, Face-Off and Free-for-All). `server` runs it through `npm start`; `p2p` runs it over P2P from a sub-path, the way GitHub Pages serves the site, checks that `net.json` picks the broker and relays, and needs the internet for the PeerJS broker. |
| `matrix` | Every mode except Classic, on every map, with bots. |
| `bosses` | Both bosses, on every map. |
| `endings` | Losing, a dropped connection coming back, kicks and the room lock, and Face-Off results. |
| `world` | Every pickup, every action by hand, every foe kind, and Endless. |
| `layout` | Phone, touch, gamepad, a tablet in portrait, small laptop and 4K, resizing mid-match, and the dev pages. |

- No stage plays Classic. Check Classic changes by hand, as well as with `test/classic.test.mjs`.
- Any console error, uncaught page error or HTTP response of 400 or more fails the check that saw it (`openPage` in `test/e2e/lib.mjs`). Don't call `console.error` on a normal path, and don't request files that don't exist.
- Screenshots go to `test/e2e/artifacts/`, which git ignores. A full run deletes that folder first, or the folder `E2E_ARTIFACTS` names instead, so only ever point `E2E_ARTIFACTS` at a folder of its own. `E2E_SERVER_PORT` (default 8110) and `E2E_STATIC_PORT` (default 8111) move the test servers.
- Standalone network checks, which also need Chrome and the internet: `node test/p2p-chrome.mjs`, `node test/p2p-ui.mjs` and `node test/p2p-endgame.mjs`. `node test/p2p-ice-probe.mjs` diagnoses the machine rather than the game.

## Layout

| Path | What lives there |
|---|---|
| `public/` | The whole website, served as-is. GitHub Pages deploys this folder. |
| `public/index.html` | The page shell. Its inline script shows a newer-browser message if the game never boots. |
| `public/css/style.css` | All the styling, including Classic's `#hud.retro`. |
| `public/api/info` | A static marker (`{"game":null}`) that answers the server probe on a static host without a 404. Keep it; the Node server answers `api/info` itself. |
| `public/net.json` | The PeerJS broker and TURN relays online play uses. Every build reads it when it first hosts or joins, the iOS app from the website, so a dead free service can be swapped without an app update. Keep its address and shape (SPEC 11.5). |
| `public/shared/` | The game rules, shared by every host. `game.js` is the authoritative simulation, `room.js` the lobby and match, `schema.js` the ids, enums and `PROTOCOL_VERSION`, `constants.js` the shared tuning numbers, `physics.js` collision, kid motion and the build rules, `protocol.js` the wire format and sanitizers, and `rng.js` the seeded randomness. `maps.js`, `cards.js`, `waves.js`, `flowfield.js` (foe pathfinding) and the `ai_*.js` bots, foes and bosses fill out the rest. A few numbers that only one module uses sit at the top of that module. |
| `public/js/` | The browser client. `main.js` wires everything together; `input.js` handles keyboard and mouse, touch and gamepad. |
| `public/js/net/` | `session.js` is the client netcode (prediction and interpolation), `hosting.js` picks solo, server or P2P, `host-worker.js` runs a Room in a Web Worker for solo and for a P2P host, `net-settings.js` reads `public/net.json` and falls back to its own `BUNDLED_BROKER` and to `relays.js`, and the `transport-*.js` files carry the messages. |
| `public/js/render/` | The canvas renderer and the world, character and icon art, all drawn in code. `retro.js` is Classic's pixel-art look. |
| `public/js/ui/` | Screens, HUD, dialogs and chat. `art.js` has the logo, title scene and interface icons as SVG strings written in code. `copy.js` holds the error and deny messages, mode blurbs, award names and the How to Play controls. Other sentences SPEC fixes word for word live in the file that shows them, so search for the exact text before rewording it. |
| `public/js/audio/` | Music and sound effects, all synthesized in code. |
| `public/vendor/` | Vendored PeerJS. Don't edit it. |
| `public/dev/` | Developer pages, left out of the deployed site. `ui-harness.html?scene=<name>` shows any screen without a running match; the render and sprite galleries and the sound board show the art and audio. |
| `server/index.js` | The optional Node host for server mode. |
| `test/` | `*.test.mjs` are the unit tests, and `fixtures/fake-game.js` is the stand-in Game the Room tests use. `e2e/` is the browser test runner. `p2p-chrome.mjs`, `p2p-ui.mjs`, `p2p-endgame.mjs` and `p2p-ice-probe.mjs` are the standalone network checks; `p2p-static.mjs` is the static server they and the e2e runner share, and `p2p-harness.html` is the page they drive. |
| `docs/SPEC.md` | The design and module contracts. |
| `public/js/native.js` | What differs in the iOS app (SPEC 11.5): `IN_APP`, `TYPED_CHAT`, `pageUrl`, and `setPlayState`, which reaches the native side through `window.Capacitor.nativePromise` (there is no bundler to import `@capacitor/core`). |
| `public/shared/wordfilter.js` | The host's filter that turns a rude name into Snowkid. Its word lists are stored shifted one letter on. |
| `public/privacy.html`, `public/support.html` | The privacy policy and help pages that the App Store listing and Settings link to. |
| `ios/` | The iOS app: Capacitor 8 with Swift Package Manager. `ios/App/App/` holds the Swift code (`GameViewController.swift`, `FortFlurryPlugin.swift`), Info.plist, the privacy manifest, the icon and the launch screen. `ios/App/App/public/` is a generated copy of the game that git ignores. |
| `capacitor.config.json`, `scripts/build-web.mjs`, `scripts/make-app-icon.mjs` | The app's settings, the copy of `public/` into `www/`, and the app icon, drawn by code. |
| `docs/IOS.md`, `docs/APP_STORE.md` | Building, releasing and listing the app. |
| `ios/licenses/` | License texts the app must carry for code it ships (Cordova's Apache 2.0); `scripts/build-web.mjs` copies them into the app only. |

Modes, with their ids from `schema.js`: Siege (`siege`, everyone together against waves and two bosses), Fort Face-Off (`fortwars`, team against team), Free-for-All (`ffa`) and Classic (`classic`, quick knockout duels). Maps: Maple Court (`court`), Wobble Pond (`pond`) and Recess Yard (`yard`), plus the Corner Lot (`lot`), which only Classic uses. Show mode and team names through `MODE_NAME` and `TEAM_NAME`, never as typed-in text.

Adding a mode, map, structure, card, pickup or foe touches many files, and a missed one often fails quietly: a missing icon draws a snowflake, a missing sound falls back to a stock one or to silence, and an unknown map id becomes Maple Court. The commit that added Classic makes a good checklist (`git show --stat c5dedc4`, 23 files), and searching `public/` and `test/` for an existing id of the same kind finds the rest. Everything new must be visible and audible (SPEC section 14).

## Rules

- **Everything is original.** Names, characters, art, music, maps and text are all Fort Flurry's own. Don't copy or imitate any existing game, film, show or song. The game has no image, font or sound files: all art is drawn by code, all audio is synthesized by code, and text uses system font stacks. Nothing in the game is a snowplow, and Colonel Carrot is the only snowman.
- **Banned words.** `test/originality.test.mjs` fails on any entry of its `BANNED` list (also in SPEC section 0) anywhere in `public/` (except `public/vendor/`), `server/` and `package.json`, comments included. It matches whole words in any case, even across a line break, and the list includes everyday words and phrases such as "brawl", "snow day" and "let it go". Check new text against it, and never shorten the list to make the test pass.
- **No build step.** Plain JavaScript ES modules, served as-is. No TypeScript, bundler or framework. Named exports only, never default exports.
- **Relative URLs only.** The site runs from a sub-path (`/fort-flurry/` on GitHub Pages), so any URL or import that starts with `/` breaks it.
- **The live site is stricter than a Mac.** GitHub Pages treats `UI.js` and `ui.js` as different files and a Mac doesn't, so a wrong-case import passes every local test and breaks the site. The deploy deletes `public/dev/`, which the test servers still serve, so game code must never import from it. The browser baseline is Safari and iOS 16.4, Chrome 111 and Firefox 114, and the tests run only Chrome, so check newer JavaScript and CSS yourself: `Object.groupBy` and CSS nesting, for example, are too new. The iOS app itself requires iOS 18, but it runs the same `public/` code, so the website's baseline still rules.
- **`public/shared/` runs everywhere:** in Node (the server and the tests), in a Web Worker in the host's browser (solo and P2P), and in every player's page (prediction, build previews and the wire format). It must not touch `window`, `document`, `process`, `fs`, `Buffer` or timers.
- **The simulation is deterministic.** Never `Math.random()` or `Date.now()`. Game and AI code draw from the seeded `g.rng()`; Room uses the `now()` and `randomHex()` it is given, and tokens and seeds never come from `g.rng()`.
- **`schema.js` and `constants.js` are contract files.** Import ids and numbers from them, never re-declare them. In `schema.js` only add entries, never renumber or rename one, because the numbers travel on the wire; in `constants.js` change values freely but never rename a key. 0 is a real value of `TEAM`, `ACTOR`, `BALL`, `STRUCT` and `PICKUP` (Team A, for example), so never truth-test them; compare explicitly, such as `!== null`.
- **Player text is never markup.** Names and chat come from strangers, and the sanitizers keep `<` and `>`. Build DOM with `el()` from `public/js/ui/dom.js` or set `textContent`; never put player text in `innerHTML` (SPEC section 11.2).
- **No new dependencies** without asking the user. At runtime the game uses `ws` on the server and the vendored PeerJS in the browser, nothing else.
- **Kid-friendly tone.** Nobody dies: foes give up, and kids freeze and get thawed.
- **The iOS app runs the same `public/` code**, and `public/js/native.js` decides what differs (SPEC 11.5). The app has no typed chat, to meet App Store guideline 1.2: it never sends or shows player-typed text, and a new feature that lets players type to each other needs the same treatment. The host filters rude names (`wordfilter.js`); a new free-text field needs it too. A player-facing sentence about tabs, browsers, reloading, the website or keys needs an app version chosen by `IN_APP`.
- **Every input and screen size keeps working:** keyboard and mouse, touch and gamepad in a match, on screens from a phone in landscape to 4K. Title, Invite, Lobby and Results also have to work in portrait from 320×568 and in landscape down to 640×300 (SPEC section 11.3). When controls change, update SPEC section 11.1, `CONTROLS` in `public/js/ui/copy.js` (the in-game How to Play), the key names in `public/js/ui/tips.js`, the key labels in `public/js/ui/hud.js` and the table in `README.md`.
- **The static site with P2P is the primary deployment** (SPEC section 0), so it comes first. Server mode must keep working too.

## Netcode traps

- The host runs the simulation at 30 ticks a second and sends a snapshot every second tick. Each client predicts its own kid with the same `stepKidMotion` (in `physics.js`) that the host uses, so movement rules go there. Host and client then agree, but only while they run the same build. Whatever motion reads has to reach the client too: kid `mods` are rebuilt in `session.js` `_applyMeta` from `meta.cards` and `meta.speedMul`, and a new motion timer needs `privateState` in `game.js`, `writeYou` and `readYou` in `protocol.js`, and the copy in `session.js` `_reconcile`. Motion code avoids `Math.hypot` and `Math.exp`, because browsers disagree on their last digits.
- **Only ids travel on the wire.** Each side builds maps, cards, build rules and motion from its own copy of `public/shared/` (an unknown map id quietly becomes Maple Court), and the host drops a player after 3 messages or commands it doesn't understand (`room.js`). So a new or changed map, mode, card, structure, pickup, foe, message, command, motion or build rule, or a change to the records in `protocol.js`, makes old and new builds disagree.
- **`PROTOCOL_VERSION`** in `public/shared/schema.js` must match, or the host refuses the player when they join. A change like those above should raise it, so mismatched builds get a clear refusal instead of a broken match, as Classic did. Ask the user first: the website is live within a minute of a push to `main` (open tabs keep the old build until they reload), but the iOS app only updates after App Store review, so a raise splits app players from website players until the app catches up. `test/classic.test.mjs` and SPEC section 2.4 state the number, so a raise updates both. The refusal tells the joiner the host's version and whether the host plays in the app, so the message names the side that has to update (SPEC 8.3).
- **App players run an older build for days.** The app only updates after App Store review and each player's update. Two rules follow. Never change the rendezvous, or older builds can't even find a room: `P2P_ID_PREFIX`, `ROOM_CODE_LEN`, `ROOM_CODE_ALPHABET`, HELLO, the badVersion ERROR, and the address and shape of `net.json` (`test/app.test.mjs` pins them). And a change to a shared file both sides run (`schema.js`, `constants.js`, `protocol.js`, `physics.js`, `maps.js`, `cards.js`) breaks app players even without a version raise, so tell the user and follow the release order in `docs/IOS.md`.
- **Meta fields.** `test/sim.test.mjs` pins the exact top-level `meta` keys (`META_KEYS`) and the keys inside `ready`, `scores` and `colonels`. A new field goes there and into the Meta shape in SPEC section 7. Keep per-tick values out of meta: a test fails if a field changes on a quarter of ticks or more.
- **Other tests pin exact lists too.** Before adding a field, setting or item, search `test/` for `Object.keys(` and for an existing id of the same kind, and update what you find. Some live only in `test/e2e/run.mjs`, such as `FOE_KINDS`, the six-pickup check and the modes the matrix plays. The Room tests run on `test/fixtures/fake-game.js`, so a Game method that Room starts calling goes there too.
- `public/net.json` names the PeerJS broker and the TURN relay that lets players on strict networks connect. The relay's credentials are meant to be public (a free plan). `relays.js` and `BUNDLED_BROKER` in `net-settings.js` hold the same values as the fallback, and `test/net-settings.test.mjs` fails when they differ, so change them together. Every build reads the file live, installed apps included, with no review: a device reads it at its first Host or Join, then keeps that read until a Host or Join fails for any reason but a cancel (so a dead broker costs one failed try) or the app restarts or the page reloads. A rejoin during a match neither reads nor forgets: a room never leaves the broker it was made on, so `joinConnect` hands each rejoin the settings its room was found with. A broken part falls back to the bundled values. The file only ever names services: addresses, ports and relay credentials, plus notes for whoever edits it (like `about`). Never put code, feature switches or player-facing text in it (App Store guidelines 2.5.2 and 2.5.19). It must pass the checks of every app build still in use (`test/fixtures/net-settings-app*.js`, which `test/app.test.mjs` runs); loosening a check in `net-settings.js` doesn't loosen it for installed apps, and a build that ships changed checks needs its own fixture (docs/IOS.md). Don't change any of it without asking, never rename the file or its keys, and when a service changes, update the services list in `public/privacy.html` too. If the new service is one the user runs, or one whose logs they can see, tell the user that the short version of `privacy.html` and the App Privacy answers (`docs/APP_STORE.md`) must change before the merge. Installed apps trust whoever holds goldenmaus.github.io, so the GitHub account must never be renamed or deleted while any app build is installed. Never rename or transfer the fort-flurry repository either: GitHub doesn't redirect a project site, so the apps' `net.json`, invites and Help and Privacy links (all built on `WEB_HOME`) would point at a missing page. And give no custom domain to the site, nor to the account's user site (a `goldenmaus.github.io` repository), whose domain GitHub uses for every project site of the account: GitHub would then redirect the old address, and the apps refuse a redirect, so they would lose `net.json` and stay on their bundled values.

## Git, deploys and working alongside Claude Code

- **Browsers keep each file for 10 minutes** (GitHub Pages' cache), so right after a release a page can load a new module next to an old one. A new import of a name from a file that already exists can then stop the game from starting. Put new names that new code imports in new files (as `public/js/ui/version.js` does), and never remove or rename an export that the released code imports.
- **`main` is the live site.** Every push to `main` deploys `public/` (without `public/dev/`) to GitHub Pages through `.github/workflows/pages.yml`, which runs only the `net.json` checks (`test/net-settings.test.mjs` and `test/app.test.mjs`) before it publishes. Never commit to `main` directly, and merge into it only when the user says so.
- Use one branch per task, named like `feature/...`, `fix/...` or `docs/...` and started from the latest `main`. Hand finished work back as a branch or a pull request.
- Before each commit, run `npm test`. For client changes, also run the e2e stages that cover them when Chrome is available, and say which ones you couldn't run.
- Stage files by name, not with `git add -A`. `www/` and `ios/App/App/public/` are generated copies of the game; git ignores them, and they must never be committed.
- A commit message starts with one plain sentence in the imperative, like "Add a TURN relay so friends on strict networks can join". After a blank line, a short body says what changed for players, why, and how it was checked.
- The user also works with Claude Code, which builds the iOS app. Ask the user before changing anything under `ios/`, `capacitor.config.json` or the App Store setup. If a task needs files that another unmerged branch changes, say so instead of editing them at the same time; `git diff --stat main...<branch>` shows what a branch touches.
