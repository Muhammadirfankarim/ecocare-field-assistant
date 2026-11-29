// src/lib/exportSurvey.ts
import type { Workbook, Worksheet, Border, Fill, Font } from 'exceljs';
import { BuildingFloorSurvey, EcoCareUnitSpec } from '@/types/floorSurvey';
import { UNIT_SPEC_BY_ID } from './ecocareCatalog';
import {
  computeSurveyAnalytics,
  getRowTotalUnits,
  sortSurveyLocations,
} from './floorSurveySchema';

const THIN_BORDER: Partial<Border> = { style: 'thin', color: { argb: 'FF475569' } };
const MEDIUM_BORDER: Partial<Border> = { style: 'medium', color: { argb: 'FF334155' } };
const DOUBLE_BOTTOM_BORDER: Partial<Border> = { style: 'double', color: { argb: 'FF1E293B' } };

const CELL_BORDER = {
  top: THIN_BORDER,
  left: THIN_BORDER,
  bottom: THIN_BORDER,
  right: THIN_BORDER,
};

const HEADER_FILL: Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFA9D08E' },
};

const TITLE_FILL: Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF548235' },
};

const META_FILL: Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE2EFDA' },
};

const TOTAL_FILL: Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFD9EAD3' },
};

const ZEBRA_FILL: Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAF6' },
};

function toExcelColLetter(colIndexOneBased: number): string {
  let temp = colIndexOneBased;
  let letter = '';
  while (temp > 0) {
    const rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

function sanitizeFileSlug(raw: string): string {
  const cleaned = (raw || 'GEDUNG')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 48) || 'GEDUNG';
}

function formatDateTag(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function resolveExportColumns(survey: BuildingFloorSurvey): EcoCareUnitSpec[] {
  return computeSurveyAnalytics(survey).activeUnits;
}

/**
 * Membangun Workbook Excel (.xlsx) lengkap dengan 3 sheet sesuai format "SURVEY OF PREMISES" EcoCare:
 * 1. SURVEY OF PREMISES (Matriks utama + formula SUM + blok ringkasan unit & penjelasan)
 * 2. REKAP PER LANTAI (Agregasi per lantai)
 * 3. PENJELASAN & SOP UNIT (Keterangan produk, SOP pasang, spesifikasi/refill, & setting interval LCD)
 */
export async function buildSurveyExcelWorkbook(
  survey: BuildingFloorSurvey
): Promise<Workbook> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = ExcelJSModule.default ?? ExcelJSModule;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'HyCare — PT EcoCare Indo Pasifik Tbk';
  workbook.created = new Date();

  const analytics = computeSurveyAnalytics(survey);
  const columns = resolveExportColumns(survey);
  const sortedLocations = sortSurveyLocations(survey.locations);
  const buildingTitle = (survey.namaGedung || 'GEDUNG PROSPEK').trim().toUpperCase();
  const dateDisplay = new Date(survey.updatedAtUtc || Date.now()).toLocaleDateString(
    'id-ID',
    { day: '2-digit', month: 'short', year: 'numeric' }
  );

  // =========================================================================
  // SHEET 1: SURVEY OF PREMISES
  // =========================================================================
  const ws1: Worksheet = workbook.addWorksheet('SURVEY OF PREMISES', {
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9, // A4
    },
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  // Kolom: NO (1), LANTAI (2), LOCATION (3), ...units (4..3+N), TOTAL (4+N), KET (5+N)
  const hasUnitCols = columns.length > 0;
  const unitStartCol = 4;
  const unitEndCol = hasUnitCols ? unitStartCol + columns.length - 1 : 3;
  const totalColIdx = hasUnitCols ? unitEndCol + 1 : 4;
  const ketColIdx = totalColIdx + 1;
  const lastColIdx = ketColIdx;
  const lastColLetter = toExcelColLetter(lastColIdx);
  const totalColLetter = toExcelColLetter(totalColIdx);
  const unitStartLetter = toExcelColLetter(unitStartCol);
  const unitEndLetter = toExcelColLetter(unitEndCol);

  // Row 1: Banner Title
  ws1.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = ws1.getCell('A1');
  titleCell.value = 'SURVEY OF PREMISES';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = TITLE_FILL;
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws1.getRow(1).height = 28;

  // Row 2: TEMPAT & TANGGAL
  const splitColLetter = toExcelColLetter(Math.max(3, lastColIdx - 2));
  const dateStartLetter = toExcelColLetter(Math.max(4, lastColIdx - 1));
  ws1.mergeCells(`A2:${splitColLetter}2`);
  ws1.getCell('A2').value = `TEMPAT : ${buildingTitle}`;
  ws1.mergeCells(`${dateStartLetter}2:${lastColLetter}2`);
  ws1.getCell(`${dateStartLetter}2`).value = `TANGGAL : ${dateDisplay}`;
  for (let c = 1; c <= lastColIdx; c += 1) {
    const cell = ws1.getRow(2).getCell(c);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = META_FILL;
    cell.alignment = {
      vertical: 'middle',
      horizontal: c >= lastColIdx - 1 ? 'right' : 'left',
    };
    cell.border = CELL_BORDER;
  }
  ws1.getRow(2).height = 22;

  // Row 3: Alamat, Segmen, PIC, Cakupan Lantai
  ws1.mergeCells(`A3:${splitColLetter}3`);
  ws1.getCell('A3').value = `ALAMAT : ${survey.alamatLokasi || '-'}  |  SEGMEN : ${survey.segmen}  |  PIC : ${survey.picNama || '-'}`;
  ws1.mergeCells(`${dateStartLetter}3:${lastColLetter}3`);
  ws1.getCell(`${dateStartLetter}3`).value = `CAKUPAN : ${analytics.surveyedFloorCount} / ${survey.totalFloors} Lantai`;
  for (let c = 1; c <= lastColIdx; c += 1) {
    const cell = ws1.getRow(3).getCell(c);
    cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF334155' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: c >= lastColIdx - 1 ? 'right' : 'left',
    };
    cell.border = CELL_BORDER;
  }
  ws1.getRow(3).height = 19;

  // Row 4: Blank spacing row
  ws1.getRow(4).height = 8;

  // Row 5: Table Header
  const headerRow = ws1.getRow(5);
  headerRow.height = 30;
  const headerValues = [
    'NO',
    'LANTAI',
    'LOCATION',
    ...columns.map((c) => c.excelHeader),
    'TOTAL',
    'KET',
  ];
  headerValues.forEach((label, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = label;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: MEDIUM_BORDER,
      left: THIN_BORDER,
      bottom: MEDIUM_BORDER,
      right: THIN_BORDER,
    };
  });

  // Data Rows starting at Row 6
  const dataStartRow = 6;
  sortedLocations.forEach((loc, idx) => {
    const excelRowIdx = dataStartRow + idx;
    const row = ws1.getRow(excelRowIdx);
    row.height = 20;
    const rowTotal = getRowTotalUnits(loc);
    const isEven = idx % 2 === 1;

    row.getCell(1).value = idx + 1;
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };

    row.getCell(2).value = loc.floorLabel;
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };

    row.getCell(3).value = loc.displayLocation;
    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };

    columns.forEach((spec, colOffset) => {
      const qty = loc.units[spec.id] || 0;
      const cell = row.getCell(unitStartCol + colOffset);
      cell.value = qty > 0 ? qty : null;
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.numFmt = '#,##0';
    });

    const totalCell = row.getCell(totalColIdx);
    totalCell.value = hasUnitCols
      ? {
          formula: `SUM(${unitStartLetter}${excelRowIdx}:${unitEndLetter}${excelRowIdx})`,
          result: rowTotal,
        }
      : 0;
    totalCell.font = { name: 'Calibri', size: 10, bold: true };
    totalCell.alignment = { vertical: 'middle', horizontal: 'center' };
    totalCell.numFmt = '#,##0';

    const ketCell = row.getCell(ketColIdx);
    ketCell.value = loc.notes || '';
    ketCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

    for (let c = 1; c <= lastColIdx; c += 1) {
      const cell = row.getCell(c);
      if (!cell.font) {
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      }
      if (isEven) {
        cell.fill = ZEBRA_FILL;
      }
      cell.border = CELL_BORDER;
    }
  });

  // Buffer row kosong tepat di atas TOTAL agar sales bisa tambah/edit manual dengan mudah
  const bufferRowIdx = dataStartRow + sortedLocations.length;
  const bufferRow = ws1.getRow(bufferRowIdx);
  bufferRow.height = 18;
  for (let c = 1; c <= lastColIdx; c += 1) {
    const cell = bufferRow.getCell(c);
    cell.border = CELL_BORDER;
    if (c === totalColIdx) {
      cell.value = hasUnitCols
        ? {
            formula: `SUM(${unitStartLetter}${bufferRowIdx}:${unitEndLetter}${bufferRowIdx})`,
            result: 0,
          }
        : 0;
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.numFmt = '#,##0';
    }
  }

  // Row TOTAL
  const totalRowIdx = bufferRowIdx + 1;
  const totalRow = ws1.getRow(totalRowIdx);
  totalRow.height = 24;
  ws1.mergeCells(`A${totalRowIdx}:C${totalRowIdx}`);
  totalRow.getCell(1).value = 'TOTAL';
  totalRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };

  columns.forEach((spec, colOffset) => {
    const colIdx = unitStartCol + colOffset;
    const colLetter = toExcelColLetter(colIdx);
    const colTotal = analytics.unitTotals[spec.id] || 0;
    const cell = totalRow.getCell(colIdx);
    cell.value = {
      formula: `SUM(${colLetter}${dataStartRow}:${colLetter}${bufferRowIdx})`,
      result: colTotal,
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.numFmt = '#,##0';
  });

  const grandTotalCell = totalRow.getCell(totalColIdx);
  grandTotalCell.value = {
    formula: `SUM(${totalColLetter}${dataStartRow}:${totalColLetter}${bufferRowIdx})`,
    result: analytics.grandTotalUnits,
  };
  grandTotalCell.alignment = { vertical: 'middle', horizontal: 'center' };
  grandTotalCell.numFmt = '#,##0';

  for (let c = 1; c <= lastColIdx; c += 1) {
    const cell = totalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = TOTAL_FILL;
    cell.border = {
      top: MEDIUM_BORDER,
      left: THIN_BORDER,
      bottom: DOUBLE_BOTTOM_BORDER,
      right: THIN_BORDER,
    };
  }

  // Blok Bawah: Ringkasan Produk & Penjelasan Unit (sesuai foto referensi)
  const legendHeaderRowIdx = totalRowIdx + 2;
  const legendHeaderRow = ws1.getRow(legendHeaderRowIdx);
  legendHeaderRow.height = 22;

  ws1.mergeCells(`A${legendHeaderRowIdx}:C${legendHeaderRowIdx}`);
  legendHeaderRow.getCell(1).value = 'NAMA UNIT ECOCARE';
  legendHeaderRow.getCell(4).value = 'KODE';
  legendHeaderRow.getCell(5).value = 'JUMLAH';

  const explainStartCol = Math.min(6, lastColIdx);
  if (explainStartCol < lastColIdx) {
    ws1.mergeCells(
      `${toExcelColLetter(explainStartCol)}${legendHeaderRowIdx}:${lastColLetter}${legendHeaderRowIdx}`
    );
  }
  legendHeaderRow.getCell(explainStartCol).value = 'PENJELASAN & FUNGSI UNIT';

  for (let c = 1; c <= lastColIdx; c += 1) {
    const cell = legendHeaderRow.getCell(c);
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: 'middle', horizontal: c >= explainStartCol ? 'left' : 'center' };
    cell.border = CELL_BORDER;
  }

  const legendStartRow = legendHeaderRowIdx + 1;
  if (hasUnitCols) {
    columns.forEach((spec, idx) => {
      const rIdx = legendStartRow + idx;
      const row = ws1.getRow(rIdx);
      row.height = 28;
      const unitColLetter = toExcelColLetter(unitStartCol + idx);
      const unitQty = analytics.unitTotals[spec.id] || 0;

      ws1.mergeCells(`A${rIdx}:C${rIdx}`);
      row.getCell(1).value = spec.officialName;
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };

      row.getCell(4).value = spec.shortCodeParen;
      row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };

      row.getCell(5).value = {
        formula: `${unitColLetter}${totalRowIdx}`,
        result: unitQty,
      };
      row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
      row.getCell(5).numFmt = '#,##0';

      if (explainStartCol < lastColIdx) {
        ws1.mergeCells(
          `${toExcelColLetter(explainStartCol)}${rIdx}:${lastColLetter}${rIdx}`
        );
      }
      row.getCell(explainStartCol).value = `${spec.summaryInsight} (${spec.powerOrRefillSpec})`;
      row.getCell(explainStartCol).alignment = {
        vertical: 'middle',
        horizontal: 'left',
        wrapText: true,
      };

      for (let c = 1; c <= lastColIdx; c += 1) {
        const cell = row.getCell(c);
        cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF1E293B' } };
        cell.border = CELL_BORDER;
        if (idx % 2 === 1) {
          cell.fill = ZEBRA_FILL;
        }
      }
    });
  } else {
    const emptyLegendRow = ws1.getRow(legendStartRow);
    emptyLegendRow.height = 24;
    ws1.mergeCells(`A${legendStartRow}:${lastColLetter}${legendStartRow}`);
    emptyLegendRow.getCell(1).value =
      'Belum ada unit EcoCare terdata — kolom unit akan muncul otomatis sesuai unit yang Anda isi.';
    emptyLegendRow.getCell(1).alignment = {
      vertical: 'middle',
      horizontal: 'center',
    };
    for (let c = 1; c <= lastColIdx; c += 1) {
      const cell = emptyLegendRow.getCell(c);
      cell.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
      cell.border = CELL_BORDER;
    }
  }

  const legendTotalRowIdx = legendStartRow + (hasUnitCols ? columns.length : 1);
  const legendTotalRow = ws1.getRow(legendTotalRowIdx);
  legendTotalRow.height = 22;
  ws1.mergeCells(`A${legendTotalRowIdx}:D${legendTotalRowIdx}`);
  legendTotalRow.getCell(1).value = 'TOTAL KESELURUHAN UNIT';
  legendTotalRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
  legendTotalRow.getCell(5).value = hasUnitCols
    ? {
        formula: `SUM(E${legendStartRow}:E${legendTotalRowIdx - 1})`,
        result: analytics.grandTotalUnits,
      }
    : 0;
  legendTotalRow.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
  legendTotalRow.getCell(5).numFmt = '#,##0';
  if (explainStartCol < lastColIdx) {
    ws1.mergeCells(
      `${toExcelColLetter(explainStartCol)}${legendTotalRowIdx}:${lastColLetter}${legendTotalRowIdx}`
    );
  }
  legendTotalRow.getCell(explainStartCol).value = survey.catatanUmum
    ? `Catatan Gedung: ${survey.catatanUmum}`
    : 'Silakan periksa kembali jumlah unit tiap ruangan sebelum proses penawaran harga.';

  for (let c = 1; c <= lastColIdx; c += 1) {
    const cell = legendTotalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = TOTAL_FILL;
    cell.border = CELL_BORDER;
  }

  // Footer Nama Gedung seperti di foto referensi
  const footerIdx = legendTotalRowIdx + 2;
  ws1.mergeCells(`B${footerIdx}:D${footerIdx}`);
  const footerCell = ws1.getCell(`B${footerIdx}`);
  footerCell.value = buildingTitle;
  footerCell.font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    underline: true,
    color: { argb: 'FF1E293B' },
  };

  // Lebar kolom proporsional
  ws1.getColumn(1).width = 6;
  ws1.getColumn(2).width = 14;
  ws1.getColumn(3).width = 34;
  columns.forEach((spec, idx) => {
    ws1.getColumn(unitStartCol + idx).width = Math.max(12, spec.excelHeader.length + 4);
  });
  ws1.getColumn(totalColIdx).width = 11;
  ws1.getColumn(ketColIdx).width = 28;

  // =========================================================================
  // SHEET 2: REKAP PER LANTAI
  // =========================================================================
  const ws2: Worksheet = workbook.addWorksheet('REKAP PER LANTAI', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const ws2LastColIdx = 2 + columns.length + 1;
  const ws2LastLetter = toExcelColLetter(ws2LastColIdx);

  ws2.mergeCells(`A1:${ws2LastLetter}1`);
  const ws2Title = ws2.getCell('A1');
  ws2Title.value = `REKAPITULASI UNIT PER LANTAI — ${buildingTitle}`;
  ws2Title.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  ws2Title.fill = TITLE_FILL;
  ws2Title.alignment = { vertical: 'middle', horizontal: 'center' };
  ws2.getRow(1).height = 26;

  const ws2Header = ws2.getRow(3);
  ws2Header.height = 26;
  ['LANTAI', 'JML LOKASI', ...columns.map((c) => c.excelHeader), 'TOTAL UNIT'].forEach(
    (label, idx) => {
      const cell = ws2Header.getCell(idx + 1);
      cell.value = label;
      cell.font = { name: 'Calibri', size: 10, bold: true };
      cell.fill = HEADER_FILL;
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = CELL_BORDER;
    }
  );

  analytics.floorSummaries.forEach((fl, idx) => {
    const rIdx = 4 + idx;
    const row = ws2.getRow(rIdx);
    row.height = 20;
    row.getCell(1).value = fl.floorLabel;
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };
    row.getCell(2).value = fl.locationCount;
    row.getCell(2).alignment = { vertical: 'middle', horizontal: 'center' };

    columns.forEach((spec, colOffset) => {
      const qty = fl.unitTotals[spec.id] || 0;
      const c = row.getCell(3 + colOffset);
      c.value = qty > 0 ? qty : null;
      c.alignment = { vertical: 'middle', horizontal: 'center' };
      c.numFmt = '#,##0';
    });

    const firstUnitLtr = toExcelColLetter(3);
    const lastUnitLtr = toExcelColLetter(2 + columns.length);
    const totCell = row.getCell(ws2LastColIdx);
    totCell.value = hasUnitCols
      ? {
          formula: `SUM(${firstUnitLtr}${rIdx}:${lastUnitLtr}${rIdx})`,
          result: fl.totalUnits,
        }
      : 0;
    totCell.font = { name: 'Calibri', size: 10, bold: true };
    totCell.alignment = { vertical: 'middle', horizontal: 'center' };
    totCell.numFmt = '#,##0';

    for (let c = 1; c <= ws2LastColIdx; c += 1) {
      row.getCell(c).border = CELL_BORDER;
    }
  });

  const ws2TotalIdx = 4 + analytics.floorSummaries.length;
  const ws2TotalRow = ws2.getRow(ws2TotalIdx);
  ws2TotalRow.height = 22;
  ws2TotalRow.getCell(1).value = 'TOTAL GEDUNG';
  ws2TotalRow.getCell(2).value = {
    formula: analytics.floorSummaries.length > 0 ? `SUM(B4:B${ws2TotalIdx - 1})` : '0',
    result: analytics.totalLocations,
  };
  columns.forEach((spec, colOffset) => {
    const colIdx = 3 + colOffset;
    const ltr = toExcelColLetter(colIdx);
    ws2TotalRow.getCell(colIdx).value = {
      formula:
        analytics.floorSummaries.length > 0
          ? `SUM(${ltr}4:${ltr}${ws2TotalIdx - 1})`
          : '0',
      result: analytics.unitTotals[spec.id] || 0,
    };
  });
  ws2TotalRow.getCell(ws2LastColIdx).value = {
    formula:
      analytics.floorSummaries.length > 0
        ? `SUM(${ws2LastLetter}4:${ws2LastLetter}${ws2TotalIdx - 1})`
        : '0',
    result: analytics.grandTotalUnits,
  };
  for (let c = 1; c <= ws2LastColIdx; c += 1) {
    const cell = ws2TotalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true };
    cell.fill = TOTAL_FILL;
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'center' };
    cell.border = CELL_BORDER;
  }

  ws2.getColumn(1).width = 20;
  ws2.getColumn(2).width = 13;
  columns.forEach((spec, idx) => {
    ws2.getColumn(3 + idx).width = Math.max(12, spec.excelHeader.length + 4);
  });
  ws2.getColumn(ws2LastColIdx).width = 14;

  // =========================================================================
  // SHEET 3: PENJELASAN & SOP UNIT
  // =========================================================================
  const ws3: Worksheet = workbook.addWorksheet('PENJELASAN & SOP UNIT', {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  ws3.mergeCells('A1:H1');
  const ws3Title = ws3.getCell('A1');
  ws3Title.value = `KAMUS PRODUK & SOP PEMASANGAN ECOCARE — ${buildingTitle}`;
  ws3Title.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  ws3Title.fill = TITLE_FILL;
  ws3Title.alignment = { vertical: 'middle', horizontal: 'center' };
  ws3.getRow(1).height = 26;

  const ws3Headers = [
    'KODE',
    'NAMA RESMI ECOCARE',
    'KATEGORI',
    'HIERARKI',
    'TOTAL UNIT',
    'PENJELASAN PRODUK',
    'SOP PEMASANGAN',
    'SPESIFIKASI & REFILL',
  ];
  const ws3HeaderRow = ws3.getRow(3);
  ws3HeaderRow.height = 24;
  ws3Headers.forEach((h, idx) => {
    const c = ws3HeaderRow.getCell(idx + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true };
    c.fill = HEADER_FILL;
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.border = CELL_BORDER;
  });

  if (hasUnitCols) {
    columns.forEach((spec, idx) => {
      const r = ws3.getRow(4 + idx);
      r.height = 38;
      const qty = analytics.unitTotals[spec.id] || 0;
      const extraLcd =
        spec.id === 'LCD' && analytics.lcdIntervalMinutes
          ? ` | Setting timer: tiap ${analytics.lcdIntervalMinutes} menit (${survey.hariAktif}, ${survey.jamOperasional} jam/hari)`
          : '';

      const vals = [
        spec.excelHeader,
        `${spec.officialName} ${spec.shortCodeParen}`,
        spec.categoryLabel,
        spec.hierarchyLabel,
        qty,
        spec.summaryInsight,
        spec.sopPlacement,
        `${spec.powerOrRefillSpec}${extraLcd}`,
      ];
      vals.forEach((v, cIdx) => {
        const cell = r.getCell(cIdx + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 9.5 } as Partial<Font>;
        cell.alignment = {
          vertical: 'middle',
          horizontal: cIdx === 0 || cIdx === 4 ? 'center' : 'left',
          wrapText: true,
        };
        cell.border = CELL_BORDER;
      });
    });
  } else {
    const emptyWs3 = ws3.getRow(4);
    emptyWs3.height = 24;
    ws3.mergeCells('A4:H4');
    emptyWs3.getCell(1).value = 'Belum ada unit EcoCare terdata pada survei ini.';
    emptyWs3.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    for (let c = 1; c <= 8; c += 1) {
      emptyWs3.getCell(c).border = CELL_BORDER;
    }
  }

  ws3.getColumn(1).width = 16;
  ws3.getColumn(2).width = 30;
  ws3.getColumn(3).width = 24;
  ws3.getColumn(4).width = 18;
  ws3.getColumn(5).width = 12;
  ws3.getColumn(6).width = 42;
  ws3.getColumn(7).width = 40;
  ws3.getColumn(8).width = 38;

  return workbook;
}

/**
 * Menghasilkan buffer ArrayBuffer file Excel (.xlsx) untuk diunduh atau diverifikasi test.
 */
export async function buildSurveyExcelBuffer(
  survey: BuildingFloorSurvey
): Promise<ArrayBuffer> {
  const wb = await buildSurveyExcelWorkbook(survey);
  const rawBuffer = await wb.xlsx.writeBuffer();
  if (rawBuffer instanceof ArrayBuffer) {
    return rawBuffer;
  }
  const uint8 = new Uint8Array(rawBuffer);
  return uint8.buffer.slice(uint8.byteOffset, uint8.byteOffset + uint8.byteLength);
}

/**
 * Mengunduh file Excel (.xlsx) Survey of Premises di browser.
 */
export async function downloadSurveyExcel(
  survey: BuildingFloorSurvey
): Promise<string> {
  const buffer = await buildSurveyExcelBuffer(survey);
  const fileName = `SURVEY_PREMISES_${sanitizeFileSlug(survey.namaGedung)}_${formatDateTag()}.xlsx`;
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return fileName;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  // Cegah CSV Formula Injection (OWASP) pada field teks bebas
  const safeStr = /^[=+\-@\t\r]/.test(str) && typeof value === 'string' ? `'${str}` : str;
  if (/[",\n\r]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

/**
 * Membangun konten CSV UTF-8 (dengan BOM) yang mencerminkan matriks Survey of Premises & ringkasan unit.
 */
export function buildSurveyCsvContent(survey: BuildingFloorSurvey): string {
  const analytics = computeSurveyAnalytics(survey);
  const columns = resolveExportColumns(survey);
  const sortedLocations = sortSurveyLocations(survey.locations);
  const buildingTitle = (survey.namaGedung || 'GEDUNG PROSPEK').trim().toUpperCase();

  const lines: string[] = [];
  lines.push(escapeCsvCell('SURVEY OF PREMISES'));
  lines.push([escapeCsvCell(`TEMPAT: ${buildingTitle}`), escapeCsvCell(`SEGMEN: ${survey.segmen}`), escapeCsvCell(`CAKUPAN: ${analytics.surveyedFloorCount}/${survey.totalFloors} Lantai`)].join(','));
  lines.push([escapeCsvCell(`ALAMAT: ${survey.alamatLokasi || '-'}`), escapeCsvCell(`PIC: ${survey.picNama || '-'}`), escapeCsvCell(`OPERASIONAL: ${survey.hariAktif} (${survey.jamOperasional} Jam/Hari)`)].join(','));
  lines.push('');

  const headers = ['NO', 'LANTAI', 'LOCATION', ...columns.map((c) => c.excelHeader), 'TOTAL', 'KET'];
  lines.push(headers.map(escapeCsvCell).join(','));

  sortedLocations.forEach((loc, idx) => {
    const rowTotal = getRowTotalUnits(loc);
    const cells: Array<string | number> = [
      idx + 1,
      loc.floorLabel,
      loc.displayLocation,
      ...columns.map((spec) => {
        const qty = loc.units[spec.id] || 0;
        return qty > 0 ? qty : '';
      }),
      rowTotal,
      loc.notes || '',
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  });

  const totalRow: Array<string | number> = [
    '',
    '',
    'TOTAL',
    ...columns.map((spec) => analytics.unitTotals[spec.id] || 0),
    analytics.grandTotalUnits,
    '',
  ];
  lines.push(totalRow.map(escapeCsvCell).join(','));

  lines.push('');
  lines.push(['RINGKASAN UNIT ECOCARE', 'KODE', 'JUMLAH', 'PENJELASAN & SOP'].map(escapeCsvCell).join(','));
  if (columns.length === 0) {
    lines.push(escapeCsvCell('Belum ada unit EcoCare terdata.'));
  } else {
    columns.forEach((spec) => {
      lines.push(
        [
          spec.officialName,
          spec.shortCodeParen,
          analytics.unitTotals[spec.id] || 0,
          `${spec.summaryInsight} (${spec.powerOrRefillSpec})`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    });
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * Mengunduh file CSV Survey of Premises di browser.
 */
export function downloadSurveyCsv(survey: BuildingFloorSurvey): string {
  const csvContent = buildSurveyCsvContent(survey);
  const fileName = `SURVEY_PREMISES_${sanitizeFileSlug(survey.namaGedung)}_${formatDateTag()}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return fileName;
}

/**
 * Menghasilkan rangkuman teks terstruktur per lantai untuk WhatsApp / Email / Native Share.
 */
export function buildWhatsappSurveySummary(survey: BuildingFloorSurvey): string {
  const analytics = computeSurveyAnalytics(survey);
  const sortedLocations = sortSurveyLocations(survey.locations);

  const byFloor = new Map<string, { floorLabel: string; lines: string[] }>();
  for (const loc of sortedLocations) {
    if (!byFloor.has(loc.floorKey)) {
      byFloor.set(loc.floorKey, { floorLabel: loc.floorLabel, lines: [] });
    }
    const unitChips = Object.entries(loc.units)
      .filter(([, qty]) => qty > 0)
      .map(([unitId, qty]) => {
        const spec = UNIT_SPEC_BY_ID[unitId];
        return `${spec ? spec.excelHeader : unitId} (${qty})`;
      });
    const unitText = unitChips.length > 0 ? unitChips.join(', ') : 'Belum ada unit';
    const noteText = loc.notes ? ` — _${loc.notes}_` : '';
    byFloor.get(loc.floorKey)!.lines.push(`  • *${loc.displayLocation}*: ${unitText}${noteText}`);
  }

  const floorBlocks = Array.from(byFloor.values())
    .map((f) => `*${f.floorLabel.toUpperCase()}*\n${f.lines.join('\n')}`)
    .join('\n\n');

  const unitTotalsBlock = analytics.unitSummaries
    .map((u) => `• ${u.unit.officialName} ${u.unit.shortCodeParen}: *${u.totalQty} unit*`)
    .join('\n');

  return `*SURVEY OF PREMISES — HYCARE ECOCARE*
*PT EcoCare Indo Pasifik Tbk*
--------------------------------------------------
*Gedung:* ${survey.namaGedung || '-'}
*Alamat:* ${survey.alamatLokasi || '-'}
*PIC:* ${survey.picNama || '-'}
*Segmen:* ${survey.segmen}
*Operasional:* ${survey.hariAktif} (${survey.jamOperasional} Jam/Hari)
*Cakupan Lantai:* ${analytics.surveyedFloorCount} dari ${survey.totalFloors} Lantai (${analytics.totalLocations} Lokasi)
*Total Unit:* ${analytics.grandTotalUnits} Unit

*RINCIAN PER LANTAI & RUANGAN:*
${floorBlocks || '_Belum ada lokasi terdata._'}

*REKAP TOTAL PER JENIS UNIT:*
${unitTotalsBlock || '_Belum ada unit terdata._'}
${analytics.lcdIntervalMinutes ? `\n*Setting Interval LCD:* Tiap ${analytics.lcdIntervalMinutes} menit` : ''}
${survey.catatanUmum ? `\n*Catatan Gedung:* ${survey.catatanUmum}` : ''}
--------------------------------------------------
_Dihasilkan oleh HyCare Floor Survey System_`;
}
