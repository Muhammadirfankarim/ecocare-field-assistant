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
  defaultCoreColumn?: boolean;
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
