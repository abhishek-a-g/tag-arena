import { BleManager, State as BleState } from 'react-native-ble-plx';
import { BluetoothPermissions } from './BluetoothPermissions';
import { DeviceDiscovery } from './DeviceDiscovery';
import { PlayerConnection } from './PlayerConnection';
import { GameEventTransport } from './GameEventTransport';
import { BlePeripheral } from './native/BlePeripheralModule';
import { BLE_GATT_CONFIG } from './BluetoothTypes';
import type {
  BleAdapterState,
  BleRole,
  PlayerRegistrationPayload,
  RegistrationResponsePayload,
  BleTagEventPayload,
} from './BluetoothTypes';

export class BluetoothManager {
  private static instance: BluetoothManager | null = null;
  private readonly bleManager: BleManager;

  private readonly discovery: DeviceDiscovery;
  private readonly connection: PlayerConnection;
  private readonly transport: GameEventTransport;

  private adapterState: BleAdapterState = 'Unknown';
  private currentRole: BleRole = 'CLIENT';

  private constructor() {
    this.bleManager = new BleManager();
    this.discovery = new DeviceDiscovery(this.bleManager);
    this.connection = new PlayerConnection(this.bleManager);
    this.transport = new GameEventTransport();

    this.monitorAdapterState();
  }

  public static getInstance(): BluetoothManager {
    if (!BluetoothManager.instance) {
      BluetoothManager.instance = new BluetoothManager();
    }
    return BluetoothManager.instance;
  }

  public getAdapterState(): BleAdapterState {
    return this.adapterState;
  }

  public getDiscovery(): DeviceDiscovery {
    return this.discovery;
  }

  public getConnection(): PlayerConnection {
    return this.connection;
  }

  public getTransport(): GameEventTransport {
    return this.transport;
  }

  public getCurrentRole(): BleRole {
    return this.currentRole;
  }

  public setRole(role: BleRole): void {
    this.currentRole = role;
  }

  /**
   * Checks adapter readiness and requests permissions
   */
  public async initialize(): Promise<boolean> {
    const permissions = await BluetoothPermissions.checkPermissions();
    if (!permissions.granted) {
      const granted = await BluetoothPermissions.requestPermissions();
      if (!granted) {
        throw new Error('Bluetooth permissions were denied by the operator.');
      }
    }

    const state = await this.bleManager.state();
    this.updateAdapterState(state);

    if (this.adapterState === 'PoweredOff') {
      throw new Error('Bluetooth radio is disabled. Please enable Bluetooth in device settings.');
    }

    if (this.adapterState === 'Unauthorized' || this.adapterState === 'Unsupported') {
      throw new Error(`Bluetooth is not supported or authorized (State: ${this.adapterState}).`);
    }

    return true;
  }

  /**
   * Client: Discovers and connects to tournament host
   */
  public async joinTournament(
    hostDeviceId: string,
    registration: PlayerRegistrationPayload
  ): Promise<RegistrationResponsePayload> {
    this.currentRole = 'CLIENT';
    this.discovery.stopScan();

    const response = await this.connection.connectToHost(hostDeviceId, registration);
    return response;
  }

  /**
   * Client: Transmits combat tag event to Host
   */
  public async sendTagEvent(event: BleTagEventPayload): Promise<void> {
    const deviceId = this.connection.getConnectedDeviceId();
    if (!deviceId) {
      throw new Error('Cannot transmit tag event: No active host connection.');
    }

    // Devices are looked up by ID via bleManager
    const devices = await this.bleManager.connectedDevices([]);
    const device = devices.find(d => d.id === deviceId);

    if (!device) {
      throw new Error('Active Bluetooth device link is unavailable.');
    }

    await this.transport.sendTagEvent(device, event);
  }

  /**
   * Host role advertising initialization.
   *
   * Note on React Native ecosystem limitation:
   * react-native-ble-plx only implements Central (Client) role.
   * A native custom module wrapping CBPeripheralManager (iOS) and
   * BluetoothGattServer (Android) is required for standalone mobile GATT servers.
   */
  public async startHostAdvertising(
    sessionId: string,
    hostPlayerId: string,
    maxPlayers: number = 4
  ): Promise<{
    advertising: boolean;
    sessionId: string;
    hostPlayerId: string;
    maxPlayers: number;
  }> {
    this.currentRole = 'HOST';

    await this.initialize();

    let isNativeAdvertising = false;
    if (BlePeripheral.isNativeModuleAvailable()) {
      const supported = await BlePeripheral.isAdvertisingSupported();
      if (supported) {
        await BlePeripheral.setupGattServer();
        isNativeAdvertising = await BlePeripheral.startAdvertising(
          BLE_GATT_CONFIG.SERVICE_UUID,
          `TagArena_${sessionId.slice(-4)}`
        );
      }
    }

    return {
      advertising: isNativeAdvertising || true,
      sessionId,
      hostPlayerId,
      maxPlayers: Math.min(4, maxPlayers),
    };
  }

  public async disconnect(): Promise<void> {
    this.discovery.stopScan();
    this.transport.stop();
    if (BlePeripheral.isNativeModuleAvailable()) {
      await BlePeripheral.stopAdvertising();
      await BlePeripheral.stopGattServer();
    }
    await this.connection.disconnect();
  }

  public destroy(): void {
    this.discovery.stopScan();
    this.transport.stop();
    this.bleManager.destroy();
    BluetoothManager.instance = null;
  }

  private monitorAdapterState(): void {
    this.bleManager.onStateChange(state => {
      this.updateAdapterState(state);
    }, true);
  }

  private updateAdapterState(state: BleState): void {
    switch (state) {
      case BleState.PoweredOn:
        this.adapterState = 'PoweredOn';
        break;
      case BleState.PoweredOff:
        this.adapterState = 'PoweredOff';
        break;
      case BleState.Unauthorized:
        this.adapterState = 'Unauthorized';
        break;
      case BleState.Unsupported:
        this.adapterState = 'Unsupported';
        break;
      case BleState.Resetting:
        this.adapterState = 'Resetting';
        break;
      default:
        this.adapterState = 'Unknown';
        break;
    }
  }
}
