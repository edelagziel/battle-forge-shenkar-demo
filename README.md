# Battle Forge · Private 1v1 and 2v2

## Start on one computer

Use **battleforge_multiplayer** for development and play. Keep all four modes on one server. With Node.js 22.4 or newer, open a terminal in this directory and run

```sh
npm install
npm start
```

Windows PowerShell also accepts `npm.cmd install` and `npm.cmd start`. The release includes the ws runtime for offline startup. If the server is already running, open the game directly. Keep the terminal open when starting manually. Ctrl+C stops a foreground server. Rooms are in memory and disappear on restart.

- [Local game](http://localhost:3000/)
- [Wi-Fi game on this host](http://10.100.102.23:3000/)

The default port is 3000. The Wi-Fi address can change. Check the LAN line printed at startup. Copy invitation builds its link from the active network address, actual listening port and room code. With several network adapters you can set BF_HOST to your Wi-Fi IPv4 address before starting.

### Keep your collection

Use the same browser profile and address you used before. This build retains the `battleforge-campaign-v1` storage key, schema and legacy readers. It loads existing saves without resetting ownership, materials, upgrades, presets, campaign stars or awards. Browser storage is separate for localhost, LAN IPs, other ports and files. Saves on another origin remain there and are never automatically merged. If the screen shows a new collection, check the address and browser profile before playing. Keep browser site data intact. Opening index.html directly alongside its scripts supports solo play. Multiplayer needs the HTTP server.

## Art, sound and graphics

After an update, reload open tabs. Tap once to unlock browser audio. Settings and the in-match menu offer Master, Music and Sound Effects volume, separate music and effects switches, Mute All, Reduce motion & effects and Low / Medium / High graphics. The original Sound switch remains the overall save-level audio permission. If it is off, turn it on to hear either bus. Volume and presentation choices are local to the browser profile and origin under `battleforge-presentation-v1`. Unmuting leaves the other choices intact. The system reduced-motion preference also disables shake and reduces secondary effects.

Medium is the default. Low caps rendering around 30 FPS, with lighter particle and background work. High adds environmental motion and larger bursts. All three share combat rules, positions, status indicators and server updates. Under Settings → Developer tools, Renderer toggles the original circle view for comparison during the current page session.

The blue bar with a white notch identifies your units in PvP. In teams, teal belongs to your partner. Red and orange mark opponents. The view always puts your castle on the left. An armed trap stays private until it activates.

The local art and sound sources are under assets/. The [asset inventory](assets/licenses/INVENTORY.md) covers original artwork, audio, reuse and portable exports. The [upgrade report](AV-REPORT.md) contains screenshots and test results. [Performance measurements](PERFORMANCE.md) include the original renderer and the animated build.

## Play a four-person match

1. Connect phones or computers to the same trusted private Wi-Fi. Open the Wi-Fi LAN URL from the host terminal. On one computer use separate browser profiles for separate collections.
2. Open Battle → Multiplayer, tap Set name, select 2v2 Team Battle, then Classic or Competitive. Tap Create Room. For a duel select 1v1 instead.
3. Use Copy invitation and share it with the other three players. If clipboard access is unavailable, select the displayed link and copy manually. Players can also open the server URL and use Join Room with the five-character code. The server supplies the room settings.
4. Tap Move here for an empty seat. Tap any player to inspect their starting cards and materials. The host (crown) can tap **Swap Players** even at 4/4, choose two players, check the highlighted names and press **Confirm Swap**. Tap a selected player again to deselect them. With an open seat, choose a player and then the seat to move them. Selection pauses the start. Cancel keeps the original teams and restarts the full countdown if everyone is ready. A confirmed change clears Ready only for the players who moved. The gold outline marks you.
5. Select four different materials and 1–4 owned starting cards. Starting cards can be Advanced or use materials outside the current kit. An edit clears your Ready state. A move clears readiness for the moved players. All seats must be connected, valid and Ready throughout the three-second countdown.
6. Drag ingredients onto your own 3×3 table, confirm Craft and tap a ready card to deploy. Manual crafting grants one non-stackable Quick Craft charge. Soul is optional. Standard hints use your available cards and equipped materials independently of the Starting Deck. Study Advanced recipes in the main Recipe Book before play.
7. Your castle is on the left. Blue units are yours, teal are your partner's and red and orange are your opponents'. A filled dot means connected, a hollow dot means disconnected and × means out. Both teammates defend the same castle. The menu and Recipe Book keep combat running.
8. Menu → Surrender ends your participation. Stay for the team result or leave the room. One teammate can continue alone. A disconnect preserves the seat for 20 seconds. Reload in the same tab to resume. Existing units stay active. A team forfeits when everyone on it has surrendered or permanently left.
9. Four Rematch votes reopen team selection and loadouts. Ready up again after editing. Return to Lobby also allows inviting replacements. A duel retains the original two-vote countdown. No permanent match rewards.

Classic uses personal ownership and permanent skills. Competitive loans all 40 cards and eight materials and suppresses skills for the match. See [implementation and test report](REPORT.md) for balance, combat attribution and performance.

## Connection and trust

Use the LAN address on other devices. Check Wi-Fi client isolation, the host's network profile and the selected port if a device cannot connect. This release makes no firewall changes. Only use a trusted private network. HTTP and WebSocket traffic is unencrypted. The server controls the match and validates loadouts and actions. Classic ownership and skills originate in local browser saves. Modified valid saves and automated inputs remain possible. Room codes and session tokens are for local play. There is no account authentication, production anti-cheat, database, matchmaking or bot replacement.

## Developer tools and verification

Settings → Developer tools → Multiplayer tests opens test rooms. During a match use Menu → Developer tools to check latency, frame frequency, corrections, tick, personal acknowledgement, unit count and castle health. Refresh requests a new sample. Test disconnect exercises token recovery. Test rooms additionally show seat summaries, unit-to-owner/team mapping and server timing/bytes. No room exposes other hands, boards, Quick charges or combat cheats.

Run `npm test` for engine and WebSocket tests and `npm run balance` for the 336-match sweep. To reproduce the browser tests install Playwright separately.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:browser
npm run test:campaign
```

The suites use temporary local servers or offline files and isolated browser storage. Run `node tests/team-browser.js` for simultaneous touch crafting, seat changes, reconnect, surrender and rematch. Run `node tests/stress.js` for a 40-unit burst, developer inspection and castle destruction. Set CAPTURE to an existing output directory for diagnostic screenshots. The collection-v3.json fixture is an independent reference for the approved card names, tiers, recipes and prices. shared.js is the sole runtime catalog.

### Audiovisual tests

After installing Playwright and Chromium as above, run from the same project directory.

- `npm run test:av` exercises the renderer, screenshots, audio output, fallback and preferences in isolated profiles.
- `npm run bench:av` writes performance.json for desktop and touch emulation.
- `npm run test:live` needs the running game on port 3000. It creates a private 2v2 test room, plays four independent clients and writes team-performance.json and screenshots/team.png. Set BF_LAN to the LAN URL with a trailing slash for the three guests.
- `npm run export:art` regenerates PNG and WAV files and score.json. The exports are optional for the browser.

Tests create temporary listeners only while running. The active game remains on port 3000.
