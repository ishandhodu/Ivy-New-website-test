/**
 * Ivy Desk's CSV exports (ADR-0050; from Goldiam's House Desk): RFC 4180 quoting, CRLF rows and a UTF-8
 * byte-order mark (Excel then reads names with accents correctly). A cell that
 * a spreadsheet would run as a formula (`=`, `+`, `-`, `@`, or a leading tab
 * or return) is written with a `'` first, so it opens as text.
 */
export type CsvValue = string | number | boolean | Date | null | undefined;

const FORMULA_START = /^[=+\-@\t\r]/;

/** One cell, neutralised and quoted when it must be. */
export const csvCell = (value: CsvValue): string => {
  if (value === null || value === undefined) return "";
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** A whole file: a header row, then one row per record. */
export const toCsv = (header: readonly string[], rows: readonly CsvValue[][]): string =>
  `﻿${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
