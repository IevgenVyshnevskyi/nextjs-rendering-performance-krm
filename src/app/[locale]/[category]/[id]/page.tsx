import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getProductById } from "@/services/productService";
import { Product } from "@/types";
import ProductPageClient from "./ProductPageClient";

// Справжній SSR (розділ 3.2.1/4.1.1 КРМ): сторінка товару рендериться на
// кожен запит, напряму звертаючись до БД (SQLite через ProductService), без
// кешування - на відміну від ISR-кешованого списку категорії в ../page.tsx.
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string; category: string; id: string }>;
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://furnit-pro.vercel.app";

async function findProduct(category: string, id: string) {
  const product = await getProductById(Number(id));
  return product && product.category === category ? product : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, id, locale } = await params;
  const product = await findProduct(category, id);
  const t = await getTranslations({ locale, namespace: "ProductPage" });

  if (!product) {
    return {
      title: `${t("productNotFound")} — Фурніт-Про`,
      description: t("productNotFound"),
      robots: { index: false, follow: true },
    };
  }

  const name = t.has(`products.${product.name}`)
    ? t(`products.${product.name}`)
    : product.name;
  const description = t.has(`descriptions.${product.name}`)
    ? t(`descriptions.${product.name}`)
    : product.description;

  const ogLocales = { ua: "uk_UA", en: "en_US" };

  return {
    metadataBase: new URL(siteUrl),
    title: `${name} — Фурніт-Про`,
    description,
    openGraph: {
      title: name,
      description,
      images: [`${siteUrl}${product.imageSrc.image}`],
      url: `${siteUrl}/${locale}/${category}/${id}`,
      locale: ogLocales[locale as keyof typeof ogLocales] ?? ogLocales.ua,
      type: "website",
    },
    alternates: {
      canonical: `${siteUrl}/${locale}/${category}/${id}`,
      languages: {
        uk: `${siteUrl}/ua/${category}/${id}`,
        en: `${siteUrl}/en/${category}/${id}`,
      },
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { category, id, locale } = await params;
  const rawProduct = await findProduct(category, id);

  if (!rawProduct) {
    return <ProductPageClient product={null} />;
  }

  const t = await getTranslations({ locale, namespace: "ProductPage" });

  const product: Product = {
    ...rawProduct,
    name: t.has(`products.${rawProduct.name}`)
      ? t(`products.${rawProduct.name}`)
      : rawProduct.name,
    price: t.has(`prices.${rawProduct.name}`)
      ? t(`prices.${rawProduct.name}`)
      : rawProduct.price,
    type: t.has(`types.${rawProduct.name}`)
      ? t(`types.${rawProduct.name}`)
      : rawProduct.type,
    description: t.has(`descriptions.${rawProduct.name}`)
      ? t(`descriptions.${rawProduct.name}`)
      : rawProduct.description,
  };

  return <ProductPageClient product={product} />;
}
