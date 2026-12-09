/**
 * @jest-environment node
 */
process.env.FURNITPRO_DB_PATH = ":memory:";

import {
  queryAllProducts,
  queryProductsByCategory,
  getProductById,
  createOrder,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
} from "./productService";

// Модульне тестування шару доступу до даних (розділ 4.2.1 КРМ) - на ізольованій
// in-memory SQLite (FURNITPRO_DB_PATH=":memory:"), засіяній тими самими
// товарами, що й продакшн-БД (src/lib/db.ts: seedIfEmpty з public/data/products.ts).
describe("ProductService", () => {
  it("повертає всі засіяні товари", async () => {
    const products = await queryAllProducts();
    expect(products.length).toBeGreaterThan(0);
  });

  it("фільтрує товари за категорією", async () => {
    const products = await queryProductsByCategory("mechanisms");
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((p) => p.category === "mechanisms")).toBe(true);
  });

  it("повертає порожній масив для неіснуючої категорії", async () => {
    expect(await queryProductsByCategory("no-such-category")).toEqual([]);
  });

  it("знаходить товар за id", async () => {
    const [first] = await queryAllProducts();
    const found = await getProductById(first.id);
    expect(found?.id).toBe(first.id);
  });

  it("повертає null для неіснуючого id", async () => {
    expect(await getProductById(999999)).toBeNull();
  });

  it("створює замовлення і коректно рахує суму", async () => {
    const { orderId } = await createOrder([
      { productId: 1, name: "Тест", price: "40.00 грн./шт.", quantity: 2 },
    ]);
    const order = getOrderById(orderId);
    expect(order).toBeDefined();
    expect(order?.total_amount).toBe("80.00");
    expect(JSON.parse(order!.items_json)).toHaveLength(1);
  });

  it("нове замовлення отримує статус 'new' за замовчуванням", async () => {
    const { orderId } = await createOrder([
      { productId: 1, name: "Тест", price: "40.00 грн./шт.", quantity: 1 },
    ]);
    expect(getOrderById(orderId)?.status).toBe("new");
  });

  it("повертає всі замовлення, найновіші першими", async () => {
    const { orderId: first } = await createOrder([
      { productId: 1, name: "Тест", price: "40.00 грн./шт.", quantity: 1 },
    ]);
    const { orderId: second } = await createOrder([
      { productId: 2, name: "Механізм Юніор", price: "38.00 грн./шт.", quantity: 1 },
    ]);
    const orders = getAllOrders();
    expect(orders[0].id).toBe(second);
    expect(orders.some((o) => o.id === first)).toBe(true);
  });

  it("оновлює статус замовлення", async () => {
    const { orderId } = await createOrder([
      { productId: 1, name: "Тест", price: "40.00 грн./шт.", quantity: 1 },
    ]);
    updateOrderStatus(orderId, "completed");
    expect(getOrderById(orderId)?.status).toBe("completed");
  });
});
