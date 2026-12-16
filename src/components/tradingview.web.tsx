import { createElement, useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { Body, Button } from '@/components/ui';
import { tvPage, tvSymbol } from '@/lib/tradingview';
import { useTheme } from '@/theme';

/** Gráfico avançado do TradingView (widget oficial). Só carrega quando a pessoa o abre. */
export function TradingView({ symbol }: { symbol: string }) {
  const t = useTheme();
  const dark = t.bg !== '#ffffff';
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.innerHTML = '<div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>';
    const s = document.createElement('script');
    s.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    s.async = true;
    s.text = JSON.stringify({
      autosize: true,
      symbol: tvSymbol(symbol),
      interval: 'D',
      timezone: 'Europe/Lisbon',
      theme: dark ? 'dark' : 'light',
      backgroundColor: t.bg,
      style: '1',
      locale: 'pt',
      allow_symbol_change: true,
      studies: ['STD;SMA', 'STD;RSI'],
      support_host: 'https://www.tradingview.com',
    });
    s.onerror = () => setFailed(true);
    setFailed(false);
    el.appendChild(s);
    // bloqueadores de anúncios e algumas redes impedem o gráfico: diz em vez de deixar um espaço vazio
    const timer = setTimeout(() => setFailed(!el.querySelector('iframe')), 10_000);
    return () => {
      clearTimeout(timer);
      el.innerHTML = '';
    };
  }, [symbol, dark, t.bg]);
  return (
    <View style={{ gap: 10 }}>
      {createElement('div', { ref: box, className: 'tradingview-widget-container', style: { height: failed ? 0 : 520, width: '100%', overflow: 'hidden' } })}
      {failed ? <Body>O gráfico do TradingView não carregou aqui. Pode ser um bloqueador de conteúdo ou a rede. Abre-o no site deles.</Body> : null}
      <Button ghost title="Abrir no TradingView" onPress={() => Linking.openURL(tvPage(symbol))} />
      <Body mute>Gráfico do TradingView. Alguns ativos europeus só abrem no site deles.</Body>
    </View>
  );
}
