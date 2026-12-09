import type { Metadata } from "next";
import Link from "next/link";
import { getAllOrders, type OrderItem } from "@/services/productService";
import type { OrderStatus } from "@/lib/orderStatus";
import OrderStatusSelect from "@/components/OrderStatusSelect";

// Справжній SSR (та сама ідіома, що й сторінка товару, розділ 3.2.1/4.1.1
// КРМ): список замовлень має бути актуальним на кожен запит (щойно оформлене
// замовлення чи змінений статус мають з'являтися одразу), тому кешування тут
// недоречне.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Замовлення — Фурніт-Про",
  robots: { index: false, follow: false },
};

// "Архівні" статуси - типова практика для order-менеджменту: ніхто не
// видаляє замовлення фізично (це обліковий запис), завершені/скасовані
// просто ховають зі списку за замовчуванням, щоб він не захаращувався.
// Перемикач - звичайний searchParam (?all=1), без клієнтського стану: та
// сама SSR-ідіома, що й решта сторінки.
const ARCHIVED_STATUSES: OrderStatus[] = ["completed", "cancelled"];

function formatDate(isoLike: string) {
  // created_at зберігається як "YYYY-MM-DD HH:MM:SS" (SQLite datetime('now'))
  return isoLike.replace("T", " ").slice(0, 19);
}

type Props = {
  searchParams: Promise<{ all?: string }>;
};

export default async function OrdersPage({ searchParams }: Props) {
  const { all } = await searchParams;
  const showArchived = all === "1";

  const allOrders = getAllOrders();
  const archivedCount = allOrders.filter((o) => ARCHIVED_STATUSES.includes(o.status)).length;
  const orders = showArchived
    ? allOrders
    : allOrders.filter((o) => !ARCHIVED_STATUSES.includes(o.status));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Замовлення</h1>
        {archivedCount > 0 && (
          <Link
            href={showArchived ? "?" : "?all=1"}
            className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            {showArchived
              ? "Сховати завершені й скасовані"
              : `Показати завершені й скасовані (${archivedCount})`}
          </Link>
        )}
      </div>

      {orders.length === 0 ? (
        <p className="mt-6 text-gray-500 dark:text-gray-400">
          {archivedCount > 0 ? "Активних замовлень немає." : "Замовлень ще немає."}
        </p>
      ) : (
        <>
          {/* Картки - вузькі екрани (<640px): 5-колонкова таблиця на 375px ширше
              за viewport (overflow-x), через що стовпець "Статус" обрізається
              й селект важко відкрити дотиком. Замість горизонтального скролу
              таблиці - стовпчик карток, де кожне поле на своєму рядку. */}
          <div className="mt-6 space-y-4 sm:hidden">
            {orders.map((order) => {
              const items = JSON.parse(order.items_json) as OrderItem[];
              return (
                <div
                  key={order.id}
                  className="rounded-lg border border-gray-200 dark:border-gray-800 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      №{order.id}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(order.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                    {items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                    {order.total_amount} грн.
                  </p>
                  <div className="mt-3">
                    <OrderStatusSelect orderId={order.id} initialStatus={order.status} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Таблиця - sm і ширше, де 5 колонок вільно вміщуються. */}
          <div className="mt-6 hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-4">№</th>
                  <th className="py-2 pr-4">Дата</th>
                  <th className="py-2 pr-4">Товари</th>
                  <th className="py-2 pr-4">Сума</th>
                  <th className="py-2 pr-4">Статус</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const items = JSON.parse(order.items_json) as OrderItem[];
                  return (
                    <tr key={order.id} className="border-b border-gray-200 dark:border-gray-800">
                      <td className="py-3 pr-4 font-semibold text-gray-900 dark:text-white">
                        №{order.id}
                      </td>
                      <td className="py-3 pr-4 text-gray-700 dark:text-gray-300">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="py-3 pr-4 text-gray-700 dark:text-gray-300">
                        {items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                      </td>
                      <td className="py-3 pr-4 text-gray-700 dark:text-gray-300">
                        {order.total_amount} грн.
                      </td>
                      <td className="py-3 pr-4">
                        <OrderStatusSelect orderId={order.id} initialStatus={order.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
