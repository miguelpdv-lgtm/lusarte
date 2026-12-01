import { volumeUnitPrices } from "@/lib/catalog/volume-discount";
import type { CartLine } from "./types";

type Line = { optionId: number; quantity: number; unitPrice: number; twoForOne?: boolean };

/** Cada par de la misma presentación da una unidad gratis, incluso con notas distintas. */
export function lineTotalsWithTwoForOne(lines: Line[]) {
  const quantities = new Map<number, number>();
  for (const line of lines) {
    if (line.twoForOne) quantities.set(line.optionId, (quantities.get(line.optionId) ?? 0) + line.quantity);
  }
  const seen = new Map<number, number>();
  return lines.map((line) => {
    const quantity = quantities.get(line.optionId);
    if (!line.twoForOne || !quantity) return line.quantity * line.unitPrice;
    const before = seen.get(line.optionId) ?? 0;
    const after = before + line.quantity;
    seen.set(line.optionId, after);
    const free = Math.floor(quantity / 2);
    const savings = free * line.unitPrice;
    const lineSavings = Math.round(savings * after / quantity) - Math.round(savings * before / quantity);
    return line.quantity * line.unitPrice - lineSavings;
  });
}

export function cartLineTotals(lines: CartLine[]) {
  const prices = volumeUnitPrices(lines);
  return lineTotalsWithTwoForOne(lines.map((line, i) => ({ ...line, unitPrice: prices[i] })));
}
