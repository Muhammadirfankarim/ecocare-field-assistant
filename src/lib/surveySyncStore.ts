// src/lib/surveySyncStore.ts
import { BuildingFloorSurvey, SpecialFloorCode, SurveyLocationRow } from '@/types/floorSurvey';
import {
  buildingFloorSurveySchema,
  computeSurveyAnalytics,
} from './floorSurveySchema';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export const ACTIVE_DRAFT_STORAGE_KEY = 'hycare_floor_active_draft_v2';
export const SAVED_SURVEYS_STORAGE_KEY = 'hycare_floor_surveys_v2';
export const INTRO_SESSION_KEY = 'hycare_intro_dismissed_session_v1';

export interface CloudSyncReport {
  mode: 'CLOUD_SYNCED' | 'LOCAL_ONLY' | 'SYNC_ERROR';
  surveys: BuildingFloorSurvey[];
  runId: string;
  syncedAtUtc: string;
  latencyMs: number;
  pushedCount: number;
  pulledCount: number;
  errorMessage?: string;
}

export interface JsonImportResult {
  imported: BuildingFloorSurvey[];
  quarantined: Array<{ index: number; id: string; reason: string }>;
}

interface SupabaseFloorSurveyRow {
  id: string;
  run_id: string;
  nama_gedung: string;
  alamat_lokasi: string;
  pic_nama: string;
  sales_name: string;
  survey_type: 'NEW_CUSTOMER' | 'RENEWAL';
  segmen: string;
  hari_aktif: '5 Hari Kerja' | '7 Hari Kerja';
  jam_operasional: number;
  total_floors: number;
  include_special_floors: SpecialFloorCode[] | unknown;
  locations: SurveyLocationRow[] | unknown;
  catatan_umum: string;
  total_locations: number;
  total_units: number;
  surveyed_floors: number;
  schema_version: number;
  status: 'ACTIVE' | 'ARCHIVED';
  created_at_utc: string;
  updated_at_utc: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function toSupabaseRow(survey: BuildingFloorSurvey): SupabaseFloorSurveyRow {
  const analytics = computeSurveyAnalytics(survey);
  return {
    id: survey.id,
    run_id: survey.runId,
    nama_gedung: survey.namaGedung.trim(),
    alamat_lokasi: survey.alamatLokasi || '',
    pic_nama: survey.picNama || '',
    sales_name: survey.salesName || '',
    survey_type: survey.surveyType,
    segmen: survey.segmen,
    hari_aktif: survey.hariAktif,
    jam_operasional: survey.jamOperasional,
    total_floors: survey.totalFloors,
    include_special_floors: survey.includeSpecialFloors || [],
    locations: survey.locations || [],
    catatan_umum: survey.catatanUmum || '',
    total_locations: analytics.totalLocations,
    total_units: analytics.grandTotalUnits,
    surveyed_floors: analytics.surveyedFloorCount,
    schema_version: 2,
    status: 'ACTIVE',
    created_at_utc: survey.createdAtUtc,
    updated_at_utc: survey.updatedAtUtc,
  };
}

function fromSupabaseRow(
  row: SupabaseFloorSurveyRow,
  syncedAtUtc: string
): BuildingFloorSurvey | null {
  const candidate = {
    id: row.id,
    runId: row.run_id,
    namaGedung: row.nama_gedung,
    alamatLokasi: row.alamat_lokasi ?? '',
    picNama: row.pic_nama ?? '',
    salesName: row.sales_name ?? '',
    surveyType: row.survey_type,
    segmen: row.segmen,
    hariAktif: row.hari_aktif,
    jamOperasional: Number(row.jam_operasional) || 10,
    totalFloors: Number(row.total_floors) || 1,
    includeSpecialFloors: Array.isArray(row.include_special_floors)
      ? row.include_special_floors
      : [],
    locations: Array.isArray(row.locations) ? row.locations : [],
    catatanUmum: row.catatan_umum ?? '',
    createdAtUtc: row.created_at_utc || syncedAtUtc,
    updatedAtUtc: row.updated_at_utc || syncedAtUtc,
    syncStatus: 'SYNCED' as const,
    lastSyncedAtUtc: syncedAtUtc,
    schemaVersion: 2 as const,
  };

  const parsed = buildingFloorSurveySchema.safeParse(candidate);
  if (!parsed.success) {
    console.warn('[Hycare Sync] Baris Supabase gagal validasi kontrak:', {
      rowId: row.id,
      issues: parsed.error.issues,
    });
    return null;
  }
  return parsed.data as BuildingFloorSurvey;
}

/**
 * Membaca draft survei aktif dari LocalStorage browser.
 */
export function loadActiveDraft(): BuildingFloorSurvey | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const json = JSON.parse(raw);
    const parsed = buildingFloorSurveySchema.safeParse(json);
    if (!parsed.success) {
      console.warn('[Hycare Draft] Draft lokal tidak valid, diabaikan:', parsed.error.issues);
      return null;
    }
    return parsed.data as BuildingFloorSurvey;
  } catch (err) {
    console.warn('[Hycare Draft] Gagal membaca draft dari LocalStorage:', err);
    return null;
  }
}

/**
 * Menyimpan draft survei aktif ke LocalStorage browser (0ms, tahan refresh).
 */
export function saveActiveDraft(draft: BuildingFloorSurvey): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACTIVE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch (err) {
    console.error('[Hycare Draft] Gagal menyimpan draft ke LocalStorage:', err);
  }
}

/**
 * Menghapus draft aktif dari LocalStorage.
 */
export function clearActiveDraft(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ACTIVE_DRAFT_STORAGE_KEY);
  } catch (err) {
    console.error('[Hycare Draft] Gagal menghapus draft dari LocalStorage:', err);
  }
}

/**
 * Membaca daftar survei tersimpan dari LocalStorage browser.
 */
export function loadLocalSurveys(): BuildingFloorSurvey[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(SAVED_SURVEYS_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];

    const valid: BuildingFloorSurvey[] = [];
    for (const item of arr) {
      const parsed = buildingFloorSurveySchema.safeParse(item);
      if (parsed.success) {
        valid.push(parsed.data as BuildingFloorSurvey);
      } else {
        console.warn('[Hycare Storage] Melewati 1 record korup saat load:', parsed.error.issues);
      }
    }
    return valid.sort((a, b) => b.updatedAtUtc.localeCompare(a.updatedAtUtc));
  } catch (err) {
    console.error('[Hycare Storage] Gagal membaca daftar survei lokal:', err);
    return [];
  }
}

/**
 * Menyimpan daftar survei ke LocalStorage browser.
 */
export function saveLocalSurveys(surveys: BuildingFloorSurvey[]): void {
  if (!isBrowser()) return;
  try {
    const sorted = [...surveys].sort((a, b) =>
      b.updatedAtUtc.localeCompare(a.updatedAtUtc)
    );
    window.localStorage.setItem(SAVED_SURVEYS_STORAGE_KEY, JSON.stringify(sorted));
  } catch (err) {
    console.error('[Hycare Storage] Gagal menulis daftar survei lokal:', err);
  }
}

/**
 * Menggabungkan data LocalStorage dan Supabase secara deterministik (Last-Write-Wins berdasarkan updatedAtUtc),
 * sambil tetap menjaga record lokal yang statusnya PENDING_SYNC agar tidak pernah hilang sebelum terkirim.
 */
export function mergeLocalAndRemoteSurveys(
  localList: BuildingFloorSurvey[],
  remoteList: BuildingFloorSurvey[]
): BuildingFloorSurvey[] {
  const byId = new Map<string, BuildingFloorSurvey>();

  for (const remote of remoteList) {
    byId.set(remote.id, remote);
  }

  for (const local of localList) {
    const existingRemote = byId.get(local.id);
    if (!existingRemote) {
      if (local.syncStatus === 'PENDING_SYNC' || local.syncStatus === 'LOCAL_ONLY' || local.syncStatus === 'SYNC_ERROR') {
        byId.set(local.id, local);
      }
      continue;
    }

    const localTime = Date.parse(local.updatedAtUtc) || 0;
    const remoteTime = Date.parse(existingRemote.updatedAtUtc) || 0;

    if (local.syncStatus === 'PENDING_SYNC' && localTime >= remoteTime) {
      byId.set(local.id, local);
    } else if (localTime > remoteTime) {
      byId.set(local.id, local);
    } else {
      byId.set(existingRemote.id, existingRemote);
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    b.updatedAtUtc.localeCompare(a.updatedAtUtc)
  );
}

/**
 * Menjalankan sinkronisasi dua arah (push pending lokal + pull terbaru dari Supabase).
 */
export async function syncSurveysWithCloud(): Promise<CloudSyncReport> {
  const startedAt = Date.now();
  const runId = `SYNC-${startedAt.toString(36).toUpperCase()}`;
  const nowUtc = new Date().toISOString();
  const localList = loadLocalSurveys();

  const client = getSupabaseClient();
  if (!client || !isSupabaseConfigured() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      mode: 'LOCAL_ONLY',
      surveys: localList,
      runId,
      syncedAtUtc: nowUtc,
      latencyMs: Date.now() - startedAt,
      pushedCount: 0,
      pulledCount: 0,
    };
  }

  try {
    // 1. Push record lokal yang belum tersinkron (PENDING_SYNC / LOCAL_ONLY / SYNC_ERROR)
    const pendingToPush = localList.filter(
      (s) =>
        s.syncStatus === 'PENDING_SYNC' ||
        s.syncStatus === 'LOCAL_ONLY' ||
        s.syncStatus === 'SYNC_ERROR'
    );

    let pushedCount = 0;
    if (pendingToPush.length > 0) {
      const payload = pendingToPush.map(toSupabaseRow);
      const { error: pushErr } = await client
        .from('floor_surveys')
        .upsert(payload, { onConflict: 'id' });

      if (pushErr) {
        throw new Error(`Push gagal: ${pushErr.message}`);
      }
      pushedCount = pendingToPush.length;
    }

    // 2. Pull seluruh data aktif dari cloud untuk sinkronisasi antar laptop
    const { data, error: pullErr } = await client
      .from('floor_surveys')
      .select('*')
      .eq('status', 'ACTIVE')
      .order('updated_at_utc', { ascending: false })
      .limit(500);

    if (pullErr) {
      throw new Error(`Pull gagal: ${pullErr.message}`);
    }

    const remoteSurveys: BuildingFloorSurvey[] = [];
    for (const row of (data || []) as SupabaseFloorSurveyRow[]) {
      const mapped = fromSupabaseRow(row, nowUtc);
      if (mapped) {
        remoteSurveys.push(mapped);
      }
    }

    const refreshedLocal = localList.map((item) =>
      pendingToPush.some((p) => p.id === item.id)
        ? { ...item, syncStatus: 'SYNCED' as const, lastSyncedAtUtc: nowUtc }
        : item
    );

    const merged = mergeLocalAndRemoteSurveys(refreshedLocal, remoteSurveys);
    saveLocalSurveys(merged);

    const latencyMs = Date.now() - startedAt;
    console.info('[Hycare Sync] Sinkronisasi cloud berhasil', {
      runId,
      timestampUtc: nowUtc,
      pushedCount,
      pulledCount: remoteSurveys.length,
      mergedCount: merged.length,
      latencyMs,
    });

    return {
      mode: 'CLOUD_SYNCED',
      surveys: merged,
      runId,
      syncedAtUtc: nowUtc,
      latencyMs,
      pushedCount,
      pulledCount: remoteSurveys.length,
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const message = err instanceof Error ? err.message : 'Gagal terhubung ke cloud sync.';
    console.warn('[Hycare Sync] Fallback ke mode lokal:', { runId, message, latencyMs });
    return {
      mode: 'SYNC_ERROR',
      surveys: localList,
      runId,
      syncedAtUtc: nowUtc,
      latencyMs,
      pushedCount: 0,
      pulledCount: 0,
      errorMessage: message,
    };
  }
}

/**
 * Menyimpan atau memperbarui satu data gedung ke penyimpanan lokal (instan) dan langsung push ke database sinkronisasi.
 */
export async function upsertSurveyRecord(
  survey: BuildingFloorSurvey,
  options?: { preserveUpdatedAt?: boolean }
): Promise<{
  savedRecord: BuildingFloorSurvey;
  allSurveys: BuildingFloorSurvey[];
  cloudSynced: boolean;
  errorMessage?: string;
}> {
  const nowUtc = new Date().toISOString();
  const targetUpdatedAt =
    options?.preserveUpdatedAt && survey.updatedAtUtc
      ? survey.updatedAtUtc
      : nowUtc;
  const pendingRecord: BuildingFloorSurvey = {
    ...survey,
    updatedAtUtc: targetUpdatedAt,
    syncStatus: isSupabaseConfigured() ? 'PENDING_SYNC' : 'LOCAL_ONLY',
  };

  const currentLocal = loadLocalSurveys();
  const withoutOld = currentLocal.filter((r) => r.id !== pendingRecord.id);
  const nextLocal = [pendingRecord, ...withoutOld];
  saveLocalSurveys(nextLocal);

  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      savedRecord: pendingRecord,
      allSurveys: nextLocal,
      cloudSynced: false,
    };
  }

  try {
    const { error } = await client
      .from('floor_surveys')
      .upsert(toSupabaseRow(pendingRecord), { onConflict: 'id' });

    if (error) {
      throw new Error(error.message);
    }

    const syncedRecord: BuildingFloorSurvey = {
      ...pendingRecord,
      syncStatus: 'SYNCED',
      lastSyncedAtUtc: nowUtc,
    };
    const updatedList = nextLocal.map((item) =>
      item.id === syncedRecord.id ? syncedRecord : item
    );
    saveLocalSurveys(updatedList);

    return {
      savedRecord: syncedRecord,
      allSurveys: updatedList,
      cloudSynced: true,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Gagal sinkronisasi ke cloud.';
    console.warn('[Hycare Sync] Disimpan di LocalStorage, menunggu sinkron ulang:', errorMessage);
    const errorRecord: BuildingFloorSurvey = {
      ...pendingRecord,
      syncStatus: 'PENDING_SYNC',
    };
    const updatedList = nextLocal.map((item) =>
      item.id === errorRecord.id ? errorRecord : item
    );
    saveLocalSurveys(updatedList);

    return {
      savedRecord: errorRecord,
      allSurveys: updatedList,
      cloudSynced: false,
      errorMessage,
    };
  }
}

/**
 * Menghapus survei dari LocalStorage dan Supabase cloud.
 */
export async function deleteSurveyRecord(id: string): Promise<{
  allSurveys: BuildingFloorSurvey[];
  cloudDeleted: boolean;
}> {
  const currentLocal = loadLocalSurveys();
  const nextLocal = currentLocal.filter((r) => r.id !== id);
  saveLocalSurveys(nextLocal);

  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return { allSurveys: nextLocal, cloudDeleted: false };
  }

  try {
    const { error } = await client.from('floor_surveys').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    return { allSurveys: nextLocal, cloudDeleted: true };
  } catch (err) {
    console.warn('[Hycare Sync] Gagal menghapus di cloud:', err);
    return { allSurveys: nextLocal, cloudDeleted: false };
  }
}

/**
 * Berlangganan pembaruan realtime lintas laptop melalui Supabase Realtime Postgres Changes.
 */
export function subscribeToCloudSurveys(
  onRemoteChange: () => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    return () => undefined;
  }

  const channel = client
    .channel('hycare_floor_surveys_realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'floor_surveys',
      },
      () => {
        onRemoteChange();
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

/**
 * Membuat string JSON backup seluruh survei tersimpan untuk transfer manual antar perangkat jika offline.
 */
export function exportSurveysJsonBackup(surveys: BuildingFloorSurvey[]): string {
  return JSON.stringify(
    {
      exportedAtUtc: new Date().toISOString(),
      schemaVersion: 2,
      count: surveys.length,
      surveys,
    },
    null,
    2
  );
}

/**
 * Mengimpor JSON backup dengan validasi Zod ketat & karantina baris tidak valid (tanpa crash).
 */
export function importSurveysJsonBackup(rawJson: string): JsonImportResult {
  const parsedJson = JSON.parse(rawJson);
  const rawList: unknown[] = Array.isArray(parsedJson)
    ? parsedJson
    : Array.isArray(parsedJson?.surveys)
    ? parsedJson.surveys
    : [];

  const imported: BuildingFloorSurvey[] = [];
  const quarantined: Array<{ index: number; id: string; reason: string }> = [];

  rawList.forEach((item, index) => {
    const res = buildingFloorSurveySchema.safeParse(item);
    if (res.success) {
      imported.push({
        ...(res.data as BuildingFloorSurvey),
        syncStatus: isSupabaseConfigured() ? 'PENDING_SYNC' : 'LOCAL_ONLY',
      });
    } else {
      const candidateId =
        typeof item === 'object' && item !== null && 'id' in item
          ? String((item as { id: unknown }).id)
          : `ROW-${index + 1}`;
      quarantined.push({
        index,
        id: candidateId,
        reason: res.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
    }
  });

  return { imported, quarantined };
}
