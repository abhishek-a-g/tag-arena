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
├── __tests__/              # Unit test suites (engine, storage, protocol serialization)
├── src/
│   ├── core/               # Framework-agnostic game engine and state models
│   ├── services/           # Hardware and storage adapters (BLE, Camera, SQLite)
│   ├── components/         # Modular, reusable UI components
│   ├── hooks/              # Custom React hooks (game state, BLE, camera)
│   ├── navigation/         # Screen navigation and routing
│   └── types/              # Domain models, event contracts, and data types
├── app.json                # Expo configuration, bundle IDs, permissions, and plugins
├── tsconfig.json           # TypeScript strict configuration
├── eslint.config.js        # ESLint flat configuration (ESLint 9 + Expo + Prettier)
├── babel.config.js         # Babel configuration for Expo and Jest
└── jest.config.js          # Jest configuration for unit testing
```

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

## Environment Limitations & Considerations

1. **Windows Host OS Limitations:**
   - Native iOS builds (`npx expo run:ios`, Xcode, CocoaPods) cannot be built directly on Windows. For iOS testing on Windows, use **EAS Build** (`eas build --platform ios`) or a connected macOS development runner.
   - Android builds can be compiled locally on Windows using Android Studio and the Android SDK.

2. **Hardware Constraints in Emulators / Simulators:**
   - **Bluetooth Low Energy (BLE):** Neither Android Emulators nor iOS Simulators provide reliable hardware BLE scanning/advertising. Multiplayer testing must be performed on physical test devices.
   - **Camera:** Simulators show mocked camera feeds. Physical hardware is required for real-world camera validation.

3. **Expo Go vs. Development Builds:**
   - Native BLE libraries require native code linking not supported in Expo Go. Always use development builds (`expo-dev-client` / `npx expo run:android` / `npx expo run:ios`).
