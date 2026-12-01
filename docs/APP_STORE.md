# App Store listing

Everything App Store Connect asks for, ready to paste. The numbers in brackets are Apple's character limits. [IOS.md](IOS.md) covers building and uploading.

## App information

| Field | Value |
|---|---|
| Name (30) | Fort Flurry |
| Subtitle (30) | Build forts, throw snowballs |
| Bundle ID | com.goldenmaus.fortflurry |
| Primary category | Games › Action |
| Secondary category | Games › Family |
| Price | Free, with no in-app purchases |
| Support URL | https://goldenmaus.github.io/fort-flurry/support.html |
| Privacy Policy URL | https://goldenmaus.github.io/fort-flurry/privacy.html |
| Marketing URL (optional) | https://goldenmaus.github.io/fort-flurry/ |
| Copyright | 2026 GoldenMaus, or your own name |

The two pages are part of the website, so they only exist once this branch is in `main`. Open both URLs before you submit.

## Promotional text (170)

It's the first big snowfall of winter. Build a fort, team up with friends, and keep Colonel Carrot standing through every wave.

## Keywords (100)

snowball,snow fort,winter,multiplayer,party,co-op,tower defense,friends,family,offline,duel,bots

## Description (4000)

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

Before the first release, connect a game controller to a real iPhone and check it works in a match. If it doesn't, take "game controller" out of the last section.

Leave "for kids" out of the name, subtitle, description and screenshots. Apple keeps that wording for apps in the Kids category (guideline 2.3.8).

## Screenshots

Landscape, showing the game in use (guideline 2.3.3), up to 10 per size:

| Device | Size (landscape) | Simulator to take them in |
|---|---|---|
| iPhone, required | 2622 × 1206 | iPhone 18 Pro |
| iPhone, also accepted | 2868 × 1320 | iPhone 18 Pro Max |
| iPad, required because the app runs on iPad | 2752 × 2064 | iPad Pro 13-inch (M5) |

Take one in the Simulator with File › Save Screen (⌘S), or with this command:

```bash
xcrun simctl io booted screenshot ~/Desktop/fort-flurry-1.png
```

Good scenes: a fight with snowballs flying, the build phase with walls around Colonel Carrot, the card pick, the crew in the lobby, and the Classic pixel duel.

From April 2027, apps built with the iOS 27.1 SDK or later also need iPhone Duo screenshots (2034 × 1398 and 2853 × 2007 landscape). Add them for any update you submit after that.

## App Privacy

Answer **No, we do not collect data from this app**. That is accurate because:

- the game has no accounts, analytics, ads, crash reporting or server of its own;
- everything it saves stays on the device;
- names, kids and shouts go straight from device to device during a match, and nobody keeps them.

The connection services see a device's internet address so they can connect it. Of them, only PeerJS has code in the app (its client library), and its broker keeps the address, the room code and the connection setup only in memory, until about a minute after the device stops using it (privacy.html). That serves the connection in real time, which Apple doesn't count as collection. GitHub sees the address too when the app reads its list of services (`net.json`) from the website before it hosts or joins, and keeps it in its own security logs. That isn't collection either: no GitHub code is in the app, and the developer can't see those logs. The answer has to change if the app ever adds analytics, crash reporting or a server of the developer's own that keeps logs. That includes a service named in `net.json` that the developer runs or whose logs the developer can see. Apple lets you change these answers at any time without an app update.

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

**Sign-in required:** No.

**Notes:**

> Fort Flurry needs no account. Play Solo shows the whole game offline: tap Play Solo, then Start.
>
> To try online play with one device, tap Host with Friends in the app, then open https://goldenmaus.github.io/fort-flurry/ in Safari on a Mac, choose Join with Code and type the four-letter room code. It also works the other way round. App and website players share rooms.
>
> When you host or join, the app reads https://goldenmaus.github.io/fort-flurry/net.json, a small data file that names the connection server and relay. It holds no code and turns nothing on or off.
>
> The app has no typed chat: players talk with six fixed shouts. The host can remove any player, and rude names are replaced automatically. The screen stays on while you are in a room.
>
> Questions about the app: https://github.com/GoldenMaus/fort-flurry/issues

Before submitting, host and join once over mobile data and once on the Mac's Internet Sharing network with "Create NAT64 Network" turned on. App Review tests on IPv6-only networks (guideline 2.5.5).

## Accessibility

App Store Connect asks which accessibility features the app supports, and shows the answers on the product page. Claim a feature only when every common task works with it. For 1.0, claim none: matches are drawn on a canvas that VoiceOver can't read. Fort Flurry's Settings has a Reduce motion switch that follows the system setting, so Reduced Motion can be claimed once you've played a whole match with it on.

## Pricing and Availability

- **Price:** Free.
- **Countries:** untick **China mainland**, where games need an approval number from the national press authority.
- **Mac and Apple Vision Pro:** iPhone and iPad apps are offered on both unless you untick them. Untick them unless you have tried the game there.

## Before each release

- **Export compliance** is already answered in Info.plist (standard encryption only), so App Store Connect won't ask.
- **Content rights:** answer that the app contains no third-party content. Every name, character, picture, sound and line of text in Fort Flurry is original, drawn or synthesized by its own code.
- **EU Digital Services Act:** under Business › Agreements › Compliance, declare whether you are a trader. A free, non-commercial game can usually say "not a trader". A trader's address, phone and email are shown on the product page.
- **Version release:** choose "Manually release this version" for any update that raises PROTOCOL_VERSION, and follow the release order in IOS.md.
