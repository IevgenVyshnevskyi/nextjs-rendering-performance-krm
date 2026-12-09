"use server";

import { revalidatePath } from "next/cache";
import { updateOrderStatus, ORDER_STATUSES, type OrderStatus } from "@/services/productService";

// Server Action для опрацювання замовлень (розділ 4.1.4/4.3 КРМ) - та сама
// ідіома, що й submitOrder у ../cart/actions.ts: звичайна async-функція з
// "use server", без проміжного REST-ендпойнта, тому тестується прямим
// викликом (actions.test.ts). revalidatePath інвалідовує RSC-кеш сторінки
// списку замовлень, щоб нове значення статусу з'явилось одразу після дії,
// без додаткового клієнтського router.refresh().
export async function changeOrderStatus(
  orderId: number,
  status: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!ORDER_STATUSES.includes(status as OrderStatus)) {
    return { ok: false, error: "Невідомий статус замовлення" };
  }
  try {
    updateOrderStatus(orderId, status as OrderStatus);
    revalidatePath("/[locale]/orders", "page");
    return { ok: true };
  } catch {
    return { ok: false, error: "Не вдалося оновити статус замовлення" };
  }
}
