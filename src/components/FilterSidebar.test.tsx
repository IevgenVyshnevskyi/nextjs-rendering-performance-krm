import { render, screen, fireEvent } from "@testing-library/react";
import FilterSidebar from "./FilterSidebar";
import { Product } from "@/types";

const products: Product[] = [
  {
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
  },
  {
    id: 2,
    name: "Механізм Юніор з ребром",
    href: "#",
    price: "40.00 грн./шт.",
    imageSrc: { image: "/images/products/1.mechanism-junior-strong/item1.jpg" },
    imageAlt: "Junior mechanism with rib.",
    category: "mechanisms",
    thickness: "3,0 мм",
    size: "",
    type: "З ребром жорсткості",
    description: "",
  },
];

// Модульне тестування клієнтського фільтра (розділ 3.1.2/3.4.1/4.2.1 КРМ):
// FilterSidebar отримує вже завантажений батьківським RSC-компонентом масив
// товарів і звужує його синхронно, без fetch()/мережевого запиту - onChange
// одразу викликає onFilteredChange із відфільтрованим масивом, що й
// перевіряється тут напряму (без моків мережі, бо її в цьому компоненті
// просто немає).
describe("FilterSidebar", () => {
  it("звужує список за типом без додаткового звернення до сервера", () => {
    const onFilteredChange = jest.fn();
    render(<FilterSidebar products={products} onFilteredChange={onFilteredChange} />);

    fireEvent.change(screen.getByLabelText("Тип:"), {
      target: { value: "З ребром жорсткості" },
    });

    expect(onFilteredChange).toHaveBeenCalledWith([products[1]]);
  });

  it("звужує список за товщиною", () => {
    const onFilteredChange = jest.fn();
    render(<FilterSidebar products={products} onFilteredChange={onFilteredChange} />);

    fireEvent.change(screen.getByLabelText("Товщина:"), {
      target: { value: "2,0 мм" },
    });

    expect(onFilteredChange).toHaveBeenCalledWith([products[0]]);
  });

  it("значення 'Усі' повертає весь отриманий список", () => {
    const onFilteredChange = jest.fn();
    render(<FilterSidebar products={products} onFilteredChange={onFilteredChange} />);

    fireEvent.change(screen.getByLabelText("Тип:"), {
      target: { value: "Без ребра жорсткості" },
    });
    fireEvent.change(screen.getByLabelText("Тип:"), { target: { value: "all" } });

    expect(onFilteredChange).toHaveBeenLastCalledWith(products);
  });

  it("не рендериться, якщо товари не мають значень типу чи товщини", () => {
    const { container } = render(
      <FilterSidebar
        products={[{ ...products[0], type: "", thickness: "" }]}
        onFilteredChange={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });
});
