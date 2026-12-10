# App Store listing

Everything App Store Connect asks for, ready to paste. The numbers in brackets are Apple's character limits. [IOS.md](IOS.md) covers building and uploading.

## App information

App Store Connect spreads these fields over several pages of the app's record, so the first column names the page. The version page is the one for the version you are submitting, under iOS App in the sidebar.

| Page | Field | Value |
|---|---|---|
| App Information | Name (30) | Fort Flurry |
| App Information | Subtitle (30) | Build forts, throw snowballs |
| App Information | Bundle ID | com.goldenmaus.fortflurry |
| App Information | Primary category | Games, with the subcategories Action and Family |
| App Information | Secondary category | Leave it empty |
| App Privacy | Privacy Policy URL | https://goldenmaus.github.io/fort-flurry/privacy.html |
| Pricing and Availability | Price | Free, with no in-app purchases |
| Version page | Support URL | https://goldenmaus.github.io/fort-flurry/support.html |
| Version page | Marketing URL (optional) | https://goldenmaus.github.io/fort-flurry/ |
| Version page | Copyright | 2026 GoldenMaus, or your own name |

The age rating and content rights also go on App Information. The promotional text, keywords, description, screenshots and App Review Information below go on the version page.

The help and privacy pages are part of the website and already live: open both URLs and check they load. Apple wants the Support URL to lead to a way to contact you (guideline 1.5), so before you submit, the Support URL page must also show the contact email you chose. Open it and check the address is there.

## Promotional text (170)

It's the first big snowfall of winter. Build a fort, team up with friends, and keep Colonel Carrot standing through every wave.

## Keywords (100)

snowball,snow fort,winter,multiplayer,party,co-op,tower defense,friends,family,offline,duel,bots

## Description (4000)

Paste everything inside the block:

```text
It's the first big snowfall of winter, and whichever fort is still standing at nightfall rules the block until spring.

Fort Flurry is a build-then-battle snowball game for up to 8 friends. Spend your Flakes on walls, decoys and Spoon Flingers, then hold the block when the snow starts flying.

FOUR WAYS TO PLAY
• Siege: everyone together against waves of neighborhood kids and two bosses. Keep Colonel Carrot standing.
• Fort Face-Off: Mitten Brigade against Scarf Squad, each team guarding its own fort.
• Free-for-All: every kid for themselves.
• Classic: quick knockout duels on the small Corner Lot, in a cozy pixel-art look.

PLAY WITH FRIENDS
• Host a room and share the four-letter code or an invite link.
• Friends can join from the app, or from a web browser on any computer, tablet or phone.
• Fill empty spots with bots.
• Cheer your team on with quick shouts.

PLAY SOLO, ANYWHERE
• Solo Siege works offline, with three difficulty levels and an endless mode.

MADE TO FEEL GOOD
• Twin-stick touch controls, plus game controller and keyboard support.
• No accounts, no ads, no tracking and no in-app purchases.
• Nobody gets hurt: foes give up, and frozen kids get thawed by their friends.
```

Notes for you, not part of the description:

- Before the first release, connect a game controller to a real iPhone and check it works in a match. If it doesn't, take "game controller" out of the description's last section.
- Leave "for kids" out of the name, subtitle, description and screenshots. Apple keeps that wording for apps in the Kids category (guideline 2.3.8).

## Screenshots

Landscape, showing the game in use (guideline 2.3.3), up to 10 per size. A ready set is in [app-store-screenshots](app-store-screenshots/), one folder per size, saved as JPEG with no alpha channel and taken from the app in the simulator. The `iphone-6.3` set is the `iphone-6.9` set scaled down to its size. Upload those, or make new ones as below.

| Set | Size (landscape) | Simulator to take them in | Folder |
|---|---|---|---|
| iPhone, medium display | 2622 × 1206 | iPhone 18 Pro | `iphone-6.3` |
| iPhone, large display | 2868 × 1320 | iPhone 18 Pro Max | `iphone-6.9` |
| iPad 13-inch, required because the app runs on iPad | 2752 × 2064 | iPad Pro 13-inch (M5) | `ipad-13` |

Upload both iPhone sets. Apple's screenshot page names 2622 × 1206 as the size an iPhone app needs, but another part of the same page still asks for a large-display set when there is no 2868 × 1320 set. Both sets meet either reading.

To make new ones, run the app from Xcode in the simulator from the table and bring the scene on screen. Shoot every scene in landscape: a match turns an iPhone sideways by itself, but for a menu such as the lobby, rotate the simulator first. In Xcode 27 the simulators run in Device Hub, not in a separate Simulator app. Use its Screenshot button, or take each shot with this command, with the simulator's name from the table in the quotes and a new number for each shot:

```bash
xcrun simctl io "iPhone 18 Pro" screenshot ~/Desktop/fort-flurry-iphone-1.jpg
```

Keep the `.jpg` ending. App Store Connect doesn't accept images with an alpha channel, and a `.png` from this command has one. Before uploading, check every file, however you took it (change the path to where your shots are):

```bash
sips -g pixelWidth -g pixelHeight -g hasAlpha ~/Desktop/fort-flurry-*
```

Each must say `hasAlpha: no` and have the size from the table, wider than it is tall. To fix one that says yes, make a JPEG copy and upload that instead:

```bash
sips -s format jpeg file.png --out file.jpg
```

Good scenes: a fight with snowballs flying, the build phase with walls around Colonel Carrot, the card pick, the crew in the lobby, and the Classic pixel duel.

From April 2027, apps built with the iOS 27.1 SDK or later also need iPhone Duo screenshots (2034 × 1398 and 2853 × 2007 landscape). Fort Flurry is built with the iOS 27.2 SDK, so any submission after that date needs them too, the first one included. Take them in the iPhone Duo simulator and check them the same way.

## App Privacy

Answer **No, we do not collect data from this app**. That is accurate because:

- the game has no accounts, analytics, ads, crash reporting or server of its own;
- everything it saves stays on the device;
- names, kids and shouts go straight from device to device during a match, and nobody keeps them.

The connection services see a device's internet address so they can connect it. Of them, only PeerJS has code in the app (its client library), and its broker keeps the address, the room code and the connection setup only in memory, until about a minute after the device stops using it (privacy.html). That serves the connection in real time, which Apple doesn't count as collection. GitHub sees the address too when the app reads its list of services (`net.json`) from the website before it hosts or joins, and keeps it in its own security logs. That isn't collection either: no GitHub code is in the app, and the developer can't see those logs. The answer has to change if the app ever adds analytics, crash reporting or a server of the developer's own that keeps logs. That includes a service named in `net.json` that the developer runs or whose logs the developer can see. Apple lets you change these answers at any time without an app update.

The contact email on the help and privacy pages doesn't change the answer: a message someone sends from their own mail app isn't sent by the app.

## Age rating

Answer the questionnaire like this. It should come out at **9+**.

| Question | Answer |
|---|---|
| Parental controls, age assurance | No |
| Unrestricted web access | No |
| User-generated content | No. Names only reach the players in one private room, and the host filters rude ones. |
| Messaging and chat | No. The app has six fixed shouts and no typed chat. |
| Social media, advertising, shared location, dating | No |
| Cartoon or fantasy violence | Infrequent/Mild (snowball fights) |
| Realistic violence, weapons, profanity, horror, mature themes, alcohol and drugs, medical, sexual content | None |
| Contests | Infrequent. Face-Off, Free-for-All and the end-of-match awards rank players; that still rates 4+. |
| Gambling, simulated gambling, loot boxes | No / None. The upgrade cards are free picks. |

**Don't choose Made for Kids.** It can't be undone after approval. Its rules forbid sending device information to outside services, which online play needs to connect players, and they forbid outside links without a parental gate, such as the Help and invite links.

## App Review Information

| Field | Value |
|---|---|
| Sign-in required | No |
| Contact | Your first name, last name, email address and phone number, so App Review can reach you. All four are required. Write the phone number in international format: + and the country code first, such as +1 or +44. |

**Notes:**

> Fort Flurry is a build-then-battle snowball game for up to 8 players. Build a fort, then hold it in a snowball fight: everyone together against waves of foes, team against team, or every kid for themselves. It's for friends and families to play together, and it isn't a Kids Category app.
>
> It's free, with no ads, in-app purchases, subscriptions or accounts, so there is nothing to sign in to. Play Solo shows the whole game offline: tap Play Solo, then Start.
>
> To try online play, use two devices with the app, for example an iPhone and an iPad: tap Host with Friends on one, then Join with Code on the other and type the four-letter room code the first one shows. With only one iPhone or iPad, host in the app and join from https://goldenmaus.github.io/fort-flurry/ in Safari on a Mac, or the other way round. App and website players share rooms.
>
> What the app adds to the website version: the whole game is built in, so Solo works with no connection. In a match, an iPhone turns to landscape even with Portrait Orientation Lock on, the home indicator fades, and a swipe from the top or bottom edge needs a second swipe, so a thumb on a stick can't leave the game by accident. A solo match pauses when a call, Siri or Control Center takes over, and the app opts into Game Mode.
>
> Online play is peer to peer, and the developer runs no server. When you host or join, the app reads https://goldenmaus.github.io/fort-flurry/net.json, a small data file that names the connection services. It holds no code and turns nothing on or off. The services are free and run by others: the PeerJS cloud server (0.peerjs.com) introduces the devices in a room to each other, STUN servers from Google and Cloudflare tell each device its own internet address, and the ExpressTURN relay (free.expressturn.com) passes the game along only when two devices can't connect directly. GitHub Pages hosts net.json, the website, and the Help and Privacy policy pages that Settings links to. Solo play needs none of them.
>
> The app has no typed chat: players talk with six fixed shouts. Rude names are replaced automatically. In the lobby, the host can remove any player and lock the room so no one new can join. The screen stays on while you are in a room.
>
> The app works the same in every country and region where it is offered.
>
> Tested on: [iPhone model] with iOS [version], and [iPad model] with iPadOS [version].

Fill in the Tested on line with the iPhones and iPads you really played on and their versions, and leave out a device you didn't use. Apple asks for them on its "Provide information for a complete review" page and wants testing on real devices, not only in a simulator (guideline 2.1(a)). If a service in `net.json` changes, change its name here too. For an update, start the notes with what changed and where a reviewer can find it. App Store Connect takes up to 4000 bytes of notes; these come to about 2.4 KB.

Before submitting, host and join once over mobile data. App Review also tests on IPv6-only networks (guideline 2.5.5). If the Mac has a wired connection (Ethernet, or a USB or Thunderbolt adapter), it can make one to test on as well:

1. Connect the Mac by cable. A Mac can't share a Wi-Fi connection over Wi-Fi.
2. Open System Settings › General › Sharing, hold Option and click the info button next to Internet Sharing.
3. Tick **Create NAT64 Network**, share the wired connection with devices using Wi-Fi, and turn Internet Sharing on.
4. Join the iPhone to the Mac's Wi-Fi network, host in the app and join from a second device.

Without a wired connection, rely on the mobile-data test.

## Accessibility

App Store Connect asks which accessibility features the app supports, and shows the answers on the product page. Claim a feature only when every common task works with it. For 1.0, claim none: matches are drawn on a canvas that VoiceOver can't read. Fort Flurry's Settings has a Reduce motion switch that follows the system setting, so Reduced Motion can be claimed once you've played a whole match with it on.

## Pricing and Availability

- **Price:** Free.
- **Countries and regions:** untick **China mainland** and **Vietnam**. Both require a government license for every game: in China mainland an approval number from the national press authority, in Vietnam a game license.
- **Mac and Apple Vision Pro:** iPhone and iPad apps are offered on both unless you untick them. Untick them unless you have tried the game there.

## Before each release

- **Export compliance** is already answered in Info.plist (`ITSAppUsesNonExemptEncryption` is false), so App Store Connect won't ask. The app uses only the encryption built into iOS (HTTPS and WebRTC in WebKit). If it ever bundles encryption code of its own, that answer changes.
- **Content rights:** answer that the app contains no third-party content. Every name, character, picture, sound and line of text in Fort Flurry is original, drawn or synthesized by its own code.
- **EU Digital Services Act:** under Business › Agreements › Compliance, declare whether you are a trader. A free, non-commercial game can usually say "not a trader". A trader's address, phone and email are shown on the product page.
- **Version release:** choose "Manually release this version" for any update that raises PROTOCOL_VERSION, and follow the release order in IOS.md.
