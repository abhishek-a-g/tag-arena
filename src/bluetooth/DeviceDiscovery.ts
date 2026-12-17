import type { BleManager, Device } from 'react-native-ble-plx';
import { BLE_GATT_CONFIG, type BleDiscoveredHost } from './BluetoothTypes';

export type HostDiscoveryListener = (hosts: BleDiscoveredHost[]) => void;

export class DeviceDiscovery {
  private readonly bleManager: BleManager;
  private readonly discoveredHosts: Map<string, BleDiscoveredHost> = new Map();
  private readonly listeners: Set<HostDiscoveryListener> = new Set();

  private isScanning: boolean = false;
  private scanTimeoutHandle: ReturnType<typeof setTimeout> | null = null;

  constructor(bleManager: BleManager) {
    this.bleManager = bleManager;
  }

  public getDiscoveredHosts(): BleDiscoveredHost[] {
    return Array.from(this.discoveredHosts.values()).sort((a, b) => b.rssi - a.rssi);
  }

  public getIsScanning(): boolean {
    return this.isScanning;
  }

  public subscribe(listener: HostDiscoveryListener): () => void {
    this.listeners.add(listener);
    listener(this.getDiscoveredHosts());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public startScan(timeoutMs: number = 10000): Promise<void> {
    if (this.isScanning) {
      return Promise.resolve();
    }

    this.discoveredHosts.clear();
    this.notifyListeners();
    this.isScanning = true;

    return new Promise((resolve, reject) => {
      try {
        this.bleManager.startDeviceScan(
          [BLE_GATT_CONFIG.SERVICE_UUID],
          { allowDuplicates: false },
          (error, device) => {
            if (error) {
              this.stopScan();
              reject(new Error(`BLE scan error: ${error.message}`));
              return;
            }

            if (device) {
              this.handleDiscoveredDevice(device);
            }
          }
        );

        // Scan timeout timer
        this.scanTimeoutHandle = setTimeout(() => {
          this.stopScan();
          resolve();
        }, timeoutMs);
      } catch (err) {
        this.isScanning = false;
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  public stopScan(): void {
    if (this.scanTimeoutHandle) {
      clearTimeout(this.scanTimeoutHandle);
      this.scanTimeoutHandle = null;
    }

    if (this.isScanning) {
      this.bleManager.stopDeviceScan();
      this.isScanning = false;
      this.notifyListeners();
    }
  }

  private handleDiscoveredDevice(device: Device): void {
    const hostName = device.name || device.localName || `ArenaHost_${device.id.slice(-4)}`;
    const host: BleDiscoveredHost = {
      id: device.id,
      name: hostName,
      rssi: device.rssi ?? -99,
      serviceUuid: BLE_GATT_CONFIG.SERVICE_UUID,
      discoveredAt: Date.now(),
    };

    this.discoveredHosts.set(device.id, host);
    this.notifyListeners();
  }

  private notifyListeners(): void {
    const hosts = this.getDiscoveredHosts();
    for (const listener of this.listeners) {
      listener(hosts);
    }
  }
}
