import { NativeModules } from 'react-native';
import { BLE_GATT_CONFIG } from '../BluetoothTypes';

export interface GattCharacteristicConfig {
  uuid: string;
  properties: ('read' | 'write' | 'writeWithoutResponse' | 'notify' | 'indicate')[];
  permissions: ('readable' | 'writeable')[];
}

export interface BlePeripheralBridge {
  isAdvertisingSupported(): Promise<boolean>;
  startAdvertising(serviceUuid: string, localName: string): Promise<boolean>;
  stopAdvertising(): Promise<boolean>;
  setupGattServer(
    serviceUuid: string,
    characteristics: GattCharacteristicConfig[]
  ): Promise<boolean>;
  stopGattServer(): Promise<boolean>;
  sendNotification(characteristicUuid: string, base64Data: string): Promise<boolean>;
  isNativeModuleAvailable(): boolean;
}

const { TagArenaBlePeripheral } = NativeModules;

class BlePeripheralModuleImpl implements BlePeripheralBridge {
  public isNativeModuleAvailable(): boolean {
    return Boolean(TagArenaBlePeripheral);
  }

  public async isAdvertisingSupported(): Promise<boolean> {
    if (!this.isNativeModuleAvailable()) {
      // In JS runtime without prebuilt native peripheral module, report status accurately
      return false;
    }
    try {
      return await TagArenaBlePeripheral.isAdvertisingSupported();
    } catch {
      return false;
    }
  }

  public async startAdvertising(
    serviceUuid: string = BLE_GATT_CONFIG.SERVICE_UUID,
    localName: string = 'TagArenaHost'
  ): Promise<boolean> {
    if (!this.isNativeModuleAvailable()) {
      return false;
    }
    try {
      return await TagArenaBlePeripheral.startAdvertising(serviceUuid, localName);
    } catch (err) {
      throw new Error(
        `Failed to start BLE advertising: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  public async stopAdvertising(): Promise<boolean> {
    if (!this.isNativeModuleAvailable()) {
      return true;
    }
    try {
      return await TagArenaBlePeripheral.stopAdvertising();
    } catch {
      return false;
    }
  }

  public async setupGattServer(
    serviceUuid: string = BLE_GATT_CONFIG.SERVICE_UUID,
    characteristics: GattCharacteristicConfig[] = [
      {
        uuid: BLE_GATT_CONFIG.SESSION_ID_CHAR_UUID,
        properties: ['read'],
        permissions: ['readable'],
      },
      {
        uuid: BLE_GATT_CONFIG.PLAYER_REGISTRATION_CHAR_UUID,
        properties: ['write', 'read'],
        permissions: ['readable', 'writeable'],
      },
      {
        uuid: BLE_GATT_CONFIG.GAME_EVENTS_CHAR_UUID,
        properties: ['write', 'writeWithoutResponse'],
        permissions: ['writeable'],
      },
      {
        uuid: BLE_GATT_CONFIG.SCORE_UPDATES_CHAR_UUID,
        properties: ['notify', 'read'],
        permissions: ['readable'],
      },
      {
        uuid: BLE_GATT_CONFIG.CONNECTION_STATUS_CHAR_UUID,
        properties: ['notify', 'read'],
        permissions: ['readable'],
      },
    ]
  ): Promise<boolean> {
    if (!this.isNativeModuleAvailable()) {
      return false;
    }
    try {
      return await TagArenaBlePeripheral.setupGattServer(serviceUuid, characteristics);
    } catch (err) {
      throw new Error(
        `Failed to initialize GATT server: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  public async stopGattServer(): Promise<boolean> {
    if (!this.isNativeModuleAvailable()) {
      return true;
    }
    try {
      return await TagArenaBlePeripheral.stopGattServer();
    } catch {
      return false;
    }
  }

  public async sendNotification(characteristicUuid: string, base64Data: string): Promise<boolean> {
    if (!this.isNativeModuleAvailable()) {
      return false;
    }
    try {
      return await TagArenaBlePeripheral.sendNotification(characteristicUuid, base64Data);
    } catch {
      return false;
    }
  }
}

export const BlePeripheral = new BlePeripheralModuleImpl();
