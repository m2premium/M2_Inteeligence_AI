/**
 * M2 Intelligence AI - Chat PDF & Excel Exporter
 * Converts structured or conversational AI responses into downloadable
 * binary .pdf (jsPDF + jspdf-autotable) and .xlsx (SheetJS) files.
 */

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type ExportBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'table'; title?: string; headers: string[]; rows: string[][] }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'code'; language: string; content: string }
  | { type: 'paragraph'; text: string };

export interface ParsedExportDocument {
  title: string;
  fileBaseName: string;
  blocks: ExportBlock[];
  tables: Array<{ title: string; headers: string[]; rows: string[][] }>;
}

const DOWNLOAD_INTENT_RE =
  /\b(download(?:able)?|sauke|sauko|zazzage|nayi\s+download|yi\s+download|link\s+(?:na|ta|din)?\s*download|export\s+(?:as|to|into)|save\s+(?:as|to)|(?:as|in|to|into|format|file|bani|ban|send|give|create|make|generate)\s+(?:a\s+)?(?:pdf|excell?|xlsx|csv|spreadsheet))\b/i;

/**
 * Detects whether a user message asks for downloadable output, PDF, or Excel format
 * (supports English and Hausa phrasing).
 */
export function isDownloadIntent(prompt: string): boolean {
  const clean = (prompt || '').trim();
  if (!clean) return false;
  return DOWNLOAD_INTENT_RE.test(clean);
}

/**
 * Returns true if an assistant message has structured tabular data or report-length sections
 * suitable for immediate one-tap PDF/Excel download links.
 */
export function hasStructuredDownloadableContent(content: string): boolean {
  if (!content || content.length < 40) return false;
  if (/^\s*\|.+\|\s*\n\s*\|[\s:|-]+\|/m.test(content)) return true;
  if (/\[[^\]]+\]\((?:sandbox:|m2-download:|attachment:)/i.test(content)) return true;
  const headingCount = (content.match(/^#{1,3}\s+/gm) || []).length;
  const bulletCount = (content.match(/^\s*(?:[-*]|\d+\.)\s+/gm) || []).length;
  return headingCount >= 2 && bulletCount >= 4;
}

/**
 * Strips markdown formatting markers into clean readable plain text.
 */
export function stripMarkdownFormatting(input: string): string {
  return (input || '')
    .replace(/\[([^\]]+)\]\((?:sandbox:|m2-download:|attachment:)[^)]*\)/gi, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^>\s+/gm, '')
    .trim();
}

/**
 * Normalizes text for jsPDF built-in Helvetica font (WinAnsi / Latin-1) so
 * Hausa hooked letters and typographic punctuation render cleanly without glyph corruption.
 */
export function normalizePdfText(input: string): string {
  return stripMarkdownFormatting(input)
    .replace(/ɓ/g, 'b')
    .replace(/Ɓ/g, 'B')
    .replace(/ɗ/g, 'd')
    .replace(/Ɗ/g, 'D')
    .replace(/ƙ/g, 'k')
    .replace(/Ƙ/g, 'K')
    .replace(/ƴ/g, 'y')
    .replace(/Ƴ/g, 'Y')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

/**
 * Removes AI synthetic sandbox download sections/links if the model wrote them so
 * exported documents contain only real content.
 */
function cleanExportSourceMarkdown(markdown: string): string {
  return (markdown || '')
    .replace(/\[([^\]]+)\]\((?:sandbox:|m2-download:|attachment:)[^)]*\)/gi, '$1')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function sanitizeFileSlug(rawTitle: string, fallback = 'M2_Document'): string {
  const cleaned = stripMarkdownFormatting(rawTitle)
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 48)
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

function isMarkdownTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|');
  return cells.length > 0 && cells.every((c) => /^\s*:?-{2,}:?\s*$/.test(c));
}

function splitMarkdownTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => stripMarkdownFormatting(c.trim()));
}

/**
 * Parses Markdown AI response into structured headings, tables, lists, code blocks, and paragraphs.
 */
export function parseMarkdownForExport(markdown: string, titleHint?: string): ParsedExportDocument {
  const cleaned = cleanExportSourceMarkdown(markdown);
  const lines = cleaned.split('\n');
  const blocks: ExportBlock[] = [];
  const tables: Array<{ title: string; headers: string[]; rows: string[][] }> = [];

  let detectedTitle = '';
  let lastHeading = '';
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed || /^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // Fenced code blocks
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)/);
    if (fenceMatch) {
      const language = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }
      const codeBody = codeLines.join('\n').trim();
      if (codeBody) {
        blocks.push({ type: 'code', language, content: codeBody });
      }
      continue;
    }

    // Headings (# ... ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = stripMarkdownFormatting(headingMatch[2]);
      if (!detectedTitle && headingText.length > 1) {
        detectedTitle = headingText;
      }
      lastHeading = headingText;
      blocks.push({ type: 'heading', level, text: headingText });
      i += 1;
      continue;
    }

    // Markdown Table (header line + separator line + body rows)
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      isMarkdownTableSeparator(lines[i + 1])
    ) {
      const headers = splitMarkdownTableRow(trimmed);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowTrim = lines[i].trim();
        if (!rowTrim.startsWith('|') || !rowTrim.includes('|')) break;
        const parsedRow = splitMarkdownTableRow(rowTrim);
        // Normalize column count to match headers
        while (parsedRow.length < headers.length) parsedRow.push('');
        rows.push(parsedRow.slice(0, Math.max(headers.length, parsedRow.length)));
        i += 1;
      }
      if (headers.length > 0) {
        const tableTitle = lastHeading || `Table_${tables.length + 1}`;
        blocks.push({ type: 'table', title: tableTitle, headers, rows });
        tables.push({ title: tableTitle, headers, rows });
      }
      continue;
    }

    // Unordered or ordered lists
    if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed);
      const items: string[] = [];
      while (i < lines.length) {
        const itemTrim = lines[i].trim();
        const bulletMatch = itemTrim.match(/^[-*•]\s+(.+)$/);
        const numMatch = itemTrim.match(/^\d+\.\s+(.+)$/);
        if (bulletMatch) {
          items.push(stripMarkdownFormatting(bulletMatch[1]));
          i += 1;
        } else if (numMatch) {
          items.push(stripMarkdownFormatting(numMatch[1]));
          i += 1;
        } else {
          break;
        }
      }
      if (items.length > 0) {
        blocks.push({ type: 'list', ordered, items });
      }
      continue;
    }

    // Paragraph (coalesce contiguous non-special lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const pTrim = lines[i].trim();
      if (
        !pTrim ||
        /^```/.test(pTrim) ||
        /^#{1,4}\s+/.test(pTrim) ||
        /^[-*•]\s+/.test(pTrim) ||
        /^\d+\.\s+/.test(pTrim) ||
        /^---+$/.test(pTrim) ||
        (pTrim.startsWith('|') && i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(stripMarkdownFormatting(pTrim));
      i += 1;
    }
    const paraText = paraLines.join(' ').trim();
    if (paraText) {
      blocks.push({ type: 'paragraph', text: paraText });
    } else {
      i += 1;
    }
  }

  // Derive fallback title from hint or first non-greeting substantive line
  let resolvedTitle = detectedTitle || (titleHint ? stripMarkdownFormatting(titleHint) : '');
  if (!resolvedTitle) {
    const firstSubstantive = blocks.find((b) => b.type === 'heading' || b.type === 'paragraph');
    if (firstSubstantive && firstSubstantive.type === 'paragraph') {
      const withoutGreeting = firstSubstantive.text
        .replace(/^ok(?:,\s*|\s+)(?:m2\s+my\s+)?master[:,!]?\s*/i, '')
        .trim();
      resolvedTitle = withoutGreeting.slice(0, 56) || 'M2 Export Document';
    } else {
      resolvedTitle = 'M2 Export Document';
    }
  }

  return {
    title: resolvedTitle,
    fileBaseName: sanitizeFileSlug(resolvedTitle, 'M2_Export'),
    blocks,
    tables,
  };
}

function maybeToExcelCellValue(raw: string): string | number {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num) && trimmed.length <= 15) return num;
  }
  return trimmed;
}

function uniqueSheetName(rawName: string, used: Set<string>): string {
  const clean = (rawName || 'Sheet')
    .replace(/[:\\/?*\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28) || 'Sheet';

  let candidate = clean;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = `_${counter}`;
    candidate = `${clean.slice(0, 31 - suffix.length)}${suffix}`;
    counter += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function autoFitSheetColumns(ws: XLSX.WorkSheet, aoa: Array<Array<string | number>>): void {
  const colCount = aoa.reduce((max, row) => Math.max(max, row.length), 0);
  const cols: XLSX.ColInfo[] = [];
  for (let c = 0; c < colCount; c++) {
    let maxLen = 12;
    for (let r = 0; r < aoa.length; r++) {
      const val = String(aoa[r]?.[c] ?? '');
      maxLen = Math.max(maxLen, Math.min(val.length + 3, 56));
    }
    cols.push({ wch: maxLen });
  }
  ws['!cols'] = cols;
}

/**
 * Generates real binary Excel (.xlsx) workbook bytes from Markdown content.
 */
export function buildExcelWorkbookBytes(content: string, titleHint?: string): {
  bytes: Uint8Array;
  fileName: string;
  title: string;
} {
  const parsed = parseMarkdownForExport(content, titleHint);
  const wb = XLSX.utils.book_new();
  const usedSheetNames = new Set<string>();

  if (parsed.tables.length > 0) {
    parsed.tables.forEach((tbl, index) => {
      const sheetName = uniqueSheetName(
        tbl.title && !/^table_\d+$/i.test(tbl.title) ? tbl.title : `Table_${index + 1}`,
        usedSheetNames
      );
      const aoa: Array<Array<string | number>> = [
        tbl.headers,
        ...tbl.rows.map((r) => r.map(maybeToExcelCellValue)),
      ];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      autoFitSheetColumns(ws, aoa);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });
  }

  // Build Summary / Document sheet for non-table structured content (or fallback when no tables exist)
  const docRows: Array<Array<string | number>> = [['Section', 'Details / Value']];
  let currentSection = parsed.title;

  for (const block of parsed.blocks) {
    if (block.type === 'heading') {
      currentSection = block.text;
    } else if (block.type === 'list') {
      for (const item of block.items) {
        const kvMatch = item.match(/^([^:]{2,40}):\s+(.+)$/);
        if (kvMatch) {
          docRows.push([kvMatch[1].trim(), maybeToExcelCellValue(kvMatch[2])]);
        } else {
          docRows.push([currentSection, item]);
        }
      }
    } else if (block.type === 'paragraph') {
      const isPureGreeting = /^ok(?:,\s*|\s+)(?:m2\s+my\s+)?master[\s,!.]*$/i.test(block.text);
      if (!isPureGreeting) {
        const kvMatch = block.text.match(/^([^:]{2,40}):\s+(.+)$/);
        if (kvMatch) {
          docRows.push([kvMatch[1].trim(), maybeToExcelCellValue(kvMatch[2])]);
        } else {
          docRows.push([currentSection, block.text]);
        }
      }
    } else if (block.type === 'code') {
      docRows.push([`${currentSection} (${block.language})`, block.content]);
    }
  }

  if (parsed.tables.length === 0 || docRows.length > 1) {
    if (docRows.length === 1) {
      docRows.push([parsed.title, stripMarkdownFormatting(content) || 'No content']);
    }
    const summaryName = uniqueSheetName(
      parsed.tables.length === 0 ? 'Document' : 'Summary',
      usedSheetNames
    );
    const wsSummary = XLSX.utils.aoa_to_sheet(docRows);
    autoFitSheetColumns(wsSummary, docRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, summaryName);
  }

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer | Uint8Array;
  const bytes = outArray instanceof Uint8Array ? outArray : new Uint8Array(outArray);
  return {
    bytes,
    fileName: `${parsed.fileBaseName}.xlsx`,
    title: parsed.title,
  };
}

/**
 * Generates real binary PDF (.pdf) document bytes from Markdown content.
 */
export function buildPdfDocumentBytes(content: string, titleHint?: string): {
  bytes: Uint8Array;
  fileName: string;
  title: string;
} {
  const parsed = parseMarkdownForExport(content, titleHint);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 16;
  let cursorY = 16;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > bottomLimit) {
      doc.addPage();
      cursorY = 16;
    }
  };

  // Document Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('M2 INTELLIGENCE AI · DOCUMENT EXPORT', marginX, cursorY);
  cursorY += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(normalizePdfText(parsed.title), contentWidth);
  doc.text(titleLines, marginX, cursorY);
  cursorY += titleLines.length * 6.5 + 2;

  doc.setDrawColor(191, 208, 230);
  doc.setLineWidth(0.4);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 6;

  const writeWrappedParagraph = (text: string, fontSize = 10.5, indentMm = 0, fontStyle: 'normal' | 'bold' = 'normal') => {
    const clean = normalizePdfText(text);
    if (!clean) return;
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(30, 41, 59);
    const wrapped: string[] = doc.splitTextToSize(clean, contentWidth - indentMm);
    const lineHeight = fontSize * 0.45 + 0.8;
    for (const line of wrapped) {
      ensureSpace(lineHeight + 1);
      doc.text(line, marginX + indentMm, cursorY);
      cursorY += lineHeight;
    }
    cursorY += 2;
  };

  let skippedPrimaryTitleHeading = false;

  for (const block of parsed.blocks) {
    if (block.type === 'heading') {
      if (!skippedPrimaryTitleHeading && normalizePdfText(block.text) === normalizePdfText(parsed.title)) {
        skippedPrimaryTitleHeading = true;
        continue;
      }
      const size = block.level === 1 ? 14 : block.level === 2 ? 12.5 : 11;
      cursorY += 1.5;
      ensureSpace(9);
      writeWrappedParagraph(block.text, size, 0, 'bold');
    } else if (block.type === 'paragraph') {
      writeWrappedParagraph(block.text, 10.5, 0, 'normal');
    } else if (block.type === 'list') {
      block.items.forEach((item, idx) => {
        const prefix = block.ordered ? `${idx + 1}. ` : '- ';
        writeWrappedParagraph(`${prefix}${item}`, 10.2, 3, 'normal');
      });
      cursorY += 1;
    } else if (block.type === 'code') {
      const codeLines = normalizePdfText(block.content).split('\n');
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      for (const cl of codeLines) {
        const wrapped: string[] = doc.splitTextToSize(cl || ' ', contentWidth - 4);
        for (const wl of wrapped) {
          ensureSpace(4.5);
          doc.text(wl, marginX + 2, cursorY);
          cursorY += 4.2;
        }
      }
      cursorY += 3;
    } else if (block.type === 'table') {
      ensureSpace(18);
      autoTable(doc, {
        startY: cursorY,
        head: [block.headers.map(normalizePdfText)],
        body: block.rows.map((r) => r.map(normalizePdfText)),
        theme: 'grid',
        margin: { left: marginX, right: marginX },
        headStyles: {
          fillColor: [30, 41, 59],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 9,
        },
        styles: {
          font: 'helvetica',
          fontSize: 8.8,
          cellPadding: 2.5,
          overflow: 'linebreak',
          textColor: [30, 41, 59],
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });
      const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
      cursorY = (lastAutoTable?.finalY ?? cursorY + 12) + 6;
    }
  }

  // Fallback body if no blocks were produced
  if (parsed.blocks.length === 0) {
    writeWrappedParagraph(content || 'Empty document', 10.5, 0, 'normal');
  }

  // Add subtle page numbering footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`M2 Intelligence AI · Page ${p} of ${totalPages}`, marginX, pageHeight - 8);
  }

  const buffer = doc.output('arraybuffer');
  return {
    bytes: new Uint8Array(buffer),
    fileName: `${parsed.fileBaseName}.pdf`,
    title: parsed.title,
  };
}

/**
 * Triggers a direct device file download via Blob + <a download> (works inside iframes & mobile Chrome).
 */
export function triggerDeviceBlobDownload(bytes: Uint8Array, mimeType: string, fileName: string): void {
  const safeBytes = new Uint8Array(bytes.byteLength);
  safeBytes.set(bytes);
  const blob = new Blob([safeBytes.buffer], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    try {
      document.body.removeChild(link);
    } catch {}
    URL.revokeObjectURL(objectUrl);
  }, 10000);
}

export function downloadAsExcel(content: string, titleHint?: string): string {
  const { bytes, fileName } = buildExcelWorkbookBytes(content, titleHint);
  triggerDeviceBlobDownload(
    bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    fileName
  );
  return fileName;
}

export function downloadAsPdf(content: string, titleHint?: string): string {
  const { bytes, fileName } = buildPdfDocumentBytes(content, titleHint);
  triggerDeviceBlobDownload(bytes, 'application/pdf', fileName);
  return fileName;
}
