import { Redirect, Tabs, router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { FlagIcon, GrowIcon, HomeIcon, HouseIcon, WalletIcon } from '@/components/icons';
import { useTheme } from '@/theme';

function AddButton() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Pressable
        onPress={() => router.push('/nova-despesa')}
        accessibilityRole="button"
        accessibilityLabel="Registar despesa ou receita"
        style={({ pressed }) => ({
          marginTop: -18,
          width: 58,
          height: 58,
          borderRadius: 29,
          backgroundColor: t.brand,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 4,
          borderColor: t.bg,
          transform: [{ scale: pressed ? 0.94 : 1 }],
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
          elevation: 4,
        })}
      >
        <Text style={{ color: t.bg, fontSize: 30, lineHeight: 32, fontWeight: '500' }}>+</Text>
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { state, loaded } = useStore();
  if (!loaded) return null;
  if (!state.onboarded) return <Redirect href="/bem-vindo" />;
  const bottom = Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.brand,
        tabBarInactiveTintColor: t.mute,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.rule, height: 58 + bottom, paddingTop: 6, paddingBottom: bottom },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: ({ color }) => <HomeIcon color={color} /> }} />
      <Tabs.Screen name="orcamento" options={{ title: 'Gastos', tabBarIcon: ({ color }) => <WalletIcon color={color} /> }} />
      <Tabs.Screen name="registar" options={{ title: 'Registar', tabBarButton: () => <AddButton /> }} />
      <Tabs.Screen name="casa" options={{ title: 'Casa', tabBarIcon: ({ color }) => <HouseIcon color={color} /> }} />
      <Tabs.Screen name="metas" options={{ title: 'Metas', tabBarIcon: ({ color }) => <FlagIcon color={color} /> }} />
      <Tabs.Screen name="poupar" options={{ title: 'Investir', tabBarIcon: ({ color }) => <GrowIcon color={color} /> }} />
    </Tabs>
  );
}
