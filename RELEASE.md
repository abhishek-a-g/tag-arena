# Release Architecture Review & Documentation

## 1. Compliance & Privacy

### Camera Permissions & Usage

- **Requirement:** App must justify camera usage.
- **Implementation:** `app.json` includes `NSCameraUsageDescription` and Android `CAMERA` permissions. The camera is rendered via `expo-camera` (`facing="back"`) purely as an ephemeral pass-through viewfinder.
- **Verification:** The application codebase contains zero API calls to capture photos, record video, or access the device file system for media storage.

### Bluetooth Permissions & Security

- **Requirement:** Must support legacy Android Location and modern Android 12+ BLE permissions.
- **Implementation:** `BluetoothPermissions.ts` actively branches logic based on `Platform.Version`. iOS triggers natively via OS-level `NSBluetoothAlwaysUsageDescription`.
- **Verification:** Connections are exclusively peer-to-peer. No MAC addresses are persisted.

### Data Retention & SQLite Security

- **Requirement:** Protect local data.
- **Implementation:** `game_history` is stored in the app's sandboxed `expo-sqlite` database.
- **Security:** Sandboxing prevents cross-app data leakage. All SQL queries use parameterized arguments (`?`) preventing SQL injection. Users can purge this data at will via the UI.

## 2. Technical Capabilities & Constraints

### Bluetooth Message Validation & Anti-Cheat

- **Checksums:** All GATT payloads are serialized via Base64 and validated using a custom Fletcher-16 checksum (`BluetoothProtocol.ts`).
- **Idempotency:** The `GameEngine` tracks processed event IDs (`seenEventIds`) to discard duplicated or retransmitted packets.
- **Rate-Limiting:** `TournamentController` enforces a `200ms` strict minimum interval between tags to prevent spam/injection.
- **Clock Skew:** Drops packets with timestamps drifting > 5000ms.

### Application Lifecycle & Backgrounding

- **Current State:** The application is configured as a foreground-first experience (`isBackgroundEnabled: false` in `react-native-ble-plx` plugin config).
- **Limitation:** Dropping the app to the background for extended periods will likely sever the BLE connection. Reconnection backoff logic is implemented in `PlayerConnection.ts`, but players must keep the app active during the 1-3 minute matches.

### Crash Handling & Telemetry

- **Current State:** Synchronous React errors are caught by standard React Native boundaries. Database initialization errors are caught and logged (`App.tsx`).
- **Recommendation:** Prior to scaling to millions of users, a native crash reporting SDK (e.g., Sentry or Firebase Crashlytics) should be integrated.

### Device Compatibility

- **Android:** Minimum SDK API 24 (Android 7.0), Target SDK API 34 (Android 14).
- **iOS:** Minimum iOS 13.0 (required for stable CoreBluetooth).
- **Form Factor:** Fully responsive Flexbox layouts support phones and tablets in both portrait and landscape.

### Battery Consumption Profile

- **Warning:** Simultaneous use of `expo-camera` (optical sensor rendering at 60fps) and aggressive BLE advertising/scanning is highly CPU and radio intensive.
- **Mitigation:** Scanning stops immediately upon connection (`discovery.stopScan()`). Timers automatically terminate matches to prevent infinite hardware drain.

---

## 3. Production Build Instructions (EAS Build)

Tag Arena utilizes **Expo Application Services (EAS)** for compilation.

### Android Release (AAB)

Compiles a signed Android App Bundle suitable for Google Play Console.

```bash
eas build --platform android --profile production
```

### iOS Release (Archive)

Compiles a signed iOS `.ipa` suitable for TestFlight and App Store Connect. (Requires Apple Developer Account).

```bash
eas build --platform ios --profile production
```

### Build Artifacts

Outputs will be available on the Expo dashboard. Do not submit to stores automatically without running the physical `TESTING_CHECKLIST.md`.
