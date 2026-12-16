import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MarketProvider } from '@/state/market';
import { StoreProvider } from '@/state/store';
import { useTheme } from '@/theme';

function Navigator() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerTintColor: t.brand, headerStyle: { backgroundColor: t.bg }, headerTitleStyle: { color: t.ink }, contentStyle: { backgroundColor: t.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="nova-operacao" options={{ presentation: 'modal', title: 'Registar operação' }} />
      <Stack.Screen name="simular" options={{ title: 'Comprar ou vender' }} />
      <Stack.Screen name="ticket/[id]" options={{ title: 'Ticket' }} />
      <Stack.Screen name="definicoes" options={{ title: 'Definições' }} />
      <Stack.Screen name="ao-vivo" options={{ title: 'Preços ao vivo' }} />
      <Stack.Screen name="copia" options={{ title: 'Cópia de segurança' }} />
      <Stack.Screen name="ativo/[symbol]" options={{ title: '' }} />
      <Stack.Screen name="ia" options={{ title: 'Assistente de IA' }} />
      <Stack.Screen name="aprender/index" options={{ title: '' }} />
      <Stack.Screen name="sinais" options={{ title: '' }} />
      <Stack.Screen name="tradingview" options={{ title: 'TradingView' }} />
      <Stack.Screen name="bot/comparar" options={{ title: 'Comparar estratégias' }} />
      <Stack.Screen name="bot/novo" options={{ title: 'Criar bot' }} />
      <Stack.Screen name="bot/[id]" options={{ title: 'Bot' }} />
      <Stack.Screen name="aprender/[id]" options={{ title: 'Aprender' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <MarketProvider>
          <Navigator />
        </MarketProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
