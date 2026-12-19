# NaijaPlate for Android

A native Android shell (Capacitor) around the live NaijaPlate site. One codebase: the app loads
`https://naijaplate.vercel.app`, so it is always up to date. The shell adds the things a browser tab cannot:
its own icon and splash, a built-in offline screen, the status bar colour, a portrait lock, and a short list of
permissions that are only asked for when a feature needs them.

## How the app differs from the website

The shell adds `NaijaPlateApp/1.0` to the user agent. The site notices it (`data-app="android"`) and changes a few things:

- **Sign-in:** no "Continue with Google" (Google does not allow sign-in inside an embedded app browser). Email code and the sample accounts work.
- **Navigation:** a bottom tab bar on phones instead of the top menu.
- **No web-only items:** no install prompt, no marketing landing page (the app opens at the plan or sign-in), no "Get the Android app" link.
- **Feel:** no pull-to-refresh, no tap highlight, safe-area padding for the gesture bar.
- **About:** Privacy, Terms and the health disclaimer live on the Account page.

## Permissions (nothing is asked at launch)

| Permission | Why | When it is asked |
| --- | --- | --- |
| Internet | Load the site | Always (not a prompt) |
| Location (approximate and precise) | "Use my location" to place a shop on the map or find your area | Only when you tap that button |
| Camera | Take a profile or dish photo | Only when you choose the camera in the photo picker |

Choosing an existing photo uses the system photo picker and needs no storage permission. No notifications, contacts or storage access.
App backups are switched off, so a session is never copied to another phone.

## Build

Needs Node 24, JDK 21 or newer (25 works) and the Android SDK (platform 37).

```
cd mobile
npm install
npx cap sync android
cd android
echo "sdk.dir=$HOME/Android/Sdk" > local.properties
./gradlew assembleDebug      # build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease    # needs keystore.properties (see below)
```

Release signing reads `android/keystore.properties` (git-ignored) with `storeFile`, `storePassword`, `keyAlias`, `keyPassword`.
The keystore itself is never committed.

The server URL and user agent are in `capacitor.config.ts`.
