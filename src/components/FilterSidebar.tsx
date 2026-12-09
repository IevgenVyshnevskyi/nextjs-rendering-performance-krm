"use client";

import { useMemo, useState } from "react";
import { Product } from "@/types";

type Props = {
  products: Product[];
  onFilteredChange: (filtered: Product[]) => void;
};

// Чисто клієнтський "острівець інтерактивності" (розділ 3.1.2/3.4.1 КРМ):
// фільтрує вже отриманий від сервера масив товарів без жодного додаткового
// мережевого запиту. Свідомо простий підхід - сторінка-батько (RSC) лишається
// кешованою (ISR), фільтр не породжує нового рендеру маршруту.
export default function FilterSidebar({ products, onFilteredChange }: Props) {
  const [type, setType] = useState<string>("all");
  const [thickness, setThickness] = useState<string>("all");

  const types = useMemo(
    () => Array.from(new Set(products.map((p) => p.type).filter(Boolean))),
    [products]
  );
  const thicknesses = useMemo(
    () => Array.from(new Set(products.map((p) => p.thickness).filter(Boolean))),
    [products]
  );

  const applyFilter = (nextType: string, nextThickness: string) => {
    setType(nextType);
    setThickness(nextThickness);
    const filtered = products.filter(
      (p) =>
        (nextType === "all" || p.type === nextType) &&
        (nextThickness === "all" || p.thickness === nextThickness)
    );
    onFilteredChange(filtered);
  };

  if (types.length === 0 && thicknesses.length === 0) return null;

  return (
    <div className="mb-6 flex flex-wrap gap-4 rounded-xl border dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-4">
      {types.length > 0 && (
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          Тип:
          <select
            value={type}
            onChange={(e) => applyFilter(e.target.value, thickness)}
            className="rounded-md border dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-gray-900 dark:text-white"
          >
            <option value="all">Усі</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}
      {thicknesses.length > 0 && (
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          Товщина:
          <select
            value={thickness}
            onChange={(e) => applyFilter(type, e.target.value)}
            className="rounded-md border dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-gray-900 dark:text-white"
          >
            <option value="all">Усі</option>
            {thicknesses.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
