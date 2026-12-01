"use client";

import { useActionState, useState } from "react";
import { Field, inputClass } from "@/components/admin/Field";
import { createCoupon, setTwoForOne } from "./actions";

export function CouponForm() {
  const [state, action, pending] = useActionState(createCoupon, {});
  const [kind, setKind] = useState("percent");

  return (
    <form action={action} className="toon grid gap-4 rounded-2xl bg-white/60 p-4 sm:max-w-xl">
      <Field label="Tipo de descuento">
        <select className={inputClass} name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="percent">Porcentaje</option>
          <option value="fixed">Monto fijo en pesos</option>
        </select>
      </Field>
      <Field label={kind === "percent" ? "Porcentaje (%)" : "Monto (COP)"}>
        <input key={kind} className={inputClass} name="amount" type="number" min="1" max={kind === "percent" ? 99 : 2147483647} required />
      </Field>
      <button type="submit" disabled={pending} className="toon toon-press w-fit rounded-full bg-estrella px-5 py-2 text-sm font-bold disabled:opacity-60">
        {pending ? "Creando…" : "Crear cupón de un solo uso"}
      </button>
      {state.error && <p role="alert" className="text-sm font-bold text-alerta">{state.error}</p>}
      {state.code && <p role="status" className="text-sm">Cupón creado <code className="font-bold">{state.code}</code></p>}
    </form>
  );
}

export function TwoForOneForm({ products }: { products: { id: number; name: string; twoForOne: boolean }[] }) {
  const [state, action, pending] = useActionState(setTwoForOne, {});
  return (
    <form action={action} className="toon grid gap-4 rounded-2xl bg-white/60 p-4 sm:max-w-xl">
      <Field label="Producto">
        <select className={inputClass} name="productId" defaultValue="" required>
          <option value="" disabled>Selecciona un producto</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>{product.name}{product.twoForOne ? " · 2 × 1 activo" : ""}</option>
          ))}
        </select>
      </Field>
      <div className="flex flex-wrap gap-3">
        <button disabled={pending} name="enabled" value="true" className="toon toon-press rounded-full bg-estrella px-4 py-2 text-sm font-bold">Activar 2 × 1</button>
        <button disabled={pending} name="enabled" value="false" className="rounded-full border-2 border-carbon px-4 py-2 text-sm font-bold">Desactivar</button>
      </div>
      {state.error && <p role="alert" className="text-sm font-bold text-alerta">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm">Promoción actualizada.</p>}
    </form>
  );
}
