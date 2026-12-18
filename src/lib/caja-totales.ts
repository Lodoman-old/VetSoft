type Monto = { toNumber: () => number };

export type VentaParaCaja = {
  total: Monto;
  pagos: { metodo: string; monto: Monto }[];
  notasCredito?: { metodo: string; monto: Monto }[];
};

export type TotalesCaja = {
  efectivo: number;
  tarjeta: number;
  transferencia: number;
  paquetes: number;
  total: number;
};

/**
 * Suma los totales de una caja tomando en cuenta las notas de crédito.
 *
 * Las ventas parcialmente reembolsadas siguen en estado PAGADA, pero sus
 * pagos originales no cambian. Para que el desglose por método coincida con
 * el total real, se restan las notas de crédito según su método.
 *
 * Las ventas totalmente reembolsadas quedan en estado REEMBOLSADA y no se
 * incluyen en la consulta, así que no hace falta restarlas aquí.
 */
export function calcularTotalesCaja(ventas: VentaParaCaja[]): TotalesCaja {
  const totales: TotalesCaja = {
    efectivo: 0,
    tarjeta: 0,
    transferencia: 0,
    paquetes: 0,
    total: 0,
  };

  for (const venta of ventas) {
    totales.total += venta.total.toNumber();

    for (const pago of venta.pagos) {
      const monto = pago.monto.toNumber();
      sumarMetodo(totales, pago.metodo, monto);
    }

    for (const nota of venta.notasCredito ?? []) {
      const monto = nota.monto.toNumber();
      sumarMetodo(totales, nota.metodo, -monto);
    }
  }

  return totales;
}

function sumarMetodo(totales: TotalesCaja, metodo: string, monto: number) {
  if (metodo === "EFECTIVO") totales.efectivo += monto;
  else if (metodo === "TARJETA") totales.tarjeta += monto;
  else if (metodo === "TRANSFERENCIA") totales.transferencia += monto;
  else if (metodo === "PAQUETE_PREPAGADO") totales.paquetes += monto;
}
