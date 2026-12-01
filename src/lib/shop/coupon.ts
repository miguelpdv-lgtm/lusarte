export const COUPON_CODE = /^[A-Z0-9-]{8,32}$/;
export const normalizeCoupon = (value: string) => value.trim().toUpperCase();

type PricedLine = { quantity: number; unitPrice: number };

export type Discount = { kind: "percent" | "fixed"; amount: number };

export function discountAmount(discount: Discount, price: number) {
  return discount.kind === "fixed" ? discount.amount : Math.round(price * discount.amount / 100);
}

export function couponDiscount(coupon: Discount, lines: PricedLine[]) {
  return discountAmount(coupon, lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0));
}

/** Conserva las cantidades y los pesos enteros al registrar el pedido y su remisión. */
export function splitChargedItems<T extends PricedLine>(lines: T[], totals: number[]): T[] {
  return lines.flatMap((line, i) => {
    const unitPrice = Math.floor(totals[i] / line.quantity);
    const remainder = totals[i] % line.quantity;
    const lower = { ...line, unitPrice, quantity: line.quantity - remainder };
    return remainder ? [lower, { ...line, unitPrice: unitPrice + 1, quantity: remainder }] : [lower];
  });
}

export function distributeCoupon<T extends PricedLine>(lines: T[], discount: number): T[] {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  let cumulative = 0;
  let applied = 0;
  const totals = lines.map((line) => {
    const lineTotal = line.unitPrice * line.quantity;
    cumulative += lineTotal;
    const allocated = Math.round(discount * (cumulative / subtotal));
    const net = lineTotal - (allocated - applied);
    applied = allocated;
    return net;
  });
  return splitChargedItems(lines, totals);
}
