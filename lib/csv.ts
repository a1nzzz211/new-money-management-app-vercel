/**
 * Escape a single CSV cell.
 * - Prefix values starting with `=`, `+`, `-`, or `@` to prevent formula
 *   injection, ignoring any leading whitespace or control characters.
 * - Quote cells containing quotes, commas, or line breaks.
 */
export function escapeCsvCell(value: string): string {
  let cell = value;

  // Spreadsheet apps may trim leading whitespace before parsing the cell, so
  // detect the formula marker on the trimmed value but keep the original text.
  const trimmedStart = cell.replace(/^[\s\u0000-\u001f\u007f\uFEFF]+/, "");

  if (/^[=+\-@]/.test(trimmedStart)) {
    cell = `'${cell}`;
  }

  if (/[",\r\n]/.test(cell)) {
    cell = `"${cell.replace(/"/g, '""')}"`;
  }

  return cell;
}
