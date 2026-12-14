import { Linking, Text, View } from 'react-native';
import { ChartCaption, LineChart, StackedBars } from '@/components/charts';
import { Bar, Big, Body, Card, Disclosure, Fields, H3, Label, NumberField, Row, Screen, Segmented, Toggle } from '@/components/ui';
import { DSTI_LIMIT, MortgageInput, monthsToGoal, RateType, simulateMortgage } from '@/lib/credit';
import { eur, monthYearFromNow, pct } from '@/lib/format';
import { amortizationByYear, amortizeVsInvest } from '@/lib/plan';
import { EURIBOR_12M, EURIBOR_12M_2026, useStore } from '@/state/store';
import { useTheme } from '@/theme';

export default function House() {
  const t = useTheme();
  const { state, update } = useStore();
  const i = state.mortgage;
  const set = (patch: Partial<MortgageInput>) => update({ mortgage: { ...i, ...patch } });
  const r = simulateMortgage(i);
  const fixed = i.rateType === 'fixed';
  const months = monthsToGoal(r.cashTotal, state.saved, state.monthlySaving);
  const schedule = amortizationByYear(r.loan, r.nominalRate, r.months);
  const totalInterest = schedule.reduce((a, y) => a + y.interest, 0);
  const half = schedule.findIndex((y) => y.principal > y.interest);
  const ex = state.extra;
  const product = state.products.find((p) => p.id === ex.productId) ?? state.products[state.products.length - 1];
  const avi = amortizeVsInvest({ balance: r.loan, annualRatePct: r.nominalRate, monthsLeft: r.months, amount: ex.amount, years: ex.years, commissionPct: ex.commissionPct, product });
  const setExtra = (patch: Partial<typeof ex>) => update({ extra: { ...ex, ...patch } });
  const months26 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  const dstiNote =
    r.dsti > DSTI_LIMIT
      ? `Acima de ${DSTI_LIMIT}%, a referência do Banco de Portugal. O banco vai pedir mais entrada ou mais prazo.`
      : r.dsti > 35
        ? `Dentro da referência de ${DSTI_LIMIT}%, mas com pouca margem se a Euribor subir.`
        : 'Folgada: abaixo de 35% do rendimento.';

  return (
    <Screen kicker="Simulador de crédito habitação" title={`Prestação de ${eur(r.paymentWithInsurance)} por mês`}>
      <Card>
        <H3>A tua casa</H3>
        <Fields>
          <NumberField label="Preço da casa" suffix="€" value={i.price} onChange={(v) => set({ price: v })} />
          <NumberField label="Entrada" suffix="%" value={100 - i.financingPct} onChange={(v) => set({ financingPct: Math.max(0, Math.min(100, 100 - v)) })} hint={`${eur(i.price - r.loan)} · o banco empresta ${eur(r.loan)}`} />
        </Fields>
        <Fields>
          <NumberField label="Prazo" suffix="anos" value={i.years} onChange={(v) => set({ years: Math.min(40, v) })} />
          <NumberField label="Rendimento líquido do agregado" suffix="€/mês" value={i.householdIncome} onChange={(v) => set({ householdIncome: v })} />
        </Fields>
        <Disclosure title="Mais opções: taxa, spread, seguros, IMT jovem">
          <Segmented<RateType>
            value={i.rateType}
            onChange={(v) => set({ rateType: v, baseRate: v === 'fixed' ? 3.4 : Math.round(EURIBOR_12M.value * 100) / 100 })}
            options={[{ value: 'variable', label: 'Taxa variável' }, { value: 'fixed', label: 'Taxa fixa' }]}
          />
          <Fields>
            <NumberField label={fixed ? 'Taxa fixa (TAN)' : 'Euribor 12 meses'} suffix="%" value={i.baseRate} onChange={(v) => set({ baseRate: v })} />
            <NumberField label="Spread" suffix="%" value={i.spread} disabled={fixed} onChange={(v) => set({ spread: v })} />
          </Fields>
          <Fields>
            <NumberField label="Seguros" suffix="€/mês" value={i.insuranceMonthly} onChange={(v) => set({ insuranceMonthly: v })} />
            <NumberField label="Comissões iniciais" suffix="€" value={i.bankFees} onChange={(v) => set({ bankFees: v })} />
          </Fields>
          <Fields>
            <NumberField label="Outras prestações" suffix="€/mês" value={i.otherDebtMonthly} onChange={(v) => set({ otherDebtMonthly: v })} />
            <NumberField label="Escritura e registos" suffix="€" value={i.deedCosts} onChange={(v) => set({ deedCosts: v })} />
          </Fields>
          <Toggle label="Tenho até 35 anos e é a primeira habitação própria permanente" value={i.young} onChange={(v) => set({ young: v })} />
          <Body mute>
            Euribor 12 meses de {pct(EURIBOR_12M.value, 3)} no fecho de {EURIBOR_12M.asOf}.{' '}
            <Text style={{ color: t.brand }} onPress={() => Linking.openURL(EURIBOR_12M.source)}>
              Fonte
            </Text>
            . Spread, seguros e comissões são exemplos: troca pelos valores da proposta do banco (FINE).
          </Body>
        </Disclosure>
      </Card>
      <Card>
        <Label>Prestação mensal com seguros</Label>
        <Big size={44}>{eur(r.paymentWithInsurance, 2)}</Big>
        <Body mute>
          Empréstimo de {eur(r.loan)} a {i.years} anos, TAN {pct(r.nominalRate, 2)}. Sem seguros: {eur(r.payment, 2)}.
        </Body>
        {r.scenarios.length ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            {r.scenarios.map((s) => (
              <View key={s.delta} style={{ flex: 1, borderRadius: 12, padding: 10, alignItems: 'center', backgroundColor: s.delta === 0 ? t.brand : t.surface }}>
                <Text style={{ fontSize: 12, color: s.delta === 0 ? t.bg : t.mute }}>{s.delta === 0 ? 'Euribor atual' : `Euribor ${s.delta > 0 ? '+1' : '−1'} p.p.`}</Text>
                <Text style={{ fontWeight: '700', color: s.delta === 0 ? t.bg : t.ink, fontVariant: ['tabular-nums'] }}>{eur(s.payment + i.insuranceMonthly)}</Text>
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


      {!fixed ? (
        <Card>
          <H3>A Euribor 12 meses subiu 1,1 p.p. em 2026</H3>
          <LineChart
            height={170}
            yMin={2}
            yFormat={(v) => pct(v, 1)}
            series={[{ label: `${pct(EURIBOR_12M_2026[11], 2)} em dez`, values: EURIBOR_12M_2026, color: t.brand }]}
            xLabels={[0, 5, 11].map((i) => ({ index: i, label: months26[i] }))}
          />
          <ChartCaption>
            Fecho de cada mês de 2026. Com o teu empréstimo, cada 1 p.p. de Euribor muda a prestação em cerca de {eur((r.scenarios[2]?.payment ?? 0) - r.payment)}.
          </ChartCaption>
        </Card>
      ) : null}

      <Card>
        <H3>{`Pagas ${eur(totalInterest)} de juros em ${i.years} anos`}</H3>
        <StackedBars
          rows={schedule.map((y) => ({ label: String(y.year), a: y.principal, b: y.interest }))}
          a={{ label: 'Capital', color: t.brand }}
          b={{ label: 'Juros', color: t.warn }}
        />
        <ChartCaption>
          Pago por ano, à taxa atual. {half > 0 ? `Só a partir do ano ${half + 1} pagas mais capital do que juros, por isso amortizar cedo poupa mais.` : 'Pagas mais capital do que juros desde o início.'}
        </ChartCaption>
      </Card>

      <Card>
        <H3>Amortizar ou investir?</H3>
        <Fields>
          <NumberField label="Valor extra" suffix="€" value={ex.amount} onChange={(v) => setExtra({ amount: v })} />
          <NumberField label="Horizonte" suffix="anos" value={ex.years} onChange={(v) => setExtra({ years: Math.max(1, Math.min(40, v)) })} />
          <NumberField label="Comissão de amortização" suffix="%" value={ex.commissionPct} onChange={(v) => setExtra({ commissionPct: v })} />
        </Fields>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
          {[
            { k: 'Amortizar', v: avi.amortizeValue, note: `Garantido. Prestação desce ${eur(avi.oldPayment - avi.newPayment, 2)}/mês e poupas ${eur(avi.interestSaved)} de juros até ao fim.` },
            { k: `Investir em ${product.name}`, v: avi.investValue, note: `Hipótese de ${pct(product.grossReturnPct, 1)} brutos/ano, com risco ${product.risk} em 7, depois de custos e impostos.` },
          ].map((o) => {
            const win = o.v >= Math.max(avi.amortizeValue, avi.investValue);
            return (
              <View key={o.k} style={{ flexGrow: 1, flexBasis: 220, borderRadius: 12, padding: 14, gap: 4, backgroundColor: win ? t.brand : t.surface }}>
                <Text style={{ color: win ? t.bg : t.mute, fontSize: 13 }}>{o.k}</Text>
                <Text style={{ color: win ? t.bg : t.ink, fontSize: 24, fontWeight: '700' }}>{eur(o.v)}</Text>
                <Text style={{ color: win ? t.bg : t.mute, fontSize: 13, lineHeight: 18 }}>{o.note}</Text>
              </View>
            );
          })}
        </View>
        <Body mute>
          {`Valor em ${ex.years} anos de ${eur(ex.amount)}. Investir só compensa se render mais de ${pct(avi.breakEvenGrossPct, 1)} brutos por ano, de forma consistente. Amortizar é um ganho certo igual à TAN; investir não tem garantia.`}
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
