import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { Body, Card, Disclosure, H3, LinkRow, Row } from '@/components/ui';
import { pct } from '@/lib/format';
import type { AssetData } from '@/lib/market';
import { daySec, Serie } from '@/lib/portfolio';
import { correlationWord, eurCloses, portfolioRisk } from '@/lib/risk';

const YEARS = 3;
const num = (v: number, d = 2) => v.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Quanto a carteira oscila, quanto a mistura de ativos poupa e como se mexe face ao mundo. */
export function RiskCard({ assets, weights, fx, today, market, name, advanced }: { assets: AssetData[]; weights: Record<string, number>; fx: Serie; today: string; market: string; name: (symbol: string) => string; advanced: boolean }) {
  const key = Object.entries(weights).map(([s, v]) => `${s}:${Math.round(v)}`).join('|');
  const risk = useMemo(() => {
    const series = Object.fromEntries(assets.map((a) => [a.symbol, eurCloses(a.candles, a.currency, fx)]));
    return portfolioRisk(series, weights, series[market] ?? null, daySec(today) - YEARS * 365 * 86400);
    // os pesos entram pela chave, arredondados ao euro, para não recalcular a cada cêntimo dos preços ao vivo
  }, [assets, fx, today, market, key]);
  if (!risk) return null;

  const many = Object.keys(risk.each).length > 1;
  const saved = risk.undiversified - risk.volatility;
  return (
    <Card>
      <H3>Como a carteira oscila</H3>
      <Body>{`Num ano normal, a tua carteira sobe ou desce cerca de ${pct(risk.volatility, 0)}.`}</Body>
      {many ? (
        <Body>
          {saved >= 1
            ? `Se os teus ativos subissem e descessem sempre juntos, seriam ${pct(risk.undiversified, 0)}. Como não se mexem sempre ao mesmo tempo, a mistura poupa-te ${num(saved, 0)} pontos.`
            : 'Os teus ativos mexem-se quase sempre juntos, por isso misturá-los quase não baixa o risco.'}
        </Body>
      ) : null}
      {risk.beta != null ? <Body>{`Quando o mundo (${market.split('.')[0]}) sobe ou desce 1%, a tua carteira costuma mexer ${num(risk.beta, 1)}%.`}</Body> : null}
      {advanced ? (
        <View>
          {many ? (
            <Disclosure title="Que ativos se mexem juntos">
              {risk.pairs.slice(0, 6).map((p) => (
                <Row key={`${p.a}|${p.b}`} left={`${name(p.a)} e ${name(p.b)}: ${correlationWord(p.correlation)}`} right={num(p.correlation)} />
              ))}
              <Body mute>Correlação: +1 sobem e descem sempre juntos, 0 não têm relação, −1 vão em sentidos opostos.</Body>
            </Disclosure>
          ) : null}
          <Disclosure title="Os números">
            <Row left="Volatilidade da carteira" right={pct(risk.volatility)} />
            {many ? <Row left="Sem diversificação" right={pct(risk.undiversified)} /> : null}
            {risk.beta != null ? <Row left={`Beta face ao ${market.split('.')[0]}`} right={num(risk.beta)} /> : null}
            {Object.entries(risk.each).map(([s, v]) => <Row key={s} left={`Volatilidade de ${name(s)}`} right={pct(v)} />)}
            <Body mute>{`Retornos semanais em euros, ${risk.weeks} semanas (até ${YEARS} anos), com os pesos de hoje. Descreve o passado, não garante o futuro.`}</Body>
          </Disclosure>
        </View>
      ) : null}
      <LinkRow title="O que quer isto dizer?" onPress={() => router.push({ pathname: '/aprender/[id]', params: { id: 'covariancia' } })} />
    </Card>
  );
}
