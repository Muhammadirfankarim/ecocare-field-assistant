// src/app/page.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Compass,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  Layers,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BuildingFloorSurvey,
  HariAktif,
  SegmenGedung,
  SurveyType,
} from '@/types/floorSurvey';
import {
  buildProssiClinicSampleSurvey,
  createEmptyBuildingSurvey,
  getPICSuggestion,
  UNIT_SPEC_BY_ID,
} from '@/lib/ecocareCatalog';
import {
  computeSurveyAnalytics,
  validateBuildingSurvey,
} from '@/lib/floorSurveySchema';
import {
  clearActiveDraft,
  deleteSurveyRecord,
  exportSurveysJsonBackup,
  importSurveysJsonBackup,
  INTRO_SESSION_KEY,
  loadActiveDraft,
  loadLocalSurveys,
  saveActiveDraft,
  saveLocalSurveys,
  subscribeToCloudSurveys,
  syncSurveysWithCloud,
  upsertSurveyRecord,
} from '@/lib/surveySyncStore';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  buildWhatsappSurveySummary,
  downloadSurveyCsv,
  downloadSurveyExcel,
} from '@/lib/exportSurvey';
import {
  getCurrentCoordinates,
  initializeNativeApp,
  reverseGeocodeCoords,
  shareSurveyPayload,
  triggerHaptic,
} from '@/lib/nativeBridge';
import HyCareOpeningIntro from '@/components/HyCareOpeningIntro';
import { hycareAudio, HyCareAudioState } from '@/lib/hycareAudioEngine';
import FloorSurveyBuilder from '@/components/FloorSurveyBuilder';
import SurveyPremisesTable from '@/components/SurveyPremisesTable';
import UnitInsightLegend from '@/components/UnitInsightLegend';
import SurveyAnalyticsCharts from '@/components/SurveyAnalyticsCharts';

type ActiveTab = 'survey' | 'table_charts' | 'saved';
type CloudStatus = 'CLOUD_SYNCED' | 'SYNCING' | 'LOCAL_ONLY' | 'SYNC_ERROR';

const QUICK_FLOOR_COUNTS = [1, 5, 10, 20, 40];

export default function HyCareFloorSurveyPage() {
  const [showOpeningIntro, setShowOpeningIntro] = useState<boolean>(true);
  const [isHomeRevealed, setIsHomeRevealed] = useState<boolean>(false);
  const [audioState, setAudioState] = useState<HyCareAudioState>(() =>
    hycareAudio.getState()
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('survey');
  const [survey, setSurvey] = useState<BuildingFloorSurvey>(() =>
    createEmptyBuildingSurvey()
  );
  const [selectedFloorKey, setSelectedFloorKey] = useState<string>('F1');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [savedSurveys, setSavedSurveys] = useState<BuildingFloorSurvey[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(() =>
    isSupabaseConfigured() ? 'SYNCING' : 'LOCAL_ONLY'
  );
  const [lastSyncNote, setLastSyncNote] = useState<string>('');
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: 'success' | 'info' | 'warning';
    message: string;
  } | null>(null);

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSegmen, setFilterSegmen] = useState<string>('ALL');

  // GPS Reverse Geocoding state (preserved from previous version)
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsStatusText, setGpsStatusText] = useState('');
  const [detectedGpsData, setDetectedGpsData] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
    road: string;
    region: string;
    fullAddress: string;
    mapsUrl: string;
    activeFormat: 'FULL_WITH_GPS' | 'STREET_ONLY' | 'COORDS_ONLY';
  } | null>(null);

  // CRITICAL HYDRATION GUARD: cegah autosave menimpa localStorage sebelum draft dimuat saat mount
  const hasHydratedDraftRef = useRef<boolean>(false);
  const surveyRef = useRef<BuildingFloorSurvey>(survey);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    surveyRef.current = survey;
  }, [survey]);

  const showToastMessage = useCallback(
    (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
      setToast({ message, type });
      window.setTimeout(() => {
        setToast((curr) => (curr?.message === message ? null : curr));
      }, 4500);
    },
    []
  );

  // Sinkronisasi state audio & ducking
  useEffect(() => {
    return hycareAudio.subscribe(setAudioState);
  }, []);

  const performCloudSync = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setCloudStatus('LOCAL_ONLY');
      return;
    }
    setCloudStatus('SYNCING');
    const report = await syncSurveysWithCloud();
    setSavedSurveys(report.surveys);

    if (report.mode === 'CLOUD_SYNCED') {
      setCloudStatus('CLOUD_SYNCED');
      setLastSyncNote(
        `Tersinkron ${new Date(report.syncedAtUtc).toLocaleTimeString('id-ID')}`
      );
    } else if (report.mode === 'LOCAL_ONLY') {
      setCloudStatus('LOCAL_ONLY');
    } else {
      setCloudStatus('SYNC_ERROR');
      setLastSyncNote(report.errorMessage || 'Offline');
    }
  }, []);

  // Inisialisasi mount: restore intro session, restore draft lokal & saved surveys, lalu sync ke Supabase
  useEffect(() => {
    initializeNativeApp();

    try {
      const introDismissed = window.sessionStorage.getItem(INTRO_SESSION_KEY);
      if (introDismissed === '1') {
        setShowOpeningIntro(false);
        setIsHomeRevealed(true);
      }
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }

    const restoredDraft = loadActiveDraft();
    if (restoredDraft) {
      setSurvey(restoredDraft);
      setDraftSavedAt(restoredDraft.updatedAtUtc);
      if (restoredDraft.locations.length > 0) {
        setSelectedFloorKey(restoredDraft.locations[0].floorKey);
      }
    }

    const localList = loadLocalSurveys();
    setSavedSurveys(localList);

    // Buka gerbang autosave SETELAH restore selesai
    hasHydratedDraftRef.current = true;

    // Sinkronisasi cloud di background
    void performCloudSync();

    // Flush draft saat tab/browser akan ditutup atau di-refresh
    const handleBeforeUnload = () => {
      if (hasHydratedDraftRef.current) {
        saveActiveDraft(surveyRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [performCloudSync]);

  // Autosave ke LocalStorage setiap kali draft berubah (hanya setelah hidrasi selesai!)
  useEffect(() => {
    if (!hasHydratedDraftRef.current) return;
    saveActiveDraft(survey);
    setDraftSavedAt(survey.updatedAtUtc);
  }, [survey]);

  // Realtime cross-device sync & auto-sync saat koneksi online kembali
  useEffect(() => {
    const unsubscribeRealtime = subscribeToCloudSurveys(() => {
      void performCloudSync();
    });

    const handleOnline = () => {
      void performCloudSync();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      unsubscribeRealtime();
      window.removeEventListener('online', handleOnline);
    };
  }, [performCloudSync]);

  const analytics = useMemo(() => computeSurveyAnalytics(survey), [survey]);

  const updateSurvey = useCallback(
    (updater: (prev: BuildingFloorSurvey) => BuildingFloorSurvey) => {
      setSurvey((prev) => {
        const next = updater(prev);
        return {
          ...next,
          updatedAtUtc: new Date().toISOString(),
        };
      });
      setValidationErrors([]);
    },
    []
  );

  const handleFieldChange = <K extends keyof BuildingFloorSurvey>(
    field: K,
    value: BuildingFloorSurvey[K]
  ) => {
    updateSurvey((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDetectGpsLocation = async () => {
    setIsDetectingGps(true);
    setGpsStatusText('Mengunci satelit...');
    try {
      await triggerHaptic('light');
      const coords = await getCurrentCoordinates();
      setGpsStatusText('Membaca nama jalan...');

      let roadName = '';
      let regionName = '';
      let formattedAddress = '';

      try {
        const geoResult = await reverseGeocodeCoords(
          coords.latitude,
          coords.longitude
        );
        roadName = geoResult.road;
        regionName = [geoResult.subdistrict, geoResult.city]
          .filter(Boolean)
          .join(', ');
        formattedAddress = geoResult.fullAddress;
      } catch (geoErr) {
        console.warn('[ReverseGeocode] Fallback ke koordinat GPS:', geoErr);
      }

      const coordString = `GPS: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      const accuracyString = `±${Math.round(coords.accuracy)}m`;
      const combinedAddress = formattedAddress
        ? `${formattedAddress} [${coordString} (${accuracyString})]`
        : `${coordString} (${accuracyString})`;

      setDetectedGpsData({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: Math.round(coords.accuracy),
        road: roadName || 'Titik Lokasi Lapangan',
        region: regionName || 'Koordinat Satelit',
        fullAddress: formattedAddress || combinedAddress,
        mapsUrl: `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`,
        activeFormat: 'FULL_WITH_GPS',
      });

      handleFieldChange('alamatLokasi', combinedAddress);
      await triggerHaptic('success');
    } catch (err) {
      console.error('GPS error:', err);
      await triggerHaptic('warning');
      alert((err as Error).message || 'Gagal membaca koordinat GPS.');
    } finally {
      setIsDetectingGps(false);
      setGpsStatusText('');
    }
  };

  const handleApplyAddressFormat = (
    formatType: 'FULL_WITH_GPS' | 'STREET_ONLY' | 'COORDS_ONLY'
  ) => {
    if (!detectedGpsData) return;
    const coordString = `GPS: ${detectedGpsData.latitude.toFixed(5)}, ${detectedGpsData.longitude.toFixed(5)} (±${detectedGpsData.accuracy}m)`;
    let targetText = '';

    if (formatType === 'STREET_ONLY') {
      targetText = detectedGpsData.fullAddress;
    } else if (formatType === 'COORDS_ONLY') {
      targetText = coordString;
    } else {
      targetText = detectedGpsData.fullAddress
        ? `${detectedGpsData.fullAddress} [${coordString}]`
        : coordString;
    }

    handleFieldChange('alamatLokasi', targetText);
    setDetectedGpsData((prev) =>
      prev ? { ...prev, activeFormat: formatType } : null
    );
    void triggerHaptic('light');
  };

  const handleSaveSurvey = async () => {
    const errors = validateBuildingSurvey(survey);
    setValidationErrors(errors);
    if (errors.length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSaving(true);
    try {
      const res = await upsertSurveyRecord(survey);
      setSurvey(res.savedRecord);
      setSavedSurveys(res.allSurveys);
      saveActiveDraft(res.savedRecord);

      if (res.cloudSynced) {
        setCloudStatus('CLOUD_SYNCED');
        setLastSyncNote(
          `Tersinkron ${new Date().toLocaleTimeString('id-ID')}`
        );
        showToastMessage(
          `Survei "${res.savedRecord.namaGedung}" tersimpan di browser & tersinkron ke Cloud (siap dibuka di laptop lain).`,
          'success'
        );
      } else {
        setCloudStatus(isSupabaseConfigured() ? 'SYNC_ERROR' : 'LOCAL_ONLY');
        showToastMessage(
          `Survei "${res.savedRecord.namaGedung}" tersimpan aman di LocalStorage browser.${
            res.errorMessage ? ` (${res.errorMessage})` : ''
          }`,
          'info'
        );
      }
      await triggerHaptic('success');
    } finally {
      setIsSaving(false);
    }
  };

  const handleNewBlankSurvey = () => {
    clearActiveDraft();
    const fresh = createEmptyBuildingSurvey();
    setSurvey(fresh);
    setSelectedFloorKey('F1');
    setSelectedUnitId(null);
    setValidationErrors([]);
    setDetectedGpsData(null);
    showToastMessage('Form survei baru siap diisi.', 'info');
  };

  const handleLoadSampleProssi = () => {
    const sample = buildProssiClinicSampleSurvey();
    setSurvey(sample);
    setSelectedFloorKey('F1');
    setSelectedUnitId(null);
    setValidationErrors([]);
    showToastMessage(
      'Contoh referensi "PROSSI CLINIC KELAPA GADING" berhasil dimuat.',
      'info'
    );
  };

  const handleLoadSavedSurvey = (record: BuildingFloorSurvey) => {
    setSurvey(record);
    setSelectedFloorKey(record.locations[0]?.floorKey || 'F1');
    setSelectedUnitId(null);
    setValidationErrors([]);
    setActiveTab('survey');
    showToastMessage(`Membuka kembali survei "${record.namaGedung}".`, 'info');
  };

  const handleDeleteSavedSurvey = async (record: BuildingFloorSurvey) => {
    const res = await deleteSurveyRecord(record.id);
    setSavedSurveys(res.allSurveys);
    showToastMessage(
      `Survei "${record.namaGedung}" telah dihapus${res.cloudDeleted ? ' dari browser & Cloud' : ' dari browser'}.`,
      'info'
    );
  };

  const handleExportExcelFor = async (target: BuildingFloorSurvey) => {
    setIsExportingExcel(true);
    try {
      const fileName = await downloadSurveyExcel(target);
      showToastMessage(`File Excel "${fileName}" berhasil diunduh.`, 'success');
      await triggerHaptic('success');
    } catch (err) {
      console.error('Excel export error:', err);
      showToastMessage(
        `Gagal membuat file Excel: ${(err as Error).message}`,
        'warning'
      );
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportCsvFor = (target: BuildingFloorSurvey) => {
    try {
      const fileName = downloadSurveyCsv(target);
      showToastMessage(`File CSV "${fileName}" berhasil diunduh.`, 'success');
      void triggerHaptic('light');
    } catch (err) {
      console.error('CSV export error:', err);
      showToastMessage(
        `Gagal membuat file CSV: ${(err as Error).message}`,
        'warning'
      );
    }
  };

  const handleCopySummary = async () => {
    const text = buildWhatsappSurveySummary(survey);
    try {
      await shareSurveyPayload({
        title: `Survey of Premises — ${survey.namaGedung || 'Hycare'}`,
        text,
      });
      await triggerHaptic('success');
    } catch {
      // Fallback already handled inside shareSurveyPayload
    }
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 3000);
  };

  const handleUpdateTableUnitCell = (
    locId: string,
    unitId: string,
    qty: number
  ) => {
    const now = new Date().toISOString();
    updateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.map((loc) => {
        if (loc.id !== locId) return loc;
        const nextUnits = { ...loc.units };
        if (qty <= 0) {
          delete nextUnits[unitId];
        } else {
          nextUnits[unitId] = qty;
        }
        return { ...loc, units: nextUnits, updatedAtUtc: now };
      }),
    }));
  };

  const handleUpdateTableNotesCell = (locId: string, notes: string) => {
    const now = new Date().toISOString();
    updateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.map((loc) =>
        loc.id === locId ? { ...loc, notes, updatedAtUtc: now } : loc
      ),
    }));
  };

  const handleDownloadJsonBackup = () => {
    const content = exportSurveysJsonBackup(savedSurveys);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HYCARE_SURVEY_BACKUP_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToastMessage('File backup JSON berhasil diunduh.', 'success');
  };

  const handleImportJsonBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importSurveysJsonBackup(text);
      if (res.imported.length === 0) {
        showToastMessage(
          `Tidak ada data valid yang dapat diimpor (${res.quarantined.length} baris ditolak).`,
          'warning'
        );
        return;
      }

      const byId = new Map<string, BuildingFloorSurvey>();
      for (const existing of savedSurveys) byId.set(existing.id, existing);
      for (const imp of res.imported) byId.set(imp.id, imp);

      const merged = Array.from(byId.values()).sort((a, b) =>
        b.updatedAtUtc.localeCompare(a.updatedAtUtc)
      );
      saveLocalSurveys(merged);
      setSavedSurveys(merged);

      // Push imported ke cloud jika tersedia
      await performCloudSync();

      showToastMessage(
        `Berhasil mengimpor ${res.imported.length} survei${
          res.quarantined.length > 0
            ? ` (${res.quarantined.length} baris tidak valid dikarantina)`
            : ''
        }.`,
        'success'
      );
    } catch (err) {
      showToastMessage(
        `File backup JSON tidak valid: ${(err as Error).message}`,
        'warning'
      );
    } finally {
      e.target.value = '';
    }
  };

  const filteredSavedSurveys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return savedSurveys.filter((rec) => {
      const matchSearch =
        !q ||
        rec.namaGedung.toLowerCase().includes(q) ||
        rec.alamatLokasi.toLowerCase().includes(q) ||
        rec.picNama.toLowerCase().includes(q);
      const matchSegmen =
        filterSegmen === 'ALL' || rec.segmen === filterSegmen;
      return matchSearch && matchSegmen;
    });
  }, [savedSurveys, searchQuery, filterSegmen]);

  return (
    <>
      {showOpeningIntro && (
        <HyCareOpeningIntro
          onEnterStart={() => setIsHomeRevealed(true)}
          onComplete={() => {
            setIsHomeRevealed(true);
            setShowOpeningIntro(false);
            try {
              window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
            } catch {
              // ignore
            }
          }}
        />
      )}

      <div
        className={`min-h-screen flex flex-col bg-slate-50 text-slate-800 ${
          showOpeningIntro
            ? isHomeRevealed
              ? 'opacity-100 scale-100 transition-all duration-700 ease-out'
              : 'opacity-0 scale-[0.97] pointer-events-none select-none'
            : ''
        }`}
      >
        {/* ================================================================= */}
        {/* HEADER UTAMA HYCARE                                               */}
        {/* ================================================================= */}
        <header className="sticky top-0 z-30 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white shadow-md border-b border-emerald-800/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-white p-1.5 shadow-md border border-emerald-300/30 flex items-center justify-center shrink-0">
                  <Image
                    src="/hycare-icon.png"
                    alt="Hycare Logo"
                    width={38}
                    height={38}
                    className="object-contain"
                    priority
                  />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                    <span>Hycare</span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/40 text-emerald-100">
                      Floor Survey
                    </span>
                  </h1>
                  <p className="text-xs text-emerald-100/80">
                    PT EcoCare Indo Pasifik Tbk • Survey of Premises
                  </p>
                </div>
              </div>
            </div>

            {/* Navigasi 3 Tab + Status Sync + Audio */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center bg-emerald-950/60 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setActiveTab('survey')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'survey'
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Input Survei (Per Lantai)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('table_charts')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'table_charts'
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Tabel &amp; Grafik</span>
                  {analytics.grandTotalUnits > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-600 text-white font-bold">
                      {analytics.grandTotalUnits}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('saved')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'saved'
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>Data Tersimpan</span>
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white font-bold">
                    {savedSurveys.length}
                  </span>
                </button>
              </div>

              {/* Indikator Cloud Sync Lintas Laptop */}
              <button
                type="button"
                onClick={() => void performCloudSync()}
                title={
                  cloudStatus === 'CLOUD_SYNCED'
                    ? `Data sinkron antar laptop (${lastSyncNote}). Klik untuk sinkron ulang.`
                    : 'Klik untuk sinkronisasi dengan Cloud'
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition ${
                  cloudStatus === 'CLOUD_SYNCED'
                    ? 'bg-emerald-900/70 border-emerald-400/40 text-emerald-100 hover:bg-emerald-800'
                    : cloudStatus === 'SYNCING'
                    ? 'bg-cyan-900/60 border-cyan-400/40 text-cyan-100'
                    : 'bg-amber-900/60 border-amber-400/40 text-amber-100'
                }`}
              >
                {cloudStatus === 'SYNCING' ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : cloudStatus === 'CLOUD_SYNCED' ? (
                  <Cloud className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5 text-amber-300" />
                )}
                <span className="hidden sm:inline">
                  {cloudStatus === 'CLOUD_SYNCED'
                    ? 'Cloud Sync'
                    : cloudStatus === 'SYNCING'
                    ? 'Syncing...'
                    : cloudStatus === 'LOCAL_ONLY'
                    ? 'Mode Lokal'
                    : 'Offline'}
                </span>
              </button>

              {/* Tombol Audio */}
              <button
                type="button"
                onClick={() => {
                  void hycareAudio.toggleMute();
                }}
                aria-label={
                  audioState.isMuted
                    ? 'Aktifkan Musik Latar HyCare'
                    : 'Matikan Musik Latar HyCare'
                }
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                  audioState.isMuted
                    ? 'bg-emerald-950/60 border-white/10 text-emerald-100/70 hover:text-white hover:bg-white/10'
                    : 'bg-emerald-900/70 border-emerald-400/40 text-emerald-100 hover:bg-emerald-800/80 shadow-sm'
                }`}
              >
                {audioState.isMuted ? (
                  <VolumeX className="h-4 w-4 text-emerald-200/70 shrink-0" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-300 shrink-0" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* TOAST NOTIFICATION */}
        {toast && (
          <div
            className={`px-4 py-2.5 text-center text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shadow-md ${
              toast.type === 'warning'
                ? 'bg-amber-600 text-white'
                : toast.type === 'info'
                ? 'bg-teal-800 text-white'
                : 'bg-emerald-700 text-white'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* MAIN CONTENT                                                      */}
        {/* ================================================================= */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'survey' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* KOLOM KIRI (8 COLS): PROFIL GEDUNG + BUILDER LANTAI */}
              <div className="lg:col-span-8 space-y-5">
                {/* Toolbar Aksi Cepat */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-slate-200/90 shadow-xs text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      <strong>Auto-Save Aktif</strong> — Data tidak hilang saat di-refresh
                      {draftSavedAt
                        ? ` (${new Date(draftSavedAt).toLocaleTimeString('id-ID')})`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLoadSampleProssi}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold transition"
                    >
                      Muat Contoh Prossi Clinic
                    </button>
                    <button
                      type="button"
                      onClick={handleNewBlankSurvey}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition inline-flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Survei Baru</span>
                    </button>
                  </div>
                </div>

                {/* Error Validasi */}
                {validationErrors.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-800 text-xs sm:text-sm space-y-1">
                    <div className="font-bold flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <span>Mohon lengkapi data berikut sebelum menyimpan:</span>
                    </div>
                    <ul className="list-disc list-inside pl-1">
                      {validationErrors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* PROFIL GEDUNG & JUMLAH LANTAI */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-emerald-800 text-white">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
                          Profil Gedung &amp; Jumlah Lantai
                        </h2>
                        <p className="text-xs text-slate-500">
                          Masukkan nama gedung dan jumlah lantai untuk memunculkan pilihan lantai 1–N
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() =>
                          handleFieldChange('surveyType', 'NEW_CUSTOMER' as SurveyType)
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          survey.surveyType === 'NEW_CUSTOMER'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Pelanggan Baru
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleFieldChange('surveyType', 'RENEWAL' as SurveyType)
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          survey.surveyType === 'RENEWAL'
                            ? 'bg-teal-700 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Pembaruan Kontrak
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 text-xs sm:text-sm">
                    <div className="sm:col-span-8">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nama Gedung / Lokasi (TEMPAT) *
                      </label>
                      <input
                        type="text"
                        value={survey.namaGedung}
                        onChange={(e) =>
                          handleFieldChange('namaGedung', e.target.value)
                        }
                        placeholder="Contoh: Menara Mandiri Sudirman / Prossi Clinic Kelapa Gading"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jumlah Lantai Gedung *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={survey.totalFloors}
                        onChange={(e) => {
                          const val = Math.min(
                            200,
                            Math.max(1, Math.floor(Number(e.target.value) || 1))
                          );
                          handleFieldChange('totalFloors', val);
                        }}
                        className="w-full rounded-xl border-2 border-emerald-500/60 bg-emerald-50/30 px-3.5 py-2.5 text-sm font-black text-emerald-950 focus:border-emerald-700 outline-none"
                      />
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        {QUICK_FLOOR_COUNTS.map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => handleFieldChange('totalFloors', cnt)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition ${
                              survey.totalFloors === cnt
                                ? 'bg-emerald-700 text-white border-emerald-800'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50'
                            }`}
                          >
                            {cnt} Lt
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Alamat + GPS Reverse Geocoding */}
                    <div className="sm:col-span-6">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Alamat Gedung
                        </label>
                        <button
                          type="button"
                          onClick={handleDetectGpsLocation}
                          disabled={isDetectingGps}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100/90 px-2.5 py-1 rounded-lg transition border border-emerald-200 cursor-pointer disabled:opacity-60"
                        >
                          {isDetectingGps ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin text-emerald-600" />
                              <span>{gpsStatusText || 'Mencari...'}</span>
                            </>
                          ) : (
                            <>
                              <Compass className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Deteksi GPS</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="relative">
                        <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={survey.alamatLokasi}
                          onChange={(e) =>
                            handleFieldChange('alamatLokasi', e.target.value)
                          }
                          placeholder="Jl. Jend. Sudirman..."
                          className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm focus:border-emerald-600 outline-none"
                        />
                      </div>

                      {detectedGpsData && (
                        <div className="mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50 border border-emerald-300/80 space-y-2 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-emerald-950 text-[11px] flex items-center gap-1">
                              <Compass className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Lokasi Terverifikasi (±{detectedGpsData.accuracy}m)</span>
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <a
                                href={detectedGpsData.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-lg border border-emerald-200"
                              >
                                <span>Maps</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => setDetectedGpsData(null)}
                                className="text-slate-400 hover:text-slate-600 p-0.5"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {(
                              [
                                ['FULL_WITH_GPS', 'Jalan + GPS'],
                                ['STREET_ONLY', 'Nama Jalan Saja'],
                                ['COORDS_ONLY', 'Koordinat Saja'],
                              ] as const
                            ).map(([fmt, label]) => (
                              <button
                                key={fmt}
                                type="button"
                                onClick={() => handleApplyAddressFormat(fmt)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                  detectedGpsData.activeFormat === fmt
                                    ? 'bg-emerald-700 text-white border-emerald-800'
                                    : 'bg-white text-slate-700 border-slate-200'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama PIC Klien
                        </label>
                        <input
                          type="text"
                          value={survey.picNama}
                          onChange={(e) =>
                            handleFieldChange('picNama', e.target.value)
                          }
                          placeholder={`Contoh: ${getPICSuggestion(survey.segmen)}`}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Sales EcoCare
                        </label>
                        <input
                          type="text"
                          value={survey.salesName}
                          onChange={(e) =>
                            handleFieldChange('salesName', e.target.value)
                          }
                          placeholder="Nama sales lapangan"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 outline-none"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Segmen Pasar
                      </label>
                      <select
                        value={survey.segmen}
                        onChange={(e) =>
                          handleFieldChange(
                            'segmen',
                            e.target.value as SegmenGedung
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-emerald-600 outline-none font-medium"
                      >
                        <optgroup label="13 Market Segments (Resmi EcoCare)">
                          <option value="Bank & Finance (BAF)">Bank &amp; Finance (BAF)</option>
                          <option value="Commercial Office (COF)">Commercial Office (COF)</option>
                          <option value="Commercial Building (COB)">Commercial Building (COB)</option>
                          <option value="Hospital & Clinic (HOC)">Hospital &amp; Clinic (HOC)</option>
                          <option value="Education (EDS)">Education (EDS)</option>
                          <option value="Hotel, Motel, Inn (HMI)">Hotel, Motel, Inn (HMI)</option>
                          <option value="Shopping Mall (SHM)">Shopping Mall (SHM)</option>
                          <option value="Restaurant & Entertainment (REN)">Restaurant &amp; Entertainment (REN)</option>
                          <option value="Recreation / Health Club (RHC)">Recreation / Health Club (RHC)</option>
                          <option value="Manufacture & Industrial (MAI)">Manufacture &amp; Industrial (MAI)</option>
                          <option value="Government / Institutions (GOI)">Government / Institutions (GOI)</option>
                          <option value="Public Religion (POR)">Public Religion (POR)</option>
                          <option value="Other (OTH)">Other (OTH)</option>
                        </optgroup>
                        <optgroup label="5 Kelompok Kebutuhan Customer">
                          <option value="Corporate & Financial">Corporate &amp; Financial</option>
                          <option value="Healthcare & Education">Healthcare &amp; Education</option>
                          <option value="Hospitality & Lifestyle">Hospitality &amp; Lifestyle</option>
                          <option value="Industrial & Institutional">Industrial &amp; Institutional</option>
                          <option value="Other">Other</option>
                        </optgroup>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Hari Operasional
                      </label>
                      <select
                        value={survey.hariAktif}
                        onChange={(e) =>
                          handleFieldChange(
                            'hariAktif',
                            e.target.value as HariAktif
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm bg-white focus:border-emerald-600 outline-none font-medium"
                      >
                        <option value="5 Hari Kerja">5 Hari Kerja</option>
                        <option value="7 Hari Kerja">7 Hari Kerja</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Jam Operasional / Hari
                      </label>
                      <div className="relative">
                        <Clock className="h-4 w-4 text-slate-400 absolute left-2.5 top-3" />
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={survey.jamOperasional}
                          onChange={(e) =>
                            handleFieldChange(
                              'jamOperasional',
                              Math.min(
                                24,
                                Math.max(1, Math.floor(Number(e.target.value) || 1))
                              )
                            )
                          }
                          className="w-full rounded-xl border border-slate-300 pl-8 pr-2.5 py-2.5 text-sm focus:border-emerald-600 outline-none font-medium"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-12">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Catatan Umum Gedung (Opsional)
                      </label>
                      <input
                        type="text"
                        value={survey.catatanUmum}
                        onChange={(e) =>
                          handleFieldChange('catatanUmum', e.target.value)
                        }
                        placeholder="Catatan kontrak, request aroma khusus, atau jadwal instalasi..."
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm focus:border-emerald-600 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* BUILDER PER LANTAI & RUANGAN */}
                <FloorSurveyBuilder
                  survey={survey}
                  selectedFloorKey={selectedFloorKey}
                  onSelectFloorKey={setSelectedFloorKey}
                  onUpdateSurvey={updateSurvey}
                />
              </div>

              {/* KOLOM KANAN (4 COLS): RINGKASAN LIVE & AKSI SIMPAN / EXPORT */}
              <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
                <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 rounded-2xl p-5 text-white shadow-md border border-emerald-800/50 space-y-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                      Ringkasan Real-Time Gedung
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-white mt-0.5 break-words">
                      {survey.namaGedung || 'Gedung Belum Dinamai'}
                    </h3>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      {survey.segmen} • {survey.totalFloors} Lantai
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-800/50 text-center">
                    <div className="bg-white/5 rounded-xl p-2 border border-white/10">
                      <span className="text-[10px] text-emerald-300 block">
                        Lantai
                      </span>
                      <span className="text-lg font-black">
                        {analytics.surveyedFloorCount}/{survey.totalFloors}
                      </span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2 border border-white/10">
                      <span className="text-[10px] text-emerald-300 block">
                        Lokasi
                      </span>
                      <span className="text-lg font-black">
                        {analytics.totalLocations}
                      </span>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2 border border-white/10">
                      <span className="text-[10px] text-emerald-300 block">
                        Total Unit
                      </span>
                      <span className="text-lg font-black text-emerald-300">
                        {analytics.grandTotalUnits}
                      </span>
                    </div>
                  </div>

                  {/* Ringkasan Lantai Terdata */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-emerald-200 block">
                      Rincian Lantai Terisi:
                    </span>
                    {analytics.floorSummaries.length === 0 ? (
                      <p className="text-xs text-emerald-100/60 italic">
                        Belum ada lantai yang diisi ruangan &amp; unit.
                      </p>
                    ) : (
                      <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                        {analytics.floorSummaries.map((fl) => (
                          <button
                            key={fl.floorKey}
                            type="button"
                            onClick={() => setSelectedFloorKey(fl.floorKey)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition ${
                              fl.floorKey === selectedFloorKey
                                ? 'bg-emerald-600/40 border-emerald-400 text-white'
                                : 'bg-white/5 border-white/10 text-emerald-100 hover:bg-white/10'
                            }`}
                          >
                            <span className="font-bold">{fl.floorLabel}</span>
                            <span className="text-[11px]">
                              {fl.locationCount} lok ·{' '}
                              <strong>{fl.totalUnits} unit</strong>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Top Unit Badges */}
                  {analytics.unitSummaries.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-emerald-800/50">
                      <span className="text-[11px] font-bold text-emerald-200 block">
                        Rekap Unit Terdata:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {analytics.unitSummaries.map((u) => (
                          <span
                            key={u.unit.id}
                            className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[11px] font-bold text-white"
                          >
                            {u.unit.excelHeader}: {u.totalQty}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* CTA Utama */}
                  <div className="space-y-2 pt-2 border-t border-emerald-800/50">
                    <button
                      type="button"
                      onClick={handleSaveSurvey}
                      disabled={isSaving}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-black py-3 px-4 rounded-xl shadow-md transition flex items-center justify-center gap-2 text-xs sm:text-sm disabled:opacity-60"
                    >
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      <span>
                        {isSaving
                          ? 'Menyimpan & Sinkron...'
                          : 'Simpan & Sinkronkan ke Cloud'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('table_charts')}
                      className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-2 text-xs"
                    >
                      <BarChart3 className="h-4 w-4 text-cyan-300" />
                      <span>Lihat Tabel Interaktif &amp; Grafik</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleExportExcelFor(survey)}
                        disabled={isExportingExcel}
                        className="bg-white text-emerald-950 hover:bg-emerald-50 font-extrabold py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 text-xs"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                        <span>Excel (.xlsx)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportCsvFor(survey)}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Download className="h-4 w-4" />
                        <span>CSV</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'table_charts' && (
            <div className="space-y-6">
              <SurveyAnalyticsCharts analytics={analytics} />

              <SurveyPremisesTable
                survey={survey}
                analytics={analytics}
                selectedUnitId={selectedUnitId}
                onSelectUnitId={setSelectedUnitId}
                onUpdateUnitCell={handleUpdateTableUnitCell}
                onUpdateNotesCell={handleUpdateTableNotesCell}
                onExportExcel={() => void handleExportExcelFor(survey)}
                onExportCsv={() => handleExportCsvFor(survey)}
                onCopySummary={() => void handleCopySummary()}
                copiedSummary={copiedSummary}
                isExportingExcel={isExportingExcel}
              />

              <UnitInsightLegend
                survey={survey}
                analytics={analytics}
                selectedUnitId={selectedUnitId}
                onSelectUnitId={setSelectedUnitId}
              />
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-5">
              {/* Banner Cloud Sync & Backup */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 ${
                      cloudStatus === 'CLOUD_SYNCED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {cloudStatus === 'CLOUD_SYNCED' ? (
                      <Cloud className="h-5 w-5" />
                    ) : (
                      <CloudOff className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Data Survei Tersimpan &amp; Sinkronisasi Lintas Laptop
                    </h2>
                    <p className="text-xs text-slate-500">
                      {cloudStatus === 'CLOUD_SYNCED'
                        ? `Terhubung ke Cloud Supabase (Sinkron otomatis antar laptop). ${lastSyncNote}`
                        : isSupabaseConfigured()
                        ? 'Sedang dalam mode offline/lokal. Klik "Sinkron Sekarang" saat internet aktif.'
                        : 'Mode LocalStorage aktif (data tersimpan aman di browser ini).'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void performCloudSync()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        cloudStatus === 'SYNCING' ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Sinkron Sekarang</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadJsonBackup}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Backup JSON</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => jsonFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Import JSON</span>
                  </button>
                  <input
                    ref={jsonFileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={(e) => void handleImportJsonBackup(e)}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Filter & Pencarian */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-1 items-center gap-3 flex-wrap">
                  <div className="relative flex-1 min-w-[200px] max-w-md">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama gedung, alamat, atau PIC..."
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                  <select
                    value={filterSegmen}
                    onChange={(e) => setFilterSegmen(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:border-emerald-600 font-medium"
                  >
                    <option value="ALL">Semua Segmen</option>
                    <option value="Bank & Finance (BAF)">Bank &amp; Finance (BAF)</option>
                    <option value="Commercial Office (COF)">Commercial Office (COF)</option>
                    <option value="Commercial Building (COB)">Commercial Building (COB)</option>
                    <option value="Hospital & Clinic (HOC)">Hospital &amp; Clinic (HOC)</option>
                    <option value="Education (EDS)">Education (EDS)</option>
                    <option value="Hotel, Motel, Inn (HMI)">Hotel, Motel, Inn (HMI)</option>
                    <option value="Shopping Mall (SHM)">Shopping Mall (SHM)</option>
                    <option value="Restaurant & Entertainment (REN)">Restaurant &amp; Entertainment (REN)</option>
                    <option value="Recreation / Health Club (RHC)">Recreation / Health Club (RHC)</option>
                    <option value="Manufacture & Industrial (MAI)">Manufacture &amp; Industrial (MAI)</option>
                    <option value="Government / Institutions (GOI)">Government / Institutions (GOI)</option>
                    <option value="Public Religion (POR)">Public Religion (POR)</option>
                    <option value="Other (OTH)">Other (OTH)</option>
                  </select>
                </div>
                <div className="text-xs text-slate-500 font-medium">
                  Total Tersimpan: <strong>{savedSurveys.length} Gedung</strong>
                </div>
              </div>

              {/* Daftar Kartu Tersimpan */}
              {filteredSavedSurveys.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                  <Sparkles className="h-10 w-10 text-emerald-600/60 mx-auto" />
                  <h3 className="text-base font-bold text-slate-800">
                    Belum Ada Survei Gedung Tersimpan
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    Isi data gedung, lantai, dan unit di tab <strong>Input Survei (Per Lantai)</strong>, lalu klik{' '}
                    <strong>&ldquo;Simpan &amp; Sinkronkan ke Cloud&rdquo;</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('survey')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition"
                  >
                    <span>Mulai Isi Survei</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredSavedSurveys.map((rec) => {
                    const recStats = computeSurveyAnalytics(rec);
                    return (
                      <div
                        key={rec.id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] text-slate-400 font-medium">
                                  Diperbarui:{' '}
                                  {new Date(rec.updatedAtUtc).toLocaleString('id-ID')}
                                </span>
                                <span
                                  className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ${
                                    rec.syncStatus === 'SYNCED'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {rec.syncStatus === 'SYNCED'
                                    ? 'Tersinkron Cloud'
                                    : 'Lokal / Menunggu Sync'}
                                </span>
                              </div>
                              <h4 className="text-base font-bold text-slate-900 mt-1 break-words">
                                {rec.namaGedung}
                              </h4>
                              <p className="text-xs text-slate-500">
                                {rec.alamatLokasi || 'Alamat belum diisi'} • {rec.segmen}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                              {recStats.grandTotalUnits} Unit
                            </span>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 font-semibold">
                                Cakupan Lantai:
                              </span>
                              <strong className="text-slate-900">
                                {recStats.surveyedFloorCount} / {rec.totalFloors} Lantai ({recStats.totalLocations} Lokasi)
                              </strong>
                            </div>
                            {recStats.unitSummaries.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {recStats.unitSummaries.slice(0, 6).map((u) => (
                                  <span
                                    key={u.unit.id}
                                    className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-700"
                                  >
                                    {UNIT_SPEC_BY_ID[u.unit.id]?.excelHeader || u.unit.id}: {u.totalQty}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleLoadSavedSurvey(rec)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Buka &amp; Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleExportExcelFor(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                            >
                              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Excel</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportCsvFor(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>CSV</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleDeleteSavedSurvey(rec)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
