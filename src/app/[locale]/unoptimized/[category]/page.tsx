import UnoptimizedCategoryClient from "./UnoptimizedCategoryClient";

// "Unoptimized" еталон для порівняльного вимірювання (розділ 2.3/4.2.2-4.2.3
// КРМ): серверна оболонка навмисно порожня - жодних даних, жодного SSR/ISR.
// Увесь вміст (товари, фільтр, кошик) формується і завантажується вже в
// браузері, як у класичному SPA з client-side фетчингом (на противагу
// "optimized" ../[category]/page.tsx з ISR + ProductService на сервері).
type Props = {
  params: Promise<{ category: string }>;
};

export default async function UnoptimizedCategoryPage({ params }: Props) {
  const { category } = await params;
  return <UnoptimizedCategoryClient category={category} />;
}
