// src/lib/__tests__/floorSurvey.test.ts
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import {
  createEmptyBuildingSurvey,
  formatDisplayLocation,
  getRoomSopRecommendation,
  TOILET_SUBZONE_LABEL_MAP,
} from '@/lib/ecocareCatalog';
import {
  buildFloorOptions,
  computeSurveyAnalytics,
  validateBuildingSurvey,
} from '@/lib/floorSurveySchema';
import {
  buildSurveyCsvContent,
  buildSurveyExcelBuffer,
} from '@/lib/exportSurvey';
import {
  importSurveysJsonBackup,
  mergeLocalAndRemoteSurveys,
} from '@/lib/surveySyncStore';
import { BuildingFloorSurvey, SurveyLocationRow } from '@/types/floorSurvey';

function makeLocation(
  partial: Partial<SurveyLocationRow> & { id: string; floorNumber: number }
): SurveyLocationRow {
  const floorKey = partial.floorKey || `F${partial.floorNumber}`;
  const floorLabel = partial.floorLabel || `Lantai ${partial.floorNumber}`;
  const roomCategory = partial.roomCategory || 'LOBBY';
  const roomName = partial.roomName || 'LOBBY';
  const customDetailName = partial.customDetailName || '';
  const subZone = partial.subZone || 'GENERAL';
  const subZoneLabel =
    partial.subZoneLabel ??
    (subZone !== 'GENERAL' ? TOILET_SUBZONE_LABEL_MAP[subZone] : '');
  return {
    id: partial.id,
    floorKey,
    floorNumber: partial.floorNumber,
    floorLabel,
    roomCategory,
    roomName,
    customDetailName,
    subZone,
    subZoneLabel,
    displayLocation:
      partial.displayLocation ||
      formatDisplayLocation(roomName, customDetailName, subZone, subZoneLabel),
    units: partial.units || {},
    notes: partial.notes || '',
    sortOrder: partial.sortOrder ?? 1,
    updatedAtUtc: partial.updatedAtUtc || '2026-11-28T10:00:00.000Z',
  };
}

describe('Floor-Based Survey Core Contracts & Invariants', () => {
  it('generates floor dropdown 1..40 plus special floors in proper vertical order', () => {
    const options = buildFloorOptions(40, ['RF', 'B1', 'GF']);
    expect(options.length).toBe(43);
    expect(options[0].floorKey).toBe('B1');
    expect(options[1].floorKey).toBe('GF');
    expect(options[2].floorKey).toBe('F1');
    expect(options[options.length - 2].floorKey).toBe('F40');
    expect(options[options.length - 1].floorKey).toBe('RF');
  });

  it('formats Toilet SOP sub-zones and specific meeting room names cleanly', () => {
    expect(
      formatDisplayLocation('TOILET', '', 'MEN_ROOM', 'MEN ROOM')
    ).toBe('TOILET - MEN ROOM');
    expect(
      formatDisplayLocation('TOILET', '', 'WOMEN_ROOM', 'WOMEN ROOM')
    ).toBe('TOILET - WOMEN ROOM');
    expect(
      formatDisplayLocation(
        'TOILET',
        '',
        'DISABILITY_ROOM',
        'TOILET DISABILITAS'
      )
    ).toBe('TOILET - TOILET DISABILITAS');
    expect(
      formatDisplayLocation('RUANG MEETING', 'Ruang Mawar', 'GENERAL', '')
    ).toBe('RUANG MEETING - RUANG MAWAR');
  });

  it('handles sparse high-rise floor data (Lt. 1, Lt. 24, Lt. 26) and satisfies reconciliation invariant', () => {
    const survey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Menara Nusantara',
      totalFloors: 40,
      hariAktif: '5 Hari Kerja',
      jamOperasional: 10,
      locations: [
        makeLocation({
          id: 'L1',
          floorNumber: 1,
          roomCategory: 'LOBBY',
          roomName: 'LOBBY',
          units: { SCENT_D300: 2, EDM: 4 },
        }),
        makeLocation({
          id: 'L2',
          floorNumber: 1,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          subZone: 'MEN_ROOM',
          units: { LCD: 1, EST: 3, ESD: 2, ETD: 2 },
        }),
        makeLocation({
          id: 'L3',
          floorNumber: 1,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          subZone: 'WOMEN_ROOM',
          units: { LCD: 1, ESBD: 3, ESC: 3, ESD: 2, ETD: 3 },
        }),
        makeLocation({
          id: 'L4',
          floorNumber: 24,
          roomCategory: 'MEETING_ROOM',
          roomName: 'RUANG MEETING',
          customDetailName: 'Ruang Mawar',
          units: { SCENT_A80: 1, EHS: 1 },
        }),
        makeLocation({
          id: 'L5',
          floorNumber: 26,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          subZone: 'DISABILITY_ROOM',
          units: { LCD: 1, ESBD: 1, ESC: 1, ESD: 1, ETD: 1 },
        }),
      ],
    };

    const summary = computeSurveyAnalytics(survey);
    expect(summary.totalFloors).toBe(40);
    expect(summary.surveyedFloorCount).toBe(3); // Lt. 1, Lt. 24, Lt. 26
    expect(summary.totalLocations).toBe(5);
    expect(summary.isReconciled).toBe(true);
    expect(summary.grandTotalUnits).toBe(33);

    const sumColumns = summary.activeUnits.reduce(
      (acc, u) => acc + (summary.unitTotals[u.id] || 0),
      0
    );
    const sumFloors = summary.floorSummaries.reduce(
      (acc, f) => acc + f.totalUnits,
      0
    );
    expect(sumColumns).toBe(summary.grandTotalUnits);
    expect(sumFloors).toBe(summary.grandTotalUnits);
    expect(summary.lcdIntervalMinutes).toBe(4);
  });

  it('handles empty locations and 0 units without NaN or division-by-zero', () => {
    const emptySurvey = createEmptyBuildingSurvey();
    const summary = computeSurveyAnalytics(emptySurvey);

    expect(summary.grandTotalUnits).toBe(0);
    expect(summary.floorCoveragePercent).toBe(0);
    expect(summary.isReconciled).toBe(true);
    expect(summary.lcdIntervalMinutes).toBeNull();
    expect(summary.categoryComposition).toEqual([]);
    expect(summary.roomComposition).toEqual([]);
  });

  it('rejects invalid building inputs and negative unit quantities', () => {
    const badSurvey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'A',
      totalFloors: 0,
      jamOperasional: 30,
      locations: [
        makeLocation({
          id: 'BAD-1',
          floorNumber: 1,
          units: { LCD: -2 },
        }),
      ],
    };
    const errors = validateBuildingSurvey(badSurvey);
    expect(errors.length).toBeGreaterThanOrEqual(4);
  });

  it('provides room-appropriate SOP recommendations (Men vs Women vs Lactation)', () => {
    const menSop = getRoomSopRecommendation('TOILET', 'MEN_ROOM', 'Commercial Office (COF)');
    const womenSop = getRoomSopRecommendation('TOILET', 'WOMEN_ROOM', 'Commercial Office (COF)');
    const lactationSop = getRoomSopRecommendation('LACTATION_NURSING', 'GENERAL', 'Hospital & Clinic (HOC)');

    expect(menSop.units.ESBD).toBeUndefined();
    expect(womenSop.units.ESBD).toBeGreaterThan(0);
    expect(womenSop.units.ESC).toBeGreaterThan(0);
    expect(lactationSop.units.EWB).toBeGreaterThan(0);
  });
});

describe('Excel & CSV Export Contracts', () => {
  it('builds a valid styled 3-sheet Excel workbook with live SUM and reference formulas', async () => {
    const survey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Prossi Clinic Kelapa Gading',
      alamatLokasi: 'Kelapa Gading',
      totalFloors: 3,
      locations: [
        makeLocation({
          id: 'E1',
          floorNumber: 1,
          roomCategory: 'LOBBY',
          roomName: 'LOBBY',
          units: { SCENT_D300: 1 },
        }),
        makeLocation({
          id: 'E2',
          floorNumber: 1,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          subZone: 'UNISEX_ROOM',
          units: { LCD: 1, ESD: 1, ETD: 1 },
        }),
      ],
    };

    const buffer = await buildSurveyExcelBuffer(survey);
    expect(buffer.byteLength).toBeGreaterThan(2000);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);

    expect(wb.worksheets.map((w) => w.name)).toEqual([
      'SURVEY OF PREMISES',
      'REKAP PER LANTAI',
      'PENJELASAN & SOP UNIT',
    ]);

    const ws1 = wb.getWorksheet('SURVEY OF PREMISES')!;
    expect(ws1.getCell('A1').value).toBe('SURVEY OF PREMISES');
    expect(ws1.getCell('A2').value).toBe('TEMPAT : PROSSI CLINIC KELAPA GADING');

    // Row 6 & 7 are data rows; Row 8 buffer; Row 9 TOTAL; Row 11 legend header; Row 12 first legend item
    const row6TotalCell = ws1.getRow(6).getCell(8).value as { formula?: string; result?: number };
    expect(row6TotalCell.formula).toMatch(/^SUM\(D6:G6\)$/);
    expect(row6TotalCell.result).toBe(1);

    const totalGrandCell = ws1.getRow(9).getCell(8).value as { formula?: string; result?: number };
    expect(totalGrandCell.formula).toMatch(/^SUM\(H6:H8\)$/);
    expect(totalGrandCell.result).toBe(4);

    const legendQtyRef = ws1.getRow(12).getCell(5).value as { formula?: string; result?: number };
    expect(legendQtyRef.formula).toBe('D9');
    expect(legendQtyRef.result).toBe(1);
  });

  it('builds UTF-8 BOM CSV and neutralizes formula injection', () => {
    const survey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Gedung Uji',
      locations: [
        makeLocation({
          id: 'C1',
          floorNumber: 1,
          roomCategory: 'CUSTOM',
          roomName: 'RUANGAN',
          displayLocation: '=CMD|calc',
          notes: '+1+1',
          units: { LCD: 2 },
        }),
      ],
    };

    const csv = buildSurveyCsvContent(survey);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=CMD|calc");
    expect(csv).toContain("'+1+1");
    expect(csv).toContain('TOTAL');
  });
});

describe('Hybrid Sync & JSON Quarantine Contracts', () => {
  it('merges local and remote surveys by updatedAtUtc while preserving unsynced PENDING_SYNC records', () => {
    const base = createEmptyBuildingSurvey();
    const localOnlyPending: BuildingFloorSurvey = {
      ...base,
      id: 'SURVEY-LOCAL-NEW',
      namaGedung: 'Gedung Baru Offline',
      updatedAtUtc: '2026-11-28T11:00:00.000Z',
      syncStatus: 'PENDING_SYNC',
    };
    const localOlderSynced: BuildingFloorSurvey = {
      ...base,
      id: 'SURVEY-SHARED',
      namaGedung: 'Gedung Lama',
      updatedAtUtc: '2026-11-28T09:00:00.000Z',
      syncStatus: 'SYNCED',
    };
    const remoteNewer: BuildingFloorSurvey = {
      ...base,
      id: 'SURVEY-SHARED',
      namaGedung: 'Gedung Update Laptop 2',
      updatedAtUtc: '2026-11-28T12:00:00.000Z',
      syncStatus: 'SYNCED',
    };

    const merged = mergeLocalAndRemoteSurveys(
      [localOnlyPending, localOlderSynced],
      [remoteNewer]
    );

    expect(merged.length).toBe(2);
    expect(merged.find((m) => m.id === 'SURVEY-LOCAL-NEW')?.namaGedung).toBe(
      'Gedung Baru Offline'
    );
    expect(merged.find((m) => m.id === 'SURVEY-SHARED')?.namaGedung).toBe(
      'Gedung Update Laptop 2'
    );
  });

  it('quarantines malformed backup records instead of crashing import', () => {
    const valid = createEmptyBuildingSurvey();
    valid.namaGedung = 'Gedung Valid';
    const raw = JSON.stringify({
      surveys: [valid, { id: 'CORRUPT-1', totalFloors: -5 }],
    });

    const result = importSurveysJsonBackup(raw);
    expect(result.imported.length).toBe(1);
    expect(result.quarantined.length).toBe(1);
    expect(result.quarantined[0].id).toBe('CORRUPT-1');
  });
});
