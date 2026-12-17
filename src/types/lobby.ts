export type LobbyMode = 'host' | 'join';

export type ConnectionStatus =
  'DISCONNECTED' | 'SCANNING' | 'CONNECTING' | 'ADVERTISING' | 'CONNECTED';

export interface LobbyPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  pingMs: number;
  avatarSeed: string;
}
