/**
 * Nombres aceptados por la API de APICEP para el banco beneficiario.
 * Se usan también en la configuración de cuentas de transferencia.
 */
export const BANCOS = [
  { value: "BANAMEX", label: "Banamex" },
  { value: "BBVA MEXICO", label: "BBVA México" },
  { value: "SANTANDER", label: "Santander" },
  { value: "BANORTE", label: "Banorte" },
  { value: "HSBC", label: "HSBC" },
  { value: "AZTECA", label: "Banco Azteca" },
  { value: "SCOTIABANK", label: "Scotiabank" },
  { value: "INBURSA", label: "Inbursa" },
  { value: "BANCOPPEL", label: "BanCoppel" },
  { value: "STP", label: "STP" },
  { value: "NU", label: "Nu" },
  { value: "HEY BANCO", label: "Hey Banco" },
  { value: "KLAR", label: "Klar" },
  { value: "AFIRME", label: "Afirme" },
  { value: "BAJIO", label: "Banco del Bajío" },
  { value: "MIFEL", label: "Mifel" },
  { value: "BANREGIO", label: "Banregio" },
  { value: "COMPARTAMOS", label: "Compartamos" },
  { value: "BANJERCITO", label: "Banjercito" },
  { value: "MULTIVA BANCO", label: "Multiva" },
] as const;

export type BancoValue = (typeof BANCOS)[number]["value"];

export function bancoLabel(value: string): string {
  return BANCOS.find((banco) => banco.value === value)?.label ?? value;
}

export function esBancoValido(value: string): boolean {
  return BANCOS.some((banco) => banco.value === value);
}
