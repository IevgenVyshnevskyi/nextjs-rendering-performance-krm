"use client";

import { useState, useTransition } from "react";
import { Dialog, DialogPanel } from "@headlessui/react";
import { ShoppingCart, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { submitOrder } from "@/app/[locale]/cart/actions";

// Правий drawer - та сама ідіома, що й мобільне меню в Header.tsx
// (Dialog/DialogPanel, fixed inset-y-0 right-0 ... sm:max-w-sm), щоб UI кошика
// не вигадував новий патерн, а повторював уже прийнятий у застосунку.
export default function CartWidget() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [orderResult, setOrderResult] = useState<string | null>(null);
  const { items, itemCount, removeItem, updateQuantity, clear } = useCart();

  const handleCheckout = () => {
    setOrderResult(null);
    startTransition(async () => {
      const result = await submitOrder(
        items.map((i) => ({ productId: i.productId, name: i.name, price: i.price, quantity: i.quantity }))
      );
      if (result.ok) {
        setOrderResult(`Замовлення №${result.orderId} оформлено`);
        clear();
      } else {
        setOrderResult(result.error);
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative inline-flex items-center rounded-md p-2 text-gray-300 hover:text-white"
        aria-label="Кошик"
      >
        <ShoppingCart aria-hidden="true" className="size-6" />
        {itemCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-xs font-semibold text-white">
            {itemCount}
          </span>
        )}
      </button>

      <Dialog open={open} onClose={setOpen} className="relative z-50">
        <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
        <div className="fixed inset-0 flex justify-end">
          <DialogPanel className="flex h-full w-full flex-col overflow-y-auto bg-white dark:bg-gray-900 p-6 sm:max-w-sm shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Кошик</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="-m-2.5 rounded-md p-2.5 text-gray-500 dark:text-gray-400"
              >
                <span className="sr-only">Закрити</span>
                <X aria-hidden="true" className="size-6" />
              </button>
            </div>

            {items.length === 0 ? (
              <p className="mt-8 text-gray-500 dark:text-gray-400">Кошик порожній.</p>
            ) : (
              <div className="mt-6 flex-1 space-y-4">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 rounded-lg border dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{item.price}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="rounded-md border dark:border-gray-600 px-2 text-gray-700 dark:text-gray-300"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-gray-900 dark:text-white">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="rounded-md border dark:border-gray-600 px-2 text-gray-700 dark:text-gray-300"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="ml-1 text-red-600 hover:text-red-700"
                        aria-label="Видалити"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {orderResult && (
              <p className="mt-4 text-sm text-green-700 dark:text-green-400">{orderResult}</p>
            )}

            <button
              type="button"
              disabled={items.length === 0 || isPending}
              onClick={handleCheckout}
              className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-2 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {isPending ? "Оформлення..." : "Оформити замовлення"}
            </button>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
