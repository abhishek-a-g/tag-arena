import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SettingsProvider } from './src/context/SettingsContext';
import { initializeDatabase } from './src/database/Database';

export default function App(): React.JSX.Element {
  useEffect(() => {
    initializeDatabase().catch(err => {
      // In development or automated testing, log error
      if (__DEV__) {
        console.warn('Tag Arena SQLite initialization:', err);
      }
    });
  }, []);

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
