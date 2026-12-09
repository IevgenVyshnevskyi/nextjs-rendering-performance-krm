import { test } from "node:test";
import assert from "node:assert/strict";
import { filterByCategory, delay } from "./labFilter.ts";

// Модульне тестування (розділ 4.2.1 методички): ізольована перевірка чистої
// логіки фільтрації/затримки лабораторії продуктивності на фікстурних даних,
// без залежності від реального масиву товарів чи Next.js-специфічних
// псевдонімів шляхів. Інтеграція цієї логіки з реальними даними FurnitPro
// (getLabProducts) перевіряється на системному/приймальному рівні через
// наскрізний перегляд усіх 5 лаб-сторінок у браузері (розділ 4.2.3-4.2.4).

const fixtureProducts = [
  { id: 1, category: "mechanisms", name: "Тестовий товар A" },
  { id: 2, category: "mechanisms", name: "Тестовий товар B" },
  { id: 3, category: "latches", name: "Тестовий товар C" },
];

test("filterByCategory повертає лише елементи запитаної категорії", () => {
  const result = filterByCategory(fixtureProducts, "mechanisms");
  assert.equal(result.length, 2);
  assert.ok(result.every((p) => p.category === "mechanisms"));
});

test("filterByCategory повертає порожній масив, якщо категорія відсутня", () => {
  const result = filterByCategory(fixtureProducts, "no-such-category");
  assert.deepEqual(result, []);
});

test("delay витримує задану затримку", async () => {
  const start = Date.now();
  await delay(100);
  const elapsed = Date.now() - start;
  assert.ok(elapsed >= 90, `очікувалась затримка >= 90мс, отримано ${elapsed}мс`);
});
