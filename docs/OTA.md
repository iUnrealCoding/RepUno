# Over-the-air updates

RepUno is one long-lived sideloaded iPhone app. JavaScript, screens, copy, and design tokens ship with `eas update` on the `production` channel. Install a new IPA only when native code changes.

`runtimeVersion` in `app.json` is the manual string `"1"`. It is not `appVersion` and not a fingerprint. EAS matches an update to a binary only when this string is the same. Bump it (`"1"` to `"2"`, and so on) in the same commit that changes native code, then let the IPA workflow publish a new install. Do not publish an OTA from that commit. The OTA workflow skips a push that also changes native files.

## Ships without a new install

- Screens, navigation, and copy
- Design tokens
- Calorie maths, search, and the log
- `repuno-user.sqlite` schema changes, through `src/db/user-migrate.ts` (`PRAGMA user_version`)
- Remote feature flags at `https://raw.githubusercontent.com/iUnrealCoding/RepUno/main/remote/config.json` (cached on device; missing values stay off)
- Food databases. On Wi-Fi the app reads the latest `fooddb-*` GitHub release, prefers its `food-db.json` asset, and otherwise uses `https://raw.githubusercontent.com/iUnrealCoding/RepUno/main/remote/food-db.json` when the tag matches. It checks the gzip sha256, then swaps `off_de.sqlite` and `generic.sqlite`. The copy bundled in the app stays the fallback, and a newer download is not replaced by an older bundle. The log file is never part of that swap.

The embedded JavaScript bundle is the fallback. `fallbackToCacheTimeout` is `0`, so launch does not wait on the network. Settings → Updates shows the runtime, the current update id and date, and the channel, and it can check, download, and reload.

## Needs a new IPA

- App name, icon, splash, bundle id
- A new native module, or a change to one that is already compiled in
- Entitlements, usage strings, and background modes
- A bump of `runtimeVersion`

Native modules already in this binary, so later features can stay JavaScript: expo-image, expo-image-picker, expo-media-library, expo-file-system, expo-sharing, expo-document-picker, expo-notifications (local only), expo-task-manager, expo-background-task, expo-sensors, expo-keep-awake, expo-audio, expo-video, expo-speech, expo-local-authentication, expo-secure-store, expo-localization, expo-clipboard, expo-web-browser, expo-device, expo-application, expo-crypto, expo-linear-gradient, expo-blur, expo-haptics, react-native-svg, react-native-reanimated, react-native-gesture-handler, react-native-worklets, @shopify/react-native-skia, react-native-mmkv (with react-native-nitro-modules), @react-native-community/netinfo, lottie-react-native, expo-camera, expo-sqlite, expo-location (when in use only).

## Left out on purpose

A free Apple ID personal team, which is what Sideloadly uses, cannot sign these. A failed install is worse than a missing feature.

- HealthKit (`com.apple.developer.healthkit`). Apple does not grant that entitlement to free personal teams.
- Push (`aps-environment`). `expo-notifications` is configured with remote notifications off, so only local notifications are available.
- App Groups, iCloud, Associated Domains, Sign in with Apple, and In-App Purchase.
- Always-on or background location. Location is when-in-use only.

Background modes that are present are `audio` (so a timer can keep playing), `processing` (so `expo-background-task` can run), and `fetch`. Those are Info.plist keys, not paid entitlements.

## Publishing

`.github/workflows/ios-ipa.yml` runs on a push to `main` that changes native files (dependencies, `app.json`, the icon, or that workflow). It builds the unsigned IPA.

`.github/workflows/ota-update.yml` runs on `workflow_dispatch`, and on a push to `main` whose diff is JavaScript or assets only. It runs:

```
npx eas-cli update --channel production --platform ios --non-interactive
```

The job skips itself when `secrets.EXPO_TOKEN` is missing. Do not run that command without a token.
