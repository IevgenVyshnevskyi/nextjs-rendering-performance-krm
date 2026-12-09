/**
 * @jest-environment node
 */
process.env.FURNITPRO_DB_PATH = ":memory:";

import { submitOrder } from "./actions";
import { getOrderById } from "@/services/productService";

// Інтеграційне тестування (розділ 4.2.1 КРМ): "зв'язка між клієнтськими діями
// та серверними екшенами (Server Actions) для оформлення замовлення".
// submitOrder - звичайна async-функція з "use server", тому тестується прямим
// викликом, без підняття HTTP-сервера.
describe("submitOrder Server Action", () => {
  it("відхиляє порожній кошик", async () => {
    const result = await submitOrder([]);
    expect(result.ok).toBe(false);
  });

  it("створює замовлення і записує його в БД", async () => {
    const result = await submitOrder([
      { productId: 2, name: "Механізм Юніор", price: "38.00 грн./шт.", quantity: 3 },
    ]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const order = getOrderById(result.orderId);
      expect(order).toBeDefined();
      expect(order?.total_amount).toBe("114.00");
    }
  });
});
