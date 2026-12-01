"use client";

import { useActionState, useState } from "react";
import { Field, inputClass } from "@/components/admin/Field";
import type { Discount } from "@/lib/shop/coupon";
import { formatCOP } from "@/lib/format";
import { setProductSale } from "./actions";

type SaleProduct = { id: number; name: string; saleKind: Discount["kind"] | null; saleAmount: number | null };

export function ProductSaleForm({ products }: { products: SaleProduct[] }) {
  const [state, action, pending] = useActionState(setProductSale, {});
  const [selectedId, setSelectedId] = useState("");
  const [kind, setKind] = useState<Discount["kind"]>("percent");
  const [amount, setAmount] = useState("");
  const selected = products.find((product) => String(product.id) === selectedId);

  return (
    <form action={action} className="toon grid gap-4 rounded-2xl bg-white/60 p-4 sm:max-w-xl">
      <Field label="Producto">
        <select className={inputClass} name="productId" value={selectedId} required disabled={pending}
          onChange={(event) => {
            const id = event.target.value;
            const product = products.find((entry) => String(entry.id) === id);
            setSelectedId(id);
            setKind(product?.saleKind ?? "percent");
            setAmount(product?.saleAmount == null ? "" : String(product.saleAmount));
          }}>
          <option value="" disabled>Selecciona un producto</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>{product.name}{product.saleKind ? " · En descuento" : ""}</option>
          ))}
        </select>
      </Field>
      {selected?.saleKind && selected.saleAmount != null && (
        <p className="text-sm font-semibold">
          Descuento activo: {selected.saleKind === "percent" ? `${selected.saleAmount}%` : formatCOP(selected.saleAmount)} por unidad
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tipo de descuento">
          <select className={inputClass} name="kind" value={kind} onChange={(event) => setKind(event.target.value === "fixed" ? "fixed" : "percent")}>
            <option value="percent">Porcentaje</option>
            <option value="fixed">Monto fijo en pesos</option>
          </select>
        </Field>
        <Field label={kind === "percent" ? "Porcentaje (%)" : "Monto por unidad (COP)"}>
          <input className={inputClass} name="amount" type="number" min="1" max={kind === "percent" ? 99 : 2147483647}
            value={amount} required onChange={(event) => setAmount(event.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-3">
        <button name="operation" value="save" disabled={pending || !selected}
          className="toon toon-press rounded-full bg-estrella px-4 py-2 text-sm font-bold disabled:opacity-60">
          Guardar descuento
        </button>
        <button name="operation" value="disable" formNoValidate disabled={pending || !selected?.saleKind}
          className="rounded-full border-2 border-carbon px-4 py-2 text-sm font-bold disabled:opacity-60">
          Desactivar
        </button>
      </div>
      {state.error && <p role="alert" className="text-sm font-bold text-alerta">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm">Descuento actualizado.</p>}
    </form>
  );
}
