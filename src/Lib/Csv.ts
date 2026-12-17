// CSV serialization for chart and table data: RFC 4180 quoting, UTF-8 BOM for spreadsheet apps and neutralization of formula injection.

/** A CSV cell value. */
export type CsvCell = string | number | boolean | null | undefined;

/**
 * Escapes one CSV cell.
 *
 * @param value - The cell value; null and undefined become empty (missing).
 * @returns The quoted-if-needed cell text. Strings starting with = + - @ are prefixed with an apostrophe.
 */
export function EscapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Serializes rows to CSV.
 *
 * @param headers - Column header texts.
 * @param keys - Row keys, in the same order as headers.
 * @param rows - Row objects.
 * @returns CSV text with a leading BOM and CRLF line breaks.
 */
export function ToCsv(headers: string[], keys: string[], rows: Record<string, CsvCell>[]): string {
  const lines = [headers.map(EscapeCsvCell).join(","), ...rows.map((row) => keys.map((key) => EscapeCsvCell(row[key])).join(","))];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
