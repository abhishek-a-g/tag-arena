import { BlePeripheral } from '../src/bluetooth/native/BlePeripheralModule';

describe('BlePeripheralModule (Native Peripheral Bridge)', () => {
  it('reports native module availability accurately in JavaScript runtime', () => {
    const available = BlePeripheral.isNativeModuleAvailable();
    expect(typeof available).toBe('boolean');
  });

  it('safely checks advertising support without crashing in mock or test environment', async () => {
    const supported = await BlePeripheral.isAdvertisingSupported();
    expect(typeof supported).toBe('boolean');
  });

  it('handles start and stop advertising without unhandled rejections', async () => {
    const started = await BlePeripheral.startAdvertising();
    expect(typeof started).toBe('boolean');

    const stopped = await BlePeripheral.stopAdvertising();
    expect(typeof stopped).toBe('boolean');
  });

  it('sets up and stops GATT Server configuration safely', async () => {
    const setup = await BlePeripheral.setupGattServer();
    expect(typeof setup).toBe('boolean');

    const stopped = await BlePeripheral.stopGattServer();
    expect(typeof stopped).toBe('boolean');
  });

  it('handles notification dispatch gracefully', async () => {
    const notified = await BlePeripheral.sendNotification('char-1', 'SGVsbG8=');
    expect(typeof notified).toBe('boolean');
  });
});
