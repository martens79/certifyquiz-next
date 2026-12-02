/** Scarica un CSV gia' serializzato (es. l'export funnel, composto dal backend). */
export function downloadCsvText(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Difesa dalla CSV/formula injection, stesse regole di utils/csv.js del backend: nomi, email e note arrivano dagli
// utenti, e un testo che inizia con = + @, tab o a-capo (o con - senza essere un numero) verrebbe eseguito come formula.
const FORMULA_LEAD = /^[=+@\t\r\n]/;
const NEGATIVE_NON_NUMERIC = /^-(?!\d+(\.\d+)?$)/;

export function csvCell(value: unknown): string {
  let text = String(value ?? "");
  if (FORMULA_LEAD.test(text) || NEGATIVE_NON_NUMERIC.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function rowsToCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  return [
    headers.map((header) => (/^[=+\-@\t\r\n]|[",\r\n]/.test(header) ? csvCell(header) : header)).join(","),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(",")),
  ].join("\n");
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) {
    window.alert("Nessun dato disponibile da esportare.");
    return;
  }
  downloadCsvText(filename, rowsToCsv(rows));
}
