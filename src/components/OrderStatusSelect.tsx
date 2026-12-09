"use client";

import { useState, useTransition } from "react";
import { changeOrderStatus } from "@/app/[locale]/orders/actions";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orderStatus";

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Нове",
  processing: "В обробці",
  completed: "Виконано",
  cancelled: "Скасовано",
};

// Єдиний клієнтський "острівець" на сторінці замовлень (сторінка-контейнер -
// серверний компонент, розділ 4.1.4 КРМ): сам select ізольований у Client
// Component, щоб зміна статусу одного рядка не вимагала перезавантаження
// всієї серверно відрендереної таблиці.
export default function OrderStatusSelect({
  orderId,
  initialStatus,
}: {
  orderId: number;
  initialStatus: OrderStatus;
}) {
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleChange = (next: OrderStatus) => {
    const prev = status;
    setStatus(next);
    setError(null);
    startTransition(async () => {
      const result = await changeOrderStatus(orderId, next);
      if (!result.ok) {
        setStatus(prev);
        setError(result.error);
      }
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <select
        value={status}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value as OrderStatus)}
        className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2 py-1 text-sm text-gray-900 dark:text-white disabled:opacity-50"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}
