/* Copyright © 2026 Zad Al-Mumin — Tamer Elghamrawi. All rights reserved. */
/* زاد المؤمن — أحدث إصدار منشور من التطبيق (Latest published app version).
   The running app loads THIS file from the LIVE app URL at startup and
   compares the version below with the APP_VERSION baked into its own copy.
   An installed APK is a frozen snapshot, so when this file names a newer
   version, the snapshot knows an update exists and shows the gold
   «في نسخة جديدة» banner with a one-tap download of the new APK.
   RELEASE RULE: every time a new APK build is published to the permanent
   Drive link, bump this version AND APP_VERSION in index.html to the new
   version number, together. */
window.ZAD_LATEST_VERSION = "1.4.19";
