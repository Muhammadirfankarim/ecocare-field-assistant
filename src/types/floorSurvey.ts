// src/types/floorSurvey.ts

export type SurveyType = 'NEW_CUSTOMER' | 'RENEWAL';

export type Segmen13Sektor =
  | 'Bank & Finance (BAF)'
  | 'Commercial Office (COF)'
  | 'Commercial Building (COB)'
  | 'Hospital & Clinic (HOC)'
  | 'Education (EDS)'
  | 'Hotel, Motel, Inn (HMI)'
  | 'Shopping Mall (SHM)'
  | 'Restaurant & Entertainment (REN)'
  | 'Recreation / Health Club (RHC)'
  | 'Manufacture & Industrial (MAI)'
  | 'Government / Institutions (GOI)'
  | 'Public Religion (POR)'
  | 'Other (OTH)';

export type SegmenGedung =
  | Segmen13Sektor
  | 'Corporate & Financial'
  | 'Healthcare & Education'
  | 'Hospitality & Lifestyle'
  | 'Industrial & Institutional'
  | 'Other';

export type HariAktif = '5 Hari Kerja' | '7 Hari Kerja';

export type ProductHierarchy =
  | 'MAIN_PRODUCT'
  | 'SECONDARY_PRODUCT'
  | 'FLAGSHIP_PRODUCT'
  | 'SUPPORTING_NEW';

export type UnitCategory =
  | 'SCENTING_AIR'
  | 'HAND_HYGIENE_TISSUE'
  | 'RESTROOM_SANITATION'
  | 'FLOOR_PEST_SUPPORT';

export type RoomCategory =
  | 'LOBBY'
  | 'TOILET'
  | 'MEETING_ROOM'
  | 'WAITING_ROOM'
  | 'CONSULTATION_CLINIC'
  | 'CORRIDOR_LIFT'
  | 'PANTRY_KITCHEN'
  | 'OFFICE_WORKSPACE'
  | 'WORSHIP_MUSHOLLA'
  | 'LACTATION_NURSING'
  | 'WASHBASIN_WASTAFEL'
  | 'CUSTOM';

export type ToiletSubZone =
  | 'MEN_ROOM'
  | 'WOMEN_ROOM'
  | 'DISABILITY_ROOM'
  | 'UNISEX_ROOM'
  | 'VIP_TOILET'
  | 'WASTAFEL_AREA'
  | 'GENERAL';

export type SpecialFloorCode = 'B3' | 'B2' | 'B1' | 'LG' | 'GF' | 'MZ' | 'RF';

export type SyncStatus = 'LOCAL_ONLY' | 'PENDING_SYNC' | 'SYNCED' | 'SYNC_ERROR';

// ---------------------------------------------------------------------------
// PARAMETER DIAGNOSTIK STANDAR ECOCARE (PENGGANTI ASUMSI PEMILIHAN UNIT)
// ---------------------------------------------------------------------------
export type KondisiPipa = 'NONE' | 'PIPA_MANUAL' | 'PIPA_TANAM';

export type TipeWastafel =
  | 'NONE'
  | 'TRAFIK_PADAT'
  | 'TRAFIK_GREEN'
  | 'TOUCHLESS_AUTO';

export type TipeDispenserOtomatis =
  | 'AUTO_STAINLESS'
  | 'AUTO_AK1255'
  | 'AUTO_1017T'
  | 'AUTO_SP811_WALL';

export type MetodePengeringTangan =
  | 'NONE'
  | 'MULTIFOLD_EMD'
  | 'HAND_DRYER_EHD'
  | 'BOTH_EMD_EHD';

export type TipeHandDryer =
  | 'JET_MINI_AK2822'
  | 'COFFEEMAKER'
  | 'HANDS_IN_DUAL';

export type TipeSanitaryBin = 'AUTOLID_SENSOR' | 'MANUAL_PEDAL';

export type TipeSabunShower = 'LUXURY_MILK' | 'SABUN_3IN1';

export type KondisiScentingLobi =
  | 'NONE'
  | 'SMALL_100'
  | 'STANDALONE_300'
  | 'FREESTANDING_3000'
  | 'HVAC_5000'
  | 'WATERBASE_EWB'
  | 'LCD_SPRAY';

export type DayaListrikScent = 'AUTO' | 'LOW_POWER' | 'HIGH_POWER';

export type PengharumRuang =
  | 'NONE'
  | 'LCD_SPRAY'
  | 'EAF_BLOWER'
  | 'EWB_WATERBASE'
  | 'EMB_ESSENTIAL'
  | 'SCENT_A80'
  | 'SCENT_D300';

export interface RoomDiagnosticParams {
  // Toilet & Wastafel
  kondisiPipa: KondisiPipa;
  jumlahUrinoirKloset: number;
  pasangUrinalScreen: boolean;
  jumlahUrinoir: number;
  khawatirBakteriKloset: boolean;
  autoSeatCleanerTouchless: boolean;
  jumlahKlosetDuduk: number;
  butuhSanitaryBin: boolean;
  tipeSanitaryBin: TipeSanitaryBin;
  jumlahKubikalWanita: number;
  butuhTisuRoll: boolean;
  jumlahBilikTisu: number;
  tipeWastafel: TipeWastafel;
  tipeDispenserOtomatis: TipeDispenserOtomatis;
  jumlahWastafel: number;
  metodePengeringTangan: MetodePengeringTangan;
  tipeHandDryer: TipeHandDryer;
  butuhSabunShower: boolean;
  tipeSabunShower: TipeSabunShower;
  jumlahShower: number;
  // Lobby & Scenting Coverage
  kondisiScentingLobi: KondisiScentingLobi;
  /** @deprecated Legacy optional field kept for backward compatibility with older saved surveys. */
  dayaListrikScent?: DayaListrikScent;
  pintuMasukLicinDebu: boolean;
  jumlahPintuMasuk: number;
  // Koridor, Lift & Ruangan Umum/Klinik/Meeting
  pengharumRuang: PengharumRuang;
  jumlahTitikPengharum: number;
  ruangSempitLift: boolean;
  jumlahLift: number;
  koridorPublikTerbuka: boolean;
  jumlahTitikKoridor: number;
  butuhKesetPintu: boolean;
  // Pantry / Dapur
  masalahLalat: boolean;
  jumlahTitikLalat: number;
  sabunPantryEkonomis: boolean;
  kesetMinyakDapur: boolean;
  handSanitizerOlahMakanan: boolean;
  // Hand Sanitizer umum
  butuhHandSanitizer: boolean;
  jumlahHandSanitizer: number;
}

export interface RoomDiagnosticRecommendationItem {
  unitId: string;
  excelHeader: string;
  qty: number;
  variantLabel: string;
  rationale: string;
  warning?: string;
}

export interface RoomDiagnosticEvaluation {
  units: Record<string, number>;
  items: RoomDiagnosticRecommendationItem[];
  technicalWarnings: string[];
  autoNotesSummary: string;
  lcdIntervalMinutes: number | null;
}

export interface EcoCareUnitSpec {
  id: string;
  excelHeader: string;
  shortLabel: string;
  officialName: string;
  shortCodeParen: string;
  category: UnitCategory;
  categoryLabel: string;
  hierarchy: ProductHierarchy;
  hierarchyLabel: string;
  summaryInsight: string;
  sopPlacement: string;
  powerOrRefillSpec: string;
  recommendedRooms: RoomCategory[];
}

export interface FloorOption {
  floorKey: string;
  floorNumber: number;
  floorLabel: string;
  shortLabel: string;
  isSpecial: boolean;
}

export interface SurveyLocationRow {
  id: string;
  floorKey: string;
  floorNumber: number;
  floorLabel: string;
  roomCategory: RoomCategory;
  roomName: string;
  customDetailName: string;
  subZone: ToiletSubZone;
  subZoneLabel: string;
  displayLocation: string;
  units: Record<string, number>;
  notes: string;
  diagnosticParams?: RoomDiagnosticParams;
  sortOrder: number;
  updatedAtUtc: string;
}

export interface BuildingFloorSurvey {
  id: string;
  runId: string;
  namaGedung: string;
  alamatLokasi: string;
  picNama: string;
  salesName: string;
  surveyType: SurveyType;
  segmen: SegmenGedung;
  hariAktif: HariAktif;
  jamOperasional: number;
  totalFloors: number;
  includeSpecialFloors: SpecialFloorCode[];
  locations: SurveyLocationRow[];
  catatanUmum: string;
  createdAtUtc: string;
  updatedAtUtc: string;
  syncStatus: SyncStatus;
  lastSyncedAtUtc: string | null;
  schemaVersion: 2;
}

export interface UnitTotalSummary {
  unit: EcoCareUnitSpec;
  totalQty: number;
  sharePercent: number;
  locationCount: number;
  floorBreakdown: Array<{
    floorKey: string;
    floorLabel: string;
    qty: number;
  }>;
  locationBreakdown: Array<{
    locationId: string;
    floorLabel: string;
    displayLocation: string;
    qty: number;
  }>;
}

export interface FloorSummaryRow {
  floorKey: string;
  floorNumber: number;
  floorLabel: string;
  shortLabel: string;
  locationCount: number;
  totalUnits: number;
  unitTotals: Record<string, number>;
  categoryTotals: Record<UnitCategory, number>;
}

export interface CategoryCompositionItem {
  category: UnitCategory;
  label: string;
  totalUnits: number;
  sharePercent: number;
  color: string;
}

export interface RoomCompositionItem {
  roomCategory: RoomCategory;
  label: string;
  locationCount: number;
  totalUnits: number;
  sharePercent: number;
  color: string;
}

export interface SurveyAnalyticsSummary {
  activeUnits: EcoCareUnitSpec[];
  unitTotals: Record<string, number>;
  unitSummaries: UnitTotalSummary[];
  floorSummaries: FloorSummaryRow[];
  categoryComposition: CategoryCompositionItem[];
  roomComposition: RoomCompositionItem[];
  surveyedFloorCount: number;
  totalFloors: number;
  floorCoveragePercent: number;
  totalLocations: number;
  grandTotalUnits: number;
  activeUnitTypeCount: number;
  lcdIntervalMinutes: number | null;
  isReconciled: boolean;
}
