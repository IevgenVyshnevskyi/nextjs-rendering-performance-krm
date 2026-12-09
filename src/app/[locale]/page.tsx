import type { Metadata } from "next";
import HomePageClient from "./HomePageClient";
import { routing } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://furnit-pro.vercel.app";

// Без цього Next.js рендерить [locale] динамічно за замовчуванням (той самий
// корінь проблеми, що й задокументоване обмеження лабораторії 5 стратегій,
// src/app/[locale]/lab/ssg) - головна сторінка не має жодних даних, тому
// справжній build-time SSG тут цілком досяжний.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const titles = {
    ua: "Фурніт-Про — Меблева фурнітура: механізми, петлі, зачепи, кутки",
    en: "FurnitPro — Furniture Hardware: Mechanisms, Hinges, Latches, Corners",
  };
  const descriptions = {
    ua: "Купуйте якісну меблеву фурнітуру онлайн: підйомні механізми, петлі, зачепи та кутки з доставкою по Україні.",
    en: "Buy quality furniture hardware online: lifting mechanisms, hinges, latches and corners, delivered across Ukraine.",
  };
  const ogLocales = { ua: "uk_UA", en: "en_US" };

  const key = locale as keyof typeof titles;
  const title = titles[key] ?? titles.ua;
  const description = descriptions[key] ?? descriptions.ua;

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}`,
      languages: {
        uk: `${siteUrl}/ua`,
        en: `${siteUrl}/en`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}`,
      siteName: "Фурніт-Про",
      locale: ogLocales[key] ?? ogLocales.ua,
      type: "website",
    },
  };
}

export default function HomePage() {
  return <HomePageClient />;
}
