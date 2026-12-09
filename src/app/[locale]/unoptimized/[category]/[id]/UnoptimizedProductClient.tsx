"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Product } from "@/types";
import ProductPageClient from "../../../[category]/[id]/ProductPageClient";

type Props = { id: string };

// Деталі товару повністю на клієнті (розділ 4.3 документа: "Деталі товару:
// демонструє SSR" - для OPTIMIZED дерева; тут навмисна протилежність для
// порівняльного вимірювання) - сервер не бере участі у формуванні контенту,
// увесь продукт з'являється лише після client-side fetch.
//
// ПАРИТЕТ ІЗ "OPTIMIZED": відображення сторінки (галерея, ціна, кнопка кошика,
// характеристики, опис) виконує той самий компонент ProductPageClient, що й
// серверна сторінка [category]/[id]/page.tsx, а переклад назви, ціни, типу й
// опису відтворює ту саму логіку. Єдина відмінність - джерело даних. Службових
// підписів на сторінці немає.
export default function UnoptimizedProductClient({ id }: Props) {
  const tProduct = useTranslations("ProductPage");
  const [product, setProduct] = useState<Product | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/products/${id}`)
      .then((res) => (res.ok ? res.json() : Promise.resolve({ product: null })))
      .then((data: { product: Product | null }) => {
        if (!cancelled) setProduct(data.product);
      })
      .catch(() => {
        if (!cancelled) setProduct(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const localized = useMemo<Product | null>(() => {
    if (!product) return null;
    const tr = (group: string, key: string, fallback: string): string =>
      tProduct.has(`${group}.${key}`) ? tProduct(`${group}.${key}`) : fallback;
    return {
      ...product,
      name: tr("products", product.name, product.name),
      price: tr("prices", product.name, product.price),
      type: tr("types", product.name, product.type),
      description: tr("descriptions", product.name, product.description),
    };
  }, [product, tProduct]);

  if (product === undefined) {
    return (
      <div className="flex items-center justify-center h-full px-4 py-20">
        <div className="animate-pulse h-80 w-full max-w-4xl rounded-xl bg-gray-200 dark:bg-gray-700" />
      </div>
    );
  }

  return <ProductPageClient product={localized} />;
}
