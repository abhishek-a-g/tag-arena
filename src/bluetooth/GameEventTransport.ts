import type { Device, Subscription } from 'react-native-ble-plx';
import {
  BLE_GATT_CONFIG,
  type BleTagEventPayload,
  type BleScoreUpdatePayload,
} from './BluetoothTypes';
import { BluetoothProtocol } from './BluetoothProtocol';

export type ScoreUpdateListener = (payload: BleScoreUpdatePayload) => void;

export class GameEventTransport {
  private scoreSubscription: Subscription | null = null;
  private readonly scoreListeners: Set<ScoreUpdateListener> = new Set();

  public subscribeScoreUpdates(listener: ScoreUpdateListener): () => void {
    this.scoreListeners.add(listener);
    return () => {
      this.scoreListeners.delete(listener);
    };
  }

  /**
   * Transmits a validated tag combat event to the Host GATT Server
   */
  public async sendTagEvent(device: Device, event: BleTagEventPayload): Promise<void> {
    const validated = BluetoothProtocol.validateTagEvent(event);
    const packetBase64 = BluetoothProtocol.serializePacket('GAME_EVENT', validated);

    await device.writeCharacteristicWithResponseForService(
      BLE_GATT_CONFIG.SERVICE_UUID,
      BLE_GATT_CONFIG.GAME_EVENTS_CHAR_UUID,
      packetBase64
    );
  }

  /**
   * Subscribes to real-time score notifications streamed from the Host
   */
  public subscribeToHostNotifications(device: Device): void {
    if (this.scoreSubscription) {
      this.scoreSubscription.remove();
      this.scoreSubscription = null;
    }

    this.scoreSubscription = device.monitorCharacteristicForService(
      BLE_GATT_CONFIG.SERVICE_UUID,
      BLE_GATT_CONFIG.SCORE_UPDATES_CHAR_UUID,
      (error, characteristic) => {
        if (error || !characteristic?.value) {
          return;
        }

        try {
          const packet = BluetoothProtocol.deserializePacket<BleScoreUpdatePayload>(
            characteristic.value
          );
          if (packet.type === 'SCORE_UPDATE') {
            const validated = BluetoothProtocol.validateScoreUpdate(packet.payload);
            for (const listener of this.scoreListeners) {
              listener(validated);
            }
          }
        } catch {
          // Ignore corrupted packets over the air
        }
      }
    );
  }

  public stop(): void {
    if (this.scoreSubscription) {
      this.scoreSubscription.remove();
      this.scoreSubscription = null;
    }
    this.scoreListeners.clear();
  }
}
