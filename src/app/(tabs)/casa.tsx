import { Linking, Text, View } from 'react-native';
import { Bar, Big, Body, Card, Fields, H3, Label, NumberField, Row, Screen, Segmented, Toggle } from '@/components/ui';
import { DSTI_LIMIT, MortgageInput, monthsToGoal, RateType, simulateMortgage } from '@/lib/credit';
import { eur, monthYearFromNow, pct } from '@/lib/format';
import { EURIBOR_12M, useStore } from '@/state/store';
import { useTheme } from '@/theme';

export default function House() {
  const t = useTheme();
  const { state, update } = useStore();
  const i = state.mortgage;
  const set = (patch: Partial<MortgageInput>) => update({ mortgage: { ...i, ...patch } });
  const r = simulateMortgage(i);
  const fixed = i.rateType === 'fixed';
  const months = monthsToGoal(r.cashTotal, state.saved, state.monthlySaving);

  const dstiNote =
    r.dsti > DSTI_LIMIT
      ? `Acima de ${DSTI_LIMIT}%, a referência do Banco de Portugal. O banco vai pedir mais entrada ou mais prazo.`
      : r.dsti > 35
        ? `Dentro da referência de ${DSTI_LIMIT}%, mas com pouca margem se a Euribor subir.`
        : 'Folgada: abaixo de 35% do rendimento.';

  return (
    <Screen kicker="Simulador de crédito habitação" title="Quanto pagas por mês, e quanto custa tudo">
      <Card>
        <Big size={44}>{eur(r.payment, 2)}</Big>
        <Body mute>
          Prestação de {eur(r.loan)} a {i.years} anos, TAN {pct(r.nominalRate, 2)}. Com seguros: {eur(r.paymentWithInsurance, 2)}/mês.
        </Body>
        {r.scenarios.length ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            {r.scenarios.map((s) => (
              <View key={s.delta} style={{ flex: 1, borderRadius: 12, padding: 10, alignItems: 'center', backgroundColor: s.delta === 0 ? t.brand : t.surface }}>
                <Text style={{ fontSize: 12, color: s.delta === 0 ? t.bg : t.mute }}>{s.delta === 0 ? 'Euribor atual' : `Euribor ${s.delta > 0 ? '+1' : '−1'} p.p.`}</Text>
                <Text style={{ fontWeight: '700', color: s.delta === 0 ? t.bg : t.ink, fontVariant: ['tabular-nums'] }}>{eur(s.payment)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        <Card style={{ flexGrow: 1, flexBasis: 220 }}>
          <Label>Taxa de esforço</Label>
          <Text style={{ color: r.dsti > DSTI_LIMIT ? t.warn : t.ink, fontSize: 26, fontWeight: '600' }}>{pct(r.dsti)}</Text>
          <Bar value={(r.dsti / 60) * 100} over={r.dsti > DSTI_LIMIT} />
          <Body mute>{dstiNote}</Body>
        </Card>
        <Card style={{ flexGrow: 1, flexBasis: 220 }}>
          <Label>TAN · TAEG</Label>
          <Text style={{ color: t.ink, fontSize: 26, fontWeight: '600' }}>
            {pct(r.nominalRate, 2)} · {pct(r.apr, 2)}
          </Text>
          <Body mute>Montante total a pagar (MTIC): {eur(r.totalCost)}. TAEG estimada com seguros, comissões e Imposto do Selo do crédito.</Body>
        </Card>
      </View>

      <Card>
        <H3>Os teus dados</H3>
        <Segmented<RateType>
          value={i.rateType}
          onChange={(v) => set({ rateType: v, baseRate: v === 'fixed' ? 3.4 : Math.round(EURIBOR_12M.value * 100) / 100 })}
          options={[{ value: 'variable', label: 'Taxa variável' }, { value: 'fixed', label: 'Taxa fixa' }]}
        />
        <Fields>
          <NumberField label="Preço da casa" suffix="€" value={i.price} onChange={(v) => set({ price: v })} />
          <NumberField label="Financiamento" suffix="%" value={i.financingPct} onChange={(v) => set({ financingPct: Math.min(100, v) })} />
          <NumberField label="Prazo" suffix="anos" value={i.years} onChange={(v) => set({ years: Math.min(40, v) })} />
          <NumberField label={fixed ? 'Taxa fixa (TAN)' : 'Euribor 12 meses'} suffix="%" value={i.baseRate} onChange={(v) => set({ baseRate: v })} />
          <NumberField label="Spread" suffix="%" value={i.spread} disabled={fixed} onChange={(v) => set({ spread: v })} />
          <NumberField label="Seguros" suffix="€/mês" value={i.insuranceMonthly} onChange={(v) => set({ insuranceMonthly: v })} />
          <NumberField label="Comissões iniciais" suffix="€" value={i.bankFees} onChange={(v) => set({ bankFees: v })} />
          <NumberField label="Rendimento líquido do agregado" suffix="€/mês" value={i.householdIncome} onChange={(v) => set({ householdIncome: v })} />
          <NumberField label="Outras prestações" suffix="€/mês" value={i.otherDebtMonthly} onChange={(v) => set({ otherDebtMonthly: v })} />
        </Fields>
        <Toggle label="Tenho até 35 anos e é a primeira habitação própria permanente" value={i.young} onChange={(v) => set({ young: v })} />
        <Body mute>
          Euribor 12 meses de {pct(EURIBOR_12M.value, 3)} no fecho de {EURIBOR_12M.asOf}.{' '}
          <Text style={{ color: t.brand }} onPress={() => Linking.openURL(EURIBOR_12M.source)}>
            Fonte
          </Text>
          . Spread, seguros e comissões são exemplos: troca pelos valores da tua FINE.
        </Body>
      </Card>

      <Card>
        <H3>Dinheiro necessário na escritura</H3>
        {r.cashNeeded.map((c) => (
          <Row key={c.label} left={c.note ? `${c.label} (${c.note})` : c.label} right={eur(c.value)} />
        ))}
        <Row strong left="Total" right={eur(r.cashTotal)} />
      </Card>

      <Card>
        <H3>Plano para juntar este valor</H3>
        <Fields>
          <NumberField label="Já tenho poupado" suffix="€" value={state.saved} onChange={(v) => update({ saved: v })} />
          <NumberField label="Consigo poupar por mês" suffix="€" value={state.monthlySaving} onChange={(v) => update({ monthlySaving: v })} />
        </Fields>
        <Bar value={(state.saved / r.cashTotal) * 100} />
        <Row left="Faltam" right={eur(Math.max(0, r.cashTotal - state.saved))} />
        <Row
          left="Data prevista"
          right={months === 0 ? 'Já tens o valor' : Number.isFinite(months) ? `${monthYearFromNow(months)} (${months} meses)` : 'Define a poupança mensal'}
        />
        {Number.isFinite(months) && months > 12 && months <= 60 ? (
          <Body mute>Com um horizonte de {months} meses, a entrada costuma ficar em produtos de risco baixo e com liquidez. Compara-os no separador Poupar.</Body>
        ) : null}
      </Card>

      <Body mute>
        Cálculo informativo com as regras de 2026: IMT de habitação própria permanente no Continente, Imposto do Selo de 0,8% na compra e 0,6% no crédito, isenção jovem até 330 539 €. Não substitui a proposta do banco.
      </Body>
    </Screen>
  );
}
