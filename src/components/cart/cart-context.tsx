"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY = "vetsoft_cart_v1";
const EMPTY_ITEMS: CartItem[] = [];

export type CartItem = {
  key: string;
  kind: "producto" | "servicio";
  refId: string;
  nombre: string;
  detalle?: string;
  precio: number;
  cantidad: number;
  stock?: number;
  categoria?: string;
  servicioId?: string;
  tamano?: "CHICO" | "MEDIANO" | "GRANDE" | "GIGANTE";
  extras?: string[];
  fechaHora?: string;
  mascotaNombre?: string;
  especie?: "PERRO" | "GATO" | "OTRO";
  groomerId?: string;
};

export type NuevoProducto = {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  categoria?: string;
};

export type NuevoServicio = {
  servicioId: string;
  nombre: string;
  detalle?: string;
  precio: number;
  tamano?: "CHICO" | "MEDIANO" | "GRANDE" | "GIGANTE";
  extras?: string[];
  fechaHora?: string;
  mascotaNombre?: string;
  especie?: "PERRO" | "GATO" | "OTRO";
  groomerId?: string;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  hydrated: boolean;
  lastAdded: { name: string; key: number } | null;
  addProducto: (producto: NuevoProducto) => void;
  addServicio: (servicio: NuevoServicio) => void;
  removeItem: (key: string) => void;
  setCantidad: (key: string, cantidad: number) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function esItemValido(item: unknown): item is CartItem {
  if (!item || typeof item !== "object") return false;
  const candidato = item as Partial<CartItem>;

  return (
    typeof candidato.key === "string" &&
    (candidato.kind === "producto" || candidato.kind === "servicio") &&
    typeof candidato.nombre === "string" &&
    typeof candidato.precio === "number" &&
    typeof candidato.cantidad === "number" &&
    candidato.cantidad > 0
  );
}

function leerCarrito(): CartItem[] {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (!guardado) return EMPTY_ITEMS;

    const parsed = JSON.parse(guardado);
    return Array.isArray(parsed) ? parsed.filter(esItemValido) : EMPTY_ITEMS;
  } catch {
    return EMPTY_ITEMS;
  }
}

// Store externo: localStorage es la fuente de verdad del carrito.
let cache: CartItem[] | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  if (cache === null) cache = leerCarrito();
  return cache;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const alCambiarStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cache = null;
    listener();
  };

  window.addEventListener("storage", alCambiarStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", alCambiarStorage);
  };
}

function actualizar(updater: (items: CartItem[]) => CartItem[]) {
  cache = updater(getSnapshot());

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Sin persistencia disponible; el carrito sigue en memoria.
  }

  listeners.forEach((listener) => listener());
}

function subscribeHydrated(): () => void {
  return () => {};
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false,
  );
  const [isOpen, setIsOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<{
    name: string;
    key: number;
  } | null>(null);

  const addProducto = useCallback((producto: NuevoProducto) => {
    if (producto.stock <= 0) return;

    actualizar((actuales) => {
      const key = `producto:${producto.id}`;
      const existente = actuales.find((item) => item.key === key);

      if (existente) {
        if (existente.cantidad >= producto.stock) return actuales;

        return actuales.map((item) =>
          item.key === key
            ? { ...item, cantidad: item.cantidad + 1 }
            : item,
        );
      }

      return [
        ...actuales,
        {
          key,
          kind: "producto",
          refId: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: 1,
          stock: producto.stock,
          categoria: producto.categoria,
        },
      ];
    });

    setLastAdded({ name: producto.nombre, key: Date.now() });
  }, []);

  const addServicio = useCallback((servicio: NuevoServicio) => {
    const key = `servicio:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;

    actualizar((actuales) => [
      ...actuales,
      {
        key,
        kind: "servicio",
        refId: servicio.servicioId,
        nombre: servicio.nombre,
        detalle: servicio.detalle,
        precio: servicio.precio,
        cantidad: 1,
        servicioId: servicio.servicioId,
        tamano: servicio.tamano,
        extras: servicio.extras,
        fechaHora: servicio.fechaHora,
        mascotaNombre: servicio.mascotaNombre,
        especie: servicio.especie,
        groomerId: servicio.groomerId,
      },
    ]);

    setLastAdded({ name: servicio.nombre, key: Date.now() });
  }, []);

  const removeItem = useCallback((key: string) => {
    actualizar((actuales) => actuales.filter((item) => item.key !== key));
  }, []);

  const setCantidad = useCallback((key: string, cantidad: number) => {
    actualizar((actuales) =>
      actuales
        .map((item) => {
          if (item.key !== key) return item;

          const maximo = item.stock ?? Number.POSITIVE_INFINITY;
          return {
            ...item,
            cantidad: Math.min(Math.max(1, cantidad), maximo),
          };
        })
        .filter((item) => item.cantidad > 0),
    );
  }, []);

  const clear = useCallback(() => actualizar(() => []), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((total, item) => total + item.cantidad, 0);
    const subtotal = items.reduce(
      (total, item) => total + item.precio * item.cantidad,
      0,
    );

    return {
      items,
      count,
      subtotal,
      isOpen,
      hydrated,
      lastAdded,
      addProducto,
      addServicio,
      removeItem,
      setCantidad,
      clear,
      openCart,
      closeCart,
    };
  }, [
    items,
    isOpen,
    hydrated,
    lastAdded,
    addProducto,
    addServicio,
    removeItem,
    setCantidad,
    clear,
    openCart,
    closeCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart debe usarse dentro de CartProvider");
  }

  return context;
}
