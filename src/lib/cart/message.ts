import { cartLineTotals } from "@/lib/cart/two-for-one";
import { formatCOP } from "@/lib/format";
import type { CartLine } from "./types";

/** Pedido por WhatsApp con todo el carrito (cuando el pago en línea no está activo). */
export function cartWhatsappMessage(lines: CartLine[]) {
  const lineTotals = cartLineTotals(lines);
  return [
    "¡Hola Lusarte! Quiero pedir:",
    ...lines.map(
      (l, i) => `• ${l.productName}${l.optionName ? ` · ${l.optionName}` : ""} × ${l.quantity}${l.note ? ` (${l.note})` : ""} — ${formatCOP(lineTotals[i])}`,
    ),
  ].join("\n");
}
