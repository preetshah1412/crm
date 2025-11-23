interface CsvFieldMap {
  [key: string]: string | number | null | undefined;
}

const escapeCsvValue = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return '';
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

export const buildCsv = (rows: CsvFieldMap[], headers?: string[]): string => {
  if (!rows.length) {
    return headers ? `${headers.join(',')}\n` : '';
  }
  const computedHeaders = headers ?? Object.keys(rows[0]);
  const headerLine = computedHeaders.join(',');
  const body = rows
    .map((row) => computedHeaders.map((key) => escapeCsvValue(row[key])).join(','))
    .join('\n');
  return `${headerLine}\n${body}`;
};

export const downloadCsv = (filename: string, rows: CsvFieldMap[], headers?: string[]) => {
  const csv = buildCsv(rows, headers);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
