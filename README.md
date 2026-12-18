# RogueKnight

RogueKnight keeps its web version and adds a Tauri 2 shell for Windows, Linux,
and Android. The same HTML, CSS, JavaScript, and sprites are used in each app.

## Run the desktop app

Install Node.js, Rust, and the platform prerequisites listed in the
[Tauri documentation](https://v2.tauri.app/start/prerequisites/). On Linux,
install the WebKitGTK and GTK development packages for your distribution.

```sh
npm ci
npm run tauri:dev
```

Create a desktop installer/package with:

```sh
npm run tauri:build
```

## Build for Android

Install Android Studio and its SDK, platform tools, NDK, and build tools. Set
`ANDROID_HOME` and `NDK_HOME`, then initialize the Android project once:

```sh
npm run tauri:android:init
npm run tauri:android:build
```

The APK is written under `src-tauri/gen/android/app/build/outputs/apk/`.
Windows, Linux, and Android builds use the same Tauri project; each platform's
native build prerequisites are still required.

## Download builds from GitHub

The `Build desktop and Android apps` workflow can be started manually from the
repository's Actions tab. It publishes separate Windows, Linux, and Android
artifacts when all platform builds succeed. Version tags beginning with `v`
also start the workflow.

The web version remains available from the repository root for GitHub Pages.
LAN co-op hosting is a separate next milestone; packaging the game does not
yet start a multiplayer server.
