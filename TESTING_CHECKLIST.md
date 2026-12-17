# Pre-Release Testing Checklist

This checklist must be executed on physical hardware prior to authorizing a production release. Simulators/Emulators cannot be used for final validation due to hardware sensor mocks.

## 1. Hardware Initialization

- [ ] **Android 12+:** App requests `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, and `BLUETOOTH_ADVERTISE` at runtime.
- [ ] **Android 11 & below:** App requests `ACCESS_FINE_LOCATION` at runtime.
- [ ] **iOS:** Native `NSBluetooth` popup appears upon navigating to Lobby.
- [ ] **Camera:** App requests Camera permission at runtime upon opening GameScreen.
- [ ] **Camera Denied State:** Denying camera permission displays `CameraFallbackView` with "Grant Permission" CTA.
- [ ] **Camera Permanently Denied:** Permanently denying camera displays `CameraFallbackView` with "Open System Settings" CTA.
- [ ] **Bluetooth Disabled:** Entering Lobby with Bluetooth disabled prompts user with an error or native system dialog to enable Bluetooth.

## 2. Multi-Device Bluetooth Mesh (Requires 2-4 Physical Devices)

- [ ] **Cross-Platform Host Discovery:** iOS Host is successfully discovered by Android Client (and vice versa) within 5 seconds.
- [ ] **Registration Handshake:** Client joins, appears in Host roster, and Host appears in Client roster.
- [ ] **Capacity Limits:** A 5th device attempting to join a 4-player lobby is gracefully rejected.
- [ ] **Readiness Sync:** Toggling "READY" on client instantly reflects on Host screen.
- [ ] **Tournament Start Blocked:** Host cannot start tournament until all clients are marked "READY".
- [ ] **Tournament Start Success:** Host taps Start; both devices navigate to `GameScreen` simultaneously.

## 3. Combat & Telemetry (In-Game)

- [ ] **Camera Rendering:** Live rear camera feed is visible without distortion or stretching.
- [ ] **Orientation:** Rotating device between Portrait and Landscape reorganizes the HUD without unmounting the camera or disconnecting BLE.
- [ ] **Target Interaction:** Tapping virtual targets triggers haptics, updates score, and updates accuracy locally.
- [ ] **Score Broadcasting:** Host tags update Client leaderboard in real-time. Client tags update Host leaderboard in real-time.
- [ ] **Anti-Cheat (Rate Limiting):** Spam-tapping the trigger drops rapid-fire shots (only 5 shots/sec allowed).
- [ ] **Anti-Cheat (Sequence/Replay):** Duplicate network packets are dropped safely by the Host engine.

## 4. Resilience & Edge Cases

- [ ] **Client Disconnect:** Client closes app. Host roster updates to remove Client.
- [ ] **Host Disconnect:** Host closes app. Client displays disconnection alert and returns to Lobby.
- [ ] **Client Reconnect:** Client drops out mid-match and returns. Host restores client's score without resetting to 0.
- [ ] **Backgrounding:** App is sent to background on Android/iOS. Reopening within 5 seconds maintains connection.

## 5. Persistence & SQLite

- [ ] **Match Completion:** Match timer reaches 0. All devices navigate to `GameResultsScreen`.
- [ ] **Save Confirmation:** "ARCHIVED TO SQLITE" badge appears on Results screen.
- [ ] **History Accuracy:** Navigating to `GameHistoryScreen` displays the correct match, score, and timestamp.
- [ ] **App Restart:** Force close the app and reopen. Career stats and Match History are retained.
- [ ] **Data Wiping:** Tapping "Clear Logs" successfully truncates the SQLite table.

## 6. Accessibility

- [ ] **Screen Readers:** VoiceOver (iOS) and TalkBack (Android) can navigate all buttons via swiping.
- [ ] **Labels:** All buttons read their semantic purpose (e.g., "Create Bluetooth tournament as host") rather than just text.
