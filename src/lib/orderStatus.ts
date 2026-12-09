// Винесено окремо від productService.ts (яка імпортує @/lib/db -> better-sqlite3)
// навмисно: OrderStatusSelect.tsx - "use client" компонент, і йому потрібні
// лише ці два значення, без того, щоб у клієнтський бандл затягнувся весь
// серверний шар доступу до БД (інакше збірка падає з "Module not found: fs").
export type OrderStatus = "new" | "processing" | "completed" | "cancelled";
export const ORDER_STATUSES: OrderStatus[] = ["new", "processing", "completed", "cancelled"];
