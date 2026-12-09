/**
 * @jest-environment node
 */
process.env.FURNITPRO_DB_PATH = ":memory:";

jest.mock("next/cache", () => ({
  ...jest.requireActual("next/cache"),
  revalidatePath: jest.fn(),
}));

import { changeOrderStatus } from "./actions";
import { createOrder, getOrderById } from "@/services/productService";

// Інтеграційне тестування Server Action для опрацювання замовлень (розділ
// 4.1.4/4.2.1 КРМ) - та сама ідіома, що й cart/actions.test.ts: звичайна
// async-функція з "use server", тестується прямим викликом без HTTP.
// revalidatePath мокнуто, бо поза рантаймом Next.js він потребує
// request-контексту, якого немає під Jest (так само, як unstable_cache
// у productService.test.ts).
describe("changeOrderStatus Server Action", () => {
  it("відхиляє невідомий статус", async () => {
    const { orderId } = await createOrder([
      { productId: 1, name: "Тест", price: "40.00 грн./шт.", quantity: 1 },
    ]);
    const result = await changeOrderStatus(orderId, "not-a-real-status");
    expect(result.ok).toBe(false);
    expect(getOrderById(orderId)?.status).toBe("new");
  });

  it("оновлює статус замовлення", async () => {
    const { orderId } = await createOrder([
      { productId: 2, name: "Механізм Юніор", price: "38.00 грн./шт.", quantity: 1 },
    ]);
    const result = await changeOrderStatus(orderId, "processing");
    expect(result.ok).toBe(true);
    expect(getOrderById(orderId)?.status).toBe("processing");
  });
});
