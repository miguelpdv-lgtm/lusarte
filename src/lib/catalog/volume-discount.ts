import { z } from "zod";

export const volumeDiscountSchema = z.object({
  kind: z.enum(["wax", "jars"]),
  fiveKg: z.number().int().min(0).max(99),
  tenKg: z.number().int().min(0).max(99),
  dozen: z.number().int().min(0).max(99),
  measures: z.record(z.string(), z.number().int().min(0).max(100_000)),
});

export type VolumeDiscount = z.infer<typeof volumeDiscountSchema>;
export type VolumeOffer = { measure: number; tiers: { minimum: number; percent: number; label: string }[] };

export function discountKind(category: string | null) {
  if (category === "ceras-y-aditivos") return "wax";
  if (category === "recipientes-y-empaques") return "jars";
  return null;
}

export function volumeOffer(config: VolumeDiscount | null, optionId: number): VolumeOffer | undefined {
  const measure = config?.measures[optionId];
  if (!config || !measure) return;
  const tiers = config.kind === "wax"
    ? [
        { minimum: 5000, percent: config.fiveKg, label: "5 kg" },
        { minimum: 10000, percent: config.tenKg, label: "10 kg" },
      ]
    : [{ minimum: 12, percent: config.dozen, label: "1 docena" }];
  const active = tiers.filter((tier) => tier.percent > 0);
  if (active.length) return { measure, tiers: active };
}

/** Suma presentaciones del mismo producto y aplica el mejor tramo alcanzado a las unidades elegibles. */
export function volumeUnitPrices(lines: readonly { slug: string; price: number; quantity: number; offer?: VolumeOffer }[]) {
  const measures = new Map<string, number>();
  for (const { slug, offer, quantity } of lines) {
    if (offer) measures.set(slug, (measures.get(slug) ?? 0) + offer.measure * quantity);
  }
  return lines.map(({ slug, price, offer }) => {
    const total = measures.get(slug) ?? 0;
    const percent = offer?.tiers.reduce((best, tier) => total >= tier.minimum ? Math.max(best, tier.percent) : best, 0) ?? 0;
    return percent ? Math.max(1, Math.round(price * (100 - percent) / 100)) : price;
  });
}
