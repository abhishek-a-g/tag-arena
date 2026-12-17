import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { GameResultData } from './game';
import type { LobbyMode } from './lobby';

export type RootStackParamList = {
  Home: undefined;
  BluetoothLobby: { mode?: LobbyMode } | undefined;
  Game: { matchDuration?: number; maxPlayers?: number; matchId?: string } | undefined;
  GameResults: { results: GameResultData };
  GameHistory: undefined;
  Settings: undefined;
  HowToPlay: undefined;
};

export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type BluetoothLobbyScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'BluetoothLobby'
>;
export type GameScreenProps = NativeStackScreenProps<RootStackParamList, 'Game'>;
export type GameResultsScreenProps = NativeStackScreenProps<RootStackParamList, 'GameResults'>;
export type GameHistoryScreenProps = NativeStackScreenProps<RootStackParamList, 'GameHistory'>;
export type SettingsScreenProps = NativeStackScreenProps<RootStackParamList, 'Settings'>;
export type HowToPlayScreenProps = NativeStackScreenProps<RootStackParamList, 'HowToPlay'>;
