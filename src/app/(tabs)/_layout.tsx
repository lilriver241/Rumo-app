import { Redirect, Tabs } from 'expo-router';
import { useStore } from '@/state/store';
import { FlagIcon, GrowIcon, HomeIcon, HouseIcon, WalletIcon } from '@/components/icons';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const t = useTheme();
  const { state, loaded } = useStore();
  if (!loaded) return null;
  if (!state.onboarded) return <Redirect href="/bem-vindo" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.brand,
        tabBarInactiveTintColor: t.mute,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.rule },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color }) => <HomeIcon color={color} /> }} />
      <Tabs.Screen name="orcamento" options={{ title: 'Orçamento', tabBarIcon: ({ color }) => <WalletIcon color={color} /> }} />
      <Tabs.Screen name="casa" options={{ title: 'Casa', tabBarIcon: ({ color }) => <HouseIcon color={color} /> }} />
      <Tabs.Screen name="metas" options={{ title: 'Metas', tabBarIcon: ({ color }) => <FlagIcon color={color} /> }} />
      <Tabs.Screen name="poupar" options={{ title: 'Poupar', tabBarIcon: ({ color }) => <GrowIcon color={color} /> }} />
    </Tabs>
  );
}
