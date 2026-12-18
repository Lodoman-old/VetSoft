type Entrada = {
  count: number;
  resetAt: number;
};

const memoria = new Map<string, Entrada>();

export type LimiteResultado = {
  ok: boolean;
  restantes: number;
  retryAfterSeconds: number;
};

/**
 * Límite simple en memoria para login y endpoints públicos.
 * Para varias instancias conviene moverlo a Redis o a la base de datos.
 */
export function limitar(
  clave: string,
  maximo: number,
  ventanaMs: number,
): LimiteResultado {
  const ahora = Date.now();
  const actual = memoria.get(clave);

  if (!actual || actual.resetAt <= ahora) {
    memoria.set(clave, { count: 1, resetAt: ahora + ventanaMs });
    return {
      ok: true,
      restantes: maximo - 1,
      retryAfterSeconds: Math.ceil(ventanaMs / 1000),
    };
  }

  if (actual.count >= maximo) {
    return {
      ok: false,
      restantes: 0,
      retryAfterSeconds: Math.max(
        0,
        Math.ceil((actual.resetAt - ahora) / 1000),
      ),
    };
  }

  actual.count += 1;
  memoria.set(clave, actual);

  return {
    ok: true,
    restantes: Math.max(0, maximo - actual.count),
    retryAfterSeconds: Math.max(
      0,
      Math.ceil((actual.resetAt - ahora) / 1000),
    ),
  };
}

export function reiniciarLimite(clave: string): void {
  memoria.delete(clave);
}
