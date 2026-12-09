"use client";

import { useEffect, useState } from "react";
import LabProductGrid from "@/components/lab/LabProductGrid";
import VitalsReporter from "@/components/lab/VitalsReporter";
import { Product } from "@/types";

type Props = { category: string };

// CSR (Client-Side Rendering): сервер віддає майже порожню оболонку (нижче -
// лише скелетон), а самі дані запитуються ВЖЕ в браузері через useEffect+fetch
// до /api/lab-products. Це єдиний з 5 варіантів, де getLabProducts()
// викликається не напряму в серверному компоненті, а через реальний
// HTTP-round-trip з клієнта.
export default function CsrLabClient({ category }: Props) {
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/lab-products?category=${encodeURIComponent(category)}`)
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

  return (
    <>
      <VitalsReporter strategy="csr" category={category} />
      {products === null ? (
        <div className="px-4 pt-6 pb-2 mx-auto max-w-7xl sm:px-6 sm:py-24">
          <p className="mb-2 text-sm font-mono text-blue-600 dark:text-blue-400">
            CSR — Client-Side Rendering (fetch у браузері)
          </p>
          <div className="animate-pulse flex flex-wrap justify-center gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(25%-0.75rem)] aspect-square rounded-2xl bg-gray-200 dark:bg-gray-700"
              />
            ))}
          </div>
        </div>
      ) : (
        <LabProductGrid
          category={category}
          products={products}
          strategyLabel="CSR — Client-Side Rendering (fetch у браузері)"
          strategy="csr"
        />
      )}
    </>
  );
}
