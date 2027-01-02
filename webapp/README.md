# Vergissmeinnicht – web app (+ iOS & Android)

German vocabulary trainer built on the Ebbinghaus forgetting curve.
One codebase (React Native + Expo, TypeScript) that runs as a **website**, an **iPhone app** and an **Android app**.
The `ios` and `android` folders are the native projects built from this web app, like in heartonme.

```
webapp/
├── App.tsx, index.ts        app entry
├── src/                     all app code (screens, scheduler, audio, words)
├── assets/                  icon, splash, Android adaptive icon
├── ios/                     Xcode project  → open ios/Vergissmeinnicht.xcworkspace
├── android/                 Android Studio project → open the android folder
├── app.json                 app name, bundle id (com.nochmal.vergissmeinnicht), permissions
└── package.json             scripts below
```

## Setup

```bash
npm install
```

| Command | What it does |
|---|---|
| `npm run dev` | Website on http://localhost:8081 (hot reload) |
| `npm run build` | Website build → `dist/` (upload to any static host) |
| `npm run preview` | Serve `dist/` locally to check the build |
| `npm run ios` | Build and run on the iOS Simulator |
| `npm run ios:device` | Build a Release app onto your connected iPhone |
| `npm run android` | Build and run on an Android emulator or phone |
| `npm run build:android` | Release APK → `android/app/build/outputs/apk/release/` |
| `npm start` | Dev server for Expo Go (scan the QR code) |
| `npm test` | Type check |
| `npm run native:reset` | Regenerate `ios/` and `android/` from `app.json` (see below) |

## Website

- `npm run build`, then upload `dist/` (Netlify, Vercel, Firebase Hosting, Cloudflare Pages, GitHub Pages).
  For a sub-path such as GitHub Pages `/vergissmeinnicht`, set `"experiments": { "baseUrl": "/vergissmeinnicht" }` in `app.json` first.
- On the web, progress and sentence recordings are saved in that browser (IndexedDB), not synced with the phone app.
- Recording needs the browser's microphone permission. Daily reminders are phone-only.
- Web-only code sits next to the phone version as `*.web.ts(x)`; Expo picks the right file:
  `src/recordingStore(.web).ts`, `src/notifications(.web).ts`, `src/dialogs(.web).tsx`.

## iOS (Xcode)

1. First time, and after adding a package: `cd ios && pod install && cd ..`
2. Open **`ios/Vergissmeinnicht.xcworkspace`** (the white workspace icon, not the .xcodeproj).
3. Target **Vergissmeinnicht → Signing & Capabilities → Team: Plus1me UG**.
4. **Product → Scheme → Edit Scheme → Run → Build Configuration: Release**, so the app runs without your Mac.
5. Choose your iPhone at the top and press ▶︎. Or from Terminal: `npm run ios:device`.

For TestFlight / App Store: **Product → Archive**, then **Distribute App**.

## Android (Android Studio)

1. Install Android Studio (with an SDK and an emulator, or a phone with USB debugging).
2. `npm run android` – builds and starts the app.
   Or open the **`android`** folder in Android Studio and press ▶︎.
3. Release APK: `npm run build:android`. For Google Play, make an app bundle in Android Studio:
   **Build → Generate Signed App Bundle / APK** (create your own upload key; never commit it).


## Google Play (Android App Bundle)

```bash
npm run android:bundle
```

This creates `shadowandrepeat-<version>-<versionCode>.aab` on your Desktop. Upload it in
Play Console → Test and release → create a release.

- Needs Android Studio installed (for Java and the Android SDK).
- The first run creates your **upload key** at `~/.shadowandrepeat/upload-key.jks` and stores its
  password in `~/.gradle/gradle.properties`. Both stay outside this project and out of git.
  **Back them up**: every future update must be signed with the same key.
- Package name: `com.shadowandrepeat.app` (permanent once uploaded).
- Before each new upload, raise `expo.android.versionCode` in `app.json` (1, 2, 3, …).

## Changing the app

- **Screens, words, logic** (`src/`, `App.tsx`): just rebuild; no native changes needed.
- **App name, icon, bundle id, permissions, new native packages** (`app.json`, `npm install <pkg>`): run
  `npm run native:reset`, then `cd ios && pod install`, and choose your Team in Xcode again.
  Native edits you made by hand in `ios/` or `android/` are replaced by this command.

## How the scheduling works (`src/scheduler.ts`)

- Recall decays as **R(t) = e^(−t/S)**; reviews come when recall reaches **80%**.
- Ladder: 20 min → 1 d → 2 d → 6 d → 14 d → 31 d → 90 d → 180 d.
- Review: choose **der / die / das / no article**. Right = next step ("Was it hard?" = shorter step); wrong = back to 10 minutes.
- Extra practice (nothing due) keeps the schedule; forgetting still brings the word back in 10 minutes.

## Features

- **Words** tab: pick words to learn, ★ remember list, edit any word, add your own, delete, stop learning.
- **Sentence recording**: record each example sentence in your own voice; it plays everywhere instead of the system voice.
- **3-6-9 routine**: hear and repeat your words 3× in the morning, 6× in the afternoon, 9× before bed, with reminders (phone).
- **Listen list**: hands-free playback of your sentences, 1–3× each, on repeat.
- **Progress**: forgetting curve per word and upcoming reviews.
