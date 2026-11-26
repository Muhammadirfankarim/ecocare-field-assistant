// src/app/page.tsx
'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import {
  Building2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Save,
  History,
  ClipboardCheck,
  ArrowRight,
  Trash2,
  MapPin,
  Clock,
  RotateCcw,
  Search,
  ChevronRight,
  Layers,
  ShieldCheck,
  Send,
  Droplets,
  Wind,
  Check,
  Copy,
  ExternalLink,
  ChevronDown,
  Info,
  SlidersHorizontal,
  FileText,
  Download,
  Filter,
  Compass,
  Loader2,
  X,
  Navigation,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AreaRecommendationGroup,
  DiagnosticResult,
  KondisiLobi,
  KondisiPipa,
  SavedDiagnosticRecord,
  SegmenGedung,
  SurveyObservationInput,
  SurveyType,
  TipeWastafel,
} from '@/types/prospect';
import {
  evaluateDiagnostic,
  validateSurveyInput,
} from '@/lib/scoringEngine';
import { predictWithHistoricalML } from '@/lib/mlInferenceEngine';
import {
  initializeNativeApp,
  triggerHaptic,
  getCurrentCoordinates,
  shareSurveyPayload,
  isNativeMobile,
  reverseGeocodeCoords,
} from '@/lib/nativeBridge';
import HyCareOpeningIntro from '@/components/HyCareOpeningIntro';
import { hycareAudio, HyCareAudioState } from '@/lib/hycareAudioEngine';

const STORAGE_KEY = 'hycare_records_v1';
const LEGACY_STORAGE_KEY = 'ecocare_hygiematch_records_v1';

// -------------------------------------------------------------
// 5 MARKET SEGMENT PRESETS (SESUAI 13 SEKTOR ECOCARE TRAINING)
// -------------------------------------------------------------
const PRESET_CORPORATE: SurveyObservationInput = {
  namaGedung: '',
  alamatLokasi: '',
  picNama: '',
  surveyType: 'NEW_CUSTOMER',
  segmen: 'Corporate & Financial',
  hariAktif: '5 Hari Kerja',
  jamOperasional: 11,
  // Area 1: Toilet
  kondisiPipa: 'PIPA_TANAM',
  tipeWastafel: 'TRAFIK_GREEN',
  khawatirBakteriKloset: true,
  autoSeatCleanerTouchless: false,
  butuhSanitaryBin: true,
  tipeSanitaryBin: 'AUTOLID_SENSOR',
  keluhanSampahTisu: true,
  tipeHandDryer: 'COFFEEMAKER',
  pasangUrinalScreen: true,
  autoDispenserTouchlessArea1: false,
  tipeDispenserWastafelOtomatis: 'AUTO_AK1255',
  butuhSabunMandiShower: false,
  blowerToiletKipas: true,
  handSanitizerToilet: false,
  jumlahUrinoirKloset: 14,
  jumlahWastafel: 8,
  jumlahKubikalWanita: 8,
  // Area 2: Pintu Masuk & Lobi
  pintuMasukLicinDebu: true,
  handSanitizerLobi: true,
  kondisiLobi: 'STANDALONE_300',
  coverageLobiScent: 'SMALL_100_300',
  dayaListrikScent: 'AUTO',
  // Area 3: Koridor & Ruangan
  ruangSempitLift: true,
  koridorPublikTerbuka: false,
  areaSensitifKlinik: false,
  ruangRapatVip: true,
  essentialOilMeeting: false,
  handSanitizerKoridor: true,
  kesetAksesMeeting: true,
  // Area 4: Dapur & Staf
  masalahLalatKantin: false,
  sabunPantryEkonomis: true,
  kesetMinyakDapur: false,
  handSanitizerKantinDapur: false,
  catatanTeknis: '',
};

const PRESET_HEALTHCARE: SurveyObservationInput = {
  namaGedung: '',
  alamatLokasi: '',
  picNama: '',
  surveyType: 'NEW_CUSTOMER',
  segmen: 'Healthcare & Education',
  hariAktif: '7 Hari Kerja',
  jamOperasional: 24,
  // Area 1: Toilet
  kondisiPipa: 'PIPA_TANAM',
  tipeWastafel: 'TRAFIK_GREEN',
  khawatirBakteriKloset: true,
  autoSeatCleanerTouchless: true,
  butuhSanitaryBin: true,
  tipeSanitaryBin: 'AUTOLID_SENSOR',
  keluhanSampahTisu: false,
  tipeHandDryer: 'JET_MINI_AK2822',
  pasangUrinalScreen: true,
  autoDispenserTouchlessArea1: true,
  tipeDispenserWastafelOtomatis: 'AUTO_STAINLESS',
  butuhSabunMandiShower: false,
  blowerToiletKipas: false,
  handSanitizerToilet: true,
  jumlahUrinoirKloset: 10,
  jumlahWastafel: 12,
  jumlahKubikalWanita: 10,
  // Area 2: Pintu Masuk & Lobi
  pintuMasukLicinDebu: true,
  handSanitizerLobi: true,
  kondisiLobi: 'STANDALONE_300',
  coverageLobiScent: 'SMALL_100_300',
  dayaListrikScent: 'AUTO',
  // Area 3: Koridor & Ruangan
  ruangSempitLift: true,
  koridorPublikTerbuka: false,
  areaSensitifKlinik: true,
  ruangRapatVip: false,
  essentialOilMeeting: false,
  handSanitizerKoridor: true,
  kesetAksesMeeting: false,
  // Area 4: Dapur & Staf
  masalahLalatKantin: false,
  sabunPantryEkonomis: true,
  kesetMinyakDapur: false,
  handSanitizerKantinDapur: true,
  catatanTeknis: '',
};

const PRESET_HOSPITALITY: SurveyObservationInput = {
  namaGedung: '',
  alamatLokasi: '',
  picNama: '',
  surveyType: 'RENEWAL',
  segmen: 'Hospitality & Lifestyle',
  hariAktif: '7 Hari Kerja',
  jamOperasional: 14,
  // Area 1: Toilet
  kondisiPipa: 'PIPA_MANUAL',
  tipeWastafel: 'TRAFIK_PADAT',
  khawatirBakteriKloset: true,
  autoSeatCleanerTouchless: false,
  butuhSanitaryBin: true,
  tipeSanitaryBin: 'AUTOLID_SENSOR',
  keluhanSampahTisu: true,
  tipeHandDryer: 'HANDS_IN_DUAL',
  pasangUrinalScreen: true,
  autoDispenserTouchlessArea1: false,
  tipeDispenserWastafelOtomatis: 'AUTO_AK1255',
  butuhSabunMandiShower: false,
  blowerToiletKipas: true,
  handSanitizerToilet: true,
  jumlahUrinoirKloset: 32,
  jumlahWastafel: 20,
  jumlahKubikalWanita: 24,
  // Area 2: Pintu Masuk & Lobi
  pintuMasukLicinDebu: true,
  handSanitizerLobi: true,
  kondisiLobi: 'HVAC_LUAS',
  coverageLobiScent: 'LARGE_5000',
  dayaListrikScent: 'HIGH_POWER',
  // Area 3: Koridor & Ruangan
  ruangSempitLift: true,
  koridorPublikTerbuka: true,
  areaSensitifKlinik: false,
  ruangRapatVip: false,
  essentialOilMeeting: false,
  handSanitizerKoridor: false,
  kesetAksesMeeting: false,
  // Area 4: Dapur & Staf
  masalahLalatKantin: true,
  sabunPantryEkonomis: true,
  kesetMinyakDapur: true,
  handSanitizerKantinDapur: true,
  catatanTeknis: '',
};

const PRESET_INDUSTRIAL: SurveyObservationInput = {
  namaGedung: '',
  alamatLokasi: '',
  picNama: '',
  surveyType: 'NEW_CUSTOMER',
  segmen: 'Industrial & Institutional',
  hariAktif: '5 Hari Kerja',
  jamOperasional: 16,
  // Area 1: Toilet
  kondisiPipa: 'PIPA_MANUAL',
  tipeWastafel: 'TRAFIK_PADAT',
  khawatirBakteriKloset: false,
  autoSeatCleanerTouchless: false,
  butuhSanitaryBin: true,
  tipeSanitaryBin: 'MANUAL_PEDAL',
  keluhanSampahTisu: true,
  tipeHandDryer: 'JET_MINI_AK2822',
  pasangUrinalScreen: true,
  autoDispenserTouchlessArea1: false,
  tipeDispenserWastafelOtomatis: 'AUTO_SP811_WALL',
  butuhSabunMandiShower: false,
  blowerToiletKipas: false,
  handSanitizerToilet: false,
  jumlahUrinoirKloset: 24,
  jumlahWastafel: 16,
  jumlahKubikalWanita: 8,
  // Area 2: Pintu Masuk & Lobi
  pintuMasukLicinDebu: true,
  handSanitizerLobi: false,
  kondisiLobi: 'NONE',
  coverageLobiScent: 'AUTO',
  dayaListrikScent: 'AUTO',
  // Area 3: Koridor & Ruangan
  ruangSempitLift: false,
  koridorPublikTerbuka: true,
  areaSensitifKlinik: false,
  ruangRapatVip: false,
  essentialOilMeeting: false,
  handSanitizerKoridor: false,
  kesetAksesMeeting: false,
  // Area 4: Dapur & Staf
  masalahLalatKantin: true,
  sabunPantryEkonomis: true,
  kesetMinyakDapur: true,
  handSanitizerKantinDapur: true,
  catatanTeknis: '',
};

const PRESET_OTHER: SurveyObservationInput = {
  namaGedung: '',
  alamatLokasi: '',
  picNama: '',
  surveyType: 'NEW_CUSTOMER',
  segmen: 'Other',
  hariAktif: '7 Hari Kerja',
  jamOperasional: 12,
  // Area 1: Toilet
  kondisiPipa: 'PIPA_TANAM',
  tipeWastafel: 'TRAFIK_GREEN',
  khawatirBakteriKloset: true,
  autoSeatCleanerTouchless: false,
  butuhSanitaryBin: true,
  tipeSanitaryBin: 'AUTOLID_SENSOR',
  keluhanSampahTisu: false,
  tipeHandDryer: 'JET_MINI_AK2822',
  pasangUrinalScreen: false,
  autoDispenserTouchlessArea1: false,
  tipeDispenserWastafelOtomatis: 'AUTO_1017T',
  butuhSabunMandiShower: true,
  tipeSabunShower: 'LUXURY_MILK',
  blowerToiletKipas: true,
  handSanitizerToilet: false,
  jumlahUrinoirKloset: 4,
  jumlahWastafel: 6,
  jumlahKubikalWanita: 4,
  // Area 2: Pintu Masuk & Lobi
  pintuMasukLicinDebu: true,
  handSanitizerLobi: false,
  kondisiLobi: 'STANDALONE_300',
  coverageLobiScent: 'SMALL_100_300',
  dayaListrikScent: 'AUTO',
  // Area 3: Koridor & Ruangan
  ruangSempitLift: true,
  koridorPublikTerbuka: false,
  areaSensitifKlinik: false,
  ruangRapatVip: true,
  essentialOilMeeting: false,
  handSanitizerKoridor: false,
  kesetAksesMeeting: true,
  // Area 4: Dapur & Staf
  masalahLalatKantin: false,
  sabunPantryEkonomis: true,
  kesetMinyakDapur: false,
  handSanitizerKantinDapur: false,
  catatanTeknis: '',
};

function getPICSuggestion(segmen: SegmenGedung): string {
  switch (segmen) {
    case 'Bank & Finance (BAF)':
    case 'Commercial Office (COF)':
    case 'Education (EDS)':
      return 'GA / Bagian Umum';
    case 'Commercial Building (COB)':
    case 'Shopping Mall (SHM)':
      return 'Manager Building / HK';
    case 'Hospital & Clinic (HOC)':
      return 'GA / Umum / Kessling / RT';
    case 'Hotel, Motel, Inn (HMI)':
      return 'Executive Housekeeping';
    case 'Restaurant & Entertainment (REN)':
    case 'Recreation / Health Club (RHC)':
      return 'Manager Outlet / Owner';
    case 'Manufacture & Industrial (MAI)':
      return 'GA / General Service';
    case 'Government / Institutions (GOI)':
      return 'Kabag Umum / Karumga';
    case 'Public Religion (POR)':
      return 'Bagian Umum';
    case 'Other (OTH)':
      return 'Owner Rumah';
    case 'Corporate & Financial':
      return 'GA / Bagian Umum / Building Manager';
    case 'Healthcare & Education':
      return 'GA / Kessling / Bagian Umum / RT';
    case 'Hospitality & Lifestyle':
      return 'Executive HK / Outlet Manager / BM';
    case 'Industrial & Institutional':
      return 'GA / General Service / Kabag Umum';
    case 'Other':
      return 'Owner Rumah / Estate Manager';
    default:
      return 'Purchasing / GA / Facility Manager';
  }
}

function getHierarchyBadge(hierarchy?: string) {
  switch (hierarchy) {
    case 'MAIN_PRODUCT':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'FLAGSHIP_PRODUCT':
      return 'bg-purple-100 text-purple-800 border-purple-300';
    case 'SUPPORTING_NEW':
      return 'bg-sky-100 text-sky-800 border-sky-300';
    case 'SECONDARY_PRODUCT':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-300';
  }
}

function getAreaHeaderBadge(areaId: string) {
  switch (areaId) {
    case 'AREA_1_TOILET':
      return {
        bgGradient: 'from-emerald-50 to-teal-50/80',
        borderColor: 'border-emerald-200',
        textColor: 'text-emerald-950',
        badgeBg: 'bg-emerald-100 text-emerald-800',
        icon: Droplets,
        tag: 'Sanitasi & Toilet',
      };
    case 'AREA_2_LOBBY':
      return {
        bgGradient: 'from-teal-50 to-emerald-50/80',
        borderColor: 'border-teal-200',
        textColor: 'text-teal-950',
        badgeBg: 'bg-teal-100 text-teal-800',
        icon: Building2,
        tag: 'Kesan Pertama & Lobi',
      };
    case 'AREA_3_CORRIDOR':
      return {
        bgGradient: 'from-cyan-50 to-teal-50/70',
        borderColor: 'border-cyan-200',
        textColor: 'text-cyan-950',
        badgeBg: 'bg-cyan-100 text-cyan-800',
        icon: Wind,
        tag: 'Sirkulasi & Hening',
      };
    case 'AREA_4_PANTRY':
      return {
        bgGradient: 'from-amber-50 to-emerald-50/50',
        borderColor: 'border-amber-200',
        textColor: 'text-amber-950',
        badgeBg: 'bg-amber-100 text-amber-800',
        icon: ShieldCheck,
        tag: 'Higienitas Pangan & Staf',
      };
    default:
      return {
        bgGradient: 'from-slate-50 to-slate-100',
        borderColor: 'border-slate-200',
        textColor: 'text-slate-900',
        badgeBg: 'bg-slate-100 text-slate-800',
        icon: Layers,
        tag: 'Area Gedung',
      };
  }
}

export default function EcoCareHygieMatchPage() {
  const [showOpeningIntro, setShowOpeningIntro] = useState<boolean>(true);
  const [isHomeRevealed, setIsHomeRevealed] = useState<boolean>(false);
  const [audioState, setAudioState] = useState<HyCareAudioState>(() =>
    hycareAudio.getState()
  );
  const [activeTab, setActiveTab] = useState<'survey' | 'riwayat'>('survey');
  const [activeZoneAccordion, setActiveZoneAccordion] = useState<number>(1);
  const [formData, setFormData] = useState<SurveyObservationInput>(PRESET_CORPORATE);
  const [diagnosticResult, setDiagnosticResult] = useState<DiagnosticResult | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [savedRecords, setSavedRecords] = useState<SavedDiagnosticRecord[]>([]);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSegmen, setFilterSegmen] = useState<string>('ALL');
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [engineMode, setEngineMode] = useState<'ML_HISTORICAL' | 'RULE_BASED'>('ML_HISTORICAL');
  const [selectedResultArea, setSelectedResultArea] = useState<string>('ALL');
  const [expandedResultAreas, setExpandedResultAreas] = useState<Record<string, boolean>>({
    AREA_1_TOILET: true,
    AREA_2_LOBBY: true,
    AREA_3_CORRIDOR: true,
    AREA_4_PANTRY: true,
  });

  const toggleResultAreaAccordion = (areaId: string) => {
    setExpandedResultAreas((prev) => ({
      ...prev,
      [areaId]: prev[areaId] === false ? true : false,
    }));
  };

  const handleSelectResultArea = (areaId: string) => {
    setSelectedResultArea(areaId);
    if (areaId !== 'ALL') {
      setExpandedResultAreas((prev) => ({
        ...prev,
        [areaId]: true,
      }));
    }
  };

  const resultPanelRef = useRef<HTMLDivElement | null>(null);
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

  // Sinkronisasi state audio & ducking dari hycareAudioEngine
  useEffect(() => {
    return hycareAudio.subscribe(setAudioState);
  }, []);

  // Inisialisasi Native Mobile OS & Ambil riwayat dari LocalStorage saat pertama buka
  useEffect(() => {
    initializeNativeApp();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedRecords(parsed);
        }
      }
    } catch (err) {
      console.error('[Hycare Storage] Catatan lokal belum ada:', err);
    }
  }, []);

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
        const geoResult = await reverseGeocodeCoords(coords.latitude, coords.longitude);
        roadName = geoResult.road;
        regionName = [geoResult.subdistrict, geoResult.city].filter(Boolean).join(', ');
        formattedAddress = geoResult.fullAddress;
      } catch (geoErr) {
        console.warn('[ReverseGeocode] Fallback ke koordinat GPS mentah:', geoErr);
      }

      const coordString = `GPS: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      const accuracyString = `±${Math.round(coords.accuracy)}m`;
      const combinedAddress = formattedAddress
        ? `${formattedAddress} [${coordString} (${accuracyString})]`
        : `${coordString} (${accuracyString})`;

      const mapsUrl = `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`;

      setDetectedGpsData({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: Math.round(coords.accuracy),
        road: roadName || 'Titik Lokasi Lapangan',
        region: regionName || 'Koordinat Satelit',
        fullAddress: formattedAddress || combinedAddress,
        mapsUrl,
        activeFormat: 'FULL_WITH_GPS',
      });

      setFormData((prev) => ({
        ...prev,
        alamatLokasi: combinedAddress,
      }));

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

  const handleApplyAddressFormat = (formatType: 'FULL_WITH_GPS' | 'STREET_ONLY' | 'COORDS_ONLY') => {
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

    setFormData((prev) => ({
      ...prev,
      alamatLokasi: targetText,
    }));
    setDetectedGpsData((prev) => (prev ? { ...prev, activeFormat: formatType } : null));
    triggerHaptic('light');
  };

  const handleFieldChange = <K extends keyof SurveyObservationInput>(
    field: K,
    value: SurveyObservationInput[K]
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Reset output agar user mengklik tombol Analisis
    setDiagnosticResult(null);
  };

  const handleApplyPreset = (preset: SurveyObservationInput) => {
    setValidationErrors([]);
    setFormData((prev) => ({
      ...preset,
      namaGedung: prev.namaGedung || '',
      alamatLokasi: prev.alamatLokasi || '',
      picNama: prev.picNama || '',
      catatanTeknis: prev.catatanTeknis || '',
    }));
    setDiagnosticResult(null);
  };

  const handleRunDiagnostic = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const sanitizedInput: SurveyObservationInput = {
      ...formData,
      essentialOilMeeting: false,
    };
    const errors = validateSurveyInput(sanitizedInput);
    setValidationErrors(errors);
    if (errors.length > 0) return;

    const res = engineMode === 'ML_HISTORICAL'
      ? predictWithHistoricalML(sanitizedInput)
      : evaluateDiagnostic(sanitizedInput);
    setDiagnosticResult(res);

    // Buka semua area agar rekomendasi langsung terlihat lengkap
    setSelectedResultArea('ALL');
    setExpandedResultAreas({
      AREA_1_TOILET: true,
      AREA_2_LOBBY: true,
      AREA_3_CORRIDOR: true,
      AREA_4_PANTRY: true,
    });

    setTimeout(() => {
      resultPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleSaveDraft = () => {
    const sanitizedInput: SurveyObservationInput = {
      ...formData,
      essentialOilMeeting: false,
    };
    const errors = validateSurveyInput(sanitizedInput);
    setValidationErrors(errors);
    if (errors.length > 0) return;

    const currentRes = diagnosticResult ?? (
      engineMode === 'ML_HISTORICAL'
        ? predictWithHistoricalML(sanitizedInput)
        : evaluateDiagnostic(sanitizedInput)
    );
    setDiagnosticResult(currentRes);

    const newRecord: SavedDiagnosticRecord = {
      id: `SURVEY-${Date.now().toString().slice(-6)}`,
      createdAtUtc: new Date().toISOString(),
      input: { ...sanitizedInput },
      result: currentRes,
    };

    const updated = [newRecord, ...savedRecords];
    setSavedRecords(updated);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setSaveToast(`Data rekomendasi untuk "${formData.namaGedung}" berhasil disimpan.`);
      setTimeout(() => setSaveToast(null), 4000);
    } catch (err) {
      console.error('Gagal menyimpan ke LocalStorage:', err);
    }
  };

  const handleDeleteRecord = (id: string) => {
    const updated = savedRecords.filter((r) => r.id !== id);
    setSavedRecords(updated);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error('Gagal menghapus data dari LocalStorage:', err);
    }
  };

  const handleLoadRecord = (record: SavedDiagnosticRecord) => {
    setFormData({
      ...record.input,
      essentialOilMeeting: false,
    });
    setDiagnosticResult(record.result);
    setValidationErrors([]);
    setActiveTab('survey');
  };

  // Format teks rapi dan mudah dibaca untuk WhatsApp / Email / Presentasi BOD (Native Share & Clipboard)
  const handleCopyCleanSummary = async () => {
    if (!diagnosticResult) return;

    const areaGroupsToExport =
      diagnosticResult.areaGroups && diagnosticResult.areaGroups.length > 0
        ? diagnosticResult.areaGroups
        : [
            {
              areaId: 'AREA_1_TOILET' as const,
              areaNumber: 1,
              areaTitle: 'Area 1: Toilet dan Kamar Mandi',
              areaFokus: 'Sanitasi kloset/urinoir, limbah pembalut, cuci tangan, dan kesegaran toilet.',
              units: diagnosticResult.kategori1_Restroom || [],
            },
            {
              areaId: 'AREA_2_LOBBY' as const,
              areaNumber: 2,
              areaTitle: 'Area 2: Pintu Masuk dan Lobi Utama',
              areaFokus: 'Penampilan visual, proteksi debu/lantai licin, dan aroma mewah lobi.',
              units: (diagnosticResult.kategori3_SmartScenting || []).filter(
                (u) => u.kodeUnit.includes('B5000') || u.kodeUnit.includes('D300')
              ),
            },
            {
              areaId: 'AREA_3_CORRIDOR' as const,
              areaNumber: 3,
              areaTitle: 'Area 3: Koridor, Lift, dan Ruang Rapat',
              areaFokus: 'Sirkulasi udara stabil, hening tanpa suara semprotan, dan bebas kuman.',
              units: (diagnosticResult.kategori2_Secondary || []).filter(
                (u) => !u.kodeUnit.includes('EFL') && !u.kodeUnit.includes('EDM-Kitchen')
              ),
            },
            {
              areaId: 'AREA_4_PANTRY' as const,
              areaNumber: 4,
              areaTitle: 'Area 4: Dapur, Kantin, dan Pantry',
              areaFokus: 'Higienitas olahan makanan, penyerapan minyak & lemak lantai dapur.',
              units: (diagnosticResult.kategori2_Secondary || []).filter(
                (u) => u.kodeUnit.includes('EFL') || u.kodeUnit.includes('EDM-Kitchen')
              ),
            },
          ];

    const areaLines = areaGroupsToExport
      .filter((g) => g.units.length > 0)
      .map((g) => {
        const uList = g.units
          .map(
            (u, idx) =>
              `  ${idx + 1}. *${u.namaSpesifikAlat || u.namaUnit}* [${u.hierarchyLabel || 'Hygiene'}]\n     • Titik Pasang: ${u.posisiSpesifik || u.namaArea} (${u.estimasiUnit})\n     • Manfaat Klien: ${u.keunggulanGedung}`
          )
          .join('\n');
        return `*${g.areaTitle.toUpperCase()}*\n_${g.areaFokus}_\n${uList}`;
      })
      .join('\n\n');

    const summaryText = `*PROPOSAL REKOMENDASI SOLUSI KEBERSIHAN GEDUNG*
*Hycare - PT EcoCare Indo Pasifik Tbk*
--------------------------------------------------
*Gedung:* ${formData.namaGedung}
*Alamat:* ${formData.alamatLokasi || '-'}
*PIC Ditemui:* ${formData.picNama || '-'}
*Segment Market:* ${formData.segmen}
*Operasional:* ${formData.hariAktif} (${formData.jamOperasional} Jam/Hari)
*Tipe Survei:* ${formData.surveyType === 'NEW_CUSTOMER' ? 'Pelanggan Baru' : 'Pembaruan Kontrak'}
*Total Solusi:* ${diagnosticResult.totalUnitRekomendasi} Macam Unit

${areaLines}

${formData.catatanTeknis ? `*Catatan Khusus Lapangan:*\n${formData.catatanTeknis}\n` : ''}
--------------------------------------------------
_Dianalisis menggunakan sistem rekomendasi cerdas Hycare_`;

    try {
      await shareSurveyPayload({
        title: `Rekomendasi Hycare - ${formData.namaGedung}`,
        text: summaryText,
      });
      await triggerHaptic('success');
    } catch {
      // Fallback already handled inside shareSurveyPayload
    }
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 3000);
  };

  // Kalkulasi estimasi interval timer LCD Sprayer untuk informasi user
  const liveDays = formData.hariAktif === '5 Hari Kerja' ? 5 : 7;
  const liveInterval = Number(
    ((formData.jamOperasional * 60 * liveDays * 8) / 6000).toFixed(1)
  );

  const filteredRecords = useMemo(() => {
    return savedRecords.filter((rec) => {
      const matchSearch =
        rec.input.namaGedung.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (rec.input.alamatLokasi &&
          rec.input.alamatLokasi.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchSegmen =
        filterSegmen === 'ALL' || rec.input.segmen === filterSegmen;
      return matchSearch && matchSegmen;
    });
  }, [savedRecords, searchQuery, filterSegmen]);

  const renderedAreaGroups = useMemo(() => {
    if (!diagnosticResult) return [];
    const baseGroups =
      diagnosticResult.areaGroups && diagnosticResult.areaGroups.length > 0
        ? diagnosticResult.areaGroups
        : [
            {
              areaId: 'AREA_1_TOILET' as const,
              areaNumber: 1,
              areaTitle: 'Area 1: Toilet dan Kamar Mandi',
              areaFokus:
                'Sanitasi kloset/urinoir, limbah pembalut, cuci tangan wastafel, dan kesegaran toilet.',
              units: diagnosticResult.kategori1_Restroom || [],
            },
            {
              areaId: 'AREA_2_LOBBY' as const,
              areaNumber: 2,
              areaTitle: 'Area 2: Pintu Masuk dan Lobi Utama',
              areaFokus:
                'Penampilan visual & prestise gedung, proteksi debu/lantai licin, dan aroma mewah lobi.',
              units: (diagnosticResult.kategori3_SmartScenting || []).filter(
                (u) => u.kodeUnit.includes('B5000') || u.kodeUnit.includes('D300')
              ),
            },
            {
              areaId: 'AREA_3_CORRIDOR' as const,
              areaNumber: 3,
              areaTitle: 'Area 3: Koridor, Lift, dan Ruang Rapat',
              areaFokus:
                'Sirkulasi udara stabil, hening tanpa suara semprotan, dan bebas kuman.',
              units: (diagnosticResult.kategori2_Secondary || []).filter(
                (u) =>
                  !u.kodeUnit.includes('EFL') && !u.kodeUnit.includes('EDM-Kitchen')
              ),
            },
            {
              areaId: 'AREA_4_PANTRY' as const,
              areaNumber: 4,
              areaTitle: 'Area 4: Dapur, Kantin, dan Pantry',
              areaFokus:
                'Higienitas olahan makanan, penyerapan minyak & lemak lantai dapur.',
              units: (diagnosticResult.kategori2_Secondary || []).filter(
                (u) =>
                  u.kodeUnit.includes('EFL') || u.kodeUnit.includes('EDM-Kitchen')
              ),
            },
          ];
    return baseGroups
      .filter((group) => group.units && group.units.length > 0)
      .map((group) => ({
        ...group,
        units: [...group.units].sort((a, b) => b.matchScore - a.matchScore),
      }));
  }, [diagnosticResult]);

  const filteredAreaGroups = useMemo(() => {
    if (selectedResultArea === 'ALL') return renderedAreaGroups;
    return renderedAreaGroups.filter((g) => g.areaId === selectedResultArea);
  }, [renderedAreaGroups, selectedResultArea]);

  return (
    <>
      {showOpeningIntro && (
        <HyCareOpeningIntro
          onEnterStart={() => setIsHomeRevealed(true)}
          onComplete={() => {
            setIsHomeRevealed(true);
            setShowOpeningIntro(false);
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
      {/* ------------------------------------------------------------- */}
      {/* HEADER UTAMA: HYCARE BRANDING                                 */}
      {/* ------------------------------------------------------------- */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white shadow-md border-b border-emerald-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center">
                Hycare
              </h1>
              <p className="text-xs text-emerald-100/80">
                PT EcoCare Indo Pasifik Tbk
              </p>
            </div>
          </div>

          {/* Tab Navigasi Sederhana + Audio Toggle */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <div className="flex items-center bg-emerald-950/60 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab('survey')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  activeTab === 'survey'
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>Form Survei & Solusi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('riwayat')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  activeTab === 'riwayat'
                    ? 'bg-white text-emerald-950 shadow-sm'
                    : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <History className="h-4 w-4" />
                <span>Data Tersimpan</span>
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white font-bold">
                  {savedRecords.length}
                </span>
              </button>
            </div>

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
              title={
                audioState.isMuted
                  ? 'Aktifkan Musik Latar HyCare'
                  : 'Matikan Musik Latar HyCare'
              }
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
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
              <span className="hidden sm:inline">
                {audioState.isMuted
                  ? 'Mati'
                  : audioState.isVoiceoverActive
                  ? 'VO...'
                  : 'Audio'}
              </span>
              {!audioState.isMuted && audioState.isPlayingBgm && (
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    audioState.isVoiceoverActive
                      ? 'bg-cyan-300 animate-ping'
                      : 'bg-emerald-400'
                  }`}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* NOTIFIKASI TOAST */}
      {saveToast && (
        <div className="bg-emerald-700 text-white px-4 py-2 text-center text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shadow-md">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* KONTEN UTAMA                                                  */}
      {/* ------------------------------------------------------------- */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'survey' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* --------------------------------------------------------- */}
            {/* KOLOM KIRI: FORM SURVEI (7 KOLOM)                         */}
            {/* --------------------------------------------------------- */}
            <div className="lg:col-span-7 space-y-5">
              {/* SEGMEN (5 KELOMPOK RESMI ECOCARE) */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600" />
                    Segmen
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">
                    5 Kelompok Pasar (13 Sektor Pelanggan)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {/* 1. Corporate & Financial */}
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(PRESET_CORPORATE)}
                    className={`text-left p-3 rounded-xl border transition flex flex-col justify-between group ${
                      formData.segmen === 'Corporate & Financial'
                        ? 'border-emerald-600 bg-emerald-50/80 shadow-sm ring-1 ring-emerald-500/30'
                        : 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <div className="text-xs font-bold text-emerald-950 flex items-center gap-1">
                        <span>1. Corporate & Financial</span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold shrink-0">
                        BAF, COF, COB
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-tight">
                      Kenyamanan karyawan & tamu, citra korporat, konsistensi layanan.
                    </p>
                  </button>

                  {/* 2. Healthcare & Education */}
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(PRESET_HEALTHCARE)}
                    className={`text-left p-3 rounded-xl border transition flex flex-col justify-between group ${
                      formData.segmen === 'Healthcare & Education'
                        ? 'border-cyan-600 bg-cyan-50/80 shadow-sm ring-1 ring-cyan-500/30'
                        : 'border-cyan-200 bg-cyan-50/40 hover:bg-cyan-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <div className="text-xs font-bold text-cyan-950 flex items-center gap-1">
                        <span>2. Healthcare & Education</span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-800 font-bold shrink-0">
                        HOC, EDS
                      </span>
                    </div>
                    <p className="text-[11px] text-cyan-800 leading-tight">
                      Sanitasi, risiko kontaminasi, keselamatan pengguna & area medis.
                    </p>
                  </button>

                  {/* 3. Hospitality & Lifestyle */}
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(PRESET_HOSPITALITY)}
                    className={`text-left p-3 rounded-xl border transition flex flex-col justify-between group ${
                      formData.segmen === 'Hospitality & Lifestyle'
                        ? 'border-teal-600 bg-teal-50/80 shadow-sm ring-1 ring-teal-500/30'
                        : 'border-teal-200 bg-teal-50/40 hover:bg-teal-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <div className="text-xs font-bold text-teal-950 flex items-center gap-1">
                        <span>3. Hospitality & Lifestyle</span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 font-bold shrink-0">
                        HMI, REN, SHM
                      </span>
                    </div>
                    <p className="text-[11px] text-teal-800 leading-tight">
                      Pengalaman pengunjung, kebersihan area publik & reputasi.
                    </p>
                  </button>

                  {/* 4. Industrial & Institutional */}
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(PRESET_INDUSTRIAL)}
                    className={`text-left p-3 rounded-xl border transition flex flex-col justify-between group ${
                      formData.segmen === 'Industrial & Institutional'
                        ? 'border-amber-600 bg-amber-50/80 shadow-sm ring-1 ring-amber-500/30'
                        : 'border-amber-200 bg-amber-50/40 hover:bg-amber-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <div className="text-xs font-bold text-amber-950 flex items-center gap-1">
                        <span>4. Industrial & Institutional</span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold shrink-0">
                        MAI, GOI, POR
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-tight">
                      Standar operasional pabrik, pengadaan & keandalan vendor.
                    </p>
                  </button>

                  {/* 5. Other */}
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(PRESET_OTHER)}
                    className={`text-left p-3 rounded-xl border transition flex flex-col justify-between group sm:col-span-2 lg:col-span-2 ${
                      formData.segmen === 'Other'
                        ? 'border-indigo-600 bg-indigo-50/80 shadow-sm ring-1 ring-indigo-500/30'
                        : 'border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <div className="text-xs font-bold text-indigo-950 flex items-center gap-1">
                        <span>5. Other (Fasilitas Khusus & Residensial)</span>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800 font-bold shrink-0">
                        OTH
                      </span>
                    </div>
                    <p className="text-[11px] text-indigo-800 leading-tight">
                      Kebutuhan dinilai lebih spesifik (rumah tinggal, hunian privat, dan tipe customer lain).
                    </p>
                  </button>
                </div>
              </div>

              {/* Peringatan Validasi jika ada yang belum terisi */}
              {validationErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-800 text-xs sm:text-sm space-y-1">
                  <div className="font-bold flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <span>Mohon lengkapi data berikut:</span>
                  </div>
                  <ul className="list-disc list-inside pl-1">
                    {validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form onSubmit={handleRunDiagnostic} className="space-y-4">
                {/* ----------------------------------------------------- */}
                {/* PROFIL GEDUNG & STATUS PELANGGAN                      */}
                {/* ----------------------------------------------------- */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-emerald-800 text-white">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
                          Profil gedung dan kebutuhan
                        </h2>
                        <p className="text-xs text-slate-500">
                          Data dasar gedung untuk menentukan pilihan paket kebersihan terbaik
                        </p>
                      </div>
                    </div>

                    {/* Toggle Status Pelanggan */}
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => handleFieldChange('surveyType', 'NEW_CUSTOMER')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          formData.surveyType === 'NEW_CUSTOMER'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Pelanggan Baru
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFieldChange('surveyType', 'RENEWAL')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          formData.surveyType === 'RENEWAL'
                            ? 'bg-teal-700 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Pembaruan Kontrak
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nama gedung *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.namaGedung}
                        onChange={(e) => handleFieldChange('namaGedung', e.target.value)}
                        placeholder="Contoh: Menara Mandiri Sudirman / Mall Kelapa Gading"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          Alamat
                        </label>
                        <button
                          type="button"
                          onClick={handleDetectGpsLocation}
                          disabled={isDetectingGps}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100/90 px-2.5 py-1 rounded-lg transition border border-emerald-200 shadow-2xs cursor-pointer active:scale-95 disabled:opacity-60"
                        >
                          {isDetectingGps ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin text-emerald-600" />
                              <span className="font-medium">{gpsStatusText || 'Mencari...'}</span>
                            </>
                          ) : (
                            <>
                              <Compass className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Deteksi Lokasi GPS</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="relative">
                        <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={formData.alamatLokasi || ''}
                          onChange={(e) => handleFieldChange('alamatLokasi', e.target.value)}
                          placeholder="Jl. Gatot Subroto..."
                          className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm focus:border-emerald-600 outline-none"
                        />
                      </div>

                      {/* KARTU VISUAL REVERSE GEOCODING HASIL GPS */}
                      {detectedGpsData && (
                        <div className="mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50 border border-emerald-300/80 shadow-xs space-y-2 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                              </span>
                              <span className="font-bold text-emerald-950 text-[11px] tracking-wide flex items-center gap-1">
                                <Compass className="h-3.5 w-3.5 text-emerald-700" />
                                Lokasi Gedung Terverifikasi
                              </span>
                              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-200/90 text-emerald-900 border border-emerald-300/60">
                                ±{detectedGpsData.accuracy}m
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <a
                                href={detectedGpsData.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-white hover:bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 transition shadow-2xs"
                              >
                                <span>Buka Maps</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => setDetectedGpsData(null)}
                                className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition"
                                title="Tutup kartu"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70 space-y-0.5 shadow-2xs">
                            <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span className="line-clamp-1">{detectedGpsData.road}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 line-clamp-1 pl-5">
                              {detectedGpsData.region}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-emerald-800 font-mono pl-5 pt-0.5">
                              <span>Lat: {detectedGpsData.latitude.toFixed(5)}</span>
                              <span>•</span>
                              <span>Lon: {detectedGpsData.longitude.toFixed(5)}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            <span className="text-[10px] text-slate-500 font-semibold mr-0.5">Pilihan Format:</span>
                            <button
                              type="button"
                              onClick={() => handleApplyAddressFormat('FULL_WITH_GPS')}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition border ${
                                detectedGpsData.activeFormat === 'FULL_WITH_GPS'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                              }`}
                            >
                              Jalan + GPS
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyAddressFormat('STREET_ONLY')}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition border ${
                                detectedGpsData.activeFormat === 'STREET_ONLY'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                              }`}
                            >
                              Nama Jalan Saja
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyAddressFormat('COORDS_ONLY')}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition border ${
                                detectedGpsData.activeFormat === 'COORDS_ONLY'
                                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                              }`}
                            >
                              Koordinat Saja
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama PIC
                      </label>
                      <input
                        type="text"
                        value={formData.picNama || ''}
                        onChange={(e) => handleFieldChange('picNama', e.target.value)}
                        placeholder={`Contoh: ${getPICSuggestion(formData.segmen)}`}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Segmen
                      </label>
                      <select
                        value={formData.segmen}
                        onChange={(e) =>
                          handleFieldChange(
                            'segmen',
                            e.target.value as SurveyObservationInput['segmen']
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-emerald-600 outline-none font-medium"
                      >
                        <optgroup label="13 Market Segments (Resmi EcoCare)">
                          <option value="Bank & Finance (BAF)">Bank & Finance (BAF)</option>
                          <option value="Commercial Office (COF)">Commercial Office (COF)</option>
                          <option value="Commercial Building (COB)">Commercial Building (COB)</option>
                          <option value="Hospital & Clinic (HOC)">Hospital & Clinic (HOC)</option>
                          <option value="Education (EDS)">Education (EDS)</option>
                          <option value="Hotel, Motel, Inn (HMI)">Hotel, Motel, Inn (HMI)</option>
                          <option value="Shopping Mall (SHM)">Shopping Mall (SHM)</option>
                          <option value="Restaurant & Entertainment (REN)">Restaurant & Entertainment (REN)</option>
                          <option value="Recreation / Health Club (RHC)">Recreation / Health Club (RHC)</option>
                          <option value="Manufacture & Industrial (MAI)">Manufacture & Industrial (MAI)</option>
                          <option value="Government / Institutions (GOI)">Government / Institutions (GOI)</option>
                          <option value="Public Religion (POR)">Public Religion (POR)</option>
                          <option value="Other (OTH)">Other (OTH)</option>
                        </optgroup>
                        <optgroup label="5 Kelompok Kebutuhan Customer">
                          <option value="Corporate & Financial">Corporate & Financial (BAF, COF, COB)</option>
                          <option value="Healthcare & Education">Healthcare & Education (HOC, EDS)</option>
                          <option value="Hospitality & Lifestyle">Hospitality & Lifestyle (HMI, REN, SHM, RHC)</option>
                          <option value="Industrial & Institutional">Industrial & Institutional (MAI, GOI, POR)</option>
                          <option value="Other">Other (OTH - Hunian / Khusus)</option>
                        </optgroup>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Hari Operasional
                        </label>
                        <select
                          value={formData.hariAktif}
                          onChange={(e) =>
                            handleFieldChange(
                              'hariAktif',
                              e.target.value as SurveyObservationInput['hariAktif']
                            )
                          }
                          className="w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-sm bg-white focus:border-emerald-600 outline-none font-medium"
                        >
                          <option value="5 Hari Kerja">5 Hari Kerja (Senin - Jumat)</option>
                          <option value="7 Hari Kerja">7 Hari Kerja (Setiap Hari)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Jam operasional
                        </label>
                        <div className="relative">
                          <Clock className="h-4 w-4 text-slate-400 absolute left-2.5 top-3" />
                          <input
                            type="number"
                            min={1}
                            max={24}
                            value={formData.jamOperasional}
                            onChange={(e) =>
                              handleFieldChange('jamOperasional', Number(e.target.value))
                            }
                            className="w-full rounded-xl border border-slate-300 pl-8 pr-2.5 py-2.5 text-sm focus:border-emerald-600 outline-none font-medium"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ----------------------------------------------------- */}
                {/* 4 AREA OBSERVASI GEDUNG                               */}
                {/* ----------------------------------------------------- */}
                <div className="space-y-3">
                  {/* AREA 1: TOILET & KAMAR MANDI */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveZoneAccordion(activeZoneAccordion === 1 ? 0 : 1)
                      }
                      className="w-full px-5 py-3.5 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 flex items-center justify-between text-left hover:bg-emerald-100/40 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-emerald-700 text-white">
                          <Droplets className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Area 1: Toilet & Kamar Mandi
                          </h3>
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform ${
                          activeZoneAccordion === 1 ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {activeZoneAccordion === 1 && (
                      <div className="p-5 space-y-4 border-t border-slate-100">
                        {/* 1. Kondisi Pipa Kloset */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Kondisi pipa kloset
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <label
                              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                                formData.kondisiPipa === 'PIPA_MANUAL'
                                  ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="kondisiPipa"
                                checked={formData.kondisiPipa === 'PIPA_MANUAL'}
                                onChange={() => handleFieldChange('kondisiPipa', 'PIPA_MANUAL')}
                                className="mt-0.5 accent-emerald-600"
                              />
                              <div>
                                <strong className="block text-slate-900">
                                  Pipa biasa (bor)
                                </strong>
                                <span className="text-[11px] text-slate-500">
                                  Saluran pipa luar standar, alat pembersih otomatis mekanis tanpa baterai.
                                </span>
                              </div>
                            </label>

                            <label
                              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                                formData.kondisiPipa === 'PIPA_TANAM'
                                  ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="kondisiPipa"
                                checked={formData.kondisiPipa === 'PIPA_TANAM'}
                                onChange={() => handleFieldChange('kondisiPipa', 'PIPA_TANAM')}
                                className="mt-0.5 accent-emerald-600"
                              />
                              <div>
                                <strong className="block text-slate-900">
                                  Pipa tanam
                                </strong>
                                <span className="text-[11px] text-amber-700">
                                  Toilet dengan sensor otomatis atau dinding marmer (EDST).
                                </span>
                              </div>
                            </label>

                            <label
                              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                                formData.kondisiPipa === 'NONE'
                                  ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="kondisiPipa"
                                checked={formData.kondisiPipa === 'NONE'}
                                onChange={() => handleFieldChange('kondisiPipa', 'NONE')}
                                className="mt-0.5 accent-emerald-600"
                              />
                              <div>
                                <strong className="block text-slate-900">
                                  Tidak perlu / lewati
                                </strong>
                                <span className="text-[11px] text-slate-400">
                                  Lewati pembersih pipa kloset/urinoir (0 unit).
                                </span>
                              </div>
                            </label>
                          </div>
                        </div>

                        {/* Saringan Urinoir (Urinal Screen) - Di atas opsi wastafel */}
                        <div>
                          <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200/90 hover:bg-slate-50 cursor-pointer text-xs bg-slate-50/40">
                            <input
                              type="checkbox"
                              checked={Boolean(formData.pasangUrinalScreen)}
                              onChange={(e) =>
                                handleFieldChange('pasangUrinalScreen', e.target.checked)
                              }
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div>
                              <strong className="text-slate-900 block">
                                Urinoir pria butuh saringan pencegah sumbatan & anti percikan
                              </strong>
                              <span className="text-[11px] text-slate-500">
                                Mencegah puntung rokok/sampah menyumbat mangkuk urinoir dan mengurangi percikan urine (anti-splash).
                              </span>
                            </div>
                          </label>
                        </div>

                        {/* 2. Kebutuhan Sabun */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Kebutuhan sabun
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <label
                              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                                formData.tipeWastafel === 'TRAFIK_PADAT'
                                  ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="tipeWastafel"
                                checked={formData.tipeWastafel === 'TRAFIK_PADAT'}
                                onChange={() => handleFieldChange('tipeWastafel', 'TRAFIK_PADAT')}
                                className="mt-0.5 accent-emerald-600"
                              />
                              <div>
                                <strong className="block text-slate-900">
                                  Traffic yang tinggi
                                </strong>
                                <span className="text-[11px] text-slate-500">
                                  Penggunaan wastafel padat & berfrekuensi tinggi (Sabun Cair 1 Liter).
                                </span>
                              </div>
                            </label>

                            <label
                              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                                formData.tipeWastafel === 'TRAFIK_GREEN'
                                  ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="tipeWastafel"
                                checked={formData.tipeWastafel === 'TRAFIK_GREEN'}
                                onChange={() => handleFieldChange('tipeWastafel', 'TRAFIK_GREEN')}
                                className="mt-0.5 accent-emerald-600"
                              />
                              <div>
                                <strong className="block text-slate-900">
                                  Mengutamakan efisiensi air dan ramah lingkungan
                                </strong>
                                <span className="text-[11px] text-slate-500">
                                  Mengutamakan efisiensi bilasan & hemat sabun 35% (Sabun Busa).
                                </span>
                              </div>
                            </label>

                            <label
                              className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-start gap-2 transition ${
                                formData.tipeWastafel === 'NONE'
                                  ? 'border-emerald-600 bg-emerald-50/70 font-semibold text-emerald-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="tipeWastafel"
                                checked={formData.tipeWastafel === 'NONE'}
                                onChange={() => handleFieldChange('tipeWastafel', 'NONE')}
                                className="mt-0.5 accent-emerald-600"
                              />
                              <div>
                                <strong className="block text-slate-900">
                                  Tidak perlu / lewati
                                </strong>
                                <span className="text-[11px] text-slate-400">
                                  Lewati dispenser sabun wastafel (0 unit).
                                </span>
                              </div>
                            </label>
                          </div>
                        </div>

                        {/* 3. Fasilitas Tambahan di Toilet */}
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          <label className="block text-xs font-bold text-slate-700">
                            Kebutuhan tambahan di toilet
                          </label>

                          {/* Pembersih Dudukan Kloset */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={formData.khawatirBakteriKloset}
                                onChange={(e) =>
                                  handleFieldChange('khawatirBakteriKloset', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Butuh pembersih dudukan kloset
                              </span>
                            </label>
                          </div>

                          {/* Sanitary Bin */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={formData.butuhSanitaryBin}
                                onChange={(e) =>
                                  handleFieldChange('butuhSanitaryBin', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Butuh tempat pembuangan pembalut wanita
                              </span>
                            </label>
                          </div>

                          {/* Hand Dryer */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={formData.keluhanSampahTisu}
                                onChange={(e) =>
                                  handleFieldChange('keluhanSampahTisu', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Ingin memangkas biaya tisu dan mengurangi sampah kertas
                              </span>
                            </label>
                          </div>

                          {/* Dispenser Wastafel Otomatis Touchless */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={Boolean(formData.autoDispenserTouchlessArea1)}
                                onChange={(e) =>
                                  handleFieldChange('autoDispenserTouchlessArea1', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Wastafel menghendaki dispenser sabun otomatis tanpa sentuh (touch-free)
                              </span>
                            </label>
                          </div>

                          {/* Bilik Mandi / Shower Room */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={Boolean(formData.butuhSabunMandiShower)}
                                onChange={(e) =>
                                  handleFieldChange('butuhSabunMandiShower', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Fasilitas memiliki kamar mandi bilas / shower room (Hotel, Gym, Fasilitas Olahraga, Clubhouse)
                              </span>
                            </label>
                          </div>

                          {/* Blower Toilet Kipas */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={Boolean(formData.blowerToiletKipas)}
                                onChange={(e) =>
                                  handleFieldChange('blowerToiletKipas', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Toilet membutuhkan pengharum udara konstan bebas semprotan gas
                              </span>
                            </label>
                          </div>

                          {/* Hand Sanitizer Toilet */}
                          <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                              <input
                                type="checkbox"
                                checked={Boolean(formData.handSanitizerToilet)}
                                onChange={(e) =>
                                  handleFieldChange('handSanitizerToilet', e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="text-slate-800 font-medium">
                                Butuh pembersih tangan gel antiseptik
                              </span>
                            </label>
                          </div>
                        </div>

                        {/* 4. Jumlah Titik Fasilitas (17. Kloset Wanita, 18. Wastafel, 19. Urinoir) */}
                        <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Jumlah kloset wanita
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.jumlahKubikalWanita}
                              onChange={(e) =>
                                handleFieldChange('jumlahKubikalWanita', Number(e.target.value))
                              }
                              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs sm:text-sm font-semibold focus:border-emerald-600 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Jumlah wastafel
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.jumlahWastafel}
                              onChange={(e) =>
                                handleFieldChange('jumlahWastafel', Number(e.target.value))
                              }
                              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs sm:text-sm font-semibold focus:border-emerald-600 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Jumlah urinoir
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={formData.jumlahUrinoirKloset}
                              onChange={(e) =>
                                handleFieldChange('jumlahUrinoirKloset', Number(e.target.value))
                              }
                              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs sm:text-sm font-semibold focus:border-emerald-600 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* AREA 2: PINTU MASUK & LOBI UTAMA */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveZoneAccordion(activeZoneAccordion === 2 ? 0 : 2)
                      }
                      className="w-full px-5 py-3.5 bg-gradient-to-r from-teal-50/80 to-emerald-50/50 flex items-center justify-between text-left hover:bg-teal-100/40 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-teal-700 text-white">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Area 2: Pintu Masuk & Lobi Utama
                          </h3>
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform ${
                          activeZoneAccordion === 2 ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {activeZoneAccordion === 2 && (
                      <div className="p-5 space-y-4 border-t border-slate-100 text-xs sm:text-sm">
                        <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.pintuMasukLicinDebu}
                            onChange={(e) =>
                              handleFieldChange('pintuMasukLicinDebu', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Pintu masuk berisiko licin / berdebu
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(formData.handSanitizerLobi)}
                            onChange={(e) =>
                              handleFieldChange('handSanitizerLobi', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Kebutuhan fasilitas pembersih tangan (hand sanitizer) di lobi / resepsionis
                            </span>
                          </div>
                        </label>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Kebutuhan Pengharum di Area Lobi / Resepsionis:
                          </label>
                          <div className="space-y-2">
                            <label
                              className={`p-3 rounded-xl border block cursor-pointer transition ${
                                formData.kondisiLobi === 'NONE'
                                  ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name="kondisiLobi"
                                  checked={formData.kondisiLobi === 'NONE'}
                                  onChange={() => handleFieldChange('kondisiLobi', 'NONE')}
                                  className="accent-teal-600"
                                />
                                <span>Tidak Memerlukan Pengharum Lobi</span>
                              </div>
                            </label>

                            <label
                              className={`p-3 rounded-xl border block cursor-pointer transition ${
                                formData.kondisiLobi === 'STANDALONE_300'
                                  ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <input
                                  type="radio"
                                  name="kondisiLobi"
                                  checked={formData.kondisiLobi === 'STANDALONE_300'}
                                  onChange={() =>
                                    handleFieldChange('kondisiLobi', 'STANDALONE_300')
                                  }
                                  className="mt-0.5 accent-teal-600"
                                />
                                <div>
                                  <span className="font-bold text-slate-900 block">
                                    Lobi Sedang / Meja Resepsionis (Unit Mandiri Stand Alone)
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    Cocok untuk lobi tanpa koneksi ke AC sentral gedung.
                                  </span>
                                </div>
                              </div>
                            </label>

                            <label
                              className={`p-3 rounded-xl border block cursor-pointer transition ${
                                formData.kondisiLobi === 'HVAC_LUAS'
                                  ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <input
                                  type="radio"
                                  name="kondisiLobi"
                                  checked={formData.kondisiLobi === 'HVAC_LUAS'}
                                  onChange={() => handleFieldChange('kondisiLobi', 'HVAC_LUAS')}
                                  className="mt-0.5 accent-teal-600"
                                />
                                <div>
                                  <span className="font-bold text-slate-900 block">
                                    Lobi Gedung Luas (Tersambung ke Saluran AC Sentral)
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    Aroma disebarkan merata melalui saluran udara AC sentral (HVAC).
                                  </span>
                                </div>
                              </div>
                            </label>
                          </div>
                        </div>

                        {/* Additional Items: Coverage Scenting */}
                        {formData.kondisiLobi !== 'NONE' && (
                          <div className="pt-2 border-t border-slate-100">
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Additional Items: Estimasi Luas / Volume Ruangan (Coverage Scenting)
                            </label>
                            <span className="text-[11px] text-slate-500 block mb-2">
                              Menyesuaikan kapasitas unit SC-008 (A80), SC-006 (D300), SC-007 (S3000), atau SC-005 (B5000):
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <label
                                className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition ${
                                  !formData.coverageLobiScent || formData.coverageLobiScent === 'SMALL_100_300'
                                    ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <input
                                    type="radio"
                                    name="coverageLobiScent"
                                    checked={!formData.coverageLobiScent || formData.coverageLobiScent === 'SMALL_100_300'}
                                    onChange={() => handleFieldChange('coverageLobiScent', 'SMALL_100_300')}
                                    className="accent-teal-600"
                                  />
                                  <strong className="text-slate-900">Small Area (100 - 300 m³)</strong>
                                </div>
                                <span className="text-[11px] text-slate-500 pl-5">
                                  SC-008 A80 (100 m³) / SC-006 D300 (300 m³) Stand Alone untuk meja resepsionis/lounge.
                                </span>
                              </label>

                              <label
                                className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition ${
                                  formData.coverageLobiScent === 'MEDIUM_3000'
                                    ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <input
                                    type="radio"
                                    name="coverageLobiScent"
                                    checked={formData.coverageLobiScent === 'MEDIUM_3000'}
                                    onChange={() => handleFieldChange('coverageLobiScent', 'MEDIUM_3000')}
                                    className="accent-teal-600"
                                  />
                                  <strong className="text-slate-900">Free Standing (s/d 3.000 m³)</strong>
                                </div>
                                <span className="text-[11px] text-slate-500 pl-5">
                                  SC-007 S3000 Free Standing berdaya jangkau luas untuk atrium tinggi tanpa koneksi AC sentral.
                                </span>
                              </label>

                              <label
                                className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition ${
                                  formData.coverageLobiScent === 'LARGE_5000'
                                    ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <input
                                    type="radio"
                                    name="coverageLobiScent"
                                    checked={formData.coverageLobiScent === 'LARGE_5000'}
                                    onChange={() => handleFieldChange('coverageLobiScent', 'LARGE_5000')}
                                    className="accent-teal-600"
                                  />
                                  <strong className="text-slate-900">Large HVAC (s/d 5.000 m³)</strong>
                                </div>
                                <span className="text-[11px] text-slate-500 pl-5">
                                  SC-005 B5000 terkoneksi langsung ke ducting AC Sentral lobi utama perkantoran/mall.
                                </span>
                              </label>
                            </div>

                            {/* Preferensi Konsumsi Daya Listrik Scenting Machine */}
                            <div className="pt-2 border-t border-slate-100">
                              <label className="block text-xs font-bold text-slate-700 mb-1">
                                Additional Items: Preferensi Konsumsi Daya Listrik Scenting
                              </label>
                              <span className="text-[11px] text-slate-500 block mb-2">
                                Berdasarkan tarif dasar listrik PLN Rp1.444,70/kWh (Golongan R-1/TR daya 2.200 VA):
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <label
                                  className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition ${
                                    !formData.dayaListrikScent || formData.dayaListrikScent === 'AUTO'
                                      ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 mb-1">
                                    <input
                                      type="radio"
                                      name="dayaListrikScent"
                                      checked={!formData.dayaListrikScent || formData.dayaListrikScent === 'AUTO'}
                                      onChange={() => handleFieldChange('dayaListrikScent', 'AUTO')}
                                      className="accent-teal-600"
                                    />
                                    <strong className="text-slate-900">Rekomendasi Cerdas AI</strong>
                                  </div>
                                  <span className="text-[11px] text-slate-500 pl-5">
                                    Otomatis memilih efisiensi daya terbaik sesuai volume ruangan & profil segmen gedung.
                                  </span>
                                </label>

                                <label
                                  className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition ${
                                    formData.dayaListrikScent === 'LOW_POWER'
                                      ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 mb-1">
                                    <input
                                      type="radio"
                                      name="dayaListrikScent"
                                      checked={formData.dayaListrikScent === 'LOW_POWER'}
                                      onChange={() => handleFieldChange('dayaListrikScent', 'LOW_POWER')}
                                      className="accent-teal-600"
                                    />
                                    <strong className="text-slate-900">Daya Ultra-Rendah (Hemat)</strong>
                                  </div>
                                  <span className="text-[11px] text-slate-500 pl-5">
                                    0,0015 - 0,0060 kWh (A80 ~Rp777/bln atau D300 ~Rp3.096/bln). Sangat hemat biaya listrik.
                                  </span>
                                </label>

                                <label
                                  className={`p-2.5 rounded-xl border text-xs cursor-pointer flex flex-col justify-between transition ${
                                    formData.dayaListrikScent === 'HIGH_POWER'
                                      ? 'border-teal-600 bg-teal-50/70 font-semibold text-teal-950'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 mb-1">
                                    <input
                                      type="radio"
                                      name="dayaListrikScent"
                                      checked={formData.dayaListrikScent === 'HIGH_POWER'}
                                      onChange={() => handleFieldChange('dayaListrikScent', 'HIGH_POWER')}
                                      className="accent-teal-600"
                                    />
                                    <strong className="text-slate-900">Daya Tinggi (Output Maksimal)</strong>
                                  </div>
                                  <span className="text-[11px] text-slate-500 pl-5">
                                    0,0310 kWh (B5000 ~Rp16.128/bln atau S3000). Tenaga semprot uap dingin nano maksimal untuk atrium/HVAC.
                                  </span>
                                </label>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* AREA 3: KORIDOR, LIFT, & RUANG RAPAT */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveZoneAccordion(activeZoneAccordion === 3 ? 0 : 3)
                      }
                      className="w-full px-5 py-3.5 bg-gradient-to-r from-cyan-50/80 to-teal-50/40 flex items-center justify-between text-left hover:bg-cyan-100/40 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-cyan-700 text-white">
                          <Wind className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Area 3: Koridor, Lift, & Ruang Rapat
                          </h3>
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform ${
                          activeZoneAccordion === 3 ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {activeZoneAccordion === 3 && (
                      <div className="p-5 space-y-3 border-t border-slate-100 text-xs sm:text-sm">
                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.ruangSempitLift}
                            onChange={(e) =>
                              handleFieldChange('ruangSempitLift', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Ruang tertutup sempit yang butuh sirkulasi
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.koridorPublikTerbuka}
                            onChange={(e) =>
                              handleFieldChange('koridorPublikTerbuka', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Area koridor atau lorong publik terbuka dengan sirkulasi udara aktif
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.areaSensitifKlinik}
                            onChange={(e) =>
                              handleFieldChange('areaSensitifKlinik', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Ruang sensitif (klinik, RS, ruang anak) yang menghindari aroma menyengat
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.ruangRapatVip}
                            onChange={(e) =>
                              handleFieldChange('ruangRapatVip', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Ruang rapat direksi / VIP yang membutuhkan aroma mewah dan hening tanpa suara semprotan
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(formData.handSanitizerKoridor)}
                            onChange={(e) =>
                              handleFieldChange('handSanitizerKoridor', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Dinding depan pintu ruangan/lift butuh hand sanitizer
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(formData.kesetAksesMeeting)}
                            onChange={(e) =>
                              handleFieldChange('kesetAksesMeeting', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Pintu masuk ruangan membutuhkan keset
                            </span>
                          </div>
                        </label>
                      </div>
                    )}
                  </div>

                  {/* AREA 4: DAPUR, KANTIN, & PANTRY */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveZoneAccordion(activeZoneAccordion === 4 ? 0 : 4)
                      }
                      className="w-full px-5 py-3.5 bg-gradient-to-r from-amber-50/80 to-emerald-50/30 flex items-center justify-between text-left hover:bg-amber-100/40 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-amber-700 text-white">
                          <ShieldCheck className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            Area 4: Dapur, Kantin, & Pantry
                          </h3>
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform ${
                          activeZoneAccordion === 4 ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {activeZoneAccordion === 4 && (
                      <div className="p-5 space-y-3 border-t border-slate-100 text-xs sm:text-sm">
                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.masalahLalatKantin}
                            onChange={(e) =>
                              handleFieldChange('masalahLalatKantin', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Area kantin terganggu dengan serangga terbang
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.sabunPantryEkonomis}
                            onChange={(e) =>
                              handleFieldChange('sabunPantryEkonomis', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Wastafel dapur / pantry membutuhkan dispenser sabun cuci tangan staf
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(formData.kesetMinyakDapur)}
                            onChange={(e) =>
                              handleFieldChange('kesetMinyakDapur', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Jalan masuk dapur/kantin butuh keset penyerap air
                            </span>
                          </div>
                        </label>

                        <label className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(formData.handSanitizerKantinDapur)}
                            onChange={(e) =>
                              handleFieldChange('handSanitizerKantinDapur', e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              Area penyiapan makanan membutuhkan fasilitas cuci tangan / sanitizer otomatis tanpa sentuh
                            </span>
                          </div>
                        </label>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Catatan Tambahan untuk Tim Lapangan (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            value={formData.catatanTeknis || ''}
                            onChange={(e) => handleFieldChange('catatanTeknis', e.target.value)}
                            placeholder="Contoh: Stopkontak hand dryer sudah tersedia di wastafel barat, pintu masuk lobi wajib pasang keset ukuran besar..."
                            className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:border-emerald-600 outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* TOMBOL UTAMA: LIHAT REKOMENDASI SOLUSI */}
                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 hover:from-emerald-900 hover:to-teal-800 text-white font-bold py-3.5 px-6 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm sm:text-base"
                  >
                    <Sparkles className="h-5 w-5 text-emerald-200" />
                    <span>Lihat Rekomendasi Solusi</span>
                  </button>
                </div>
              </form>
            </div>

            {/* --------------------------------------------------------- */}
            {/* KOLOM KANAN: HASIL REKOMENDASI (5 KOLOM)                  */}
            {/* --------------------------------------------------------- */}
            <div ref={resultPanelRef} className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
              {!diagnosticResult ? (
                /* Tampilan Awal Sebelum Tombol Ditekan */
                <div className="bg-white rounded-2xl border-2 border-dashed border-emerald-200 p-8 text-center shadow-sm space-y-3">
                  <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-50/70 border border-emerald-100 p-2.5 flex items-center justify-center shadow-sm">
                    <Image
                      src="/hycare-icon.png"
                      alt="Hycare"
                      width={48}
                      height={48}
                      className="object-contain"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Hycare Intelligence Siap
                    </span>
                    <h3 className="text-base font-bold text-slate-800">
                      Menunggu Hasil Analisis Gedung
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                      Silakan periksa pilihan area di sebelah kiri, lalu klik tombol{' '}
                      <strong className="text-emerald-800">&ldquo;Lihat Rekomendasi Solusi Kebersihan&rdquo;</strong>{' '}
                      untuk menampilkan paket produk Hycare yang paling pas untuk gedung ini.
                    </p>
                  </div>
                </div>
              ) : (
                /* Hasil Rekomendasi Lengkap yang Sudah Bersih & Rapi */
                <>
                  {/* RINGKASAN REKOMENDASI GEDUNG */}
                  <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 rounded-2xl p-4 sm:p-5 text-white shadow-md border border-emerald-800/50 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base sm:text-lg font-bold text-white break-words">
                          {diagnosticResult.namaGedung || 'Gedung Klien'}
                        </h3>
                        <p className="text-xs text-emerald-200/80 mt-0.5">
                          {diagnosticResult.segmen} • {formData.hariAktif} ({formData.jamOperasional} Jam/Hari)
                        </p>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${
                          diagnosticResult.surveyType === 'NEW_CUSTOMER'
                            ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                            : 'bg-teal-500/20 text-teal-200 border-teal-400/40'
                        }`}
                      >
                        {diagnosticResult.surveyType === 'NEW_CUSTOMER'
                          ? 'Pelanggan Baru'
                          : 'Pembaruan Kontrak'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-800/50">
                      <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
                        <span className="text-[10px] text-emerald-300 block">Total Solusi Disarankan</span>
                        <span className="text-xl font-extrabold text-white">
                          {diagnosticResult.totalUnitRekomendasi} Produk
                        </span>
                      </div>
                      <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
                        <span className="text-[10px] text-emerald-300 block">Karakteristik Pipa</span>
                        <span className="text-xs font-bold text-emerald-100">
                          {formData.kondisiPipa === 'PIPA_MANUAL'
                            ? 'Pipa Luar (Bisa Dibor)'
                            : 'Pipa Tanam / Marmer'}
                        </span>
                      </div>
                    </div>

                    {diagnosticResult.sprayerIntervalMinutes && (
                      <div className="p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-700/60 text-xs text-cyan-200 flex items-center justify-between">
                        <span>Pengaturan Semprot Otomatis:</span>
                        <strong className="text-white bg-cyan-800/80 px-2 py-0.5 rounded-md font-mono text-xs">
                          Tiap {diagnosticResult.sprayerIntervalMinutes} Menit
                        </strong>
                      </div>
                    )}
                  </div>

                  {/* KONTROL PILIHAN AREA (DROPDOWN LIST & AKORDEON) */}
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 flex-1">
                      <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 shrink-0">
                        <Filter className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                        Pilih Area:
                      </span>
                      <select
                        value={selectedResultArea}
                        onChange={(e) => handleSelectResultArea(e.target.value)}
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-white focus:bg-white focus:border-emerald-600 outline-none cursor-pointer transition shadow-xs"
                      >
                        <option value="ALL">
                          Semua Area ({diagnosticResult.totalUnitRekomendasi} Unit Disarankan)
                        </option>
                        {renderedAreaGroups.map((g) => (
                          <option key={g.areaId} value={g.areaId}>
                            {g.areaTitle} ({g.units.length} Unit)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* DAFTAR PRODUK BERDASARKAN 4 AREA GEDUNG (DROPDOWN ACCORDION) */}
                  <div className="space-y-3">
                    {filteredAreaGroups.map((group) => {
                      const styleInfo = getAreaHeaderBadge(group.areaId);
                      const GroupIcon = styleInfo.icon;
                      const isAreaOpen = expandedResultAreas[group.areaId] !== false;

                      return (
                        <div
                          key={group.areaId}
                          className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden transition-all duration-200"
                        >
                          {/* TOMBOL DROPDOWN AREA */}
                          <button
                            type="button"
                            onClick={() => toggleResultAreaAccordion(group.areaId)}
                            className={`w-full bg-gradient-to-r ${styleInfo.bgGradient} px-4 py-3 flex items-center justify-between text-left hover:brightness-95 transition cursor-pointer select-none`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className={`p-1.5 rounded-lg ${styleInfo.badgeBg}`}>
                                <GroupIcon className="h-4 w-4" />
                              </div>
                              <div>
                                <span
                                  className={`text-xs font-extrabold ${styleInfo.textColor} uppercase tracking-wider block`}
                                >
                                  {group.areaTitle} ({group.units.length} Unit)
                                </span>
                                <p className="text-[10px] text-slate-600 mt-0.5 line-clamp-1">
                                  {group.areaFokus}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${styleInfo.badgeBg}`}
                              >
                                {styleInfo.tag}
                              </span>
                              <ChevronDown
                                className={`h-4 w-4 text-slate-600 transition-transform duration-200 ${
                                  isAreaOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </div>
                          </button>

                          {/* KONTEN UNIT (MUNCUL SAAT DROPDOWN TERBUKA) */}
                          {isAreaOpen && (
                            <div className="p-3.5 space-y-3 border-t border-slate-200/80 bg-white">
                              {group.units.map((unit) => (
                                <div
                                  key={unit.id}
                                  className="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 bg-slate-50/60 transition space-y-2 text-xs"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <span className="font-extrabold text-slate-900 text-xs sm:text-sm block">
                                        {unit.namaSpesifikAlat || unit.namaUnit}
                                      </span>
                                      <span className="text-[11px] font-semibold text-slate-500">
                                        Kode Alat: {unit.kodeUnit}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getHierarchyBadge(
                                          unit.hierarchy
                                        )}`}
                                      >
                                        {unit.hierarchyLabel || 'Produk Utama'}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                        Cocok {unit.matchScore}%
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200 flex items-center gap-1">
                                      <MapPin className="h-3 w-3 text-emerald-600" />
                                      Posisi: {unit.posisiSpesifik || unit.namaArea}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-slate-200 text-slate-700">
                                      Kebutuhan: {unit.estimasiUnit}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-slate-200 text-slate-600">
                                      {unit.keteranganTipe}
                                    </span>
                                  </div>

                                  {unit.catatanKhusus && (
                                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-medium flex items-start gap-1.5">
                                      <Info className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                      <span>{unit.catatanKhusus}</span>
                                    </div>
                                  )}

                                  <div className="space-y-1.5 pt-1 text-[11px]">
                                    <p className="text-slate-600">
                                      <strong className="text-slate-800">Petunjuk Pemasangan:</strong>{' '}
                                      {unit.petunjukPemasangan}
                                    </p>
                                    <p className="text-emerald-950 bg-emerald-50/90 p-2 rounded-lg border border-emerald-100">
                                      <strong className="text-emerald-800">Keunggulan untuk Gedung:</strong>{' '}
                                      {unit.keunggulanGedung}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* TOMBOL AKSI SIMPAN */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      className="w-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold py-3 px-4 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 text-xs sm:text-sm"
                    >
                      <Save className="h-4 w-4 text-emerald-700" />
                      <span>Simpan Hasil Survei Ini</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* ----------------------------------------------------------- */
          /* TAB 2: DATA SURVEI TERSIMPAN                               */
          /* ----------------------------------------------------------- */
          <div className="space-y-5">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama gedung atau alamat..."
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <select
                  value={filterSegmen}
                  onChange={(e) => setFilterSegmen(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white outline-none focus:border-emerald-600 font-medium"
                >
                  <option value="ALL">Semua Segmen</option>
                  <optgroup label="13 Market Segments (Resmi EcoCare)">
                    <option value="Bank & Finance (BAF)">Bank & Finance (BAF)</option>
                    <option value="Commercial Office (COF)">Commercial Office (COF)</option>
                    <option value="Commercial Building (COB)">Commercial Building (COB)</option>
                    <option value="Hospital & Clinic (HOC)">Hospital & Clinic (HOC)</option>
                    <option value="Education (EDS)">Education (EDS)</option>
                    <option value="Hotel, Motel, Inn (HMI)">Hotel, Motel, Inn (HMI)</option>
                    <option value="Shopping Mall (SHM)">Shopping Mall (SHM)</option>
                    <option value="Restaurant & Entertainment (REN)">Restaurant & Entertainment (REN)</option>
                    <option value="Recreation / Health Club (RHC)">Recreation / Health Club (RHC)</option>
                    <option value="Manufacture & Industrial (MAI)">Manufacture & Industrial (MAI)</option>
                    <option value="Government / Institutions (GOI)">Government / Institutions (GOI)</option>
                    <option value="Public Religion (POR)">Public Religion (POR)</option>
                    <option value="Other (OTH)">Other (OTH)</option>
                  </optgroup>
                  <optgroup label="5 Kelompok Kebutuhan Customer">
                    <option value="Corporate & Financial">Corporate & Financial (BAF, COF, COB)</option>
                    <option value="Healthcare & Education">Healthcare & Education (HOC, EDS)</option>
                    <option value="Hospitality & Lifestyle">Hospitality & Lifestyle (HMI, REN, SHM, RHC)</option>
                    <option value="Industrial & Institutional">Industrial & Institutional (MAI, GOI, POR)</option>
                    <option value="Other">Other (OTH - Khusus)</option>
                  </optgroup>
                </select>
              </div>

              <div className="text-xs text-slate-500 font-medium">
                Total Tersimpan: <strong>{savedRecords.length} Data Gedung</strong>
              </div>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-50 border border-emerald-100 p-2.5 flex items-center justify-center shadow-sm">
                  <Image
                    src="/hycare-icon.png"
                    alt="Hycare"
                    width={48}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Belum Ada Data Survei Hycare Tersimpan
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  Isi data di form survei lalu klik tombol <strong>&ldquo;Simpan Hasil Survei Ini&rdquo;</strong> untuk menyimpan data hasil kunjungan gedung ke riwayat Hycare.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('survey')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition"
                >
                  <span>Mulai Isi Form Survei</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] text-slate-400 font-medium">
                            Tersimpan: {new Date(rec.createdAtUtc).toLocaleString('id-ID')}
                          </span>
                          <h4 className="text-base font-bold text-slate-900">
                            {rec.input.namaGedung}
                          </h4>
                          <p className="text-xs text-slate-500">
                            {rec.input.alamatLokasi || 'Alamat tidak diisi'} • {rec.input.segmen}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                          {rec.result.totalUnitRekomendasi} Produk
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        <div>
                          <span className="text-slate-500 font-semibold">Tipe Pipa: </span>
                          <strong className="text-slate-800">
                            {rec.input.kondisiPipa === 'PIPA_MANUAL' ? 'Pipa Luar (Bisa Dibor)' : 'Pipa Tanam / Marmer'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500 font-semibold">Kebutuhan Sabun: </span>
                          <span className="text-slate-800">
                            {rec.input.tipeWastafel === 'TRAFIK_PADAT' ? 'Traffic Tinggi' : 'Hemat Air & Ramah Lingkungan'}
                          </span>
                        </div>
                        {rec.input.kondisiLobi !== 'NONE' && (
                          <div>
                            <span className="text-slate-500 font-semibold">Pengharum Lobi: </span>
                            <span className="text-teal-800 font-medium">
                              {rec.input.kondisiLobi === 'HVAC_LUAS' ? 'Tersambung AC Sentral (HVAC)' : 'Unit Berdiri Sendiri (Stand Alone)'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleLoadRecord(rec)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Buka & Edit Kembali</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(rec.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ------------------------------------------------------------- */}
      {/* MODAL: RINGKASAN PENAWARAN (QUOTATION)                        */}
      {/* ------------------------------------------------------------- */}
      {isQuotationModalOpen && diagnosticResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden space-y-4">
            <div className="bg-gradient-to-r from-emerald-900 to-teal-900 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                  <Image
                    src="/hycare-icon.png"
                    alt="Hycare"
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-base">Ringkasan Penawaran Layanan (Hycare Quotation)</h3>
                  <p className="text-xs text-emerald-200/80">
                    Daftar rekomendasi produk Hycare siap diajukan untuk penawaran harga
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuotationModalOpen(false)}
                className="text-white/80 hover:text-white text-xl font-bold p-1 leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span>{diagnosticResult.namaGedung}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-200 text-emerald-900">
                    {diagnosticResult.segmen}
                  </span>
                </div>
                <p className="text-xs text-emerald-800">
                  Rekomendasi telah disesuaikan dengan kebutuhan fasilitas dan siap dilanjutkan ke pembuatan surat penawaran harga.
                </p>
              </div>

              <div>
                <span className="font-bold text-slate-800 block mb-1">
                  Daftar Produk yang Direkomendasikan ({diagnosticResult.totalUnitRekomendasi} Produk Berdasarkan Area):
                </span>
                <div className="max-h-56 overflow-y-auto space-y-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                  {(diagnosticResult.areaGroups && diagnosticResult.areaGroups.length > 0
                    ? diagnosticResult.areaGroups
                    : [
                        {
                          areaId: 'AREA_1_TOILET' as const,
                          areaNumber: 1,
                          areaTitle: 'Area 1: Toilet dan Kamar Mandi',
                          areaFokus: 'Fasilitas Sanitasi Utama',
                          units: diagnosticResult.kategori1_Restroom || [],
                        },
                        {
                          areaId: 'AREA_2_LOBBY' as const,
                          areaNumber: 2,
                          areaTitle: 'Area 2: Pintu Masuk dan Lobi Utama',
                          areaFokus: 'Kesan Pertama & Lobi',
                          units: (diagnosticResult.kategori3_SmartScenting || []).filter(
                            (u) => u.kodeUnit.includes('B5000') || u.kodeUnit.includes('D300')
                          ),
                        },
                        {
                          areaId: 'AREA_3_CORRIDOR' as const,
                          areaNumber: 3,
                          areaTitle: 'Area 3: Koridor, Lift, dan Ruang Rapat',
                          areaFokus: 'Koridor, Lift & Meeting Room',
                          units: (diagnosticResult.kategori2_Secondary || []).filter(
                            (u) =>
                              !u.kodeUnit.includes('EFL') && !u.kodeUnit.includes('EDM-Kitchen')
                          ),
                        },
                        {
                          areaId: 'AREA_4_PANTRY' as const,
                          areaNumber: 4,
                          areaTitle: 'Area 4: Dapur, Kantin, dan Pantry',
                          areaFokus: 'Dapur & Pantry Staf',
                          units: (diagnosticResult.kategori2_Secondary || []).filter(
                            (u) =>
                              u.kodeUnit.includes('EFL') || u.kodeUnit.includes('EDM-Kitchen')
                          ),
                        },
                      ]
                  )
                    .filter((g) => g.units.length > 0)
                    .map((group) => (
                      <div key={group.areaId} className="space-y-1">
                        <div className="text-[11px] font-bold text-emerald-950 uppercase tracking-wide bg-emerald-100/70 px-2 py-0.5 rounded">
                          {group.areaTitle}
                        </div>
                        {group.units.map((unit, idx) => (
                          <div
                            key={idx}
                            className="flex items-start justify-between py-1.5 px-2 bg-white rounded-lg border border-slate-200/80 gap-2"
                          >
                            <div>
                              <span className="font-bold text-slate-900 block">
                                {unit.namaSpesifikAlat || unit.namaUnit}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                📍 {unit.posisiSpesifik || unit.namaArea}
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-emerald-800 font-bold block">
                                {unit.estimasiUnit}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {unit.hierarchyLabel || 'Produk'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                </div>
              </div>

              {/* ONNX Model Info Badge */}
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  Format Model: <strong>ONNX Portable (Zero-Server In-Browser)</strong>
                </span>
                <a
                  href="/models/ecocare_hygiene_model.onnx"
                  download="ecocare_hygiene_model.onnx"
                  className="font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh ONNX</span>
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCopyCleanSummary}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-1.5 text-xs"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span>Rangkuman Berhasil Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Salin Format Pesan / Email</span>
                    </>
                  )}
                </button>

                <a
                  href="https://pricing.ecocare.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-gradient-to-r from-emerald-800 to-teal-800 hover:from-emerald-900 hover:to-teal-900 text-white font-bold py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-1.5 text-xs text-center"
                >
                  <span>Buka Sistem Penawaran</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
