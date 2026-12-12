# Second Half iPhone app (Capacitor)

The iPhone app wraps the same app that GitHub Pages and the Claude artifact serve.
Capacitor 9, Swift Package Manager (no CocoaPods), Xcode project in `ios/`.

## How it fits together
- `python3 build.py` makes the root `index.html` (Pages and the artifact). Unchanged by the app work.
- `python3 build.py --native` (what `npm run build` runs) also makes `www/index.html` for the app:
  - Google Fonts are swapped for the bundled copies in `native/fonts/` (Barlow Condensed and Inter, SIL Open Font License).
  - The Capacitor runtime, `native/native.css` and `native/native.js` are added to the `<head>`.
- `npx cap sync ios` copies `www/` into the Xcode project and links the plugins.
- `www/`, `ios/App/App/public`, the `symlinks` folder and `node_modules/` are build output and are not committed.

## What the app adds (native/native.js, only when running as the iPhone app)
- Storage: every localStorage write is mirrored to `@capacitor/preferences` (iOS UserDefaults, on the device).
  If iOS ever clears web storage, the plan is put back from that copy on the next launch.
- Timers: interval, rest and warm-up timers run on the real clock (`Date.now()`), and every upcoming end is
  scheduled as a local notification, so alerts fire with the screen locked. Pausing cancels them.
  While the app is open they stay silent, because the app plays its own chime.
- Keep awake during a workout and the fitness test (`@capacitor-community/keep-awake`).
- Haptics (`@capacitor/haptics`): heavy tap at interval changes, light tap when an exercise or set is logged, success buzz on a personal best.
- Status bar text follows light and dark mode (`@capacitor/status-bar`).
- Share and backup buttons use the iOS share sheet (`@capacitor/share` plus `@capacitor/filesystem` for files).
- Dynamic Type: text scales with the iPhone text size setting (85% to 140%).
- No rubber-band bounce, no double-tap zoom, no text selection on buttons, no link previews.
- Apple Health (`ios/App/App/HealthPlugin.swift`, the app's own small plugin): when a session is finished
  (the Workout complete moment), it is saved as a Soccer workout. Start is the first workout tap of the day
  (Start workout or a check-off) if that was 2 minutes to 4 hours before; otherwise end minus the session's planned minutes.
  Calories are an estimate: (MET 3.5 minus 1) x latest body mass from Health x hours. MET 3.5 is the 2024 Adult
  Compendium value for resistance training, multiple exercises (code 02054). No body mass in Health, no calories.
  The first save asks for Health access. Menu, Apple Health turns saving on or off. Health data never leaves the phone.
- Lock Screen timer, Ben's pick B (`ios/App/App/ActivityPlugin.swift`, widget code in `ios/App/SecondHalfWidgets/`):
  while an interval, rest or warm-up timer runs, a Live Activity shows the phase ("Rest · rep 4 of 6 next"),
  one big countdown on app blue, one line of guidance and a thin progress bar. Dynamic Island: compact shows the
  round and the countdown; long press shows the full card. It updates at each phase change while the app is open.
  With the phone locked, the countdown for the current phase keeps running and the lock-screen alerts mark each
  change; the card catches up when the app is opened. Pausing or finishing ends it. No push server.
- Home Screen widget (small and medium): week streak, next session, and this week's dots (blue done, black game,
  outlined next, gray rest). The app writes a small summary (streak, next session, week dots; no health data)
  to the App Group `group.com.bpopken.secondhalf` whenever it changes.
- Siri and Shortcuts (`ios/App/App/AppIntents.swift`): "Start my workout in Second Half" opens today's workout,
  "Log my session in Second Half" marks today's session done, "What's my streak in Second Half?" answers out loud.
- Menu: "Save to Home Screen" is hidden; "Test notification" and "Apple Health" rows are added.
- Anonymous usage counts (PostHog) send from the app too, marked `platform: ios app`. Settings, Privacy turns them off.
  Native HTTP (`CapacitorHttp`) carries them, so there is no browser cross-origin check. Nothing else leaves the phone.
- `ios/App/App/PrivacyInfo.xcprivacy`: no tracking, no tracking domains; declares Product Interaction and an
  anonymous install id (Device ID), not linked to the person, for Analytics; and UserDefaults use (reason CA92.1).

## Run it on your Mac
Needs Xcode 27 or later and Node 24 or later.
1. `git pull` on main, then `npm install` in the repo folder.
2. `npm run ios`. This builds, syncs, and opens `ios/App/App.xcodeproj` in Xcode. The first open downloads the Swift packages.
3. In Xcode, select the App target, Signing and Capabilities: pick your Team (your Apple ID works).
   Change the Bundle Identifier if Xcode says `com.bpopken.secondhalf` is taken.
4. Pick your iPhone or a simulator at the top and press Run.
5. In the app: Menu, Test notification. Allow notifications. One arrives in about 5 seconds.
6. Apple Health: in Signing and Capabilities, check that HealthKit is listed (the project already points at `App/App.entitlements`). If Xcode shows a signing error for HealthKit, click + Capability, HealthKit. Finish a session and allow access when asked.

7. Widget and Lock Screen timer: the project has a second target, SecondHalfWidgets. Select it in Signing and
   Capabilities and pick the same Team. On both targets, check that App Groups lists `group.com.bpopken.secondhalf`
   (click + Capability, App Groups if not, and tick it). If Xcode says the group id is taken, use any new id
   starting with `group.` on both targets and in `SecondHalfShared.swift`.
8. Start an interval timer and lock the phone to see the Live Activity. Add the widget from the Home Screen
   (press and hold, Edit, Add Widget, Second Half). Say "Start my workout in Second Half" to Siri.

After any web change: `npm run ios:sync`, then Run again in Xcode.

## Notes
- Stage 3 Swift code (Live Activity, widget, Siri) was written in a cloud session without a Mac and has never been
  compiled. Expect Xcode to flag small fixes on the first build; the web hooks behind it are tested.
- Local notifications need no Apple push certificate and no server. Push notifications would need both.
- App data is separate from Safari and the Home Screen web app. Move a plan over with Menu, Back up or restore.
- The Claude artifact sync (db) does not run in the app.
- `native/fetch-fonts.py` refreshes the bundled fonts if the font list in `src/index.html` changes.
