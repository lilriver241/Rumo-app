import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '@/state/store';
import { useTheme } from '@/theme';

function Navigator() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShadowVisible: false, headerTintColor: t.brand, headerStyle: { backgroundColor: t.bg }, headerTitleStyle: { color: t.ink }, contentStyle: { backgroundColor: t.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="bem-vindo" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="nova-despesa" options={{ presentation: 'modal', title: 'Novo registo' }} />
      <Stack.Screen name="nova-operacao" options={{ presentation: 'modal', title: 'Registar operação' }} />
      <Stack.Screen name="simular" options={{ title: 'Simulador de compra' }} />
      <Stack.Screen name="ticket/[id]" options={{ title: 'Ticket' }} />
      <Stack.Screen name="copia" options={{ title: 'Cópia de segurança' }} />
      <Stack.Screen name="ativo/[symbol]" options={{ title: '' }} />
      <Stack.Screen name="ia" options={{ title: 'Assistente de IA' }} />
      <Stack.Screen name="aprender/[id]" options={{ title: 'Aprender' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <Navigator />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
