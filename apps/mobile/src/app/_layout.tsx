import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { DrawerProvider } from '@/components/Drawer';
import { SplashOverlay } from '@/components/SplashOverlay';
import { SessionProvider } from '@/lib/session';
import { StoreProvider, useStore } from '@/lib/store';
import { SyncProvider } from '@/lib/sync';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const { ready } = useStore();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy }}>
      <StatusBar style="light" />
      <DrawerProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </DrawerProvider>
      <SplashOverlay ready={ready} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <SessionProvider>
        <SyncProvider>
          <Shell />
        </SyncProvider>
      </SessionProvider>
    </StoreProvider>
  );
}
