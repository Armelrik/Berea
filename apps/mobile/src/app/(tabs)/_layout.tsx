import { Tabs } from 'expo-router/js-tabs';
import { Platform, Text } from 'react-native';

import { Icon, type ModuleIconName } from '@/components/Icon';
import { colors } from '@/theme';

/** Barre inférieure : cinq accès prioritaires (cahier des charges §4.3–4.4). */
const TABS: { name: string; title: string; icon: ModuleIconName; activeIcon?: ModuleIconName }[] = [
  { name: 'index', title: 'Accueil', icon: 'home', activeIcon: 'home-filled' },
  { name: 'bible', title: 'Bible', icon: 'bible' },
  { name: 'meditation', title: 'Méditer', icon: 'meditation' },
  { name: 'assistant', title: 'Assistant', icon: 'assistant' },
  { name: 'communaute', title: 'Communauté', icon: 'community' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          ...(Platform.OS === 'web' ? { height: 68, paddingTop: 6, paddingBottom: 10 } : {}),
        },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarLabel: ({ color }) => (
              <Text numberOfLines={1} style={{ color: String(color), fontSize: 10.5, letterSpacing: -0.2, fontWeight: '600', marginTop: 2 }}>
                {t.title}
              </Text>
            ),
            tabBarIcon: ({ color, focused }) => <Icon name={focused && t.activeIcon ? t.activeIcon : t.icon} size={24} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
