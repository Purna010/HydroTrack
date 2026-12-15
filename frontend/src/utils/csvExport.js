/**
 * Utility to export tabular data to a downloadable CSV file.
 * Automatically handles UTF-8 encoding (Excel compatibility with BOM)
 * and escapes special characters, quotes, and commas.
 *
 * @param {string} filename - Desired download filename (e.g. 'bills_export.csv')
 * @param {string[]} headers - Array of column header strings
 * @param {Array<Array<any>>} rows - 2D array of row data
 */
export const exportToCsv = (filename, headers, rows) => {
  if (!rows || !rows.length) {
    alert('No data available to export.');
    return;
  }

  const escapeCell = (cell) => {
    if (cell === null || cell === undefined) return '""';
    const str = String(cell);
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const csvRows = [];

  // Header row
  if (headers && headers.length > 0) {
    csvRows.push(headers.map(escapeCell).join(','));
  }

  // Data rows
  rows.forEach((row) => {
    csvRows.push(row.map(escapeCell).join(','));
  });

  const csvString = csvRows.join('\r\n');

  // \uFEFF is UTF-8 Byte Order Mark so Microsoft Excel opens it with proper UTF-8 decoding
  const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default exportToCsv;