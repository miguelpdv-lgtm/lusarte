"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { CATALOG_TAG, loadProducts } from "@/lib/catalog/queries";
import { discountAmount } from "@/lib/shop/coupon";
import { db, schema } from "@/lib/db";

const discountForm = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("percent"), amount: z.coerce.number().int().min(1).max(99) }),
  z.object({ kind: z.literal("fixed"), amount: z.coerce.number().int().min(1).max(2_147_483_647) }),
]);

export type CouponFormState = { code?: string; error?: string };

export async function createCoupon(_state: CouponFormState, form: FormData): Promise<CouponFormState> {
  await requireAdmin();
  const input = discountForm.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Indica un porcentaje entero de 1 a 99, un monto entero en pesos." };

  const code = randomBytes(10).toString("hex").toUpperCase();
  const coupon = input.data;
  try {
    await db.insert(schema.coupons).values({
      code,
      kind: coupon.kind,
      amount: coupon.amount,
    });
  } catch (error) {
    console.error("No se pudo crear el cupón:", error);
    return { error: "No se pudo crear el cupón. Recarga la página e inténtalo de nuevo." };
  }
  revalidatePath("/admin/descuentos");
  return { code };
}

type PromotionState = { error?: string; saved?: boolean };

export async function setTwoForOne(_state: PromotionState, form: FormData): Promise<PromotionState> {
  await requireAdmin();
  const productId = z.coerce.number().int().positive().safeParse(form.get("productId"));
  const enabled = form.get("enabled");
  if (!productId.success || (enabled !== "true" && enabled !== "false")) return { error: "Selecciona un producto." };
  const [result] = await db.update(schema.products).set({ twoForOne: enabled === "true" }).where(eq(schema.products.id, productId.data));
  if (!result.affectedRows) return { error: "El producto ya no existe." };
  updateTag(CATALOG_TAG);
  revalidatePath("/admin/descuentos");
  return { saved: true };
}

export async function setProductSale(_state: PromotionState, form: FormData): Promise<PromotionState> {
  await requireAdmin();
  const productId = z.coerce.number().int().positive().safeParse(form.get("productId"));
  const operation = form.get("operation");
  if (!productId.success || (operation !== "save" && operation !== "disable")) return { error: "Selecciona un producto." };

  let sale = null;
  if (operation === "save") {
    const parsed = discountForm.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: "Indica un porcentaje entero de 1 a 99 o un monto entero en pesos." };
    const product = (await loadProducts()).find(({ id }) => id === productId.data);
    if (!product) return { error: "El producto ya no existe." };
    const options = product.options.filter((option) => !option.hidden && option.price > 0);
    const invalid = options.find((option) => discountAmount(parsed.data, option.price) >= option.price);
    if (invalid) return { error: `El descuento debe ser menor que el precio de «${invalid.name}».` };
    if (!options.length) return { error: "Este producto necesita una presentación con precio." };
    sale = parsed.data;
  }

  const [result] = await db.update(schema.products)
    .set({ saleKind: sale?.kind ?? null, saleAmount: sale?.amount ?? null })
    .where(eq(schema.products.id, productId.data));
  if (!result.affectedRows) return { error: "El producto ya no existe." };
  updateTag(CATALOG_TAG);
  revalidatePath("/admin/descuentos");
  return { saved: true };
}
