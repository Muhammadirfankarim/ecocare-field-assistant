// src/lib/floorSurveySchema.ts
import { z } from 'zod';
import {
  BuildingFloorSurvey,
  CategoryCompositionItem,
  FloorOption,
  FloorSummaryRow,
  RoomCategory,
  RoomCompositionItem,
  SpecialFloorCode,
  SurveyAnalyticsSummary,
  SurveyLocationRow,
  UnitCategory,
  UnitTotalSummary,
} from '@/types/floorSurvey';
import {
  calculateLcdSprayInterval,
  ECOCARE_UNIT_CATALOG,
  ROOM_TEMPLATE_BY_CATEGORY,
  SPECIAL_FLOOR_METADATA,
  UNIT_CATEGORY_META,
  UNIT_SPEC_BY_ID,
} from './ecocareCatalog';

export const surveyTypeSchema = z.enum(['NEW_CUSTOMER', 'RENEWAL']);
export const hariAktifSchema = z.enum(['5 Hari Kerja', '7 Hari Kerja']);
export const specialFloorCodeSchema = z.enum([
  'B3',
  'B2',
  'B1',
  'LG',
  'GF',
  'MZ',
  'RF',
]);
export const roomCategorySchema = z.enum([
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
]);
export const toiletSubZoneSchema = z.enum([
  'MEN_ROOM',
  'WOMEN_ROOM',
  'DISABILITY_ROOM',
  'UNISEX_ROOM',
  'VIP_TOILET',
  'WASTAFEL_AREA',
  'GENERAL',
]);
export const syncStatusSchema = z.enum([
  'LOCAL_ONLY',
  'PENDING_SYNC',
  'SYNCED',
  'SYNC_ERROR',
]);

export const roomDiagnosticParamsSchema = z.object({
  kondisiPipa: z.enum(['NONE', 'PIPA_MANUAL', 'PIPA_TANAM']),
  jumlahUrinoirKloset: z.number().int().min(0).max(999),
  pasangUrinalScreen: z.boolean(),
  jumlahUrinoir: z.number().int().min(0).max(999),
  khawatirBakteriKloset: z.boolean(),
  autoSeatCleanerTouchless: z.boolean(),
  jumlahKlosetDuduk: z.number().int().min(0).max(999),
  butuhSanitaryBin: z.boolean(),
  tipeSanitaryBin: z.enum(['AUTOLID_SENSOR', 'MANUAL_PEDAL']),
  jumlahKubikalWanita: z.number().int().min(0).max(999),
  butuhTisuRoll: z.boolean(),
  jumlahBilikTisu: z.number().int().min(0).max(999),
  tipeWastafel: z.enum(['NONE', 'TRAFIK_PADAT', 'TRAFIK_GREEN', 'TOUCHLESS_AUTO']),
  tipeDispenserOtomatis: z.enum([
    'AUTO_STAINLESS',
    'AUTO_AK1255',
    'AUTO_1017T',
    'AUTO_SP811_WALL',
  ]),
  jumlahWastafel: z.number().int().min(0).max(999),
  metodePengeringTangan: z.enum([
    'NONE',
    'MULTIFOLD_EMD',
    'HAND_DRYER_EHD',
    'BOTH_EMD_EHD',
  ]),
  tipeHandDryer: z.enum(['JET_MINI_AK2822', 'COFFEEMAKER', 'HANDS_IN_DUAL']),
  butuhSabunShower: z.boolean(),
  tipeSabunShower: z.enum(['LUXURY_MILK', 'SABUN_3IN1']),
  jumlahShower: z.number().int().min(0).max(999),
  kondisiScentingLobi: z.enum([
    'NONE',
    'SMALL_100',
    'STANDALONE_300',
    'FREESTANDING_3000',
    'HVAC_5000',
    'WATERBASE_EWB',
    'LCD_SPRAY',
  ]),
  dayaListrikScent: z.enum(['AUTO', 'LOW_POWER', 'HIGH_POWER']).optional(),
  pintuMasukLicinDebu: z.boolean(),
  jumlahPintuMasuk: z.number().int().min(0).max(999),
  pengharumRuang: z.enum([
    'NONE',
    'LCD_SPRAY',
    'EAF_BLOWER',
    'EWB_WATERBASE',
    'EMB_ESSENTIAL',
    'SCENT_A80',
    'SCENT_D300',
  ]),
  jumlahTitikPengharum: z.number().int().min(0).max(999),
  ruangSempitLift: z.boolean(),
  jumlahLift: z.number().int().min(0).max(999),
  koridorPublikTerbuka: z.boolean(),
  jumlahTitikKoridor: z.number().int().min(0).max(999),
  butuhKesetPintu: z.boolean(),
  masalahLalat: z.boolean(),
  jumlahTitikLalat: z.number().int().min(0).max(999),
  sabunPantryEkonomis: z.boolean(),
  kesetMinyakDapur: z.boolean(),
  handSanitizerOlahMakanan: z.boolean(),
  butuhHandSanitizer: z.boolean(),
  jumlahHandSanitizer: z.number().int().min(0).max(999),
});

export const surveyLocationRowSchema = z.object({
  id: z.string().min(1),
  floorKey: z.string().min(1),
  floorNumber: z.number().finite(),
  floorLabel: z.string().min(1),
  roomCategory: roomCategorySchema,
  roomName: z.string().min(1).max(160),
  customDetailName: z.string().max(160).default(''),
  subZone: toiletSubZoneSchema,
  subZoneLabel: z.string().max(80).default(''),
  displayLocation: z.string().min(1).max(240),
  units: z.record(z.string(), z.number().int().min(0).max(9999)),
  notes: z.string().max(500).default(''),
  diagnosticParams: roomDiagnosticParamsSchema.optional(),
  sortOrder: z.number().int().min(0),
  updatedAtUtc: z.string().min(1),
});

export const buildingFloorSurveySchema = z.object({
  id: z.string().min(1),
  runId: z.string().min(1),
  namaGedung: z.string().max(200),
  alamatLokasi: z.string().max(400).default(''),
  picNama: z.string().max(160).default(''),
  salesName: z.string().max(160).default(''),
  surveyType: surveyTypeSchema,
  segmen: z.string().min(1).max(120),
  hariAktif: hariAktifSchema,
  jamOperasional: z.number().int().min(1).max(24),
  totalFloors: z.number().int().min(1).max(200),
  includeSpecialFloors: z.array(specialFloorCodeSchema).default([]),
  locations: z.array(surveyLocationRowSchema).default([]),
  catatanUmum: z.string().max(1500).default(''),
  createdAtUtc: z.string().min(1),
  updatedAtUtc: z.string().min(1),
  syncStatus: syncStatusSchema.default('LOCAL_ONLY'),
  lastSyncedAtUtc: z.string().nullable().default(null),
  schemaVersion: z.literal(2).default(2),
});

/**
 * Validasi input survei sebelum simpan permanen atau sinkronisasi cloud.
 */
export function validateBuildingSurvey(survey: BuildingFloorSurvey): string[] {
  const errors: string[] = [];

  if (!survey.namaGedung || survey.namaGedung.trim().length < 2) {
    errors.push('Nama Gedung / Lokasi Proyek wajib diisi (minimal 2 karakter).');
  }
  if (
    !Number.isInteger(survey.totalFloors) ||
    survey.totalFloors < 1 ||
    survey.totalFloors > 200
  ) {
    errors.push('Jumlah Lantai Gedung harus berupa angka bulat antara 1 hingga 200.');
  }
  if (
    !Number.isInteger(survey.jamOperasional) ||
    survey.jamOperasional < 1 ||
    survey.jamOperasional > 24
  ) {
    errors.push('Jam Operasional harus antara 1 hingga 24 jam per hari.');
  }

  for (const loc of survey.locations) {
    if (!loc.displayLocation || loc.displayLocation.trim().length === 0) {
      errors.push(`Nama lokasi pada ${loc.floorLabel} tidak boleh kosong.`);
      break;
    }
    for (const [unitId, qty] of Object.entries(loc.units)) {
      if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty)) {
        errors.push(
          `Jumlah unit ${unitId} pada ${loc.floorLabel} (${loc.displayLocation}) harus berupa bilangan bulat >= 0.`
        );
        break;
      }
    }
  }

  return errors;
}

/**
 * Menghasilkan daftar pilihan lantai (misal Lantai 1..40 ditambah lantai khusus seperti B1, LG, GF, MZ, RF).
 */
export function buildFloorOptions(
  totalFloors: number,
  includeSpecialFloors: SpecialFloorCode[] = []
): FloorOption[] {
  const safeFloors = Math.min(200, Math.max(1, Math.floor(totalFloors || 1)));
  const options: FloorOption[] = [];

  for (const code of includeSpecialFloors) {
    const meta = SPECIAL_FLOOR_METADATA[code];
    if (meta) {
      options.push({
        floorKey: code,
        floorNumber: meta.floorNumber,
        floorLabel: meta.floorLabel,
        shortLabel: meta.shortLabel,
        isSpecial: true,
      });
    }
  }

  for (let i = 1; i <= safeFloors; i += 1) {
    options.push({
      floorKey: `F${i}`,
      floorNumber: i,
      floorLabel: `Lantai ${i}`,
      shortLabel: `Lt. ${i}`,
      isSpecial: false,
    });
  }

  options.sort((a, b) => a.floorNumber - b.floorNumber);
  return options;
}

export interface ParsedFloorInput {
  floorKey: string;
  floorNumber: number;
  isSpecial: boolean;
  specialCode?: SpecialFloorCode;
}

const SPECIAL_FLOOR_ALIASES: Record<string, SpecialFloorCode> = {
  B3: 'B3',
  'BASEMENT 3': 'B3',
  B2: 'B2',
  'BASEMENT 2': 'B2',
  B1: 'B1',
  'BASEMENT 1': 'B1',
  BASEMENT: 'B1',
  LG: 'LG',
  'LOWER GROUND': 'LG',
  GF: 'GF',
  G: 'GF',
  GROUND: 'GF',
  'GROUND FLOOR': 'GF',
  DASAR: 'GF',
  MZ: 'MZ',
  MEZ: 'MZ',
  MEZZANINE: 'MZ',
  RF: 'RF',
  ROOF: 'RF',
  ROOFTOP: 'RF',
};

/**
 * Mengurai input ketik langsung nomor lantai ("26", "Lt. 24", "F5") atau kode khusus ("GF", "B1", "MZ", "RF").
 */
export function parseTypedFloorInput(raw: string): ParsedFloorInput | null {
  const normalized = raw.trim().replace(/\s+/g, ' ').toUpperCase();
  if (!normalized) return null;

  const specialCode = SPECIAL_FLOOR_ALIASES[normalized];
  if (specialCode) {
    const meta = SPECIAL_FLOOR_METADATA[specialCode];
    return {
      floorKey: specialCode,
      floorNumber: meta.floorNumber,
      isSpecial: true,
      specialCode,
    };
  }

  const numMatch = /^(?:LANTAI|LT\.?|F)?\s*(\d{1,3})$/.exec(normalized);
  if (!numMatch) return null;

  const n = Number(numMatch[1]);
  if (!Number.isInteger(n) || n < 1 || n > 200) {
    return null;
  }

  return {
    floorKey: `F${n}`,
    floorNumber: n,
    isSpecial: false,
  };
}

/**
 * Mengurutkan baris lokasi secara konsisten berdasarkan nomor lantai lalu sortOrder.
 */
export function sortSurveyLocations(
  locations: SurveyLocationRow[]
): SurveyLocationRow[] {
  return [...locations].sort((a, b) => {
    if (a.floorNumber !== b.floorNumber) {
      return a.floorNumber - b.floorNumber;
    }
    return a.sortOrder - b.sortOrder;
  });
}

function safePercent(part: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(part) || part <= 0) {
    return 0;
  }
  return Number(((part / total) * 100).toFixed(1));
}

export function getRowTotalUnits(loc: SurveyLocationRow): number {
  let sum = 0;
  for (const qty of Object.values(loc.units)) {
    if (Number.isFinite(qty) && qty > 0) {
      sum += Math.floor(qty);
    }
  }
  return sum;
}

/**
 * Menghitung seluruh metrik analitik, agregasi per lantai, per unit, komposisi kategori & ruangan,
 * sekaligus memverifikasi invarian rekonsiliasi matematis (rowSum == columnSum == grandTotal).
 */
export function computeSurveyAnalytics(
  survey: BuildingFloorSurvey
): SurveyAnalyticsSummary {
  const sortedLocations = sortSurveyLocations(survey.locations);
  const unitTotals: Record<string, number> = {};

  for (const spec of ECOCARE_UNIT_CATALOG) {
    unitTotals[spec.id] = 0;
  }

  let rowSubtotalSum = 0;
  const floorMap = new Map<string, FloorSummaryRow>();
  const roomMap = new Map<
    RoomCategory,
    { locationCount: number; totalUnits: number }
  >();

  for (const loc of sortedLocations) {
    let locTotal = 0;

    if (!floorMap.has(loc.floorKey)) {
      const specialMeta =
        SPECIAL_FLOOR_METADATA[loc.floorKey as SpecialFloorCode];
      floorMap.set(loc.floorKey, {
        floorKey: loc.floorKey,
        floorNumber: loc.floorNumber,
        floorLabel: loc.floorLabel,
        shortLabel: specialMeta
          ? specialMeta.shortLabel
          : `Lt. ${loc.floorNumber}`,
        locationCount: 0,
        totalUnits: 0,
        unitTotals: {},
        categoryTotals: {
          SCENTING_AIR: 0,
          HAND_HYGIENE_TISSUE: 0,
          RESTROOM_SANITATION: 0,
          FLOOR_PEST_SUPPORT: 0,
        },
      });
    }
    const floorRow = floorMap.get(loc.floorKey)!;
    floorRow.locationCount += 1;

    for (const [unitId, rawQty] of Object.entries(loc.units)) {
      const qty =
        Number.isFinite(rawQty) && rawQty > 0 ? Math.floor(rawQty) : 0;
      if (qty === 0) continue;

      unitTotals[unitId] = (unitTotals[unitId] || 0) + qty;
      floorRow.unitTotals[unitId] = (floorRow.unitTotals[unitId] || 0) + qty;
      floorRow.totalUnits += qty;
      locTotal += qty;

      const spec = UNIT_SPEC_BY_ID[unitId];
      if (spec) {
        floorRow.categoryTotals[spec.category] =
          (floorRow.categoryTotals[spec.category] || 0) + qty;
      }
    }

    rowSubtotalSum += locTotal;

    const existingRoom = roomMap.get(loc.roomCategory) || {
      locationCount: 0,
      totalUnits: 0,
    };
    existingRoom.locationCount += 1;
    existingRoom.totalUnits += locTotal;
    roomMap.set(loc.roomCategory, existingRoom);
  }

  const activeUnits = ECOCARE_UNIT_CATALOG.filter(
    (spec) => (unitTotals[spec.id] || 0) > 0
  );

  // Hitung Grand Total dari jumlah kolom unit aktif
  const columnSum = activeUnits.reduce(
    (acc, spec) => acc + (unitTotals[spec.id] || 0),
    0
  );
  const grandTotalUnits = columnSum;
  const isReconciled = columnSum === rowSubtotalSum;

  const floorSummaries = Array.from(floorMap.values()).sort(
    (a, b) => a.floorNumber - b.floorNumber
  );

  const unitSummaries: UnitTotalSummary[] = activeUnits
    .map((unit) => {
      const totalQty = unitTotals[unit.id] || 0;
      const floorBreakdown = floorSummaries
        .filter((f) => (f.unitTotals[unit.id] || 0) > 0)
        .map((f) => ({
          floorKey: f.floorKey,
          floorLabel: f.floorLabel,
          qty: f.unitTotals[unit.id] || 0,
        }));

      const locationBreakdown = sortedLocations
        .filter((l) => (l.units[unit.id] || 0) > 0)
        .map((l) => ({
          locationId: l.id,
          floorLabel: l.floorLabel,
          displayLocation: l.displayLocation,
          qty: l.units[unit.id] || 0,
        }));

      return {
        unit,
        totalQty,
        sharePercent: safePercent(totalQty, grandTotalUnits),
        locationCount: locationBreakdown.length,
        floorBreakdown,
        locationBreakdown,
      };
    })
    .sort((a, b) => b.totalQty - a.totalQty);

  const categoryTotals: Record<UnitCategory, number> = {
    SCENTING_AIR: 0,
    HAND_HYGIENE_TISSUE: 0,
    RESTROOM_SANITATION: 0,
    FLOOR_PEST_SUPPORT: 0,
  };
  for (const spec of activeUnits) {
    categoryTotals[spec.category] += unitTotals[spec.id] || 0;
  }

  const categoryComposition: CategoryCompositionItem[] = (
    Object.keys(UNIT_CATEGORY_META) as UnitCategory[]
  )
    .map((cat) => ({
      category: cat,
      label: UNIT_CATEGORY_META[cat].label,
      totalUnits: categoryTotals[cat],
      sharePercent: safePercent(categoryTotals[cat], grandTotalUnits),
      color: UNIT_CATEGORY_META[cat].color,
    }))
    .filter((item) => item.totalUnits > 0);

  const roomComposition: RoomCompositionItem[] = Array.from(roomMap.entries())
    .map(([roomCategory, stats]) => {
      const template = ROOM_TEMPLATE_BY_CATEGORY[roomCategory];
      return {
        roomCategory,
        label: template ? template.shortLabel : roomCategory,
        locationCount: stats.locationCount,
        totalUnits: stats.totalUnits,
        sharePercent: safePercent(stats.totalUnits, grandTotalUnits),
        color: template ? template.color : '#64748b',
      };
    })
    .filter((item) => item.totalUnits > 0)
    .sort((a, b) => b.totalUnits - a.totalUnits);

  const surveyedFloorCount = floorSummaries.length;
  const totalFloorsAvailable =
    survey.totalFloors + (survey.includeSpecialFloors?.length || 0);
  const hasLcd = (unitTotals['LCD'] || 0) > 0;

  return {
    activeUnits,
    unitTotals,
    unitSummaries,
    floorSummaries,
    categoryComposition,
    roomComposition,
    surveyedFloorCount,
    totalFloors: survey.totalFloors,
    floorCoveragePercent: safePercent(
      surveyedFloorCount,
      Math.max(1, totalFloorsAvailable)
    ),
    totalLocations: sortedLocations.length,
    grandTotalUnits,
    activeUnitTypeCount: activeUnits.length,
    lcdIntervalMinutes: hasLcd
      ? calculateLcdSprayInterval(survey.hariAktif, survey.jamOperasional)
      : null,
    isReconciled,
  };
}
