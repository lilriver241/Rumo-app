import { cash, money } from './format';
import { Operation } from './portfolio';

/** Número curto e estável, tirado do identificador da operação. */
export function ticketNumber(o: Operation): string {
  const tail = o.id.split('-').pop() ?? o.id;
  return `${o.mode === 'simulada' ? 'SIM' : 'REG'}-${o.date.replace(/-/g, '')}-${tail.slice(-5).toUpperCase()}`;
}

export const ticketTotal = (o: Operation) => o.quantity * o.price + (o.side === 'compra' ? o.fees : -o.fees);

export const quantityText = (v: number) => new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 8 }).format(v);

/** Versão em texto, para partilhar. Diz sempre que não é um comprovativo. */
export function ticketText(o: Operation, eur: number | null): string {
  return [
    `Rumo · ${o.mode === 'simulada' ? 'OPERAÇÃO SIMULADA, sem dinheiro real' : 'Registo pessoal'}`,
    `${o.side === 'compra' ? 'Compra' : 'Venda'} de ${o.name} (${o.symbol})`,
    `Data: ${o.date.split('-').reverse().join('/')}`,
    `${quantityText(o.quantity)} a ${money(o.price, o.currency)}`,
    `Custos: ${cash(o.fees, o.currency)}`,
    `${o.side === 'compra' ? 'Total pago' : 'Total recebido'}: ${cash(ticketTotal(o), o.currency)}${eur != null && o.currency !== 'EUR' ? ` (${cash(eur, 'EUR')})` : ''}`,
    `N.º ${ticketNumber(o)}`,
    'Não é um comprovativo de uma corretora.',
  ].join('\n');
}
