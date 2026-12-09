import { render, screen, fireEvent } from "@testing-library/react";
import { CartProvider, useCart } from "./CartContext";
import { Product } from "@/types";

const sampleProduct: Product = {
  id: 1,
  name: "Механізм Юніор",
  href: "#",
  price: "38.00 грн./шт.",
  imageSrc: { image: "/images/products/2.mechanism-junior/item1.jpg" },
  imageAlt: "Junior mechanism.",
  category: "mechanisms",
  thickness: "2,0 мм",
  size: "",
  type: "Без ребра жорсткості",
  description: "",
};

// Тестовий компонент-споживач хуку useCart - імітує клієнтську дію
// "Додати в кошик" (розділ 4.2.1 КРМ: "компоненти кошика коректно обробляють
// додавання товарів").
function TestConsumer() {
  const { items, itemCount, addItem, removeItem } = useCart();
  return (
    <div>
      <p data-testid="count">{itemCount}</p>
      <button onClick={() => addItem(sampleProduct)}>Додати</button>
      <button onClick={() => removeItem(sampleProduct.id)}>Видалити</button>
      <ul>
        {items.map((i) => (
          <li key={i.productId}>
            {i.name} × {i.quantity}
          </li>
        ))}
      </ul>
    </div>
  );
}

describe("CartContext", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("додає товар у кошик і оновлює лічильник", () => {
    render(
      <CartProvider>
        <TestConsumer />
      </CartProvider>
    );

    expect(screen.getByTestId("count").textContent).toBe("0");
    fireEvent.click(screen.getByText("Додати"));
    expect(screen.getByTestId("count").textContent).toBe("1");
    expect(screen.getByText(/Механізм Юніор × 1/)).toBeInTheDocument();
  });

  it("повторне додавання того самого товару збільшує кількість, а не дублює рядок", () => {
    render(
      <CartProvider>
        <TestConsumer />
      </CartProvider>
    );

    fireEvent.click(screen.getByText("Додати"));
    fireEvent.click(screen.getByText("Додати"));

    expect(screen.getByTestId("count").textContent).toBe("2");
    expect(screen.getAllByText(/Механізм Юніор/)).toHaveLength(1);
  });

  it("видаляє товар з кошика", () => {
    render(
      <CartProvider>
        <TestConsumer />
      </CartProvider>
    );

    fireEvent.click(screen.getByText("Додати"));
    fireEvent.click(screen.getByText("Видалити"));
    expect(screen.getByTestId("count").textContent).toBe("0");
  });
});
