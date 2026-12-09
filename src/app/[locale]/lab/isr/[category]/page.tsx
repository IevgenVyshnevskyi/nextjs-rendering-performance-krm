import { getLabProducts } from "@/lib/labProducts";
import LabProductGrid from "@/components/lab/LabProductGrid";
import VitalsReporter from "@/components/lab/VitalsReporter";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";

// ISR (Incremental Static Regeneration): як і SSG-варіант, маршрут
// пререндериться під час збірки через generateStaticParams (всі комбінації
// locale×category), але з явним revalidate: Next.js фоново регенерує кешовану
// відповідь не частіше ніж раз на `revalidate` секунд (тут - штучно короткий
// інтервал 30 с, щоб продемонструвати ефект у межах одного сеансу вимірювань; у
// продакшні типове значення - хвилини/години, пор. src/services/googleSheets.ts:
// revalidate: 3600). Протягом регенерації користувач отримує попередню
// (stale) версію, тому штучна затримка джерела даних до відповіді не потрапляє.
export const revalidate = 30;

const CATEGORIES = ["mechanisms", "hooks", "curtains", "corners"];

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    CATEGORIES.map((category) => ({ locale, category }))
  );
}

type Props = {
  params: Promise<{ locale: string; category: string }>;
};

export default async function IsrLabPage({ params }: Props) {
  const { locale, category } = await params;
  setRequestLocale(locale);
  const products = await getLabProducts(category);

  return (
    <>
      <VitalsReporter strategy="isr" category={category} />
      <LabProductGrid
        category={category}
        products={products}
        strategyLabel="ISR — Incremental Static Regeneration (revalidate=30s)"
        strategy="isr"
      />
    </>
  );
}
