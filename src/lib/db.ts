import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import allProducts from "@/../public/data/products";

// Реальна локальна SQLite-база (не MongoDB - див. пояснення в розділі 3-4 КРМ
// щодо заміни заявленого MongoDB на SQLite: той самий контракт "сервер напряму
// звертається до БД через async-обгортку", без залежності від зовнішнього
// Mongo-сервера чи завантаження великого бінарника mongod при встановленні).
// FURNITPRO_DB_PATH дозволяє підмінити шлях у тестах (напр. ":memory:") без
// торкання файлової БД застосунку. Обчислюється НЕ на рівні модуля, а лише
// всередині getDb() (нижче) - інакше, якщо тест виставляє process.env
// текстово "перед" import, транспільований у CommonJS require() усе одно
// може виконатися раніше цього присвоєння, і тест тихо пише у реальний
// файл замість ":memory:" (саме так тестова БД роками засмічувала
// production data/furnitpro.db замовленнями з фікстур - виявлено під час
// перевірки сторінки /orders).
function resolveDbPath(): string {
  return process.env.FURNITPRO_DB_PATH ?? path.join(process.cwd(), "data", "furnitpro.db");
}

let db: Database.Database | null = null;

function ensureDataDir(dbPath: string) {
  if (dbPath === ":memory:") return;
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function migrate(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      href TEXT,
      price TEXT,
      image TEXT,
      drawing TEXT,
      imageAlt TEXT,
      category TEXT NOT NULL,
      thickness TEXT,
      size TEXT,
      type TEXT,
      description TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      items_json TEXT NOT NULL,
      total_amount TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      status TEXT NOT NULL DEFAULT 'new'
    );
  `);

  // "orders" могла існувати до появи "status" (CREATE TABLE IF NOT EXISTS
  // новий стовпець у вже наявну таблицю не додасть) - довставляємо вручну,
  // якщо його ще немає, щоб не губити вже оформлені замовлення.
  const hasStatusColumn = (
    database.prepare("PRAGMA table_info(orders)").all() as { name: string }[]
  ).some((c) => c.name === "status");
  if (!hasStatusColumn) {
    database.exec("ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'new'");
  }
}

function seedIfEmpty(database: Database.Database) {
  const { count } = database
    .prepare("SELECT COUNT(*) as count FROM products")
    .get() as { count: number };
  if (count > 0) return;

  const insert = database.prepare(`
    INSERT INTO products (id, name, href, price, image, drawing, imageAlt, category, thickness, size, type, description)
    VALUES (@id, @name, @href, @price, @image, @drawing, @imageAlt, @category, @thickness, @size, @type, @description)
  `);
  const insertMany = database.transaction((rows: typeof allProducts) => {
    for (const p of rows) {
      insert.run({
        id: p.id,
        name: p.name,
        href: p.href,
        price: p.price,
        image: p.imageSrc.image,
        drawing: p.imageSrc.drawing ?? null,
        imageAlt: p.imageAlt,
        category: p.category,
        thickness: p.thickness,
        size: p.size,
        type: p.type,
        description: p.description,
      });
    }
  });
  insertMany(allProducts);
}

// Єдиний, лениво ініціалізований екземпляр з'єднання (типовий патерн для
// better-sqlite3 у середовищі з гарячим перезавантаженням модулів Next.js).
export function getDb(): Database.Database {
  if (db) return db;
  const dbPath = resolveDbPath();
  ensureDataDir(dbPath);
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  migrate(db);
  seedIfEmpty(db);
  return db;
}
