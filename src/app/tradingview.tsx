import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { AssetPicker } from '@/components/asset-picker';
import { TradingView } from '@/components/tradingview';
import { useMarketIndex } from '@/state/market';
import { useStore } from '@/state/store';

export default function TradingViewEcra() {
  const { height } = useWindowDimensions();
  const { state } = useStore();
  const { data: index } = useMarketIndex();
  const params = useLocalSearchParams<{ symbol?: string }>();
  const [symbol, setSymbol] = useState(params.symbol ?? state.favorites[0] ?? 'VWCE.DE');
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
      {index ? <AssetPicker assets={index.assets} value={symbol} onChange={setSymbol} first={state.favorites} /> : null}
      <TradingView symbol={symbol} height={Math.max(420, height - 230)} />
    </ScrollView>
  );
}
