import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SettingsProvider } from './src/context/SettingsContext';

export default function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <NavigationContainer>
          <RootNavigator />
          <StatusBar style="light" />
        </NavigationContainer>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
