<p align="center"><img src="store/graphics/feature-1024x500.png" alt="Basketball: Bucket Rush" width="100%"></p>

<h1 align="center">Basketball: Bucket Rush</h1>

<p align="center">
  <b>Flick, swish, bring the crowd to its feet.</b><br>
  An arcade basketball game for phones, built from scratch on HTML Canvas.
</p>

<p align="center">
  <img alt="Android" src="https://img.shields.io/badge/Android-API%2037-3DDC84?logo=android&logoColor=white">
  <img alt="Capacitor 9" src="https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-FFCA28?logo=firebase&logoColor=black">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-build-646CFF?logo=vite&logoColor=white">
  <img alt="No game engine" src="https://img.shields.io/badge/engine-hand--written-FF6A1A">
  <img alt="Status" src="https://img.shields.io/badge/Google%20Play-closed%20testing-0B0E13">
</p>

<p align="center">
  <a href="https://bucketrushgames.github.io/privacy.html">Privacy policy</a> ·
  <a href="docs/README.tr.md">Türkçe geliştirici notları</a> ·
  <a href="mailto:bucketrushgames@gmail.com">Contact</a>
</p>

<table>
  <tr>
    <td align="center"><img src="store/graphics/en/1-menu.png" alt="Main menu" width="150"><br><sub><b>Home</b></sub></td>
    <td align="center"><img src="store/graphics/en/2-shot.png" alt="Shooting" width="150"><br><sub><b>The shot</b></sub></td>
    <td align="center"><img src="store/graphics/en/3-score.png" alt="Threes" width="150"><br><sub><b>Threes</b></sub></td>
    <td align="center"><img src="store/graphics/en/4-shop.png" alt="Shop" width="150"><br><sub><b>Shop</b></sub></td>
    <td align="center"><img src="store/graphics/en/5-missions.png" alt="Missions" width="150"><br><sub><b>Missions</b></sub></td>
    <td align="center"><img src="store/graphics/en/6-league.png" alt="Weekly league" width="150"><br><sub><b>League</b></sub></td>
  </tr>
</table>

## The game

You stand on a vertical half court in front of a live crowd. Swipe up to shoot: the length and angle of the flick set the arc, and on harder levels the hoop slides left and right. Make shots in a row and the crowd gets louder, the announcer calls your streak and the shot clock above the board starts to glow red.

| Mode | How it plays |
|---|---|
| **Classic 60** | 60 seconds, twos or threes, three difficulty levels. Your best goes on the world leaderboard. |
| **Career** | 30 levels across 3 tours, each with its own goal and up to 3 stars. Clearing tours unlocks special balls and courts. |
| **Sudden Death** | Shoot until you miss. One miss and it is over. |
| **All Star 3-Point** | 90 seconds, 25 threes on five racks, money balls worth double. Once a day, resets at midnight. |
| **Overtime** | Start with 30 seconds. Every make buys time back and the hoop speeds up every 5 makes. |
| **Weekly challenge** | A new rule every week. Your best score places you in one of 5 leagues, with a coin reward when the week ends on Monday. |

**Why players come back:** a 7-day login calendar, 3 rotating daily missions out of 14 types, 15 achievements, and a shop with 16 balls, 8 hoops, 10 courts and 11 shot effects. Prices are tuned so the best items take weeks, not minutes. Ads are never forced: a rewarded ad only plays when the player asks for double coins or a second chance.

## Under the hood

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>A game engine in one file</h4>
      <code>src/engine.js</code> draws everything on a single canvas with its own 3D projection: ball physics with spin, rim and backboard collisions (with stuck-ball recovery), a swishing net, an animated crowd that reacts to your streak and a 7-segment LED shot clock. No game framework, no sprite sheets.
    </td>
    <td width="50%" valign="top">
      <h4>Server-side anti-cheat on the free plan</h4>
      Scores go straight to Firestore over REST with the player's ID token. The security rules do the validation that a Cloud Function would: players write only their own row, scores never go down, and every mode has a cap. <code>firebase/rules-test.mjs</code> checks the rules against the live project.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>Balance as data</h4>
      Every number a designer would want to tune (career goals, mission pool, shop prices, league thresholds, login rewards) lives in <code>src/content.js</code>. Changing the economy never means touching game code.
    </td>
    <td valign="top">
      <h4>Store-ready details</h4>
      Turkish and English picked from the phone's language, Google UMP consent for EEA players, local reminders that open the right screen, Play Games / Game Center sign-in with an anonymous fallback, and an in-app <i>Delete all my data</i> that also wipes the server account.
    </td>
  </tr>
</table>

```mermaid
flowchart LR
  P([Player]) -->|flick| E[engine.js<br/>physics + canvas]
  E -->|events| M[main.js<br/>menus, modes, rewards]
  M <--> S[store.js<br/>profile, shop, missions]
  S --> L[(localStorage)]
  M --> B[backend/<br/>leaderboards]
  B -->|ID token + REST| F[(Firestore<br/>rules validate scores)]
  B -.offline.-> O[local fallback]
  M --> A[ads.js<br/>AdMob + UMP consent]
  M --> N[notify.js<br/>daily reminders]
```

## Tech stack

| Area | Tools |
|---|---|
| Game and UI | Vanilla JavaScript (ES modules), HTML Canvas, CSS, GSAP |
| Build | Vite |
| Mobile | Capacitor 9 (Android API 37, iOS) |
| Backend | Firebase Authentication, Cloud Firestore and security rules |
| Plugins | AdMob, Local Notifications, Haptics, Text-to-Speech, Firebase Authentication |

## Project layout

```
src/
  engine.js       game engine: physics, camera, court, crowd, shot clock, modes
  content.js      all content and economy numbers
  store.js        player profile, shop, missions, achievements, leagues
  main.js         menus, tabs, result screen, ad rewards
  backend/        leaderboards: Firebase first, offline fallback after
  ads.js          rewarded ads and consent
  notify.js       daily reminders
  i18n.js         Turkish and English text
firebase/         Firestore rules, indexes and a live rules test
design/           scripts that render the app icons and store graphics
store/            store listing, screenshots, privacy policy
```

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, plays in any browser
npm run build      # production build in dist/
npm run android    # build, sync and open Android Studio
```

The browser build runs the full game with a demo ad and a local leaderboard, so no Firebase project is needed to try it. The Turkish notes in [docs/README.tr.md](docs/README.tr.md) cover the store release checklist, Firebase setup and Play Games / Game Center sign-in.

## Privacy

No account, email or real name is needed to play. Nickname, avatar, country and scores are stored for the leaderboards; everything else stays on the phone. Read the full [privacy policy](https://bucketrushgames.github.io/privacy.html).

## Author

Made by Burak Gümüş · [github.com/burakgms023](https://github.com/burakgms023) · [bucketrushgames@gmail.com](mailto:bucketrushgames@gmail.com)
