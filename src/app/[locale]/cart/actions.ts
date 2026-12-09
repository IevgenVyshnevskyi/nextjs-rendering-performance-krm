"use server";

import { createOrder, type OrderItem } from "@/services/productService";

// Справжній React Server Action (розділ 3.2.1/4.2.1 КРМ): викликається
// напряму з клієнтського CartWidget без проміжного REST-ендпойнта, пише
// замовлення в SQLite. Звичайна async-функція - тому її можна й
// юніт-тестувати напряму (src/app/[locale]/cart/actions.test.ts), без HTTP.
export async function submitOrder(
  items: OrderItem[]
): Promise<{ ok: true; orderId: number } | { ok: false; error: string }> {
  if (!items.length) {
    return { ok: false, error: "Кошик порожній" };
  }
  try {
    const { orderId } = await createOrder(items);
    return { ok: true, orderId };
  } catch {
    return { ok: false, error: "Не вдалося оформити замовлення" };
  }
}
