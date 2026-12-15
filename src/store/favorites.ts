import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CardProduct } from "@/components/product-card";

// Favourites are kept on this device only (localStorage), like the cart.
interface FavoritesState {
  items: CardProduct[];
  toggle: (product: CardProduct) => void;
  isFavorite: (productId: string) => boolean;
  clear: () => void;
}

const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (product) =>
        set((state) =>
          state.items.some((item) => item._id === product._id) ?
            { items: state.items.filter((item) => item._id !== product._id) }
          : { items: [...state.items, product] },
        ),
      isFavorite: (productId) =>
        get().items.some((item) => item._id === productId),
      clear: () => set({ items: [] }),
    }),
    { name: "favorites-storage" },
  ),
);

export default useFavoritesStore;
