import { Platform, PermissionsAndroid, Linking } from 'react-native';

export interface BluetoothPermissionStatus {
  granted: boolean;
  canRequest: boolean;
  missingPermissions: string[];
}

export class BluetoothPermissions {
  /**
   * Checks whether all necessary Bluetooth permissions have been granted
   */
  public static async checkPermissions(): Promise<BluetoothPermissionStatus> {
    if (Platform.OS === 'ios') {
      // iOS triggers Bluetooth permissions natively upon CBCentralManager / CBPeripheralManager instantiation
      return {
        granted: true,
        canRequest: true,
        missingPermissions: [],
      };
    }

    if (Platform.OS === 'android') {
      const apiLevel = Platform.Version;

      if (typeof apiLevel === 'number' && apiLevel >= 31) {
        // Android 12+ (API 31+)
        const scan = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN);
        const connect = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
        );
        const advertise = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE
        );

        const missing: string[] = [];
        if (!scan) missing.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN);
        if (!connect) missing.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
        if (!advertise) missing.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE);

        return {
          granted: missing.length === 0,
          canRequest: true,
          missingPermissions: missing,
        };
      } else {
        // Android 11 and below (API <= 30) requires ACCESS_FINE_LOCATION
        const location = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        return {
          granted: location,
          canRequest: true,
          missingPermissions: location ? [] : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION],
        };
      }
    }

    return {
      granted: true,
      canRequest: false,
      missingPermissions: [],
    };
  }

  /**
   * Requests missing Bluetooth runtime permissions
   */
  public static async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'ios') {
      return true;
    }

    if (Platform.OS === 'android') {
      const apiLevel = Platform.Version;

      if (typeof apiLevel === 'number' && apiLevel >= 31) {
        const results = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
        ]);

        return (
          results[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] ===
            PermissionsAndroid.RESULTS.GRANTED &&
          results[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] ===
            PermissionsAndroid.RESULTS.GRANTED &&
          results[PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE] ===
            PermissionsAndroid.RESULTS.GRANTED
        );
      } else {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Bluetooth Location Permission',
            message:
              'Tag Arena requires location access on Android 11 and below to scan for nearby Bluetooth tournament hosts.',
            buttonPositive: 'Grant Access',
            buttonNegative: 'Cancel',
          }
        );
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
    }

    return true;
  }

  public static async openSettings(): Promise<void> {
    await Linking.openSettings();
  }
}
