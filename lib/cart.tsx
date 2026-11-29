"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import type { Product } from "./catalog";

export interface CartLine {
  id: number;
  qty: number;
}

interface CartCtx {
  lines: CartLine[];
  adjustQty: (product: Product, change: 1 | -1) => void;
  setQty: (product: Product, qty: number) => void;
  remove: (id: number) => void;
  clear: () => void;
  count: number;
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "socks_cart_v1";

export function cartQuantityLimit(product: Product) {
  return Math.min(product.stock, 99);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  // Don't write until the saved cart has been read, or the initial empty
  // state can overwrite it (e.g. when effects run twice in dev).
  const [loaded, setLoaded] = useState(false);

  // Hydrate from localStorage after mount (not available during SSR).
  /* oxlint-disable react/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // Hydrate from browser storage only after mount to keep server and client renders consistent.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);
  /* oxlint-enable react/set-state-in-effect */

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, loaded]);

  const api = useMemo<CartCtx>(() => {
    function updateQty(product: Product, getQty: (current: number) => number) {
      setLines((prev) => {
        const line = prev.find(({ id }) => id === product.id);
        const current = line?.qty ?? 0;
        // A saved quantity above current stock can still be reduced.
        const qty = Math.min(getQty(current), Math.max(current, cartQuantityLimit(product)));
        if (qty === current) return prev;
        if (qty <= 0) return prev.filter(({ id }) => id !== product.id);
        if (!line) return [...prev, { id: product.id, qty }];
        return prev.map((item) => item === line ? { ...item, qty } : item);
      });
    }

    return {
      lines,
      adjustQty: (product, change) => updateQty(product, (current) => current + change),
      setQty: (product, qty) => updateQty(product, () => qty),
      remove: (id) => setLines((prev) => prev.filter((l) => l.id !== id)),
      clear: () => setLines([]),
      count: lines.reduce((s, l) => s + l.qty, 0),
    };
  }, [lines]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("CartProvider missing");
  return v;
}

export function joinCart(
  lines: CartLine[],
  products: Product[]
): Array<{ product: Product; qty: number }> {
  const map = new Map(products.map((p) => [p.id, p]));
  return lines
    .map((l) => ({ product: map.get(l.id), qty: l.qty }))
    .filter((x): x is { product: Product; qty: number } => Boolean(x.product));
}
