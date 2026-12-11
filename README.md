<p align="center"><img src="store/feature-graphic.png" alt="Basketball: Bucket Rush" width="720"></p>

# Basketball: Bucket Rush

An arcade basketball game for phones. You play on a vertical half court in front of a live crowd: flick to shoot, build streaks, climb a weekly league and work through a 30-level career.

Built with plain JavaScript and HTML Canvas, packaged for Android and iOS with Capacitor, with Firebase for the global leaderboard.

<p align="center">
  <img src="store/en-1-menu.png" width="200" alt="Main menu">
  <img src="store/en-2-shot.png" width="200" alt="Shooting">
  <img src="store/en-3-score.png" width="200" alt="Result screen">
</p>
<p align="center">
  <img src="store/en-4-shop.png" width="200" alt="Shop">
  <img src="store/en-5-missions.png" width="200" alt="Missions">
  <img src="store/en-6-league.png" width="200" alt="Weekly league">
</p>

## Features

- **Hand-written game engine** (`src/engine.js`): camera, ball physics, rim and backboard collisions, an animated crowd, and five modes (Classic, Career, Sudden Death, Money Ball, Weekly Challenge).
- **30-level career** with stars and unlockable courts, balls and effects.
- **Progression and economy:** coins, XP, a shop, daily login rewards, rotating missions, achievements and weekly leagues. Every number lives in one file (`src/content.js`) so the balance can be tuned without touching code.
- **Global leaderboard on Firebase.** Players sign in anonymously, or with Google Play Games or Game Center. Firestore security rules validate scores on the server (players can only write their own score, scores never go down, per-mode caps). A test script (`firebase/rules-test.mjs`) checks the rules against the live project.
- **Rewarded ads with AdMob,** with a hidden test-device switch so the developer never clicks real ads.
- **Local notifications** for daily reminders, which open the right screen when tapped.
- **Turkish and English,** chosen from the phone's language.
- **English announcer** using recorded clips, with the device's text-to-speech as a fallback.
- **Privacy:** an in-app "Delete all my data" button also removes the server account and scores, as Google Play requires.

## Tech stack

| Area | Tools |
|---|---|
| Game and UI | Vanilla JavaScript (ES modules), HTML Canvas, CSS, GSAP |
| Build | Vite |
| Mobile | Capacitor 9 (Android API 37, iOS) |
| Backend | Firebase Authentication, Cloud Firestore and security rules |
| Plugins | AdMob, Local Notifications, Haptics, Text-to-Speech, Firebase Authentication |

## Project structure

```
src/
  engine.js         game engine: physics, camera, court, crowd, modes
  content.js        all content and economy settings
  store.js          player profile, shop, missions, achievements, leagues
  main.js           menus, tabs, result screen, ad rewards
  backend/          leaderboard: Firebase, then an offline fallback
  ads.js            rewarded ads
  notify.js         daily reminders
  i18n.js           Turkish / English texts
firebase/           Firestore rules, indexes and a live rules test
design/             scripts that render the app icons and store screenshots
store/              store listing, screenshots, privacy policy
```

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run android    # build, sync and open Android Studio
```

The full Turkish development notes (store release checklist, Firebase setup, Play Games and Game Center sign-in) are in [docs/README.tr.md](docs/README.tr.md).

## Author

Burak Gümüş · [github.com/burakgms023](https://github.com/burakgms023)
