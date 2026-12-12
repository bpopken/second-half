# Second Half iPhone app (Capacitor)

The iPhone app wraps the same web build that GitHub Pages and the Claude artifact serve.
It uses Capacitor 9 with Swift Package Manager (no CocoaPods).

## How it fits together
- `python3 build.py` makes the root `index.html` (Pages and the artifact). Unchanged.
- `native/make-www.py` copies that build into `www/` and adds two scripts to its `<head>`:
  the Capacitor runtime (`@capacitor/core`) and `native/native.js`.
- `npx cap sync ios` copies `www/` into `ios/App/App/public` and links the plugins.
- `native/native.js` only runs when Capacitor reports a native platform. In a browser it does nothing.
  In the app it: counts the app as "on the Home Screen" (skips that onboarding step and hides that Menu row),
  and adds a Test notification row to Menu, App and data.
- `www/`, `ios/App/App/public` and `node_modules/` are build output and are not committed.

## Run it on your Mac
Needs Xcode 27 or later and Node 24 or later.
1. `git pull` on main, then `npm install` in the repo folder.
2. `npm run ios`. This builds, syncs, and opens `ios/App/App.xcodeproj` in Xcode.
3. In Xcode, select the App target, Signing and Capabilities: pick your Team (your Apple ID works).
   Change the Bundle Identifier if Xcode says `com.bpopken.secondhalf` is taken.
4. Pick your iPhone or a simulator at the top and press Run.
5. In the app: Menu, Test notification. Allow notifications. One arrives in about 5 seconds.

After any web change: `npm run ios:sync`, then Run again in Xcode.

## Notes
- Local notifications need no Apple push certificate and no server. Push notifications would need both.
- Data lives in the app's own storage (localStorage in WKWebView), separate from Safari and the Home Screen web app.
  Move a plan over with Menu, Back up or restore.
- The Claude artifact sync (db) and usage counts do not run in the app.
