import { Linking, View } from 'react-native';
import { Body, Button } from '@/components/ui';
import { tvPage } from '@/lib/tradingview';

/** Nas apps nativas abre a página do TradingView; na web, tradingview.web.tsx mostra o gráfico aqui. */
export function TradingView({ symbol }: { symbol: string; height: number }) {
  return (
    <View style={{ gap: 10 }}>
      <Body mute>Nesta versão, o gráfico do TradingView abre no browser.</Body>
      <Button ghost title="Abrir no TradingView" onPress={() => Linking.openURL(tvPage(symbol))} />
    </View>
  );
}
