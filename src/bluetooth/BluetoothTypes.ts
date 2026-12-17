export const BLE_GATT_CONFIG = {
  // Base Tag Arena 128-bit Service UUID
  SERVICE_UUID: '7A617265-6E61-424C-452D-536572766963',

  // Characteristics
  SESSION_ID_CHAR_UUID: '7A617265-6E61-424C-452D-436861723031', // Read: Session ID & Rules
  PLAYER_REGISTRATION_CHAR_UUID: '7A617265-6E61-424C-452D-436861723032', // Write: Join / Register
  GAME_EVENTS_CHAR_UUID: '7A617265-6E61-424C-452D-436861723033', // Write: Tag Scored / Missed
  SCORE_UPDATES_CHAR_UUID: '7A617265-6E61-424C-452D-436861723034', // Notify: Real-time Leaderboard
  CONNECTION_STATUS_CHAR_UUID: '7A617265-6E61-424C-452D-436861723035', // Read / Notify: Ping & Health
} as const;

export const BLE_CONSTRAINTS = {
  MAX_TOURNAMENT_PLAYERS: 4,
  CONNECTION_TIMEOUT_MS: 10000,
  HEARTBEAT_INTERVAL_MS: 2000,
  RECONNECT_ATTEMPTS: 3,
  MAX_MTU_SIZE: 512,
  DEFAULT_MTU_SIZE: 23,
} as const;

export type BleAdapterState =
  'Unknown' | 'Resetting' | 'Unsupported' | 'Unauthorized' | 'PoweredOff' | 'PoweredOn';

export type PeerConnectionState =
  'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'DISCONNECTING' | 'RECONNECTING';

export type BleRole = 'HOST' | 'CLIENT';

export interface BleDiscoveredHost {
  id: string; // Device ID (peripheral UUID on iOS, MAC address on Android)
  name: string;
  rssi: number;
  serviceUuid: string;
  discoveredAt: number;
}

export interface PlayerRegistrationPayload {
  playerId: string;
  nickname: string;
  appVersion: string;
  timestamp: number;
}

export interface RegistrationResponsePayload {
  success: boolean;
  assignedSlot: number;
  sessionId: string;
  totalPlayers: number;
  error?: string;
}

export interface BleTagEventPayload {
  eventId: string;
  sequenceNumber: number;
  shooterId: string;
  targetId: string;
  targetType: 'standard' | 'bonus' | 'hazard';
  timestamp: number;
}

export interface BleScoreUpdatePayload {
  sessionId: string;
  sequenceNumber: number;
  timestamp: number;
  scores: {
    playerId: string;
    nickname: string;
    score: number;
    tagsHit: number;
    accuracy: number;
    rank: number;
  }[];
}

export interface BleAckPayload {
  eventId: string;
  success: boolean;
  timestamp: number;
}

export const ANTI_CHEAT_RULES = {
  MIN_FIRE_INTERVAL_MS: 200, // Maximum 5 shots/second
  MAX_CLOCK_SKEW_MS: 5000, // 5 seconds allowable client clock drift
} as const;

export interface TournamentStartPayload {
  sessionId: string;
  startedAt: number;
  durationSeconds: number;
  participants: { playerId: string; nickname: string }[];
}

export interface TournamentCompletedPayload {
  sessionId: string;
  endedAt: number;
  winnerId: string;
  winnerNickname: string;
  finalScores: {
    playerId: string;
    nickname: string;
    score: number;
    tagsHit: number;
    accuracy: number;
    rank: number;
  }[];
}

export type BlePacketType =
  | 'REGISTRATION_REQUEST'
  | 'REGISTRATION_RESPONSE'
  | 'TOURNAMENT_START'
  | 'GAME_EVENT'
  | 'SCORE_UPDATE'
  | 'TOURNAMENT_COMPLETED'
  | 'HEARTBEAT'
  | 'ACK';

export interface BlePacket<T = unknown> {
  type: BlePacketType;
  version: 1;
  payload: T;
  checksum: number;
}
