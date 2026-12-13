import { SubtopicDetail } from '../types';

export interface LearningDemandsParseResult {
  items: SubtopicDetail[];
  defaultEventName: string;
  defaultPrimaryOrg: string;
}

/**
 * RFC 4180 CSV parser that properly preserves commas, newlines, and escaped
 * double-quotes ("") inside double-quoted fields.
 */
export function parseCsvRows(csvText: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r') {
      if (cleanText[i + 1] === '\n') {
        i++;
      }
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

const normalizeHeader = (header: string): string =>
  header.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Extracts only the supported Learning Demands CSV fields, dropping any extra columns.
 */
export function parseLearningDemandsCsv(csvText: string): LearningDemandsParseResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one data row.');
  }

  const headers = rows[0].map(normalizeHeader);
  const idxShortDesc = headers.indexOf('short description');
  if (idxShortDesc === -1) {
    throw new Error('Missing required "Short Description" column in CSV header.');
  }

  const idxEvent = headers.indexOf('event / exercise');
  const idxDemand = headers.indexOf('event-specific demand');
  const idxCriteria = headers.indexOf('observation criteria');
  const idxUnit = headers.indexOf('assessed unit');
  const idxWff = headers.indexOf('warfighting function');

  const getCell = (row: string[], idx: number): string =>
    idx >= 0 && idx < row.length ? row[idx].trim() : '';

  const items: SubtopicDetail[] = [];
  let defaultEventName = '';
  let defaultPrimaryOrg = '';

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const subtopic = getCell(row, idxShortDesc);
    if (!subtopic) continue;

    const event = getCell(row, idxEvent);
    const demand = getCell(row, idxDemand);
    const criteria = getCell(row, idxCriteria);
    const unit = getCell(row, idxUnit);
    const warfightingFunction = getCell(row, idxWff);

    if (!defaultEventName && event) defaultEventName = event;
    if (!defaultPrimaryOrg && unit) defaultPrimaryOrg = unit;

    items.push({
      subtopic,
      ...(event ? { event } : {}),
      ...(demand ? { demand } : {}),
      ...(criteria ? { criteria } : {}),
      ...(unit ? { unit } : {}),
      ...(warfightingFunction ? { warfightingFunction } : {}),
    });
  }

  if (items.length === 0) {
    throw new Error('No rows with a non-empty "Short Description" were found in the CSV.');
  }

  return {
    items,
    defaultEventName,
    defaultPrimaryOrg,
  };
}
