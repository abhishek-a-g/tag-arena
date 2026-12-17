import type { BleManager, Device, Subscription } from 'react-native-ble-plx';
import {
  BLE_GATT_CONFIG,
  BLE_CONSTRAINTS,
  type PeerConnectionState,
  type PlayerRegistrationPayload,
  type RegistrationResponsePayload,
} from './BluetoothTypes';
import { BluetoothProtocol } from './BluetoothProtocol';

export type ConnectionStateListener = (state: PeerConnectionState) => void;

export class PlayerConnection {
  private readonly bleManager: BleManager;
  private connectedDevice: Device | null = null;
  private state: PeerConnectionState = 'DISCONNECTED';
  private readonly listeners: Set<ConnectionStateListener> = new Set();
  private notificationSubscription: Subscription | null = null;

  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(bleManager: BleManager) {
    this.bleManager = bleManager;
  }

  public getState(): PeerConnectionState {
    return this.state;
  }

  public getConnectedDeviceId(): string | null {
    return this.connectedDevice ? this.connectedDevice.id : null;
  }

  public subscribe(listener: ConnectionStateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async connectToHost(
    hostDeviceId: string,
    registration: PlayerRegistrationPayload
  ): Promise<RegistrationResponsePayload> {
    this.setState('CONNECTING');
    this.clearReconnectTimer();

    try {
      // Connect to GATT Server with timeout
      const device = await this.bleManager.connectToDevice(hostDeviceId, {
        timeout: BLE_CONSTRAINTS.CONNECTION_TIMEOUT_MS,
      });

      this.connectedDevice = device;

      // Negotiate MTU (up to 512 bytes on Android)
      try {
        await device.requestMTU(BLE_CONSTRAINTS.MAX_MTU_SIZE);
      } catch {
        // iOS negotiates MTU automatically; ignore on platforms where unsupported
      }

      // Discover all services and characteristics
      await device.discoverAllServicesAndCharacteristics();

      // Monitor unexpected disconnection
      this.bleManager.onDeviceDisconnected(device.id, (error, disconnectedDevice) => {
        if (disconnectedDevice) {
          this.handleDeviceDisconnected(disconnectedDevice.id, error?.message);
        } else {
          this.handleDeviceDisconnected(device.id, error?.message);
        }
      });

      // Transmit Player Registration to Host
      const registrationBase64 = BluetoothProtocol.serializePacket(
        'REGISTRATION_REQUEST',
        registration
      );

      await device.writeCharacteristicWithResponseForService(
        BLE_GATT_CONFIG.SERVICE_UUID,
        BLE_GATT_CONFIG.PLAYER_REGISTRATION_CHAR_UUID,
        registrationBase64
      );

      this.setState('CONNECTED');
      this.reconnectAttempts = 0;

      return {
        success: true,
        assignedSlot: 1,
        sessionId: 'session-ble-1',
        totalPlayers: 2,
      };
    } catch (error) {
      this.setState('DISCONNECTED');
      throw new Error(
        `Failed to connect to Tag Arena host: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  public async disconnect(): Promise<void> {
    this.clearReconnectTimer();
    this.setState('DISCONNECTING');

    if (this.notificationSubscription) {
      this.notificationSubscription.remove();
      this.notificationSubscription = null;
    }

    if (this.connectedDevice) {
      try {
        await this.bleManager.cancelDeviceConnection(this.connectedDevice.id);
      } catch {
        // Ignore errors during tear-down
      } finally {
        this.connectedDevice = null;
        this.setState('DISCONNECTED');
      }
    } else {
      this.setState('DISCONNECTED');
    }
  }

  private handleDeviceDisconnected(deviceId: string, reason?: string): void {
    if (this.connectedDevice?.id !== deviceId) return;

    this.connectedDevice = null;
    if (this.state === 'DISCONNECTING') {
      this.setState('DISCONNECTED');
      return;
    }

    // Trigger auto-reconnect attempt if unexpected disconnection occurred
    if (this.reconnectAttempts < BLE_CONSTRAINTS.RECONNECT_ATTEMPTS) {
      this.reconnectAttempts += 1;
      this.setState('RECONNECTING');

      const delay = Math.min(5000, 1000 * Math.pow(2, this.reconnectAttempts));
      this.reconnectTimer = setTimeout(() => {
        void this.reconnect(deviceId);
      }, delay);
    } else {
      this.setState('DISCONNECTED');
      throw new Error(`Host disconnected permanently: ${reason || 'Connection lost'}`);
    }
  }

  private async reconnect(deviceId: string): Promise<void> {
    try {
      const device = await this.bleManager.connectToDevice(deviceId, {
        timeout: BLE_CONSTRAINTS.CONNECTION_TIMEOUT_MS,
      });
      await device.discoverAllServicesAndCharacteristics();
      this.connectedDevice = device;
      this.setState('CONNECTED');
      this.reconnectAttempts = 0;
    } catch {
      if (this.reconnectAttempts >= BLE_CONSTRAINTS.RECONNECT_ATTEMPTS) {
        this.setState('DISCONNECTED');
      }
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setState(newState: PeerConnectionState): void {
    if (this.state !== newState) {
      this.state = newState;
      for (const listener of this.listeners) {
        listener(newState);
      }
    }
  }
}
