// Bot simulado: segue uma estratégia com dinheiro fictício e preços reais.
// É recalculado do início sempre que a app abre, por isso não precisa de um servidor ligado
// e o resultado é sempre o mesmo para os mesmos preços. Decide no fecho e negoceia na abertura seguinte.
import { AssetData } from './market';
import { OrderCosts, simulateOrder } from './order';
import { daySec, eurRate, Serie, valueAt } from './portfolio';
import { pickSize, quantumPick } from './quantum';
import { eurCloses } from './risk';
import { closedCandles, RuleId, RULES, ruleState } from './strategy';
import { DIVIDEND_TAX } from './tax';

export type Strategy = RuleId | 'mensal' | 'manter' | 'quantico';
export const STRATEGIES: { id: Strategy; label: string; short: string; about: string }[] = [
  { id: 'manter', label: 'Comprar e manter', short: 'Compra uma vez e espera', about: 'Investe tudo no primeiro dia, em partes iguais, e não mexe mais.' },
  { id: 'mensal', label: 'Investir todos os meses', short: 'Compra um pouco por mês', about: 'Divide o dinheiro em 12 partes e compra uma por mês, sem tentar adivinhar. Não vende.' },
  ...RULES.map((r) => ({ id: r.id as Strategy, label: r.label, short: r.short, about: r.about })),
  {
    id: 'quantico',
    label: 'Bot quântico',
    short: 'Escolhe metade dos ativos uma vez por mês',
    about: 'Uma vez por mês, um otimizador de inspiração quântica (o problema escrito como QUBO e resolvido por recozimento simulado) escolhe metade dos ativos, com o melhor equilíbrio entre o que subiram no último ano e o risco de se mexerem juntos. Vende os que saem e compra os que entram, em partes iguais. Corre no telemóvel: não usa um computador quântico verdadeiro.',
  },
];
export const MONTHS = 12;

export interface Bot {
  id: string;
  name: string;
  strategy: Strategy;
  symbols: string[];
  /** Dinheiro fictício (€). */
  capital: number;
  /** Primeiro dia em que pode negociar (AAAA-MM-DD). */
  start: string;
  /** Dia em que foi criado: antes disso é teste do passado. */
  created: string;
  /** Vende tudo e para se perder esta percentagem do capital. 0 desliga. */
  maxLossPct: number;
  /** Vende um ativo que caia esta percentagem desde a compra. 0 desliga. */
  stopPct: number;
  costs: OrderCosts;
  /** A pessoa parou-o neste dia. */
  endedOn: string | null;
}

export interface BotTrade {
  day: number;
  symbol: string;
  name: string;
  currency: string;
  side: 'compra' | 'venda';
  quantity: number;
  price: number;
  totalEur: number;
  reason: string;
  /** Só nas vendas. */
  gainEur?: number;
}

export interface BotPlan {
  symbol: string;
  name: string;
  currency: string;
  side: 'compra' | 'venda';
  /** Estimativa ao último fecho. */
  quantity: number;
  eur: number;
  reason: string;
}

export interface BotPoint {
  day: number;
  value: number;
  hold: number;
}

export interface BotRun {
  points: BotPoint[];
  trades: BotTrade[];
  cash: number;
  positions: { symbol: string; name: string; currency: string; quantity: number; costEur: number; valueEur: number }[];
  /** O que faria na próxima abertura. */
  next: BotPlan[];
  stopped: string | null;
  worstPct: number;
  missing: string[];
}

const dayOf = (sec: number) => Math.floor(sec / 86400) * 86400;

export function runBot(bot: Bot, all: AssetData[], fx: Serie): BotRun {
  const start = daySec(bot.start);
  const end = bot.endedOn ? daySec(bot.endedOn) : Infinity;
  const assets = bot.symbols.flatMap((symbol) => {
    const a = all.find((x) => x.symbol === symbol);
    if (!a || eurRate(a.currency, start, fx) == null) return [];
    const candles = closedCandles(a).filter((c) => dayOf(c[0]) <= end);
    return [
      {
        a,
        candles,
        state: bot.strategy === 'mensal' || bot.strategy === 'manter' || bot.strategy === 'quantico' ? null : ruleState(candles, bot.strategy),
        eur: bot.strategy === 'quantico' ? eurCloses(candles, a.currency, fx) : [],
        at: new Map(candles.map((c, i) => [dayOf(c[0]), i])),
        closes: candles.map((c) => [c[0], c[4]] as [number, number]),
        divs: new Map((a.dividends ?? []).map(([t, v]) => [dayOf(t), v])),
        qty: 0,
        cost: 0,
        entry: 0,
        // depois de um travão, só volta a entrar quando a regra sair e entrar outra vez
        blocked: false,
        monthsDone: 0,
        lastMonth: '',
        holdQty: 0,
      },
    ];
  });
  const n = assets.length;
  const run: BotRun = { points: [], trades: [], cash: bot.capital, positions: [], next: [], stopped: bot.endedOn ? 'Paraste este bot.' : null, worstPct: 0, missing: bot.symbols.filter((s) => !assets.some((x) => x.a.symbol === s)) };
  if (!n) return run;

  const days = [...new Set(assets.flatMap((x) => x.candles.map((c) => dayOf(c[0]))))].filter((d) => d >= start).sort((p, q) => p - q);
  const rate = (x: (typeof assets)[number], d: number) => eurRate(x.a.currency, d, fx)!;
  const worth = (x: (typeof assets)[number], d: number, q: number) => (q ? q * (valueAt(x.closes, d) ?? 0) * rate(x, d) : 0);
  const equity = (d: number) => run.cash + assets.reduce((s, x) => s + worth(x, d, x.qty), 0);
  let holdCash = bot.capital;
  let halted = false;
  let peak = bot.capital;
  const month = (d: number) => new Date(d * 1000).toISOString().slice(0, 7);
  // bot quântico: escolha do mês, feita com os fechos antes do dia `d`
  const k = pickSize(n);
  let pickMonth = '';
  let pickCache: { d: number; chosen: Set<string> | null } = { d: -1, chosen: null };
  const pick = (d: number) => {
    if (pickCache.d !== d) {
      const p = quantumPick(assets.map((x) => x.eur), d, k);
      pickCache = { d, chosen: p ? new Set(p.chosen.map((i) => assets[i].a.symbol)) : null };
    }
    return pickCache.chosen;
  };

  /** O que a estratégia quer para um ativo, sabendo só o que havia até ao fecho `i`. */
  const decide = (x: (typeof assets)[number], i: number, d: number): { side: 'compra' | 'venda'; reason: string; brake?: true } | null => {
    if (halted) return x.qty ? { side: 'venda', reason: `Perda máxima de ${bot.maxLossPct}% atingida`, brake: true } : null;
    if (x.qty && bot.stopPct > 0 && i >= 0 && x.candles[i][4] <= x.entry * (1 - bot.stopPct / 100)) return { side: 'venda', reason: `Caiu ${bot.stopPct}% desde a compra`, brake: true };
    if (bot.strategy === 'manter') return !x.monthsDone && !x.blocked ? { side: 'compra', reason: 'Compra inicial' } : null;
    if (bot.strategy === 'quantico') {
      if (pickMonth === month(d)) return null;
      const chosen = pick(d);
      if (!chosen) return null;
      x.blocked = false;
      if (chosen.has(x.a.symbol)) return x.qty ? null : { side: 'compra', reason: 'O otimizador quântico escolheu-o este mês' };
      return x.qty ? { side: 'venda', reason: 'Saiu da escolha do otimizador quântico' } : null;
    }
    if (bot.strategy === 'mensal') return x.monthsDone < MONTHS && x.lastMonth !== month(d) && !x.blocked ? { side: 'compra', reason: `Compra mensal ${x.monthsDone + 1} de ${MONTHS}` } : null;
    const inside = i >= 0 ? x.state![i] : null;
    if (inside === false) x.blocked = false;
    if (x.qty && inside === false) return { side: 'venda', reason: 'A regra mandou sair' };
    if (!x.qty && inside === true && !x.blocked) return { side: 'compra', reason: 'A regra mandou entrar' };
    return null;
  };
  const budget = (d: number) => (bot.strategy === 'mensal' ? bot.capital / n / MONTHS : equity(d) / (bot.strategy === 'quantico' ? k : n));

  for (const d of days) {
    const open = assets.filter((x) => x.at.has(d));
    for (const x of open) {
      const div = x.divs.get(d);
      const net = (q: number) => q * (div ?? 0) * (1 - DIVIDEND_TAX) * rate(x, d);
      run.cash += net(x.qty);
      holdCash += net(x.holdQty);
    }
    const plans = open.map((x) => ({ x, i: x.at.get(d)!, plan: decide(x, x.at.get(d)! - 1, d) }));
    const slot = budget(d - 86400);
    for (const { x, i, plan } of plans.filter((p) => p.plan?.side === 'venda')) {
      const o = simulateOrder({ side: 'venda', by: 'quantidade', amount: x.qty, price: x.candles[i][1], currency: x.a.currency, rate: rate(x, d), whole: false, costs: bot.costs });
      if (!o) continue;
      run.cash += o.totalEur;
      run.trades.push({ day: d, symbol: x.a.symbol, name: x.a.name, currency: x.a.currency, side: 'venda', quantity: x.qty, price: o.execPrice, totalEur: o.totalEur, reason: plan!.reason, gainEur: o.totalEur - x.cost });
      if (plan!.brake) x.blocked = true;
      x.qty = 0;
      x.cost = 0;
    }
    for (const { x, i, plan } of plans.filter((p) => p.plan?.side === 'compra')) {
      const o = simulateOrder({ side: 'compra', by: 'valor', amount: Math.min(slot, run.cash), price: x.candles[i][1], currency: x.a.currency, rate: rate(x, d), whole: false, costs: bot.costs });
      if (!o) continue;
      run.cash -= o.totalEur;
      x.entry = (x.entry * x.qty + o.execPrice * o.quantity) / (x.qty + o.quantity);
      x.qty += o.quantity;
      x.cost += o.totalEur;
      x.monthsDone++;
      x.lastMonth = month(d);
      run.trades.push({ day: d, symbol: x.a.symbol, name: x.a.name, currency: x.a.currency, side: 'compra', quantity: o.quantity, price: o.execPrice, totalEur: o.totalEur, reason: plan!.reason });
    }
    // termo de comparação: tudo investido no primeiro dia, em partes iguais
    for (const x of open)
      if (!x.holdQty) {
        const o = simulateOrder({ side: 'compra', by: 'valor', amount: bot.capital / n, price: x.candles[x.at.get(d)!][1], currency: x.a.currency, rate: rate(x, d), whole: false, costs: bot.costs });
        if (o) {
          x.holdQty = o.quantity;
          holdCash -= o.totalEur;
        }
      }
    if (bot.strategy === 'quantico' && open.length && pickMonth !== month(d) && pick(d)) pickMonth = month(d);
    const value = equity(d);
    peak = Math.max(peak, value);
    run.worstPct = Math.min(run.worstPct, (value / peak - 1) * 100);
    run.points.push({ day: d, value, hold: holdCash + assets.reduce((s, x) => s + worth(x, d, x.holdQty), 0) });
    if (!halted && bot.maxLossPct > 0 && value <= bot.capital * (1 - bot.maxLossPct / 100)) {
      halted = true;
      run.stopped = `Parou sozinho: perdeu ${bot.maxLossPct}% do capital.`;
    }
  }

  const last = days.length ? days[days.length - 1] : Math.max(...assets.map((x) => dayOf(x.candles[x.candles.length - 1]?.[0] ?? 0)));
  run.positions = assets.filter((x) => x.qty > 0).map((x) => ({ symbol: x.a.symbol, name: x.a.name, currency: x.a.currency, quantity: x.qty, costEur: x.cost, valueEur: worth(x, last, x.qty) }));
  if (!bot.endedOn) {
    // próxima sessão: um dia depois do último fecho, sem antecipar o dia de início
    const nextDay = Math.max(start, last + 86400);
    const slot = budget(last);
    let free = run.cash;
    for (const x of assets) {
      const i = x.candles.length - 1;
      const plan = decide(x, i, nextDay);
      if (!plan || i < 0) continue;
      const price = x.candles[i][4];
      const r = rate(x, last);
      const o = plan.side === 'compra' ? simulateOrder({ side: 'compra', by: 'valor', amount: Math.min(slot, free), price, currency: x.a.currency, rate: r, whole: false, costs: bot.costs }) : null;
      if (plan.side === 'compra' && !o) continue;
      if (o) free -= o.totalEur;
      run.next.push({ symbol: x.a.symbol, name: x.a.name, currency: x.a.currency, side: plan.side, quantity: o ? o.quantity : x.qty, eur: o ? o.totalEur : x.qty * price * r, reason: plan.reason });
    }
  }
  return run;
}

/** Ganho desde que o bot foi criado, separado do teste do passado. Null enquanto não houver uma sessão depois disso. */
export function sinceCreated(bot: Bot, run: BotRun): number | null {
  const c = daySec(bot.created);
  const after = run.points.filter((p) => p.day >= c);
  if (!after.length) return null;
  const before = run.points.filter((p) => p.day < c).at(-1)?.value ?? bot.capital;
  return (after[after.length - 1].value / before - 1) * 100;
}

export const strategyOf = (id: Strategy) => STRATEGIES.find((s) => s.id === id) ?? STRATEGIES[0];

/** Resumo curto para a IA. */
export function describeBot(bot: Bot, run: BotRun): string {
  const p = run.points[run.points.length - 1];
  const pc = (v: number) => `${((v / bot.capital - 1) * 100).toFixed(1)}%`;
  return `Bot "${bot.name}" (simulado): estratégia ${strategyOf(bot.strategy).label}, ativos ${bot.symbols.join(', ')}, desde ${bot.start} (criado a ${bot.created}; antes disso é teste do passado). ${p ? `Resultado ${pc(p.value)}, comprar e manter ${pc(p.hold)}, maior queda ${run.worstPct.toFixed(1)}%, ${run.trades.length} operações.` : 'Ainda sem sessões.'}${run.stopped ? ` ${run.stopped}` : ''}`;
}

/** O mesmo dia, há `years` anos. */
export const yearsBefore = (today: string, years: number) => `${Number(today.slice(0, 4)) - years}${today.slice(4).replace('-02-29', '-02-28')}`;

export interface Comparison {
  strategy: Strategy;
  /** Resultado (%) em 3 anos e no último ano. Null se não houver sessões. */
  long: number | null;
  short: number | null;
  worst: number;
  trades: number;
}

/** Corre todas as estratégias com os mesmos ativos, dinheiro e custos, da que mais rendeu em 3 anos para a que menos rendeu. */
export function compareStrategies(symbols: string[], capital: number, costs: OrderCosts, assets: AssetData[], fx: Serie, today: string): Comparison[] {
  const run = (strategy: Strategy, years: number) => runBot({ id: '', name: '', strategy, symbols, capital, start: yearsBefore(today, years), created: today, maxLossPct: 0, stopPct: 0, costs, endedOn: null }, assets, fx);
  const result = (r: BotRun) => (r.points.length ? (r.points[r.points.length - 1].value / capital - 1) * 100 : null);
  return STRATEGIES.map(({ id }) => {
    const long = run(id, 3);
    return { strategy: id, long: result(long), short: result(run(id, 1)), worst: long.worstPct, trades: long.trades.length };
  }).sort((a, b) => (b.long ?? -Infinity) - (a.long ?? -Infinity));
}

/** Três bots a concorrer desde hoje: as duas formas simples de investir no mundo inteiro e uma regra nos favoritos. */
export function starterBots(favorites: string[], costs: OrderCosts, today: string, stamp: number): Bot[] {
  const base = { capital: 5000, start: today, created: today, stopPct: 0, costs, endedOn: null };
  const picks = favorites.length ? favorites.slice(0, 10) : ['VWCE.DE'];
  return [
    { ...base, id: `${stamp}`, name: 'Mundo, de uma vez', strategy: 'manter', symbols: ['VWCE.DE'], maxLossPct: 0 },
    { ...base, id: `${stamp + 1}`, name: 'Mundo, todos os meses', strategy: 'mensal', symbols: ['VWCE.DE'], maxLossPct: 0 },
    { ...base, id: `${stamp + 2}`, name: 'Favoritos, compra e vende', strategy: 'mm200', symbols: picks, maxLossPct: 25 },
  ];
}
