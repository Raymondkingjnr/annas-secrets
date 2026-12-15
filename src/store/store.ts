// import { product } from "@/modals/products";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CardProduct } from "@/components/product-card";
import { getEffectivePrice } from "@/lib/product-pricing";

export interface BasketItem {
  product: CardProduct;
  quantity: number;
}

interface BasketState {
  items: BasketItem[];
  addItem: (product: CardProduct) => void;
  removeItem: (productId: string) => void;
  /** Set an exact quantity; 0 or less removes the line. */
  setQuantity: (productId: string, quantity: number) => void;
  /** Remove a product from the cart entirely. */
  removeLine: (productId: string) => void;
  clearBasket: () => void;
  getTotalPrice: () => number;
  getCartCount: (productId: string) => number;
  getGroupedItems: () => BasketItem[];
}

const useBasketStore = create<BasketState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (product) =>
        set((state) => {
          const existingItem = state.items.find(
            (item) => item.product._id === product._id,
          );
          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.product._id === product._id ?
                  { ...item, quantity: item.quantity + 1 }
                : item,
              ),
            };
          } else {
            return { items: [...state.items, { product, quantity: 1 }] };
          }
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.reduce((acc, item) => {
            if (item.product._id === productId) {
              if (item.quantity > 1) {
                acc.push({ ...item, quantity: item.quantity - 1 });
              }
            } else {
              acc.push(item);
            }
            return acc;
          }, [] as BasketItem[]),
        })),
      setQuantity: (productId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0 ?
              state.items.filter((item) => item.product._id !== productId)
            : state.items.map((item) =>
                item.product._id === productId ?
                  { ...item, quantity: Math.floor(quantity) }
                : item,
              ),
        })),
      removeLine: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.product._id !== productId),
        })),
      clearBasket: () => set({ items: [] }),
      getTotalPrice: () =>
        get().items.reduce(
          (acc, item) => acc + getEffectivePrice(item.product) * item.quantity,
          0,
        ),
      getCartCount: (productId) => {
        const item = get().items.find((item) => item.product._id === productId);
        return item ? item.quantity : 0;
      },
      getGroupedItems: () => get().items,
    }),
    { name: "basket-storage" },
  ),
);

export default useBasketStore;
