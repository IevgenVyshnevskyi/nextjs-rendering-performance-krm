"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useLocalizedHref } from "@/hooks/useLocalizedHref";
import { Product } from "@/types";
import ProductSchema from "@/components/ProductSchema";

type Props = { category: string };

// Навмисно МОНОЛІТНИЙ клієнтський компонент (розділ 2.3/4.2.3 КРМ): фетчинг,
// фільтрація і картка товару реалізовані тут ЖЕ, а не перевикористанням
// FilterSidebar/CategoryPageClient з "optimized" дерева - щоб відтворити
// типову практику легасі-SPA ("всі компоненти передаються у клієнтський
// бандл", розділ 2.3 документа).
//
// ПАРИТЕТ ІЗ "OPTIMIZED" (src/app/[locale]/[category]/CategoryPageClient.tsx +
// src/components/FilterSidebar.tsx): розмітка, класи, набір фільтрів (тип і
// товщина), вигляд картки (без кнопки "Додати в кошик" - кошик доступний зі
// сторінки товару), переклад назв і цін та стан "нічого не знайдено" -
// ідентичні. ЄДИНА відмінність - джерело даних: тут товари довантажуються з
// браузера через fetch(/api/products) після гідратації, а в "optimized"
// приходять уже в серверному HTML (ISR). Службових підписів на сторінці немає.
export default function UnoptimizedCategoryClient({ category }: Props) {
  const t = useTranslations("CategoryPage");
  const tProduct = useTranslations("ProductPage");
  const localizeHref = useLocalizedHref();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [typeFilter, setTypeFilter] = useState("all");
  const [thicknessFilter, setThicknessFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/products?category=${encodeURIComponent(category)}`)
      .then((res) => res.json())
      .then((data: { products: Product[] }) => {
        if (!cancelled) setProducts(data.products);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [category]);

  // Той самий переклад назви й ціни, що виконує серверний [category]/page.tsx.
  const localized = useMemo(
    () =>
      (products ?? []).map((p) => ({
        ...p,
        name: tProduct.has(`products.${p.name}`) ? tProduct(`products.${p.name}`) : p.name,
        price: tProduct.has(`prices.${p.name}`) ? tProduct(`prices.${p.name}`) : p.price,
      })),
    [products, tProduct]
  );

  const types = useMemo(
    () => Array.from(new Set(localized.map((p) => p.type).filter(Boolean))),
    [localized]
  );
  const thicknesses = useMemo(
    () => Array.from(new Set(localized.map((p) => p.thickness).filter(Boolean))),
    [localized]
  );
  const visible = useMemo(
    () =>
      localized.filter(
        (p) =>
          (typeFilter === "all" || p.type === typeFilter) &&
          (thicknessFilter === "all" || p.thickness === thicknessFilter)
      ),
    [localized, typeFilter, thicknessFilter]
  );

  if (products !== null && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4">
        <h1 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white text-legible">{t("notFound")}</h1>
        <Link href={localizeHref("/")} className="text-blue-600 hover:underline">
          {t("backToCatalog")}
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-0">
      <div className="px-4 pt-6 pb-2 mx-auto max-w-7xl sm:px-6 sm:py-24">
        <h1 className="text-3xl font-bold mb-8 text-gray-900 dark:text-white capitalize text-legible">
          {t.has(`categories.${category}`) ? t(`categories.${category}`) : category}
        </h1>

        {products === null ? (
          <div className="animate-pulse flex flex-wrap justify-center gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(25%-0.75rem)] aspect-square rounded-2xl bg-gray-200 dark:bg-gray-700"
              />
            ))}
          </div>
        ) : (
          <>
            {(types.length > 0 || thicknesses.length > 0) && (
              <div className="mb-6 flex flex-wrap gap-4 rounded-xl border dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-4">
                {types.length > 0 && (
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    Тип:
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="rounded-md border dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-gray-900 dark:text-white"
                    >
                      <option value="all">Усі</option>
                      {types.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {thicknesses.length > 0 && (
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    Товщина:
                    <select
                      value={thicknessFilter}
                      onChange={(e) => setThicknessFilter(e.target.value)}
                      className="rounded-md border dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-gray-900 dark:text-white"
                    >
                      <option value="all">Усі</option>
                      {thicknesses.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}

            {visible.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400">
                Немає товарів за обраними фільтрами.
              </p>
            ) : (
              <div className="flex flex-wrap justify-center gap-4">
                {visible.map((product) => (
                  <div
                    key={product.id}
                    className="relative w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(25%-0.75rem)]"
                  >
                    <ProductSchema product={product} />

                    <Link
                      href={localizeHref(`unoptimized/${product.category}/${product.id}`)}
                      className="group relative rounded-2xl bg-white dark:bg-gray-800 p-4 shadow-md transition-shadow duration-300
                   sm:hover:scale-105 sm:hover:opacity-90
                   block flex h-full flex-col"
                    >
                      <div className="relative overflow-hidden rounded-xl">
                        <Image
                          alt={product.imageAlt}
                          src={product.imageSrc.image}
                          width={500}
                          height={500}
                          className="aspect-square w-full rounded-xl bg-gray-100 object-cover transform transition-transform duration-500 group-hover:scale-105"
                        />

                        <div className="absolute inset-0 rounded-xl bg-black bg-opacity-50 opacity-0 lg:group-hover:opacity-50 transition-opacity duration-300" />

                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="hidden lg:inline-block">
                            <div className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition transform scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-100 duration-300">
                              {t("view")}
                            </div>
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-4 text-lg font-semibold text-gray-800 dark:text-gray-100">
                        {product.name}
                      </h3>

                      <p className="mt-auto text-lg font-medium text-gray-900 dark:text-white">
                        {product.price}
                      </p>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
