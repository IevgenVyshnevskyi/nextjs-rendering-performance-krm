import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getProductsByCategory } from "@/services/productService";
import { Product } from "@/types";
import CategoryPageClient from "./CategoryPageClient";
import { routing } from "@/i18n/routing";

type Props = {
  params: Promise<{ locale: string; category: string }>;
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://furnit-pro.vercel.app";

// Справжня статична генерація + ISR (розділ 3.2.1/4.1.1 КРМ): на відміну від
// попередньої версії (синхронний імпорт public/data/products.ts без
// generateStaticParams, де весь [locale]-піддерево фактично рендерилось
// динамічно - див. задокументоване обмеження в src/app/[locale]/lab/ssg),
// тут явно перелічено всі комбінації locale×category, тому маршрут
// пререндериться під час збірки і далі ревалідується через
// getProductsByCategory() (unstable_cache, revalidate: 300 с).
const CATEGORIES = ["mechanisms", "hooks", "curtains", "corners"];

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    CATEGORIES.map((category) => ({ locale, category }))
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, locale } = await params;
  const tCategory = await getTranslations({ locale, namespace: "CategoryPage" });

  if (!tCategory.has(`categories.${category}`)) {
    return {
      title: "Категорію не знайдено — Фурніт-Про",
      description: "Сторінка категорії не знайдена.",
      robots: { index: false, follow: true },
    };
  }

  const categoryName = tCategory(`categories.${category}`);
  const title = `${categoryName} — Фурніт-Про`;
  const descriptionTemplates = {
    ua: `Купити меблеву фурнітуру у категорії ${categoryName}`,
    en: `Buy furniture hardware in the ${categoryName} category`,
  };
  const ogLocales = { ua: "uk_UA", en: "en_US" };
  const key = locale as keyof typeof descriptionTemplates;
  const description = descriptionTemplates[key] ?? descriptionTemplates.ua;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}/${category}`,
      siteName: "Фурніт-Про",
      locale: ogLocales[key] ?? ogLocales.ua,
      type: "website",
    },
    alternates: {
      canonical: `${siteUrl}/${locale}/${category}`,
      languages: {
        uk: `${siteUrl}/ua/${category}`,
        en: `${siteUrl}/en/${category}`,
      },
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category, locale } = await params;
  const t = await getTranslations({ locale, namespace: "ProductPage" });

  const categoryProducts = await getProductsByCategory(category);
  const products: Product[] = categoryProducts.map((p) => ({
    ...p,
    name: t.has(`products.${p.name}`) ? t(`products.${p.name}`) : p.name,
    price: t.has(`prices.${p.name}`) ? t(`prices.${p.name}`) : p.price,
  }));

  return <CategoryPageClient products={products} category={category} />;
}
