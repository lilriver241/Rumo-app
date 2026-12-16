import { createElement } from 'react';
import { Linking, View } from 'react-native';
import { Body, Button } from '@/components/ui';
import { tvEmbed, tvPage } from '@/lib/tradingview';
import { useTheme } from '@/theme';

/** Gráfico avançado do TradingView numa iframe direta: não depende do script deles, que alguns browsers bloqueiam. */
export function TradingView({ symbol, height }: { symbol: string; height: number }) {
  const t = useTheme();
  const src = tvEmbed(symbol, t.bg !== '#ffffff');
  return (
    <View style={{ gap: 10 }}>
      {createElement('iframe', { key: src, src, title: `Gráfico do TradingView: ${symbol}`, allow: 'fullscreen', style: { display: 'block', width: '100%', height, border: 0, borderRadius: 12, backgroundColor: t.surface } })}
      <Button ghost title="Abrir no site do TradingView" onPress={() => Linking.openURL(tvPage(symbol))} />
      <Body mute>Se aparecer um aviso de que o símbolo só existe no TradingView, usa o botão em cima. Alguns ativos europeus têm essa limitação.</Body>
    </View>
  );
}
