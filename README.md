# Tag Arena

A cross-platform multiplayer mobile game for Android and iOS built with React Native and Expo.

## Project Overview

Tag Arena combines real-time physical arena mechanics, rear camera integration, Bluetooth Low Energy (BLE) peer-to-peer multiplayer, and local SQLite match persistence.

### Key Architecture & Technologies

- **Framework:** React Native with Expo SDK (using Development Builds / Prebuild workflow for native modules)
- **Language:** TypeScript with strict mode enabled
- **UI:** Functional React components, modern hooks, and `StyleSheet.create` responsive styling
- **Multiplayer:** Bluetooth Low Energy (BLE) peer-to-peer state synchronization
- **Vision:** Rear camera integration for target detection
- **Persistence:** Local SQLite database for match history, player statistics, and session logs
- **Orientation:** Adaptive portrait and landscape orientation support
- **Quality Assurance:** ESLint, Prettier, and Jest (`jest-expo`) unit testing suite

---

## Directory Structure

```text
tag-arena/
├── assets/                 # Adaptive app icons, splash screens, and visual assets
├── __tests__/              # Unit test suites (bluetooth, database, engine, components)
├── src/
│   ├── bluetooth/          # Cross-platform BLE protocol, discovery, connection, transport
│   ├── database/           # SQLite migrations, repository, schema types, connection manager
│   ├── game/               # Pure standalone game engine, session, scoring, rules, timer
│   ├── core/               # Framework-agnostic mathematical and telemetry utilities
│   ├── theme/              # Cyberpunk color palette & styling constants
│   ├── types/              # Domain models, event contracts, navigation stack types
│   ├── context/            # Reactive Settings Context (nickname, audio, haptics)
│   ├── components/         # Reusable primitives (Button, Card, Badge, Reticle, ScreenContainer)
│   ├── screens/            # UI Screens (Home, Lobby, Game, Results, History, Settings, Manual)
│   ├── services/           # Native hardware services (Camera)
│   └── navigation/         # React Navigation stack container
├── app.json                # Expo configuration, bundle IDs, permissions, and plugins
├── tsconfig.json           # TypeScript strict configuration
├── eslint.config.js        # ESLint flat configuration (ESLint 9 + Expo + Prettier)
├── babel.config.js         # Babel configuration for Expo and Jest
└── jest.config.js          # Jest configuration for unit testing
```

---

## Application UI Screens

Tag Arena features 7 fully functional, responsive screens styled with a cyberpunk tactical gaming theme and supporting both portrait and landscape device orientations:

1. **`HomeScreen` (`/`)**: Main hub displaying the animated laser insignia, active operator profile banner, tournament creation & join shortcuts, and quick links to history, settings, and manual.
2. **`BluetoothLobbyScreen` (`/lobby`)**: BLE mesh staging area supporting Host and Join roles, nearby player discovery list with ping and ready indicators, ready toggling, simulated player addition, and host-initiated tournament countdown.
3. **`GameScreen` (`/game`)**: Live combat viewfinder featuring a simulated rear optical sensor feed, heads-up display (HUD) with countdown timer, active score, multiplier, interactive targeting reticle, spawned arena targets, hit feedback, and pause/forfeit modal.
4. **`GameResultsScreen` (`/results`)**: Post-match breakdown celebrating victory or defeat with animated podium trophies, total combat score, laser accuracy, virtual tag counts, and rematch actions.
5. **`GameHistoryScreen` (`/history`)**: Career combat archive with lifetime win-rate telemetry, match filters (All / Victory / Defeat), and detailed modal breakdown per previous game.
6. **`SettingsScreen` (`/settings`)**: System configuration for operator callsigns, sound effects, haptic feedback toggles, match durations (30s to 180s), and player limits.
7. **`HowToPlayScreen` (`/manual`)**: Tactical field guide breaking down BLE connectivity, optical sensor aiming, virtual laser tag mechanics, and competitive arena tips.

---

## Standalone Game Engine Architecture (`src/game/`)

Tag Arena features a completely pure, framework-agnostic game engine decoupled from React components and native hardware:

- **`GameEvent.ts`**: Strongly typed discriminated union representing all arena events (`TAG_SCORED`, `TAG_MISSED`, `PLAYER_JOINED`, `PLAYER_LEFT`, `PLAYER_READY`, `STATE_CHANGED`, `SESSION_ENDED`) with sequence tracking and deterministic event IDs.
- **`GameRules.ts`**: Configurable tournament parameters governing match durations, countdown timers, victory thresholds, standard/bonus tag points, hazard penalties, streak multipliers, and player capacities.
- **`Scoring.ts`**: Pure scoring engine managing individual player scores, streak escalations (up to 5x multiplier), penalty deductions, accuracy percentages, and real-time leaderboard sorting.
- **`GameTimer.ts`**: Deterministic countdown and match duration timer supporting manual simulated time stepping for unit tests and real-time interval scheduling.
- **`GameSession.ts`**: Finite state machine managing tournament progression (`LOBBY` -> `COUNTDOWN` -> `ACTIVE` -> `PAUSED` -> `COMPLETED`/`ABORTED`), player rosters, host privileges, and participant readiness verification.
- **`GameEngine.ts`**: Top-level coordinator providing start, pause, resume, and terminate controls, subscriber event notifications, and **strict duplicate event protection** to ensure idempotency over retransmitted network events.

---

## SQLite Persistence Architecture (`src/database/`)

Tag Arena leverages Expo SQLite (`expo-sqlite`) for local, offline match telemetry and career history storage:

### Database & Migration System

- **`Database.ts`**: Connection manager singleton configuring Write-Ahead Logging (`WAL`), foreign keys (`PRAGMA foreign_keys = ON`), and automated sequential migration execution.
- **`migrations/001_initial_schema.ts`**: Generates the primary `game_history` table and four performance indexes:
  - `idx_game_history_tournament_id`
  - `idx_game_history_player_id`
  - `idx_game_history_created_at` (DESC for fast chronological retrieval)
  - `idx_game_history_result` (for filtering victories and defeats)
- **`GameHistoryRepository.ts`**: Data access object providing:
  - `createGameHistory()` with parameterized SQL statements
  - `getGameHistory()` with result filtering, pagination limits, and offsets
  - `getGameHistoryById()` for granular telemetry lookup
  - `deleteGameHistory()` and `deleteAllGameHistory()`
  - `getCareerStatistics()` computing total matches, win rate, high scores, and average accuracy across sessions

### Screen Integrations

- **App Startup (`App.tsx`)**: Asynchronously initializes SQLite and executes pending migrations before user interaction.
- **`GameResultsScreen`**: Automatically archives completed tournament records upon match finalization with duplicate protection.
- **`GameHistoryScreen`**: Connects directly to persisted SQLite tables, displaying real-time career analytics, dynamic filtering (`ALL`, `VICTORY`, `DEFEAT`), and record management.
- **Privacy Assurance**: Only numerical scores, timestamps, duration, accuracy, and player callsign are stored; zero camera frames or private participant data are ever persisted.

---

## Prerequisites

Before setting up the project, ensure your development workstation has:

- **Node.js:** `>= 20.x` (verified on Node `v24.18.0`)
- **Package Manager:** `npm` (`>= 10.x`)
- **Git:** Installed and configured

### Platform Requirements

#### Android Development

- **Android Studio** with Android SDK platform tools
- **Android SDK API:** Target API 34+ (Android 14+)
- **JDK:** Java Development Kit (JDK 17 recommended)
- **Environment Variables:** `ANDROID_HOME` configured and added to your system `PATH`
- **Device/Emulator:** Android device or emulator with Bluetooth and camera hardware support

#### iOS Development

- **Workstation:** macOS workstation required for native compilation
- **Xcode:** Xcode 16+ with Command Line Tools
- **CocoaPods:** `gem install cocoapods`
- **Device:** Physical iPhone or iPad recommended for testing BLE and camera functionality (iOS Simulator does not emulate Bluetooth hardware or physical camera sensors)

---

## Installation

1. Clone the repository:

   ```bash
   git clone <repository-url>
   cd shoot
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

---

## Development Commands

| Command                | Description                                                   |
| :--------------------- | :------------------------------------------------------------ |
| `npm run start`        | Start the Expo Metro development server                       |
| `npm run android`      | Launch Expo development client on Android                     |
| `npm run ios`          | Launch Expo development client on iOS (macOS only)            |
| `npm run typecheck`    | Run TypeScript compiler in strict mode without emitting files |
| `npm run lint`         | Run ESLint across all TypeScript and JavaScript files         |
| `npm run lint:fix`     | Automatically fix fixable ESLint errors                       |
| `npm run format`       | Format source code using Prettier                             |
| `npm run format:check` | Check code formatting compliance with Prettier                |
| `npm run test`         | Run Jest unit tests                                           |

---

## Android Setup & Development Build

Because Tag Arena utilizes custom native modules (Bluetooth Low Energy and camera capabilities), development builds (`expo-dev-client`) are used instead of standard Expo Go.

1. **Generate native Android project:**

   ```bash
   npx expo prebuild --platform android
   ```

2. **Run on an Android device or emulator:**

   ```bash
   npx expo run:android
   ```

3. **Android Permissions Configured (`app.json`):**
   - `android.permission.CAMERA`
   - BLE permissions (scan, connect, advertise) managed via prebuild configurations

---

## iOS Setup & Development Build

Native iOS compilation requires a macOS machine with Xcode installed.

1. **Generate native iOS project:**

   ```bash
   npx expo prebuild --platform ios
   ```

2. **Install Pods:**

   ```bash
   cd ios && pod install && cd ..
   ```

3. **Run on a physical iOS device or simulator:**

   ```bash
   npx expo run:ios
   ```

4. **iOS Permissions Configured (`app.json`):**
   - `NSCameraUsageDescription`: Configured for target detection and arena interactions.

---

## Bluetooth Low Energy (BLE) Architecture & Custom GATT Protocol

Tag Arena implements a peer-to-peer multiplayer communication model over Bluetooth Low Energy (BLE):

### Library Research & Architecture Decision

- **Central / Client Role:** Managed by `react-native-ble-plx` (`~3.5.1`), providing actively maintained cross-platform BLE scanning, connection, MTU negotiation, and characteristic notifications across Android and iOS.
- **Peripheral / GATT Server Role (Host):**
  - iOS (`CBPeripheralManager`) and Android (`BluetoothLeAdvertiser` + `BluetoothGattServer`) support peripheral mode natively.
  - In the React Native open-source ecosystem, `react-native-ble-plx` only implements Central APIs. Standalone community peripheral modules (e.g. `react-native-ble-peripheral`) are legacy (last updated in 2019) and unmaintained on modern React Native.
  - Tag Arena addresses this with an isolated adapter architecture in `src/bluetooth/`: `BluetoothManager` provides a unified contract where player clients connect via standard GATT client APIs, and host GATT server operations are clearly abstracted and ready for custom native binding.

### Custom GATT Specifications

- **Service UUID:** `7A617265-6E61-424C-452D-536572766963`
- **Characteristics:**
  - `7A617265-6E61-424C-452D-436861723031` (Read): Session identifier & match parameters
  - `7A617265-6E61-424C-452D-436861723032` (Write): Player registration (nickname, player ID, version)
  - `7A617265-6E61-424C-452D-436861723033` (Write): Real-time combat tag events (`TAG_SCORED`, `TAG_MISSED`)
  - `7A617265-6E61-424C-452D-436861723034` (Notify): Validated score and leaderboard updates broadcast to all players
  - `7A617265-6E61-424C-452D-436861723035` (Read/Notify): Connection status & heartbeat

### Communication Flow & Security

1. **Lobby Host:** Advertises the Tag Arena Service UUID.
2. **Joining Players:** Discover the host via `DeviceDiscovery.ts`, connect with timeout controls, negotiate high MTU (`requestMTU(512)`), and transmit registration packets.
3. **Tournament Limit:** Strictly capped at **4 simultaneous players** per tournament to ensure low latency and rock-solid BLE packet throughput.
4. **Data Integrity & Checksums:** All payloads are validated, serialized, and verified using **Fletcher-16 checksums** over Base64 framing to protect against packet corruption.
5. **Reconnection & Resilience:** Handles unexpected disconnections with exponential backoff retry cycles and graceful host disconnection handling.

### Authoritative Tournament Engine Integration (`TournamentController.ts`)

- **Single Authoritative Game Engine on Host:** The Tournament Host runs the single authoritative instance of `GameEngine`. All match timers, state transitions (`LOBBY` -> `COUNTDOWN` -> `ACTIVE` -> `COMPLETED`), and scoring computations are resolved by the Host.
- **Anti-Cheat Validation:**
  - **Rate Limiting:** Enforces a minimum interval between fired shots (`MIN_FIRE_INTERVAL_MS = 200ms`, maximum 5 tags/second). Rapid-fire injection attacks are dropped.
  - **Clock Skew Bounds:** Validates packet timestamps within `MAX_CLOCK_SKEW_MS = 5000ms`.
  - **Participant Authorization:** Verifies `shooterId` against registered tournament roster.
  - **Session Validation:** Ingests packets matching the active `sessionId` only.
- **Message Ordering & Sequence Protection:** Rejects duplicate or out-of-order sequence numbers (`sequenceNumber <= lastSequenceNumber`).
- **Duplicate Event Protection:** Rejects previously processed event IDs without double-counting scores.
- **Score Broadcasting:** On every validated tag or tick, the Host broadcasts `SCORE_UPDATE` notifications containing real-time scores and ranks to all connected client viewports.
- **Independent Local Persistence:** When the tournament concludes, both Host and Client devices archive their individual match results into local SQLite (`GameHistoryRepository`).

### Native Permissions

- **Android 12+ (API 31+):** `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `BLUETOOTH_ADVERTISE`.
- **Android <12 (API <= 30):** `ACCESS_FINE_LOCATION`, `BLUETOOTH`, `BLUETOOTH_ADMIN`.
- **iOS:** `NSBluetoothAlwaysUsageDescription`, `NSBluetoothPeripheralUsageDescription`.

---

## Rear Camera Architecture & Permissions

Tag Arena uses the device's rear optical sensor strictly as a live, real-time augmented reality viewfinder to display the physical environment and align the targeting reticle.

### Privacy & Sensor Guarantee

- **No Capture / No Persistence:** Tag Arena does **not** take photos, record video, upload media, or persist camera footage to disk or network.
- **Pass-through Viewfinder Only:** The camera is utilized strictly as a visual pass-through layer (`facing="back"`).

### Configured Permissions

- **iOS (`app.json`):**
  - `NSCameraUsageDescription`: _"Tag Arena uses the rear camera to display the live arena environment and align targeting reticles."_
- **Android (`app.json`):**
  - `android.permission.CAMERA` declared in permissions manifest.
- **Expo Plugin (`app.json`):**
  - `expo-camera` plugin configured for automated prebuild manifest and entitlement injection.

### Permission States & Fallback Handling

1. **Runtime Permission Request:** Requested automatically upon launching `GameScreen`.
2. **Permission Denied:** Presents a tactical fallback screen explaining why optical sensor access is needed with a direct "Grant Camera Permission" CTA.
3. **Permission Permanently Denied:** Detects non-recoverable blocked status and renders an "Open Device Settings" button linking directly to native app settings via `Linking.openSettings()`.
4. **Simulator / Hardware Unavailable Mode:** If running in an emulator, simulator, or if camera sensor initialization fails, players can engage "Continue in Simulator Mode" which transitions seamlessly to an horizon grid simulation without crashing.
5. **Orientation Preservation:** The camera viewport maintains hardware synchronization across dynamic portrait and landscape orientation transitions without unmounting or restarting match state.

---

## Environment Limitations & Considerations

1. **Windows Host OS Limitations:**
   - Native iOS builds (`npx expo run:ios`, Xcode, CocoaPods) cannot be built directly on Windows. For iOS testing on Windows, use **EAS Build** (`eas build --platform ios`) or a connected macOS development runner.
   - Android builds can be compiled locally on Windows using Android Studio and the Android SDK.

2. **Hardware Constraints in Emulators / Simulators:**
   - **Bluetooth Low Energy (BLE):** Neither Android Emulators nor iOS Simulators provide reliable hardware BLE scanning/advertising. Multiplayer testing must be performed on physical test devices.
   - **Camera:** Simulators show mocked camera feeds. Physical hardware is required for real-world camera validation.

3. **Expo Go vs. Development Builds:**
   - Native BLE libraries require native code linking not supported in Expo Go. Always use development builds (`expo-dev-client` / `npx expo run:android` / `npx expo run:ios`).
