import { asc, desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/session";
import { db, schema } from "@/lib/db";
import { formatCOP } from "@/lib/format";
import { CouponForm, TwoForOneForm } from "./CouponForm";
import { ProductSaleForm } from "./ProductSaleForm";

export const metadata = { title: "Descuentos" };

export default async function DiscountsPage() {
  await requireAdmin();
  const [coupons, products] = await Promise.all([
    db.select().from(schema.coupons).orderBy(desc(schema.coupons.createdAt)),
    db.select({ id: schema.products.id, name: schema.products.name, twoForOne: schema.products.twoForOne, saleKind: schema.products.saleKind, saleAmount: schema.products.saleAmount }).from(schema.products)
      .orderBy(asc(schema.products.name)),
  ]);

  return (
    <div className="grid gap-6">
      <h1 className="font-display text-3xl font-extrabold">Descuentos</h1>
      <section className="grid gap-3">
        <h2 className="font-display text-xl font-extrabold">Descuentos por producto</h2>
        <p>El descuento se aplica por unidad en todas las presentaciones con precio y sigue activo hasta que lo desactives.</p>
        <ProductSaleForm products={products} />
      </section>
      <section className="grid gap-3">
        <h2 className="font-display text-xl font-extrabold">Promociones 2 × 1</h2>
        <p>Por cada par de la misma presentación, el carrito descuenta una unidad automáticamente.</p>
        <TwoForOneForm products={products} />
      </section>
      <h2 className="font-display text-xl font-extrabold">Cupones de un solo uso</h2>
      <p>Los clientes introducen el código en el checkout. El cupón se inutiliza al crearse el pedido, aunque el pago quede pendiente.</p>
      <CouponForm />
      <section className="grid gap-3">
        <h2 className="font-display text-xl font-extrabold">Cupones creados</h2>
        {coupons.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-carbon/20">
                  <th className="p-2">Código</th><th className="p-2">Descuento</th><th className="p-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.code} className="border-b border-carbon/15">
                    <td className="p-2"><code>{coupon.code}</code></td>
                    <td className="p-2">{coupon.kind === "percent" ? `${coupon.amount}%` : formatCOP(coupon.amount)}</td>
                    <td className="p-2">{coupon.redeemedAt ? `Canjeado · ${coupon.orderCode}` : "Disponible"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p>Aún no hay cupones.</p>}
      </section>
    </div>
  );
}
