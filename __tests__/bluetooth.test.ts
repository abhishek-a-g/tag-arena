import { BluetoothProtocol } from '../src/bluetooth/BluetoothProtocol';
import { BLE_GATT_CONFIG, BLE_CONSTRAINTS } from '../src/bluetooth/BluetoothTypes';
import { PlayerConnection } from '../src/bluetooth/PlayerConnection';
import { BluetoothPermissions } from '../src/bluetooth/BluetoothPermissions';
import type { BleManager, Device } from 'react-native-ble-plx';

describe('Bluetooth Low Energy Protocol & Architecture', () => {
  describe('BLE GATT Specification & Constants', () => {
    it('defines expected 128-bit custom service and characteristic UUIDs', () => {
      expect(BLE_GATT_CONFIG.SERVICE_UUID).toBe('7A617265-6E61-424C-452D-536572766963');
      expect(BLE_GATT_CONFIG.SESSION_ID_CHAR_UUID).toBe('7A617265-6E61-424C-452D-436861723031');
      expect(BLE_GATT_CONFIG.PLAYER_REGISTRATION_CHAR_UUID).toBe(
        '7A617265-6E61-424C-452D-436861723032'
      );
      expect(BLE_GATT_CONFIG.GAME_EVENTS_CHAR_UUID).toBe('7A617265-6E61-424C-452D-436861723033');
      expect(BLE_GATT_CONFIG.SCORE_UPDATES_CHAR_UUID).toBe('7A617265-6E61-424C-452D-436861723034');
      expect(BLE_GATT_CONFIG.CONNECTION_STATUS_CHAR_UUID).toBe(
        '7A617265-6E61-424C-452D-436861723035'
      );
    });

    it('enforces maximum 4 players per tournament', () => {
      expect(BLE_CONSTRAINTS.MAX_TOURNAMENT_PLAYERS).toBe(4);
    });
  });

  describe('BluetoothProtocol Base64 & Checksums', () => {
    it('performs roundtrip Base64 encode and decode accurately', () => {
      const original = 'TagArena::Player_01::FireTag::Points100';
      const encoded = BluetoothProtocol.encodeBase64(original);
      const decoded = BluetoothProtocol.decodeBase64(encoded);

      expect(decoded).toBe(original);
    });

    it('serializes and deserializes packet with verified checksum', () => {
      const payload = {
        playerId: 'p-alpha',
        nickname: 'LaserSniper',
        appVersion: '1.0.0',
        timestamp: 1700000000000,
      };

      const base64 = BluetoothProtocol.serializePacket('REGISTRATION_REQUEST', payload);
      expect(typeof base64).toBe('string');

      const packet = BluetoothProtocol.deserializePacket<typeof payload>(base64);
      expect(packet.type).toBe('REGISTRATION_REQUEST');
      expect(packet.version).toBe(1);
      expect(packet.payload).toEqual(payload);
      expect(packet.checksum).toBeDefined();
    });

    it('rejects corrupted packets where checksum fails', () => {
      const payload = { test: 'integrity-check' };
      const rawBase64 = BluetoothProtocol.serializePacket('HEARTBEAT', payload);

      // Decode, tamper payload, re-encode with invalid checksum
      const decodedJson = BluetoothProtocol.decodeBase64(rawBase64);
      const parsed = JSON.parse(decodedJson);
      parsed.checksum = 999999; // Corrupt checksum
      const corruptedBase64 = BluetoothProtocol.encodeBase64(JSON.stringify(parsed));

      expect(() => {
        BluetoothProtocol.deserializePacket(corruptedBase64);
      }).toThrow('Checksum mismatch');
    });

    it('rejects non-JSON or malformed packet envelopes', () => {
      const invalidBase64 = BluetoothProtocol.encodeBase64('NOT_A_JSON_OBJECT');
      expect(() => {
        BluetoothProtocol.deserializePacket(invalidBase64);
      }).toThrow('Malformed JSON');
    });
  });

  describe('Payload Validators', () => {
    describe('validateRegistration', () => {
      it('validates and sanitizes valid registration payload', () => {
        const valid = {
          playerId: '  player-123  ',
          nickname: '   ApexStrikerExtraLongName   ',
          timestamp: 123456789,
        };

        const sanitized = BluetoothProtocol.validateRegistration(valid);
        expect(sanitized.playerId).toBe('player-123');
        expect(sanitized.nickname).toBe('ApexStrikerExtra'); // Capped to 16 chars
        expect(sanitized.timestamp).toBe(123456789);
      });

      it('throws error for missing required fields', () => {
        expect(() => BluetoothProtocol.validateRegistration({})).toThrow(
          'missing or empty playerId'
        );
        expect(() =>
          BluetoothProtocol.validateRegistration({ playerId: 'p1', nickname: '' })
        ).toThrow('missing or empty nickname');
        expect(() =>
          BluetoothProtocol.validateRegistration({ playerId: 'p1', nickname: 'Nick' })
        ).toThrow('missing numeric timestamp');
      });
    });

    describe('validateTagEvent', () => {
      it('validates valid tag scored event', () => {
        const valid = {
          eventId: 'evt-101',
          sequenceNumber: 1,
          shooterId: 'p1',
          targetId: 't-bonus',
          targetType: 'bonus',
          timestamp: Date.now(),
        };

        const sanitized = BluetoothProtocol.validateTagEvent(valid);
        expect(sanitized.targetType).toBe('bonus');
        expect(sanitized.shooterId).toBe('p1');
      });

      it('rejects invalid target types or missing eventId', () => {
        expect(() =>
          BluetoothProtocol.validateTagEvent({
            eventId: '',
            shooterId: 'p1',
            targetId: 't1',
            targetType: 'standard',
          })
        ).toThrow('missing eventId');

        expect(() =>
          BluetoothProtocol.validateTagEvent({
            eventId: 'e1',
            shooterId: 'p1',
            targetId: 't1',
            targetType: 'unknown_type',
            sequenceNumber: 1,
            timestamp: 1,
          })
        ).toThrow('unknown targetType');
      });
    });

    describe('validateScoreUpdate', () => {
      it('validates score update broadcast payload', () => {
        const valid = {
          sessionId: 'session-alpha',
          sequenceNumber: 4,
          timestamp: Date.now(),
          scores: [
            {
              playerId: 'p1',
              nickname: 'Apex',
              score: 800,
              tagsHit: 6,
              accuracy: 75,
              rank: 1,
            },
          ],
        };

        const validated = BluetoothProtocol.validateScoreUpdate(valid);
        expect(validated.sessionId).toBe('session-alpha');
        expect(validated.scores.length).toBe(1);
        expect(validated.scores[0].score).toBe(800);
      });
    });
  });

  describe('PlayerConnection State Lifecycle', () => {
    it('manages peer connection state and notifications', async () => {
      const stateHistory: string[] = [];

      const mockDevice = {
        id: 'host-device-01',
        requestMTU: jest.fn().mockResolvedValue(512),
        discoverAllServicesAndCharacteristics: jest.fn().mockResolvedValue(undefined),
        writeCharacteristicWithResponseForService: jest.fn().mockResolvedValue({}),
      } as unknown as Device;

      const mockBleManager = {
        connectToDevice: jest.fn().mockResolvedValue(mockDevice),
        cancelDeviceConnection: jest.fn().mockResolvedValue(undefined),
        onDeviceDisconnected: jest.fn(),
      } as unknown as BleManager;

      const connection = new PlayerConnection(mockBleManager);
      expect(connection.getState()).toBe('DISCONNECTED');

      const unsubscribe = connection.subscribe(s => stateHistory.push(s));

      const response = await connection.connectToHost('host-device-01', {
        playerId: 'p-local',
        nickname: 'LaserLocal',
        appVersion: '1.0.0',
        timestamp: Date.now(),
      });

      expect(response.success).toBe(true);
      expect(connection.getState()).toBe('CONNECTED');
      expect(connection.getConnectedDeviceId()).toBe('host-device-01');

      await connection.disconnect();
      expect(connection.getState()).toBe('DISCONNECTED');
      expect(connection.getConnectedDeviceId()).toBeNull();

      unsubscribe();
      expect(stateHistory).toContain('CONNECTING');
      expect(stateHistory).toContain('CONNECTED');
      expect(stateHistory).toContain('DISCONNECTING');
      expect(stateHistory).toContain('DISCONNECTED');
    });

    it('handles connection timeout and failure gracefully', async () => {
      const mockBleManager = {
        connectToDevice: jest.fn().mockRejectedValue(new Error('Connection timed out')),
      } as unknown as BleManager;

      const connection = new PlayerConnection(mockBleManager);

      await expect(
        connection.connectToHost('unreachable-host', {
          playerId: 'p-1',
          nickname: 'Nick',
          appVersion: '1.0.0',
          timestamp: 1,
        })
      ).rejects.toThrow('Failed to connect to Tag Arena host');

      expect(connection.getState()).toBe('DISCONNECTED');
    });
  });

  describe('BluetoothPermissions', () => {
    it('returns granted status for iOS environment', async () => {
      const status = await BluetoothPermissions.checkPermissions();
      expect(status.granted).toBe(true);
    });
  });
});
