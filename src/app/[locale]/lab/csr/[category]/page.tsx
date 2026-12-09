import CsrLabClient from "./CsrLabClient";

// Серверна оболонка навмисно порожня (без жодних даних) - весь вміст
// довантажується клієнтом (див. CsrLabClient.tsx). force-dynamic тут не
// потрібен: сама сторінка не має асинхронних даних для рендеру.
type Props = {
  params: Promise<{ locale: string; category: string }>;
};

export default async function CsrLabPage({ params }: Props) {
  const { category } = await params;
  return <CsrLabClient category={category} />;
}
