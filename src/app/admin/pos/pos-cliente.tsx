"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CreditCard,
  Loader2,
  Minus,
  Package,
  Plus,
  ReceiptText,
  Scissors,
  Search,
  ShoppingCart,
  Trash2,
  UserRound,
  Wallet,
} from "lucide-react";
import { BarcodeScanInput } from "@/components/admin/barcode-scan-input";
import { formatCurrency, formatDuration } from "@/lib/format";
import { registrarVenta } from "./actions";

type ProductoPOS = {
  id: string;
  nombre: string;
  sku: string;
  codigoBarras: string | null;
  precioVenta: number;
  stock: number;
  unidad: string;
  categoria: string;
};

type Tamano = "CHICO" | "MEDIANO" | "GRANDE" | "GIGANTE";

type ServicioPOS = {
  id: string;
  nombre: string;
  categoria: string;
  precioBase: number;
  duracionMinutos: number;
  precios: {
    tamano: Tamano;
    precio: number;
    duracionMinutos: number;
  }[];
};

type LineaPOS = {
  key: string;
  tipo: "PRODUCTO" | "SERVICIO";
  productoId?: string;
  servicioId?: string;
  tamano?: Tamano;
  nombre: string;
  detalle?: string;
  precio: number;
  cantidad: number;
  stock?: number;
};

export type CitaInicialPOS = {
  id: string;
  folio: string;
  clienteId: string;
  cliente: string;
  telefono: string;
  mascota: string;
  groomer: string | null;
  lineas: LineaPOS[];
};

type ClientePOS = {
  id: string;
  nombre: string;
  apellidos: string | null;
  telefonoWhatsapp: string;
};

const TAMANOS: { value: Tamano; label: string }[] = [
  { value: "CHICO", label: "Chico" },
  { value: "MEDIANO", label: "Mediano" },
  { value: "GRANDE", label: "Grande" },
  { value: "GIGANTE", label: "Gigante" },
];

export function PosCliente({
  productos,
  servicios,
  clientes,
  cajaAbierta,
  citaInicial,
}: {
  productos: ProductoPOS[];
  servicios: ServicioPOS[];
  clientes: ClientePOS[];
  cajaAbierta: boolean;
  citaInicial?: CitaInicialPOS;
}) {
  const router = useRouter();
  const [lineas, setLineas] = useState<LineaPOS[]>(
    () => citaInicial?.lineas ?? [],
  );
  const [clienteId, setClienteId] = useState(citaInicial?.clienteId ?? "");
  const [tab, setTab] = useState<"PRODUCTOS" | "SERVICIOS">("PRODUCTOS");
  const [busqueda, setBusqueda] = useState("");
  const [tamano, setTamano] = useState<Tamano>("MEDIANO");
  const [metodoPago, setMetodoPago] = useState<
    "EFECTIVO" | "TARJETA" | "TRANSFERENCIA"
  >("EFECTIVO");
  const [segundoMetodo, setSegundoMetodo] = useState<
    "" | "EFECTIVO" | "TARJETA" | "TRANSFERENCIA"
  >("");
  const [segundoMonto, setSegundoMonto] = useState("");
  const [descuento, setDescuento] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const subtotal = lineas.reduce(
    (total, linea) => total + linea.precio * linea.cantidad,
    0,
  );
  const descuentoNumero = Math.min(
    Math.max(Number(descuento) || 0, 0),
    subtotal,
  );
  const total = subtotal - descuentoNumero;

  const productosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return productos;

    return productos.filter((producto) =>
      [producto.nombre, producto.sku, producto.codigoBarras]
        .filter(Boolean)
        .some((valor) => valor!.toLowerCase().includes(termino)),
    );
  }, [productos, busqueda]);

  function agregarProducto(producto: ProductoPOS) {
    setError(null);
    const key = `producto:${producto.id}`;
    const existente = lineas.find((linea) => linea.key === key);

    if (existente && existente.cantidad >= producto.stock) {
      setError(`Solo hay ${producto.stock} de ${producto.nombre}.`);
      return;
    }

    setLineas((actuales) => {
      const enTicket = actuales.find((linea) => linea.key === key);

      if (enTicket) {
        return actuales.map((linea) =>
          linea.key === key
            ? { ...linea, cantidad: linea.cantidad + 1 }
            : linea,
        );
      }

      return [
        ...actuales,
        {
          key,
          tipo: "PRODUCTO",
          productoId: producto.id,
          nombre: producto.nombre,
          detalle: producto.categoria,
          precio: producto.precioVenta,
          cantidad: 1,
          stock: producto.stock,
        },
      ];
    });
  }

  function agregarServicio(servicio: ServicioPOS) {
    setError(null);
    const precio =
      servicio.precios.find((item) => item.tamano === tamano)?.precio ??
      servicio.precioBase;

    setLineas((actuales) => [
      ...actuales,
      {
        key: `servicio:${servicio.id}:${tamano}:${Date.now()}:${Math.random()
          .toString(36)
          .slice(2, 6)}`,
        tipo: "SERVICIO",
        servicioId: servicio.id,
        tamano,
        nombre: servicio.nombre,
        detalle: `Tamaño ${TAMANOS.find((t) => t.value === tamano)?.label ?? tamano}`,
        precio,
        cantidad: 1,
      },
    ]);
  }

  function cambiarCantidad(key: string, cantidad: number) {
    setLineas((actuales) =>
      actuales
        .map((linea) => {
          if (linea.key !== key) return linea;
          const maximo = linea.stock ?? 99;
          return {
            ...linea,
            cantidad: Math.min(Math.max(1, cantidad), maximo),
          };
        })
        .filter((linea) => linea.cantidad > 0),
    );
  }

  function quitarLinea(key: string) {
    setLineas((actuales) => actuales.filter((linea) => linea.key !== key));
  }

  function escanear(codigo: string) {
    const producto = productos.find(
      (item) =>
        item.codigoBarras === codigo ||
        item.sku.toLowerCase() === codigo.toLowerCase(),
    );

    if (!producto) {
      setError(`No encontramos un producto con el código ${codigo}.`);
      return;
    }

    setTab("PRODUCTOS");
    agregarProducto(producto);
  }

  async function cobrar() {
    setError(null);

    if (lineas.length === 0) {
      setError("Agrega al menos un producto o servicio.");
      return;
    }

    setEnviando(true);

    const montoSegundo = Math.min(
      Math.max(Number(segundoMonto) || 0, 0),
      total,
    );

    if (montoSegundo > 0 && !segundoMetodo) {
      setError("Selecciona el segundo método de pago.");
      setEnviando(false);
      return;
    }

    const pagos: {
      metodo: "EFECTIVO" | "TARJETA" | "TRANSFERENCIA";
      monto: number;
    }[] = [
      {
        metodo: metodoPago,
        monto: total - montoSegundo,
      },
    ];

    if (montoSegundo > 0 && segundoMetodo) {
      pagos.push({ metodo: segundoMetodo, monto: montoSegundo });
    }

    try {
      const resultado = await registrarVenta({
        items: lineas.map((linea) =>
          linea.tipo === "PRODUCTO"
            ? {
                tipo: "PRODUCTO" as const,
                productoId: linea.productoId,
                cantidad: linea.cantidad,
              }
            : {
                tipo: "SERVICIO" as const,
                servicioId: linea.servicioId,
                tamano: linea.tamano,
                cantidad: linea.cantidad,
              },
        ),
        descuento: descuentoNumero,
        metodoPago,
        pagos,
        citaId: citaInicial?.id,
        clienteId: clienteId || undefined,
      });

      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }

      router.push(`/admin/pos/ticket/${resultado.ventaId}`);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      {!cajaAbierta && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 lg:col-span-2">
          <p className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
            <Wallet className="size-4 shrink-0" aria-hidden="true" />
            No tienes una caja abierta. Las ventas no se ligarán a un corte.
          </p>
          <a
            href="/admin/caja"
            className="rounded-full bg-amber-900 px-3 py-1.5 text-[10px] font-extrabold text-white"
          >
            Abrir caja
          </a>
        </div>
      )}

      {citaInicial && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cielo-300 bg-cielo-100 px-4 py-3 lg:col-span-2">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.1em] text-marino/55 uppercase">
              <ReceiptText className="size-3.5" aria-hidden="true" />
              Cobrando cita {citaInicial.folio}
            </p>
            <p className="mt-0.5 text-sm font-extrabold">
              {citaInicial.mascota} · {citaInicial.cliente}
            </p>
            <p className="text-[11px] font-semibold text-marino/55">
              {citaInicial.telefono}
              {citaInicial.groomer ? ` · ${citaInicial.groomer}` : ""}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-extrabold text-marino/65">
            Servicios de la cita precargados
          </span>
        </div>
      )}

      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-marino/70">
              <UserRound className="size-4 text-marino/50" aria-hidden="true" />
              Cliente
            </p>
            <a
              href="/admin/clientes/nuevo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-extrabold text-rojo-600 hover:underline"
            >
              Crear cliente
            </a>
          </div>
          <select
            value={clienteId}
            onChange={(event) => setClienteId(event.target.value)}
            className="mt-2 w-full rounded-xl border border-marino/10 bg-white px-3 py-2.5 text-sm font-semibold text-marino outline-none focus:border-rojo focus:ring-2 focus:ring-rojo/15"
          >
            <option value="">Público general</option>
            {clientes.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nombre} {cliente.apellidos ?? ""} ·{" "}
                {cliente.telefonoWhatsapp}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[10px] font-semibold text-marino/45">
            La venta se guarda en el historial del cliente seleccionado.
          </p>
        </section>

        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <BarcodeScanInput onScan={escanear} label="Escanear producto" />
          <p className="mt-2 text-[10px] font-semibold text-marino/65">
            Compatible con lector USB/Bluetooth. También puedes buscar y hacer
            clic en el producto.
          </p>
        </section>

        <section className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full bg-arena p-1">
              <button
                type="button"
                onClick={() => setTab("PRODUCTOS")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  tab === "PRODUCTOS"
                    ? "bg-white text-marino shadow-sm"
                    : "text-marino/65"
                }`}
              >
                <Package className="size-3.5" aria-hidden="true" />
                Productos
              </button>
              <button
                type="button"
                onClick={() => setTab("SERVICIOS")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  tab === "SERVICIOS"
                    ? "bg-white text-marino shadow-sm"
                    : "text-marino/65"
                }`}
              >
                <Scissors className="size-3.5" aria-hidden="true" />
                Servicios y extras
              </button>
            </div>

            {tab === "PRODUCTOS" ? (
              <label className="relative w-full sm:w-64">
                <span className="sr-only">Buscar producto</span>
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-marino/60"
                  aria-hidden="true"
                />
                <input
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                  placeholder="Buscar producto..."
                  className="w-full rounded-lg border border-marino/10 py-2 pr-3 pl-9 text-xs font-semibold outline-none focus:border-rojo"
                />
              </label>
            ) : (
              <div className="flex flex-wrap gap-1">
                {TAMANOS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTamano(item.value)}
                    className={`rounded-full px-2.5 py-1.5 text-[10px] font-extrabold transition ${
                      tamano === item.value
                        ? "bg-marino text-white"
                        : "bg-arena text-marino/65"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-rojo-50 px-3 py-2 text-xs font-bold text-rojo-700">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          {tab === "PRODUCTOS" ? (
            <div className="mt-4 grid max-h-[520px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {productosFiltrados.map((producto) => (
                <button
                  key={producto.id}
                  type="button"
                  onClick={() => agregarProducto(producto)}
                  className="flex flex-col rounded-xl border border-marino/8 bg-white p-3 text-left transition hover:border-rojo/30 hover:bg-rojo-50/40"
                >
                  <span className="text-[9px] font-extrabold tracking-[0.08em] text-marino/65 uppercase">
                    {producto.categoria}
                  </span>
                  <span className="mt-1 line-clamp-2 text-xs font-extrabold">
                    {producto.nombre}
                  </span>
                  <span className="mt-2 flex items-end justify-between gap-1">
                    <span className="text-sm font-extrabold">
                      {formatCurrency(producto.precioVenta)}
                    </span>
                    <span className="text-[9px] font-bold text-marino/65">
                      {producto.stock} {producto.unidad}
                    </span>
                  </span>
                </button>
              ))}

              {productosFiltrados.length === 0 && (
                <p className="col-span-full rounded-xl bg-arena px-3 py-8 text-center text-xs font-semibold text-marino/65">
                  Sin productos con ese criterio.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 grid max-h-[520px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {servicios.map((servicio) => {
                const precio =
                  servicio.precios.find((item) => item.tamano === tamano)
                    ?.precio ?? servicio.precioBase;
                const duracion =
                  servicio.precios.find((item) => item.tamano === tamano)
                    ?.duracionMinutos ?? servicio.duracionMinutos;

                return (
                  <button
                    key={servicio.id}
                    type="button"
                    onClick={() => agregarServicio(servicio)}
                    className="flex items-start justify-between gap-3 rounded-xl border border-marino/8 bg-white p-3 text-left transition hover:border-rojo/30 hover:bg-rojo-50/40"
                  >
                    <span className="min-w-0">
                      <span className="block text-[9px] font-extrabold tracking-[0.08em] text-marino/65 uppercase">
                        {servicio.categoria}
                      </span>
                      <span className="mt-1 block text-xs font-extrabold">
                        {servicio.nombre}
                      </span>
                      <span className="mt-1 block text-[10px] font-semibold text-marino/65">
                        {formatDuration(duracion)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-extrabold">
                      {formatCurrency(precio)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-marino/8 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-marino/8 px-4 py-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="size-4 text-rojo" aria-hidden="true" />
              <h2 className="text-sm font-extrabold">Ticket actual</h2>
            </div>
            <span className="rounded-full bg-arena px-2.5 py-1 text-[10px] font-extrabold text-marino/65">
              {lineas.reduce((total, linea) => total + linea.cantidad, 0)}{" "}
              artículos
            </span>
          </div>

          {lineas.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-10 text-center">
              <ShoppingCart className="size-8 text-marino/25" aria-hidden="true" />
              <p className="mt-3 text-sm font-extrabold">Ticket vacío</p>
              <p className="mt-1 text-xs font-semibold text-marino/65">
                Escanea un producto o agrega un servicio.
              </p>
            </div>
          ) : (
            <ul className="max-h-[340px] divide-y divide-marino/5 overflow-y-auto px-4">
              {lineas.map((linea) => (
                <li key={linea.key} className="py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold">
                        {linea.nombre}
                      </p>
                      {linea.detalle && (
                        <p className="text-[9px] font-semibold text-marino/65">
                          {linea.detalle}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => quitarLinea(linea.key)}
                      aria-label={`Quitar ${linea.nombre}`}
                      className="flex size-6 shrink-0 items-center justify-center rounded-full text-marino/60 hover:bg-rojo-50 hover:text-rojo"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-full border border-marino/10">
                      <button
                        type="button"
                        onClick={() =>
                          cambiarCantidad(linea.key, linea.cantidad - 1)
                        }
                        aria-label="Disminuir"
                        className="flex size-7 items-center justify-center text-marino/60"
                      >
                        <Minus className="size-3" aria-hidden="true" />
                      </button>
                      <span className="min-w-5 text-center text-[11px] font-extrabold">
                        {linea.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          cambiarCantidad(linea.key, linea.cantidad + 1)
                        }
                        disabled={
                          linea.stock !== undefined &&
                          linea.cantidad >= linea.stock
                        }
                        aria-label="Aumentar"
                        className="flex size-7 items-center justify-center text-marino/60 disabled:opacity-25"
                      >
                        <Plus className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs font-extrabold">
                      {formatCurrency(linea.precio * linea.cantidad)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-3 border-t border-marino/8 bg-arena/60 px-4 py-3">
            <div className="flex items-center justify-between text-xs font-semibold text-marino/60">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>

            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-marino/60">
              <span>Descuento</span>
              <input
                value={descuento}
                onChange={(event) => setDescuento(event.target.value)}
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                placeholder="$0"
                className="w-24 rounded-lg border border-marino/10 bg-white px-2 py-1.5 text-right text-xs font-bold outline-none focus:border-rojo"
              />
            </label>

            <div className="flex items-end justify-between border-t border-marino/10 pt-2">
              <span className="text-sm font-extrabold">Total</span>
              <span className="text-xl font-extrabold">
                {formatCurrency(total)}
              </span>
            </div>

            <div>
              <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/65 uppercase">
                Método de pago
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {[
                  { value: "EFECTIVO" as const, label: "Efectivo", icono: Banknote },
                  { value: "TARJETA" as const, label: "Tarjeta", icono: CreditCard },
                  { value: "TRANSFERENCIA" as const, label: "Transfer.", icono: ReceiptText },
                ].map(({ value, label, icono: Icono }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMetodoPago(value)}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[9px] font-extrabold transition ${
                      metodoPago === value
                        ? "border-marino bg-marino text-white"
                        : "border-marino/10 bg-white text-marino/65"
                    }`}
                  >
                    <Icono className="size-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-marino/8 bg-arena/60 p-2.5">
              <p className="text-[9px] font-extrabold tracking-[0.08em] text-marino/55 uppercase">
                Pago mixto (opcional)
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <select
                  value={segundoMetodo}
                  onChange={(event) =>
                    setSegundoMetodo(
                      event.target.value as
                        | ""
                        | "EFECTIVO"
                        | "TARJETA"
                        | "TRANSFERENCIA",
                    )
                  }
                  className="w-full rounded-lg border border-marino/10 bg-white px-2 py-1.5 text-[10px] font-bold outline-none focus:border-rojo"
                >
                  <option value="">Sin segundo pago</option>
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="TARJETA">Tarjeta</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                </select>
                <input
                  type="number"
                  min="0"
                  max={total}
                  step="0.01"
                  value={segundoMonto}
                  onChange={(event) => setSegundoMonto(event.target.value)}
                  placeholder="Monto"
                  className="w-full rounded-lg border border-marino/10 bg-white px-2 py-1.5 text-right text-[10px] font-bold outline-none focus:border-rojo"
                />
              </div>
              {Number(segundoMonto) > 0 && (
                <p className="mt-1.5 text-[9px] font-semibold text-marino/60">
                  {metodoPago}: $
                  {Math.max(total - Number(segundoMonto), 0).toFixed(2)} ·{" "}
                  {segundoMetodo || "elige método"}: $
                  {Math.min(Number(segundoMonto), total).toFixed(2)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={cobrar}
              disabled={enviando || lineas.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rojo px-4 py-3 text-sm font-extrabold text-white shadow-cta transition hover:bg-rojo-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {enviando ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="size-4" aria-hidden="true" />
              )}
              Cobrar e imprimir ticket
            </button>

            <p className="text-center text-[9px] font-semibold text-marino/60">
              El inventario se descuenta automáticamente al cobrar.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
