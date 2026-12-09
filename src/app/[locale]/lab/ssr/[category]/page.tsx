import { getLabProducts } from "@/lib/labProducts";
import LabProductGrid from "@/components/lab/LabProductGrid";
import VitalsReporter from "@/components/lab/VitalsReporter";

// SSR (Server-Side Rendering): force-dynamic вимикає будь-яке статичне
// кешування маршруту - сторінка повністю рендериться на сервері наново на
// кожен HTTP-запит (включно з очікуванням getLabProducts()).
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string; category: string }>;
};

export default async function SsrLabPage({ params }: Props) {
  const { category } = await params;
  const products = await getLabProducts(category);

  return (
    <>
      <VitalsReporter strategy="ssr" category={category} />
      <LabProductGrid
        category={category}
        products={products}
        strategyLabel="SSR — Server-Side Rendering (per-request)"
        strategy="ssr"
      />
    </>
  );
}
