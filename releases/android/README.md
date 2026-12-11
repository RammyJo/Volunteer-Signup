# Champions Serve 1.0.0

[Download the signed APK](https://github.com/RammyJo/Volunteer-Signup/raw/refs/heads/main/releases/android/Champions-Serve-1.0.0.apk)

Android 8.0 or newer with an updated Android System WebView/Chrome (105+). Universal APK for ARM, ARM64 and x86 Android devices. Designed for the church's touchscreen TV. Internet is required for the live sign-up and existing Google Sheets sync.

1. Download the APK on the TV, or copy it onto a USB drive and connect it to the TV.
2. Open the APK using the TV's file manager.
3. If Android asks, allow that file manager to install this app, then select Install.
4. Open **Champions Serve** from the TV's Apps screen.

The app opens directly in fullscreen TV mode, includes the website's touch keyboard, and keeps the display awake while open. Website content updates automatically. Device sleep policies may override keep-screen-on. The Back button asks before clearing the current sign-up.

Built and checked using Android SDK 36. Release build and Android lint passed (zero lint errors); APK signing and ZIP alignment verified. Physical target-TV installation has not been tested. The app has only the Internet permission and does not bundle volunteer data or export credentials. The signing key remains private and is not in this repository.

See [SHA256SUMS.txt](SHA256SUMS.txt) for the APK checksum, and [the Android source/build instructions](../../android/README.md) for maintenance.
