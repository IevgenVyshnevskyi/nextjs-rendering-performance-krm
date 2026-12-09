import { Suspense } from "react";
import { getLabProducts } from "@/lib/labProducts";
import LabProductGrid from "@/components/lab/LabProductGrid";
import VitalsReporter from "@/components/lab/VitalsReporter";

// RSC-streaming: так само рендериться на кожен запит (force-dynamic), як SSR,
// але сторінка НЕ чекає на getLabProducts() перед відправкою першого байту -
// React Server Components стрімлять HTML-оболонку одразу (нижче: скелетон від
// Suspense fallback), а вміст <ProductsSlot> "дотікає" окремим чанком, щойно
// дані готові. Це ключова відмінність від класичного блокуючого SSR вище,
// яку вимірюємо через FCP (очікується помітно швидший за SSR при тому самому
// TTFB-порядку та однаковій штучній затримці даних).
export const dynamic = "force-dynamic";

type SlotProps = { category: string };

async function ProductsSlot({ category }: SlotProps) {
  const products = await getLabProducts(category);
  return (
    <LabProductGrid
      category={category}
      products={products}
      strategyLabel="RSC Streaming — Suspense (per-request, non-blocking shell)"
      strategy="rsc-stream"
    />
  );
}

function GridSkeleton() {
  return (
    <div className="px-4 pt-6 pb-2 mx-auto max-w-7xl sm:px-6 sm:py-24">
      <p className="mb-2 text-sm font-mono text-blue-600 dark:text-blue-400">
        RSC Streaming — Suspense (per-request, non-blocking shell)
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
  );
}

type Props = {
  params: Promise<{ locale: string; category: string }>;
};

export default async function RscStreamLabPage({ params }: Props) {
  const { category } = await params;

  return (
    <>
      <VitalsReporter strategy="rsc-stream" category={category} />
      <Suspense fallback={<GridSkeleton />}>
        <ProductsSlot category={category} />
      </Suspense>
    </>
  );
}
