import { unstable_cache } from "next/cache";
import { getDb } from "@/lib/db";
import { Product } from "@/types";
import { delay } from "@/lib/labFilter";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orderStatus";

export { ORDER_STATUSES, type OrderStatus };

// Реалістична затримка читання (розділ 2.3 методики): локальний SQLite-файл
// сам по собі відповідає за ~1 мс, що робить порівняння ISR-кешу проти
// CSR-фетчингу безпредметним (немає "повільних даних", які варто приховувати
// кешем). Ця константа імітує типову затримку мережевого звернення до
// віддаленої БД/API (той самий принцип, що й SIMULATED_LATENCY_MS у
// src/lib/labProducts.ts для лабораторії 5 стратегій). Значення піднято з
// початкових 200 мс до 500 мс за результатами пілотних вимірювань: системний
// шум вимірювального стенду (~1000 мс зрідка на обох конфігураціях) при 200 мс
// був порівнянний з самим ефектом і маскував його; 500 мс - типова затримка
// зовнішнього API під реальним навантаженням (порівняти з Google Sheets API
// через публічний інтернет, src/services/googleSheets.ts) і дає відношення
// сигнал/шум, достатнє для стійкого вимірювання.
const DB_LATENCY_MS = 500;

type ProductRow = {
  id: number;
  name: string;
  href: string;
  price: string;
  image: string;
  drawing: string | null;
  imageAlt: string;
  category: string;
  thickness: string;
  size: string;
  type: string;
  description: string;
};

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    href: row.href,
    price: row.price,
    imageSrc: { image: row.image, drawing: row.drawing ?? undefined },
    imageAlt: row.imageAlt,
    category: row.category,
    thickness: row.thickness,
    size: row.size,
    type: row.type,
    description: row.description,
  };
}

// "Сирі" (без unstable_cache) версії запитів експортуються окремо спеціально
// для модульних тестів (src/services/productService.test.ts): unstable_cache
// з next/cache очікує Next.js-рантайм (request-контекст інкрементального
// кешу), якого немає під Jest, тому тести перевіряють саме цей шар, а
// кешовані обгортки нижче - те, чим реально користуються сторінки.
export async function queryAllProducts(): Promise<Product[]> {
  await delay(DB_LATENCY_MS);
  const rows = getDb().prepare("SELECT * FROM products").all() as ProductRow[];
  return rows.map(rowToProduct);
}

export async function queryProductsByCategory(category: string): Promise<Product[]> {
  await delay(DB_LATENCY_MS);
  const rows = getDb()
    .prepare("SELECT * FROM products WHERE category = ?")
    .all(category) as ProductRow[];
  return rows.map(rowToProduct);
}

async function queryProductById(id: number): Promise<Product | null> {
  await delay(DB_LATENCY_MS);
  const row = getDb()
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(id) as ProductRow | undefined;
  return row ? rowToProduct(row) : null;
}

// ISR-подібна поведінка над НЕ-fetch джерелом (SQLite): fetch() у Next.js App
// Router автоматично бере участь у Data Cache/revalidate, але синхронний
// виклик до локальної БД - ні. unstable_cache - офіційний механізм Next.js
// саме для цього випадку: ті самі семантика revalidate, що й у
// src/services/googleSheets.ts (fetch + { next: { revalidate } }), але для
// довільного джерела даних.
export const getAllProducts = unstable_cache(
  async () => queryAllProducts(),
  ["products:all"],
  { revalidate: 300, tags: ["products"] }
);

export const getProductsByCategory = unstable_cache(
  async (category: string) => queryProductsByCategory(category),
  ["products:by-category"],
  { revalidate: 300, tags: ["products"] }
);

// Навмисно БЕЗ unstable_cache: сторінка деталей товару рендериться як
// справжній SSR (force-dynamic, розділ 4.1.1 КРМ) - кожен запит читає БД
// наново, що й демонструє відмінність від кешованого списку категорії.
export async function getProductById(id: number): Promise<Product | null> {
  return queryProductById(id);
}

export type OrderItem = { productId: number; name: string; price: string; quantity: number };

export async function createOrder(items: OrderItem[]): Promise<{ orderId: number }> {
  const db = getDb();
  const totalAmount = items
    .reduce((sum, item) => sum + parseFloat(item.price.replace(/[^\d.,]/g, "").replace(",", ".")) * item.quantity, 0)
    .toFixed(2);
  const result = db
    .prepare("INSERT INTO orders (items_json, total_amount) VALUES (?, ?)")
    .run(JSON.stringify(items), totalAmount);
  return { orderId: Number(result.lastInsertRowid) };
}

export type OrderRow = {
  id: number;
  items_json: string;
  total_amount: string;
  created_at: string;
  status: OrderStatus;
};

export function getOrderById(orderId: number) {
  return getDb().prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as
    | OrderRow
    | undefined;
}

// Список замовлень для сторінки перегляду/опрацювання (розділ 4.1.4/4.3 КРМ):
// навмисно БЕЗ unstable_cache, тому сторінка-споживач рендериться як
// force-dynamic SSR - дані мають бути актуальними на кожен запит (щойно
// оформлене замовлення чи змінений статус мають з'являтися одразу).
export function getAllOrders(): OrderRow[] {
  return getDb()
    .prepare("SELECT * FROM orders ORDER BY id DESC")
    .all() as OrderRow[];
}

export function updateOrderStatus(orderId: number, status: OrderStatus): void {
  getDb().prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, orderId);
}
