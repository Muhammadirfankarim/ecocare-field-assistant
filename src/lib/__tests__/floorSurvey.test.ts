// src/lib/__tests__/floorSurvey.test.ts
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import {
  createEmptyBuildingSurvey,
  ECOCARE_UNIT_CATALOG,
  formatDisplayLocation,
  getRoomSopRecommendation,
  TOILET_SUBZONE_LABEL_MAP,
} from '@/lib/ecocareCatalog';
import {
  buildFloorOptions,
  buildingFloorSurveySchema,
  computeSurveyAnalytics,
  parseTypedFloorInput,
  validateBuildingSurvey,
} from '@/lib/floorSurveySchema';
import {
  createDefaultDiagnosticParams,
  evaluateRoomDiagnostic,
} from '@/lib/roomDiagnosticEngine';
import {
  buildSurveyCsvContent,
  buildSurveyExcelBuffer,
} from '@/lib/exportSurvey';
import {
  importSurveysJsonBackup,
  loadLocalSurveys,
  mergeLocalAndRemoteSurveys,
  upsertSurveyRecord,
} from '@/lib/surveySyncStore';
import { BuildingFloorSurvey, RoomCategory, SurveyLocationRow } from '@/types/floorSurvey';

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

  it('exports ONLY entered unit columns (no fallback 5 standard columns) in both Excel and CSV', async () => {
    const survey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Gedung Custom Unit',
      locations: [
        makeLocation({
          id: 'D1',
          floorNumber: 1,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          subZone: 'WOMEN_ROOM',
          units: { EST: 2, ESBD: 3 },
        }),
      ],
    };

    const buffer = await buildSurveyExcelBuffer(survey);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const ws1 = wb.getWorksheet('SURVEY OF PREMISES')!;

    const headerRow = ws1.getRow(5);
    const headers: string[] = [];
    headerRow.eachCell((cell) => headers.push(String(cell.value)));
    expect(headers).toEqual(['NO', 'LANTAI', 'LOCATION', 'EST', 'ESBD', 'TOTAL', 'KET']);
    expect(headers).not.toContain('SCENT AIR D300');
    expect(headers).not.toContain('LCD');

    const csv = buildSurveyCsvContent(survey);
    expect(csv).toContain('NO,LANTAI,LOCATION,EST,ESBD,TOTAL,KET');
    expect(csv).not.toContain('SCENT AIR D300');
  });

  it('handles 0-unit locations cleanly in Excel and CSV exports without phantom columns', async () => {
    const survey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Gedung Tanpa Unit',
      locations: [
        makeLocation({
          id: 'Z1',
          floorNumber: 2,
          roomCategory: 'LOBBY',
          roomName: 'LOBBY',
          units: {},
        }),
      ],
    };

    const buffer = await buildSurveyExcelBuffer(survey);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    const ws1 = wb.getWorksheet('SURVEY OF PREMISES')!;

    const headers: string[] = [];
    ws1.getRow(5).eachCell((cell) => headers.push(String(cell.value)));
    expect(headers).toEqual(['NO', 'LANTAI', 'LOCATION', 'TOTAL', 'KET']);
    expect(ws1.getRow(6).getCell(4).value).toBe(0);

    const csv = buildSurveyCsvContent(survey);
    expect(csv).toContain('NO,LANTAI,LOCATION,TOTAL,KET');
    expect(csv).toContain('Belum ada unit EcoCare terdata.');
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

  it('preserves survey.updatedAtUtc deterministically during auto-save upsert', async () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };

    try {
      const fixedTs = '2026-11-29T10:15:30.000Z';
      const survey: BuildingFloorSurvey = {
        ...createEmptyBuildingSurvey(),
        id: 'AUTO-SAVE-01',
        namaGedung: 'Menara AutoSave',
        updatedAtUtc: fixedTs,
      };

      const res = await upsertSurveyRecord(survey, { preserveUpdatedAt: true });
      expect(res.savedRecord.updatedAtUtc).toBe(fixedTs);
      expect(res.allSurveys).toHaveLength(1);
      expect(res.allSurveys[0].id).toBe('AUTO-SAVE-01');
      expect(loadLocalSurveys()[0]?.updatedAtUtc).toBe(fixedTs);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });
});

describe('Standardized Room Diagnostic SOP Engine', () => {
  it('evaluates Men Room with PIPA_TANAM, Urinal Screen, Green Foam, Dual-Jet EHD, and LCD without Sanitary Bin', () => {
    const base = createDefaultDiagnosticParams(
      'TOILET',
      'MEN_ROOM',
      'Commercial Office (COF)'
    );
    const res = evaluateRoomDiagnostic(
      'TOILET',
      'MEN_ROOM',
      'Commercial Office (COF)',
      {
        ...base,
        kondisiPipa: 'PIPA_TANAM',
        jumlahUrinoirKloset: 4,
        pasangUrinalScreen: true,
        jumlahUrinoir: 4,
        khawatirBakteriKloset: true,
        autoSeatCleanerTouchless: true,
        jumlahKlosetDuduk: 2,
        butuhSanitaryBin: true, // Guarded: Men Room must not emit ESBD/ESB
        butuhTisuRoll: true,
        jumlahBilikTisu: 2,
        tipeWastafel: 'TRAFIK_GREEN',
        jumlahWastafel: 3,
        metodePengeringTangan: 'HAND_DRYER_EHD',
        tipeHandDryer: 'HANDS_IN_DUAL',
        pengharumRuang: 'LCD_SPRAY',
        jumlahTitikPengharum: 1,
      },
      '5 Hari Kerja',
      10
    );

    expect(res.units.EDST).toBe(4);
    expect(res.units.EST).toBeUndefined();
    expect(res.units.URINAL_SCREEN).toBe(4);
    expect(res.units.EFS).toBe(3);
    expect(res.units.EHD).toBe(2); // ceil(3/2)
    expect(res.units.LCD).toBe(1);
    expect(res.units.ESC).toBe(2);
    expect(res.units.ETD).toBe(2);
    expect(res.units.ESBD).toBeUndefined();
    expect(res.units.ESB).toBeUndefined();
    expect(res.technicalWarnings.some((w) => w.includes('DILARANG DIBOR'))).toBe(
      true
    );
    expect(res.lcdIntervalMinutes).toBe(4);
  });

  it('evaluates Women Room with PIPA_MANUAL, ESBD Autolid, Auto T900, Stainless Auto Soap, and Mall Luxury Soap warning', () => {
    const base = createDefaultDiagnosticParams(
      'TOILET',
      'WOMEN_ROOM',
      'Shopping Mall (SHM)'
    );
    const res = evaluateRoomDiagnostic(
      'TOILET',
      'WOMEN_ROOM',
      'Shopping Mall (SHM)',
      {
        ...base,
        kondisiPipa: 'PIPA_MANUAL',
        jumlahUrinoirKloset: 3,
        butuhSanitaryBin: true,
        tipeSanitaryBin: 'AUTOLID_SENSOR',
        jumlahKubikalWanita: 5,
        khawatirBakteriKloset: true,
        autoSeatCleanerTouchless: true,
        jumlahKlosetDuduk: 5,
        tipeWastafel: 'TOUCHLESS_AUTO',
        tipeDispenserOtomatis: 'AUTO_STAINLESS',
        jumlahWastafel: 4,
        butuhSabunShower: true,
        tipeSabunShower: 'LUXURY_MILK',
        jumlahShower: 1,
      },
      '7 Hari Kerja',
      14
    );

    expect(res.units.EST).toBe(3);
    expect(res.units.ESBD).toBe(5);
    expect(res.units.ESC).toBe(5);
    expect(res.units.AUTO_SOAP).toBe(4);
    expect(res.units.SHOWER_SOAP).toBe(1);
    expect(
      res.technicalWarnings.some((w) => w.includes('Luxury Soap White Milk'))
    ).toBe(true);
  });

  it('evaluates Lobby scenting strictly by coverage tier without electricity bias', () => {
    const base = createDefaultDiagnosticParams(
      'LOBBY',
      'GENERAL',
      'Commercial Building (COB)'
    );

    const hvacRes = evaluateRoomDiagnostic(
      'LOBBY',
      'GENERAL',
      'Commercial Building (COB)',
      {
        ...base,
        kondisiScentingLobi: 'HVAC_5000',
        pintuMasukLicinDebu: true,
        jumlahPintuMasuk: 3,
      },
      '7 Hari Kerja',
      12
    );
    expect(hvacRes.units.SCENT_B5000).toBe(1);
    expect(hvacRes.units.EDM).toBe(3);

    const standingRes = evaluateRoomDiagnostic(
      'LOBBY',
      'GENERAL',
      'Commercial Building (COB)',
      {
        ...base,
        kondisiScentingLobi: 'FREESTANDING_3000',
      },
      '7 Hari Kerja',
      12
    );
    expect(standingRes.units.SCENT_S3000).toBe(1);

    // Even if legacy dayaListrikScent exists on an old record, STANDALONE_300 must map strictly to SCENT_D300
    const legacyFieldIgnoredRes = evaluateRoomDiagnostic(
      'LOBBY',
      'GENERAL',
      'Commercial Building (COB)',
      {
        ...base,
        kondisiScentingLobi: 'STANDALONE_300',
        dayaListrikScent: 'LOW_POWER',
      },
      '5 Hari Kerja',
      10
    );
    expect(legacyFieldIgnoredRes.units.SCENT_D300).toBe(1);
    expect(legacyFieldIgnoredRes.units.SCENT_A80).toBeUndefined();

    const small100Res = evaluateRoomDiagnostic(
      'LOBBY',
      'GENERAL',
      'Commercial Building (COB)',
      {
        ...base,
        kondisiScentingLobi: 'SMALL_100',
      },
      '5 Hari Kerja',
      10
    );
    expect(small100Res.units.SCENT_A80).toBe(1);
  });

  it('contains zero electricity/power/cost or Green wording in catalog and diagnostic rationales', () => {
    const forbiddenPattern = /\b(kWh|Watt|220V|listrik|green)\b|Rp\s?\d|1\.?350W|900W|12W/i;
    for (const unit of ECOCARE_UNIT_CATALOG) {
      expect(unit.summaryInsight).not.toMatch(forbiddenPattern);
      expect(unit.sopPlacement).not.toMatch(forbiddenPattern);
      expect(unit.powerOrRefillSpec).not.toMatch(forbiddenPattern);
    }

    const lobbyRes = evaluateRoomDiagnostic(
      'LOBBY',
      'GENERAL',
      'Commercial Building (COB)',
      {
        ...createDefaultDiagnosticParams('LOBBY', 'GENERAL', 'Commercial Building (COB)'),
        kondisiScentingLobi: 'SMALL_100',
      },
      '5 Hari Kerja',
      10
    );
    for (const item of lobbyRes.items) {
      expect(item.variantLabel).not.toMatch(forbiddenPattern);
      expect(item.rationale).not.toMatch(forbiddenPattern);
    }
    expect(lobbyRes.autoNotesSummary).not.toMatch(forbiddenPattern);

    const efsRes = evaluateRoomDiagnostic(
      'TOILET',
      'MEN_ROOM',
      'Commercial Office (COF)',
      {
        ...createDefaultDiagnosticParams('TOILET', 'MEN_ROOM', 'Commercial Office (COF)'),
        tipeWastafel: 'TRAFIK_GREEN',
        jumlahWastafel: 2,
      },
      '5 Hari Kerja',
      10
    );
    for (const item of efsRes.items) {
      expect(item.variantLabel).not.toMatch(forbiddenPattern);
      expect(item.rationale).not.toMatch(forbiddenPattern);
    }
  });

  it('evaluates Pantry, Lactation (with aerosol SOP warning), Corridor/Lift, and Meeting Room', () => {
    const pantryBase = createDefaultDiagnosticParams(
      'PANTRY_KITCHEN',
      'GENERAL',
      'Hospital & Clinic (HOC)'
    );
    const pantryRes = evaluateRoomDiagnostic(
      'PANTRY_KITCHEN',
      'GENERAL',
      'Hospital & Clinic (HOC)',
      {
        ...pantryBase,
        masalahLalat: true,
        jumlahTitikLalat: 2,
        sabunPantryEkonomis: true,
        jumlahWastafel: 1,
        handSanitizerOlahMakanan: true,
        kesetMinyakDapur: true,
        jumlahPintuMasuk: 1,
      },
      '7 Hari Kerja',
      12
    );
    expect(pantryRes.units.EFL).toBe(2);
    expect(pantryRes.units.ESD).toBe(1);
    expect(pantryRes.units.AUTO_SOAP).toBe(1);
    expect(pantryRes.units.EDM).toBe(1);

    const lactationBase = createDefaultDiagnosticParams(
      'LACTATION_NURSING',
      'GENERAL',
      'Hospital & Clinic (HOC)'
    );
    const lactationWarnRes = evaluateRoomDiagnostic(
      'LACTATION_NURSING',
      'GENERAL',
      'Hospital & Clinic (HOC)',
      { ...lactationBase, pengharumRuang: 'LCD_SPRAY' },
      '7 Hari Kerja',
      12
    );
    expect(lactationWarnRes.units.LCD).toBe(1);
    expect(
      lactationWarnRes.technicalWarnings.some((w) => w.includes('Ruang Laktasi'))
    ).toBe(true);

    const liftBase = createDefaultDiagnosticParams(
      'CORRIDOR_LIFT',
      'GENERAL',
      'Commercial Office (COF)'
    );
    const liftRes = evaluateRoomDiagnostic(
      'CORRIDOR_LIFT',
      'GENERAL',
      'Commercial Office (COF)',
      { ...liftBase, ruangSempitLift: true, jumlahLift: 4, koridorPublikTerbuka: true, jumlahTitikKoridor: 3 },
      '5 Hari Kerja',
      10
    );
    expect(liftRes.units.EAF).toBe(4);
    expect(liftRes.units.LCD).toBe(3);
  });

  it('maintains backward compatibility with legacy survey rows lacking diagnosticParams', () => {
    const legacySurvey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Gedung Lama',
      locations: [
        makeLocation({
          id: 'LEGACY-1',
          floorNumber: 1,
          units: { SCENT_D300: 1 },
        }),
      ],
    };
    const withParamsSurvey: BuildingFloorSurvey = {
      ...createEmptyBuildingSurvey(),
      namaGedung: 'Gedung Baru',
      locations: [
        {
          ...makeLocation({
            id: 'NEW-1',
            floorNumber: 1,
            roomCategory: 'TOILET',
            roomName: 'TOILET',
            subZone: 'MEN_ROOM',
            units: { EDST: 2 },
          }),
          diagnosticParams: createDefaultDiagnosticParams(
            'TOILET',
            'MEN_ROOM',
            'Commercial Office (COF)'
          ),
        },
      ],
    };

    expect(buildingFloorSurveySchema.safeParse(legacySurvey).success).toBe(true);
    expect(buildingFloorSurveySchema.safeParse(withParamsSurvey).success).toBe(true);
  });

  it('starts createDefaultDiagnosticParams completely blank with 0 auto-selected units for all room categories', () => {
    const categories: RoomCategory[] = [
      'LOBBY',
      'TOILET',
      'MEETING_ROOM',
      'WAITING_ROOM',
      'CONSULTATION_CLINIC',
      'CORRIDOR_LIFT',
      'PANTRY_KITCHEN',
      'OFFICE_WORKSPACE',
      'WORSHIP_MUSHOLLA',
      'LACTATION_NURSING',
      'WASHBASIN_WASTAFEL',
      'CUSTOM',
    ];

    for (const category of categories) {
      const defaults = createDefaultDiagnosticParams(
        category,
        category === 'TOILET' ? 'MEN_ROOM' : 'GENERAL',
        'Shopping Mall (SHM)'
      );
      const evaluation = evaluateRoomDiagnostic(
        category,
        category === 'TOILET' ? 'MEN_ROOM' : 'GENERAL',
        'Shopping Mall (SHM)',
        defaults,
        '7 Hari Kerja',
        12
      );
      expect(evaluation.units).toEqual({});
      expect(evaluation.items).toEqual([]);
    }
  });

  it('parses direct typed floor numbers and special floor codes cleanly', () => {
    expect(parseTypedFloorInput('26')).toEqual({
      floorKey: 'F26',
      floorNumber: 26,
      isSpecial: false,
    });
    expect(parseTypedFloorInput('Lt. 24')).toEqual({
      floorKey: 'F24',
      floorNumber: 24,
      isSpecial: false,
    });
    expect(parseTypedFloorInput('Lantai 5')).toEqual({
      floorKey: 'F5',
      floorNumber: 5,
      isSpecial: false,
    });
    expect(parseTypedFloorInput('F12')).toEqual({
      floorKey: 'F12',
      floorNumber: 12,
      isSpecial: false,
    });
    expect(parseTypedFloorInput('GF')).toMatchObject({
      floorKey: 'GF',
      isSpecial: true,
      specialCode: 'GF',
    });
    expect(parseTypedFloorInput('ground')).toMatchObject({
      floorKey: 'GF',
      isSpecial: true,
      specialCode: 'GF',
    });
    expect(parseTypedFloorInput('B1')).toMatchObject({
      floorKey: 'B1',
      isSpecial: true,
      specialCode: 'B1',
    });
    expect(parseTypedFloorInput('rooftop')).toMatchObject({
      floorKey: 'RF',
      isSpecial: true,
      specialCode: 'RF',
    });
    expect(parseTypedFloorInput('0')).toBeNull();
    expect(parseTypedFloorInput('201')).toBeNull();
    expect(parseTypedFloorInput('abc')).toBeNull();
    expect(parseTypedFloorInput('   ')).toBeNull();
  });
});
