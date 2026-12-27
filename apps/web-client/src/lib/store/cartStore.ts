import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Business, Product } from '@/types';

export interface CartBusiness {
  id: string;
  name: string;
  hasDelivery: boolean;
  hasPickup: boolean;
  deliveryFee: number;
  minOrderValue: number;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
  maxQuantity: number;
}

interface CartState {
  business: CartBusiness | null;
  items: CartItem[];
  /** false si es un servicio o si el carrito es de otro negocio; la UI distingue ambos casos. */
  add: (business: Business, product: Product, quantity?: number) => boolean;
  replaceWith: (business: Business, product: Product) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  pruneServices: (products: Product[]) => number;
}

const toCartBusiness = (b: Business): CartBusiness => ({
  id: b.id,
  name: b.name,
  hasDelivery: !!b.hasDelivery,
  hasPickup: b.hasPickup !== false,
  deliveryFee: Number(b.deliveryFee ?? 0),
  minOrderValue: Number(b.minOrderValue ?? 0),
});

const maxFor = (p: Product) => (p.trackStock ? Math.min(99, p.stock) : 99);

// Un pedido es de un solo negocio: el carrito también.
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      business: null,
      items: [],

      add: (business, product, quantity = 1) => {
        if (product.kind === 'SERVICE') return false;
        const current = get().business;
        if (current && current.id !== business.id && get().items.length > 0) return false;
        const items = [...get().items];
        const existing = items.find((i) => i.productId === product.id);
        if (existing) {
          existing.quantity = Math.min(existing.maxQuantity, existing.quantity + quantity);
        } else {
          items.push({
            productId: product.id,
            name: product.name,
            price: Number(product.price),
            image: product.images[0],
            quantity: Math.min(maxFor(product), quantity),
            maxQuantity: maxFor(product),
          });
        }
        set({ business: toCartBusiness(business), items });
        return true;
      },

      replaceWith: (business, product) => {
        if (product.kind === 'SERVICE') return;
        set({ business: null, items: [] });
        get().add(business, product);
      },

      setQuantity: (productId, quantity) =>
        set({
          items: get()
            .items.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(i.maxQuantity, quantity) } : i))
            .filter((i) => i.quantity > 0),
        }),

      remove: (productId) => {
        const items = get().items.filter((i) => i.productId !== productId);
        set({ items, business: items.length ? get().business : null });
      },

      pruneServices: (products) => {
        const ids = new Set(products.filter(p => p.kind === 'SERVICE').map(p => p.id));
        const current = get().items;
        const items = current.filter(item => !ids.has(item.productId));
        const removed = current.length - items.length;
        if (removed) set({ items, business: items.length ? get().business : null });
        return removed;
      },
      clear: () => set({ business: null, items: [] }),
    }),
    { name: 'vc-cart' },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
