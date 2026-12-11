# Champions Serve for Android TV

Installable, universal Java APK for Android 8.0+ with Android System WebView/Chrome 105+. Opens the live HTTPS kiosk in TV mode. Includes both Android TV and regular Android launcher entries, landscape orientation, immersive display, and keep-screen-on while the activity is visible. The live website provides the touch keyboard and the existing Google Sheets integration. Internet is required. This is intended for the church's touchscreen TV; it does not lock the device or replace its Home screen.

Transfer `Champions-Serve-1.0.0.apk` to the TV via USB or download it, open it with the TV's file manager, allow that file manager to install this APK if prompted, then open **Champions Serve** from Apps. Installation menu labels vary by TV. No Play Store listing is required. No account login, contact, storage, camera, or microphone permissions are requested by the app. Website changes appear automatically; native app changes require another signed APK.

## Build

Use Gradle 9.5, Android Gradle Plugin 9.3.1, Android SDK 36 and a supported JDK (the build was made with Android Studio's bundled JDK 25). Set `ANDROID_HOME` to the SDK path. From this folder run `gradle assembleDebug` for a test APK. For `gradle assembleRelease`, place a release keystore at `../.local/android-signing/champions-serve.jks` with alias `champions-serve` and its password in `../.local/android-signing/password.txt`. Both are intentionally excluded from Git. Keep a private backup of the signing directory: future updates must use the same key. The generated release APK is in `app/build/outputs/apk/release/`.

The app permits top-level navigation only to the kiosk's HTTPS origin, disables file/content access and persistent web storage, retains normal TLS verification, and provides a retry screen when the page cannot load. It exposes no native JavaScript bridge. Form data uses the website's normal submission endpoint. No offline submission queue is provided.
