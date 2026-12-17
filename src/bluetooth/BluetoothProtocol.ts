import type {
  BlePacket,
  BlePacketType,
  PlayerRegistrationPayload,
  BleTagEventPayload,
  BleScoreUpdatePayload,
} from './BluetoothTypes';

export class BluetoothProtocol {
  /**
   * Simple Fletcher-16 checksum computation for packet integrity
   */
  public static computeChecksum(data: string): number {
    let sum1 = 0;
    let sum2 = 0;
    for (let i = 0; i < data.length; i++) {
      sum1 = (sum1 + data.charCodeAt(i)) % 255;
      sum2 = (sum2 + sum1) % 255;
    }
    return (sum2 << 8) | sum1;
  }

  /**
   * Serializes a packet payload into a JSON string, attaches checksum, and encodes to Base64
   */
  public static serializePacket<T>(type: BlePacketType, payload: T): string {
    const rawPayload = JSON.stringify(payload);
    const checksum = this.computeChecksum(rawPayload);

    const packet: BlePacket<T> = {
      type,
      version: 1,
      payload,
      checksum,
    };

    const json = JSON.stringify(packet);
    return this.encodeBase64(json);
  }

  /**
   * Decodes a Base64 string, validates checksum and structure, and returns typed BlePacket
   */
  public static deserializePacket<T = unknown>(base64String: string): BlePacket<T> {
    const json = this.decodeBase64(base64String);
    let parsed: BlePacket<T>;

    try {
      parsed = JSON.parse(json) as BlePacket<T>;
    } catch {
      throw new Error('BluetoothProtocol: Malformed JSON packet structure.');
    }

    if (!parsed || typeof parsed !== 'object' || !parsed.type || parsed.version !== 1) {
      throw new Error('BluetoothProtocol: Invalid packet envelope.');
    }

    const payloadString = JSON.stringify(parsed.payload);
    const expectedChecksum = this.computeChecksum(payloadString);

    if (parsed.checksum !== expectedChecksum) {
      throw new Error(
        `BluetoothProtocol: Checksum mismatch (expected ${expectedChecksum}, got ${parsed.checksum}).`
      );
    }

    return parsed;
  }

  public static validateRegistration(payload: unknown): PlayerRegistrationPayload {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid registration payload: expected object.');
    }
    const p = payload as Record<string, unknown>;

    if (typeof p.playerId !== 'string' || p.playerId.trim().length === 0) {
      throw new Error('Invalid registration payload: missing or empty playerId.');
    }
    if (typeof p.nickname !== 'string' || p.nickname.trim().length === 0) {
      throw new Error('Invalid registration payload: missing or empty nickname.');
    }
    if (typeof p.timestamp !== 'number') {
      throw new Error('Invalid registration payload: missing numeric timestamp.');
    }

    return {
      playerId: p.playerId.trim(),
      nickname: p.nickname.trim().slice(0, 16),
      appVersion: typeof p.appVersion === 'string' ? p.appVersion : '1.0.0',
      timestamp: p.timestamp,
    };
  }

  public static validateTagEvent(payload: unknown): BleTagEventPayload {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid tag event payload: expected object.');
    }
    const p = payload as Record<string, unknown>;

    if (typeof p.eventId !== 'string' || p.eventId.length === 0) {
      throw new Error('Invalid tag event: missing eventId.');
    }
    if (typeof p.shooterId !== 'string' || p.shooterId.length === 0) {
      throw new Error('Invalid tag event: missing shooterId.');
    }
    if (typeof p.targetId !== 'string' || p.targetId.length === 0) {
      throw new Error('Invalid tag event: missing targetId.');
    }
    if (!['standard', 'bonus', 'hazard'].includes(p.targetType as string)) {
      throw new Error('Invalid tag event: unknown targetType.');
    }
    if (typeof p.sequenceNumber !== 'number' || typeof p.timestamp !== 'number') {
      throw new Error('Invalid tag event: missing sequenceNumber or timestamp.');
    }

    return {
      eventId: p.eventId,
      sequenceNumber: p.sequenceNumber,
      shooterId: p.shooterId,
      targetId: p.targetId,
      targetType: p.targetType as 'standard' | 'bonus' | 'hazard',
      timestamp: p.timestamp,
    };
  }

  public static validateScoreUpdate(payload: unknown): BleScoreUpdatePayload {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid score update: expected object.');
    }
    const p = payload as Record<string, unknown>;

    if (typeof p.sessionId !== 'string' || !Array.isArray(p.scores)) {
      throw new Error('Invalid score update: missing sessionId or scores array.');
    }

    return {
      sessionId: p.sessionId,
      sequenceNumber: typeof p.sequenceNumber === 'number' ? p.sequenceNumber : 0,
      timestamp: typeof p.timestamp === 'number' ? p.timestamp : Date.now(),
      scores: p.scores.map(s => ({
        playerId: String(s.playerId),
        nickname: String(s.nickname),
        score: Number(s.score) || 0,
        tagsHit: Number(s.tagsHit) || 0,
        accuracy: Number(s.accuracy) || 0,
        rank: Number(s.rank) || 1,
      })),
    };
  }

  private static readonly B64_CHARS =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  public static encodeBase64(str: string): string {
    const utf8Bytes = unescape(encodeURIComponent(str));
    let result = '';
    let i = 0;

    while (i < utf8Bytes.length) {
      const b1 = utf8Bytes.charCodeAt(i++) & 0xff;
      const b2 = i < utf8Bytes.length ? utf8Bytes.charCodeAt(i++) & 0xff : NaN;
      const b3 = i < utf8Bytes.length ? utf8Bytes.charCodeAt(i++) & 0xff : NaN;

      const e1 = b1 >> 2;
      const e2 = ((b1 & 3) << 4) | (isNaN(b2) ? 0 : b2 >> 4);
      const e3 = isNaN(b2) ? 64 : ((b2 & 15) << 2) | (isNaN(b3) ? 0 : b3 >> 6);
      const e4 = isNaN(b3) ? 64 : b3 & 63;

      result +=
        this.B64_CHARS.charAt(e1) +
        this.B64_CHARS.charAt(e2) +
        (e3 === 64 ? '=' : this.B64_CHARS.charAt(e3)) +
        (e4 === 64 ? '=' : this.B64_CHARS.charAt(e4));
    }

    return result;
  }

  public static decodeBase64(base64: string): string {
    const cleanB64 = base64.replace(/[^A-Za-z0-9+/=]/g, '');
    let output = '';
    let i = 0;

    while (i < cleanB64.length) {
      const enc1 = this.B64_CHARS.indexOf(cleanB64.charAt(i++));
      const enc2 = this.B64_CHARS.indexOf(cleanB64.charAt(i++));
      const enc3 = this.B64_CHARS.indexOf(cleanB64.charAt(i++));
      const enc4 = this.B64_CHARS.indexOf(cleanB64.charAt(i++));

      const chr1 = (enc1 << 2) | (enc2 >> 4);
      const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      const chr3 = ((enc3 & 3) << 6) | enc4;

      output += String.fromCharCode(chr1);
      if (enc3 !== 64 && enc3 !== -1 && cleanB64.charAt(i - 2) !== '=') {
        output += String.fromCharCode(chr2);
      }
      if (enc4 !== 64 && enc4 !== -1 && cleanB64.charAt(i - 1) !== '=') {
        output += String.fromCharCode(chr3);
      }
    }

    return decodeURIComponent(escape(output));
  }
}
