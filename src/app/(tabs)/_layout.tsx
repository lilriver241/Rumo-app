import { router, Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BotIcon, ChatIcon, PortfolioIcon, SearchIcon, SwapIcon } from '@/components/icons';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

function TradeButton() {
  const t = useTheme();
  const { state } = useStore();
  const sim = state.account === 'simulada';
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable
        onPress={() => (sim ? router.push('/simular') : router.push({ pathname: '/nova-operacao', params: { mode: 'real' } }))}
        accessibilityRole="button"
        accessibilityLabel={sim ? 'Comprar ou vender na conta de treino' : 'Registar operação'}
        style={({ pressed }) => ({ width: 44, height: 32, borderRadius: 16, backgroundColor: t.brand, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
      >
        <SwapIcon color={t.bg} size={20} />
      </Pressable>
      <Text style={{ color: t.mute, fontSize: 11, fontWeight: '600', marginTop: 2 }}>{sim ? 'Comprar' : 'Registar'}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { loaded } = useStore();
  if (!loaded) return null;
  const bottom = Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: t.bg },
        tabBarActiveTintColor: t.ink,
        tabBarInactiveTintColor: t.mute,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.rule, height: 58 + bottom, paddingTop: 6, paddingBottom: bottom },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Carteira', tabBarIcon: ({ color }) => <PortfolioIcon color={color} /> }} />
      <Tabs.Screen name="mercados" options={{ title: 'Mercados', tabBarIcon: ({ color }) => <SearchIcon color={color} /> }} />
      <Tabs.Screen name="negociar" options={{ title: 'Negociar', tabBarButton: () => <TradeButton /> }} />
      <Tabs.Screen name="bot" options={{ title: 'Bots', tabBarIcon: ({ color }) => <BotIcon color={color} /> }} />
      <Tabs.Screen name="conselheiro" options={{ title: 'Perguntar', tabBarIcon: ({ color }) => <ChatIcon color={color} /> }} />
    </Tabs>
  );
}
