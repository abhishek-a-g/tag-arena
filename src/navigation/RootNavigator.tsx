import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { COLORS } from '../theme/colors';

import { HomeScreen } from '../screens/HomeScreen';
import { BluetoothLobbyScreen } from '../screens/BluetoothLobbyScreen';
import { GameScreen } from '../screens/GameScreen';
import { GameResultsScreen } from '../screens/GameResultsScreen';
import { GameHistoryScreen } from '../screens/GameHistoryScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { HowToPlayScreen } from '../screens/HowToPlayScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator(): React.JSX.Element {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {
          backgroundColor: COLORS.background,
        },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="BluetoothLobby" component={BluetoothLobbyScreen} />
      <Stack.Screen
        name="Game"
        component={GameScreen}
        options={{
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="GameResults"
        component={GameResultsScreen}
        options={{
          gestureEnabled: false,
        }}
      />
      <Stack.Screen name="GameHistory" component={GameHistoryScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="HowToPlay" component={HowToPlayScreen} />
    </Stack.Navigator>
  );
}
