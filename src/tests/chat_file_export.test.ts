import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  isDownloadIntent,
  hasStructuredDownloadableContent,
  buildExcelWorkbookBytes,
  buildPdfDocumentBytes,
  normalizePdfText,
} from '../utils/chatFileExporter.js';
import { M2ChatTaskExtractionEngine } from '../core/builder/M2ChatTaskExtractionEngine.js';

function runTests() {
  // 1. Download Intent Detection (English & Hausa)
  assert.equal(isDownloadIntent('Idan nace abani budget nayi download'), true);
  assert.equal(isDownloadIntent('A bani shi as pdf and excell nayi download'), true);
  assert.equal(isDownloadIntent('Sauke mini wannan jadawalin'), true);
  assert.equal(isDownloadIntent('Export this report as PDF and Excel spreadsheet'), true);
  assert.equal(isDownloadIntent('Hello how are you today?'), false);

  // 2. Chat Router keeps download requests inside Chat
  const routerCheck1 = M2ChatTaskExtractionEngine.classifyConversationIntent(
    'Create a monthly budget table in PDF and Excel for download',
    { projects: [], activeProject: null }
  );
  assert.equal(routerCheck1.intent, 'DISCUSSION');
  assert.equal(routerCheck1.shouldTransferToDev, false);
  assert.equal(routerCheck1.shouldOfferTaskCard, false);

  const routerCheck2 = M2ChatTaskExtractionEngine.classifyConversationIntent(
    'Bani report na kashe kudi nayi download as pdf and excell',
    { projects: [], activeProject: null }
  );
  assert.equal(routerCheck2.intent, 'DISCUSSION');
  assert.equal(routerCheck2.shouldTransferToDev, false);

  // 3. Structured Markdown -> Excel (.xlsx) binary verification
  const sampleReport = `# Kasafin Kudi Na Wata\n\nOk Master, ga cikakken jadawalin kasafin kudi:\n\n## Rarraba Kudi\n| Bangare | Adadi (NGN) | Kashi |\n|---|---|---|\n| Abinci | 45000 | 45% |\n| Sufuri | 20000 | 20% |\n| Ajiya | 35000 | 35% |\n\n- Kar ka wuce kasafin da aka ware.\n- Duba link din kasa domin saukewa zuwa wayarka.`;

  assert.equal(hasStructuredDownloadableContent(sampleReport), true);

  const excelOut = buildExcelWorkbookBytes(sampleReport, 'Kasafin Kudi');
  assert.ok(excelOut.bytes.byteLength > 1000, 'Generated .xlsx bytes should be non-empty');
  assert.ok(excelOut.fileName.endsWith('.xlsx'));

  const parsedWb = XLSX.read(excelOut.bytes, { type: 'array' });
  assert.ok(parsedWb.SheetNames.includes('Rarraba Kudi'), 'Should create named sheet for Markdown table');
  const tableSheet = parsedWb.Sheets['Rarraba Kudi'];
  const sheetRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(tableSheet);
  assert.equal(sheetRows.length, 3);
  assert.equal(sheetRows[0]['Bangare'], 'Abinci');
  assert.equal(sheetRows[0]['Adadi (NGN)'], 45000);

  // Prose-only fallback Excel export
  const proseOnly = `# M2 Plan\n\nOk Master, ga tsarin:\n- Mataki na daya: Bincike\n- Mataki na biyu: Aiwatarwa`;
  const proseExcel = buildExcelWorkbookBytes(proseOnly);
  const parsedProseWb = XLSX.read(proseExcel.bytes, { type: 'array' });
  assert.ok(parsedProseWb.SheetNames.includes('Document'));

  // 4. Structured Markdown -> PDF (.pdf) binary verification
  const pdfOut = buildPdfDocumentBytes(sampleReport, 'Kasafin Kudi');
  assert.ok(pdfOut.bytes.byteLength > 800, 'Generated .pdf bytes should be non-empty');
  assert.ok(pdfOut.fileName.endsWith('.pdf'));
  const pdfHeader = Buffer.from(pdfOut.bytes.slice(0, 5)).toString('ascii');
  assert.equal(pdfHeader, '%PDF-', 'PDF output must begin with valid %PDF- magic header');

  // 5. Hausa WinAnsi normalization for jsPDF Helvetica
  assert.equal(normalizePdfText('Ƙungiya da ɗalibai sun ƙarfafa ɓangaren'), 'Kungiya da dalibai sun karfafa bangaren');

  console.log('All chat PDF & Excel export verification tests passed (5/5).');
}

runTests();
