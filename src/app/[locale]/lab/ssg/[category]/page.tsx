import { getLabProducts } from "@/lib/labProducts";
import LabProductGrid from "@/components/lab/LabProductGrid";
import VitalsReporter from "@/components/lab/VitalsReporter";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";

// SSG (Static Site Generation): generateStaticParams перелічує всі комбінації
// locale×category, тому HTML кожного маршруту формується під час `next build`
// (з очікуванням штучної затримки getLabProducts() саме на етапі збірки) і далі
// віддається як статичний файл без повторного звернення до джерела даних.
// Без revalidate і force-dynamic результат не регенерується до наступної збірки.
// Те саме рішення застосовано до головної сторінки та сторінки категорії
// (src/app/[locale]/page.tsx, src/app/[locale]/[category]/page.tsx).
const CATEGORIES = ["mechanisms", "hooks", "curtains", "corners"];

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    CATEGORIES.map((category) => ({ locale, category }))
  );
}

type Props = {
  params: Promise<{ locale: string; category: string }>;
};

export default async function SsgLabPage({ params }: Props) {
  const { locale, category } = await params;
  setRequestLocale(locale);
  const products = await getLabProducts(category);

  return (
    <>
      <VitalsReporter strategy="ssg" category={category} />
      <LabProductGrid
        category={category}
        products={products}
        strategyLabel="SSG — Static Site Generation (cache-first)"
        strategy="ssg"
      />
    </>
  );
}
