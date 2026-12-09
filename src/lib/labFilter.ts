// Чиста, ізольована від фреймворку логіка лабораторії продуктивності -
// навмисно без жодних імпортів (у т.ч. без псевдонімів шляхів "@/...") і без
// звернень до файлової системи, щоб модульний тест (розділ 4.2.1 методички)
// міг виконуватися напряму через вбудований тест-раннер Node.js (node:test)
// без резолвера шляхів Next.js/TypeScript.

export function filterByCategory<T extends { category: string }>(
  items: T[],
  category: string
): T[] {
  return items.filter((item) => item.category === category);
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
