import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { AuthProvider } from '@/contexts/AuthContext';
import { PreferencesProvider } from '@/contexts/PreferencesContext';
import { NotificationProvider } from '@/contexts/NotificationContext';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';

export default function RootLayout() {
  useFrameworkReady();

  useEffect(() => {
    async function checkForUpdates() {
      if (!__DEV__) {
        try {
          console.log('Checking for updates...');
          console.log('Current update ID:', Updates.updateId);
          console.log('Current channel:', Updates.channel);

          const update = await Updates.checkForUpdateAsync();
          console.log('Update check result:', update);

          if (update.isAvailable) {
            console.log('Update available! Fetching...');
            await Updates.fetchUpdateAsync();
            console.log('Update fetched! Reloading...');
            await Updates.reloadAsync();
          } else {
            console.log('No update available');
          }
        } catch (e) {
          console.log('Error checking for updates:', e);
        }
      }
    }
    checkForUpdates();
  }, []);

  return (
    <AuthProvider>
      <PreferencesProvider>
        <NotificationProvider>
          <Stack screenOptions={{ headerShown: false }} initialRouteName="index">
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="auth/sign-in" options={{ headerShown: false }} />
            <Stack.Screen name="auth/sign-up" options={{ headerShown: false }} />
            <Stack.Screen name="auth/verify-email" options={{ headerShown: false }} />
            <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="search-friends"
              options={{
                headerShown: false,
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                headerShown: false,
                presentation: 'modal',
              }}
            />
            <Stack.Screen name="+not-found" />
          </Stack>
          <StatusBar style="auto" />
        </NotificationProvider>
      </PreferencesProvider>
    </AuthProvider>
  );
}
