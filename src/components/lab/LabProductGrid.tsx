import { Product } from "@/types";
import ContentReadyMarker from "./ContentReadyMarker";

type Props = {
  category: string;
  products: Product[];
  strategyLabel: string;
  strategy: "csr" | "ssr" | "ssg" | "isr" | "rsc-stream";
};

// Спільна презентаційна верстка для всіх 5 варіантів рендерингу (CSR/SSR/
// SSG/ISR/RSC-stream) - навмисно ідентична розмітка й дані, щоб порівнювались
// лише механізми отримання даних/рендерингу, а не UI. Звичайний <img> замість
// next/image - щоб уникнути окремого шару оптимізації зображень Next.js, який
// додав би власну змінну затримку й спотворив вимірювання (розділ 2, методика
// експерименту).
export default function LabProductGrid({ category, products, strategyLabel, strategy }: Props) {
  return (
    <div className="bg-gray-0">
      <ContentReadyMarker strategy={strategy} category={category} />
      <div className="px-4 pt-6 pb-2 mx-auto max-w-7xl sm:px-6 sm:py-24">
        <p className="mb-2 text-sm font-mono text-blue-600 dark:text-blue-400">
          {strategyLabel}
        </p>
        <h1 className="text-3xl font-bold mb-8 text-gray-900 dark:text-white capitalize text-legible">
          {category} — perf lab
        </h1>

        {!products?.length ? (
          <p className="text-gray-500 dark:text-gray-400">
            Немає товарів у категорії «{category}».
          </p>
        ) : (
          <div className="flex flex-wrap justify-center gap-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="relative w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(25%-0.75rem)]"
              >
                <div className="rounded-2xl bg-white dark:bg-gray-800 p-4 shadow-md h-full flex flex-col">
                  <div className="relative overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      alt={product.imageAlt}
                      src={product.imageSrc.image}
                      className="aspect-square w-full rounded-xl bg-gray-100 object-cover"
                    />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-gray-800 dark:text-gray-100">
                    {product.name}
                  </h3>
                  <p className="mt-auto text-lg font-medium text-gray-900 dark:text-white">
                    {product.price}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
