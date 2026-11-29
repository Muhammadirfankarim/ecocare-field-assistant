// src/components/FloorSurveyBuilder.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  Copy,
  Layers,
  Minus,
  Plus,
  Sparkles,
  Split,
  Trash2,
  Check,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BuildingFloorSurvey,
  FloorOption,
  RoomCategory,
  RoomDiagnosticParams,
  SpecialFloorCode,
  SurveyLocationRow,
  ToiletSubZone,
} from '@/types/floorSurvey';
import {
  ECOCARE_UNIT_CATALOG,
  formatDisplayLocation,
  ROOM_TEMPLATE_BY_CATEGORY,
  ROOM_TEMPLATES,
  SPECIAL_FLOOR_METADATA,
  TOILET_SUBZONE_LABEL_MAP,
  TOILET_SUBZONE_OPTIONS,
  UNIT_CATEGORY_META,
  UNIT_SPEC_BY_ID,
} from '@/lib/ecocareCatalog';
import {
  buildFloorOptions,
  getRowTotalUnits,
  parseTypedFloorInput,
  sortSurveyLocations,
} from '@/lib/floorSurveySchema';
import { createDefaultDiagnosticParams } from '@/lib/roomDiagnosticEngine';
import { triggerHaptic } from '@/lib/nativeBridge';
import RoomDiagnosticPanel from './RoomDiagnosticPanel';

export interface FloorSurveyBuilderProps {
  survey: BuildingFloorSurvey;
  selectedFloorKey: string;
  onSelectFloorKey: (floorKey: string) => void;
  onUpdateSurvey: (
    updater: (prev: BuildingFloorSurvey) => BuildingFloorSurvey
  ) => void;
}

function makeLocationId(): string {
  return `LOC-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

export default function FloorSurveyBuilder({
  survey,
  selectedFloorKey,
  onSelectFloorKey,
  onUpdateSurvey,
}: FloorSurveyBuilderProps) {
  const [selectedRoomCategory, setSelectedRoomCategory] =
    useState<RoomCategory>('LOBBY');
  const [customDetailName, setCustomDetailName] = useState<string>('');
  const [selectedToiletZones, setSelectedToiletZones] = useState<
    ToiletSubZone[]
  >(['MEN_ROOM', 'WOMEN_ROOM']);
  const [showSpecialFloorPicker, setShowSpecialFloorPicker] =
    useState<boolean>(false);
  const [copySourceFloorKey, setCopySourceFloorKey] = useState<string>('');
  const [splittingLocId, setSplittingLocId] = useState<string | null>(null);
  const [splitTargetZones, setSplitTargetZones] = useState<ToiletSubZone[]>([
    'MEN_ROOM',
    'WOMEN_ROOM',
    'DISABILITY_ROOM',
  ]);
  const [unitPickerFilter, setUnitPickerFilter] = useState<
    Record<string, string>
  >({});
  const [sopFeedback, setSopFeedback] = useState<{
    locId: string;
    message: string;
  } | null>(null);
  const [expandedDiagnosticIds, setExpandedDiagnosticIds] = useState<
    Record<string, boolean>
  >({});

  const floorOptions = useMemo(
    () => buildFloorOptions(survey.totalFloors, survey.includeSpecialFloors),
    [survey.totalFloors, survey.includeSpecialFloors]
  );

  // Pastikan floorKey aktif selalu valid terhadap daftar lantai saat jumlah lantai berubah
  const activeFloorOption: FloorOption = useMemo(() => {
    const found = floorOptions.find((f) => f.floorKey === selectedFloorKey);
    if (found) return found;
    return (
      floorOptions.find((f) => f.floorKey === 'F1') ||
      floorOptions[0] || {
        floorKey: 'F1',
        floorNumber: 1,
        floorLabel: 'Lantai 1',
        shortLabel: 'Lt. 1',
        isSpecial: false,
      }
    );
  }, [floorOptions, selectedFloorKey]);

  const [floorInputText, setFloorInputText] = useState<string>(() =>
    activeFloorOption.isSpecial
      ? activeFloorOption.floorKey
      : String(activeFloorOption.floorNumber)
  );
  const [floorInputInvalid, setFloorInputInvalid] = useState<boolean>(false);
  const isFloorInputFocusedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isFloorInputFocusedRef.current) {
      setFloorInputText(
        activeFloorOption.isSpecial
          ? activeFloorOption.floorKey
          : String(activeFloorOption.floorNumber)
      );
      setFloorInputInvalid(false);
    }
  }, [
    activeFloorOption.floorKey,
    activeFloorOption.floorNumber,
    activeFloorOption.isSpecial,
  ]);

  const handleFloorTextChange = (val: string) => {
    setFloorInputText(val);
    const trimmed = val.trim();
    if (!trimmed) {
      setFloorInputInvalid(false);
      return;
    }

    const parsed = parseTypedFloorInput(trimmed);
    if (!parsed) {
      setFloorInputInvalid(true);
      return;
    }

    setFloorInputInvalid(false);
    if (parsed.isSpecial && parsed.specialCode) {
      const code = parsed.specialCode;
      if (!survey.includeSpecialFloors.includes(code)) {
        onUpdateSurvey((prev) =>
          prev.includeSpecialFloors.includes(code)
            ? prev
            : {
                ...prev,
                includeSpecialFloors: [...prev.includeSpecialFloors, code],
              }
        );
      }
      onSelectFloorKey(code);
    } else {
      if (parsed.floorNumber > survey.totalFloors) {
        onUpdateSurvey((prev) => ({
          ...prev,
          totalFloors: Math.max(
            prev.totalFloors,
            Math.min(200, parsed.floorNumber)
          ),
        }));
      }
      onSelectFloorKey(parsed.floorKey);
    }
  };

  const commitFloorInputNormalization = () => {
    isFloorInputFocusedRef.current = false;
    setFloorInputInvalid(false);
    setFloorInputText(
      activeFloorOption.isSpecial
        ? activeFloorOption.floorKey
        : String(activeFloorOption.floorNumber)
    );
  };

  const floorStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { locationCount: number; unitCount: number; floorLabel: string; shortLabel: string; floorNumber: number }
    >();
    for (const loc of survey.locations) {
      const existing = map.get(loc.floorKey) || {
        locationCount: 0,
        unitCount: 0,
        floorLabel: loc.floorLabel,
        shortLabel:
          SPECIAL_FLOOR_METADATA[loc.floorKey as SpecialFloorCode]?.shortLabel ||
          `Lt. ${loc.floorNumber}`,
        floorNumber: loc.floorNumber,
      };
      existing.locationCount += 1;
      existing.unitCount += getRowTotalUnits(loc);
      map.set(loc.floorKey, existing);
    }
    return map;
  }, [survey.locations]);

  const populatedFloors = useMemo(() => {
    return Array.from(floorStatsMap.entries())
      .map(([floorKey, stats]) => ({ floorKey, ...stats }))
      .sort((a, b) => a.floorNumber - b.floorNumber);
  }, [floorStatsMap]);

  const activeFloorLocations = useMemo(() => {
    return sortSurveyLocations(
      survey.locations.filter((l) => l.floorKey === activeFloorOption.floorKey)
    );
  }, [survey.locations, activeFloorOption.floorKey]);

  const activeTemplate = ROOM_TEMPLATE_BY_CATEGORY[selectedRoomCategory];

  const handleToggleSpecialFloor = (code: SpecialFloorCode) => {
    onUpdateSurvey((prev) => {
      const exists = prev.includeSpecialFloors.includes(code);
      const nextSpecial = exists
        ? prev.includeSpecialFloors.filter((c) => c !== code)
        : [...prev.includeSpecialFloors, code];
      return {
        ...prev,
        includeSpecialFloors: nextSpecial,
      };
    });
    if (!survey.includeSpecialFloors.includes(code)) {
      onSelectFloorKey(code);
    }
  };

  const toggleToiletZoneSelection = (zone: ToiletSubZone) => {
    setSelectedToiletZones((prev) => {
      if (prev.includes(zone)) {
        return prev.length > 1 ? prev.filter((z) => z !== zone) : prev;
      }
      return [...prev, zone];
    });
  };

  const handleAddLocation = () => {
    const now = new Date().toISOString();
    const baseName =
      selectedRoomCategory === 'CUSTOM'
        ? customDetailName.trim() || 'RUANGAN KHUSUS'
        : activeTemplate.defaultName;
    const detail =
      selectedRoomCategory === 'CUSTOM' ? '' : customDetailName.trim();

    const maxSort = activeFloorLocations.reduce(
      (max, l) => Math.max(max, l.sortOrder),
      0
    );

    const newRows: SurveyLocationRow[] = [];

    if (selectedRoomCategory === 'TOILET') {
      const zonesToCreate: ToiletSubZone[] =
        selectedToiletZones.length > 0 ? selectedToiletZones : ['GENERAL'];

      zonesToCreate.forEach((zone, idx) => {
        const subZoneLabel =
          zone !== 'GENERAL' ? TOILET_SUBZONE_LABEL_MAP[zone] : '';
        newRows.push({
          id: makeLocationId(),
          floorKey: activeFloorOption.floorKey,
          floorNumber: activeFloorOption.floorNumber,
          floorLabel: activeFloorOption.floorLabel,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          customDetailName: detail,
          subZone: zone,
          subZoneLabel,
          displayLocation: formatDisplayLocation(
            'TOILET',
            detail,
            zone,
            subZoneLabel
          ),
          units: {},
          notes: '',
          diagnosticParams: createDefaultDiagnosticParams(
            'TOILET',
            zone,
            survey.segmen
          ),
          sortOrder: maxSort + idx + 1,
          updatedAtUtc: now,
        });
      });
    } else {
      newRows.push({
        id: makeLocationId(),
        floorKey: activeFloorOption.floorKey,
        floorNumber: activeFloorOption.floorNumber,
        floorLabel: activeFloorOption.floorLabel,
        roomCategory: selectedRoomCategory,
        roomName: baseName,
        customDetailName: detail,
        subZone: 'GENERAL',
        subZoneLabel: '',
        displayLocation: formatDisplayLocation(baseName, detail, 'GENERAL', ''),
        units: {},
        notes: '',
        diagnosticParams: createDefaultDiagnosticParams(
          selectedRoomCategory,
          'GENERAL',
          survey.segmen
        ),
        sortOrder: maxSort + 1,
        updatedAtUtc: now,
      });
    }

    onUpdateSurvey((prev) => ({
      ...prev,
      locations: [...prev.locations, ...newRows],
    }));

    // Buka otomatis panel Parameter SOP untuk ruangan yang baru ditambahkan
    setExpandedDiagnosticIds((prev) => {
      const next = { ...prev };
      for (const row of newRows) {
        next[row.id] = true;
      }
      return next;
    });

    setCustomDetailName('');
    void triggerHaptic('light');
  };

  const handleCopyFromFloor = () => {
    if (!copySourceFloorKey || copySourceFloorKey === activeFloorOption.floorKey) {
      return;
    }
    const sourceRows = sortSurveyLocations(
      survey.locations.filter((l) => l.floorKey === copySourceFloorKey)
    );
    if (sourceRows.length === 0) return;

    const now = new Date().toISOString();
    const maxSort = activeFloorLocations.reduce(
      (max, l) => Math.max(max, l.sortOrder),
      0
    );

    const clonedRows: SurveyLocationRow[] = sourceRows.map((src, idx) => ({
      ...src,
      id: makeLocationId(),
      floorKey: activeFloorOption.floorKey,
      floorNumber: activeFloorOption.floorNumber,
      floorLabel: activeFloorOption.floorLabel,
      units: { ...src.units },
      sortOrder: maxSort + idx + 1,
      updatedAtUtc: now,
    }));

    onUpdateSurvey((prev) => ({
      ...prev,
      locations: [...prev.locations, ...clonedRows],
    }));
    setCopySourceFloorKey('');
    void triggerHaptic('success');
  };

  const handleSetUnitQty = (locId: string, unitId: string, qty: number) => {
    const safeQty = Math.max(0, Math.min(9999, Math.floor(Number(qty) || 0)));
    const now = new Date().toISOString();

    onUpdateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.map((loc) => {
        if (loc.id !== locId) return loc;
        const nextUnits = { ...loc.units };
        if (safeQty <= 0) {
          delete nextUnits[unitId];
        } else {
          nextUnits[unitId] = safeQty;
        }
        return {
          ...loc,
          units: nextUnits,
          updatedAtUtc: now,
        };
      }),
    }));
  };

  const handleUpdateLocationText = (
    locId: string,
    patch: { customDetailName?: string; subZone?: ToiletSubZone; notes?: string }
  ) => {
    const now = new Date().toISOString();
    onUpdateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.map((loc) => {
        if (loc.id !== locId) return loc;
        const nextDetail =
          patch.customDetailName !== undefined
            ? patch.customDetailName
            : loc.customDetailName;
        const nextSubZone =
          patch.subZone !== undefined ? patch.subZone : loc.subZone;
        const nextSubZoneLabel =
          nextSubZone !== 'GENERAL' ? TOILET_SUBZONE_LABEL_MAP[nextSubZone] : '';
        const nextDisplay = formatDisplayLocation(
          loc.roomName,
          nextDetail,
          nextSubZone,
          nextSubZoneLabel
        );
        return {
          ...loc,
          customDetailName: nextDetail,
          subZone: nextSubZone,
          subZoneLabel: nextSubZoneLabel,
          displayLocation: nextDisplay,
          notes: patch.notes !== undefined ? patch.notes : loc.notes,
          updatedAtUtc: now,
        };
      }),
    }));
  };

  const handleUpdateDiagnosticParams = (
    locId: string,
    nextParams: RoomDiagnosticParams
  ) => {
    const now = new Date().toISOString();
    onUpdateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.map((item) =>
        item.id === locId
          ? { ...item, diagnosticParams: nextParams, updatedAtUtc: now }
          : item
      ),
    }));
  };

  const handleApplyDiagnosticRecommendation = (
    loc: SurveyLocationRow,
    recommendedUnits: Record<string, number>,
    autoNotes: string | null
  ) => {
    const now = new Date().toISOString();
    onUpdateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.map((item) => {
        if (item.id !== loc.id) return item;
        const nextNotes =
          autoNotes && autoNotes.trim().length > 0
            ? autoNotes
            : item.notes;
        return {
          ...item,
          units: { ...recommendedUnits },
          notes: nextNotes,
          updatedAtUtc: now,
        };
      }),
    }));

    const totalApplied = Object.values(recommendedUnits).reduce(
      (sum, n) => sum + n,
      0
    );
    setSopFeedback({
      locId: loc.id,
      message: `Rekomendasi SOP standar (${totalApplied} unit) telah diterapkan ke ${loc.displayLocation}. Anda tetap bisa menyesuaikan angkanya secara manual di bawah.`,
    });
    setTimeout(() => {
      setSopFeedback((curr) => (curr?.locId === loc.id ? null : curr));
    }, 5500);
    void triggerHaptic('success');
  };

  const handleSplitToiletRow = (loc: SurveyLocationRow) => {
    if (splitTargetZones.length === 0) return;
    const now = new Date().toISOString();

    const expandedRows: SurveyLocationRow[] = splitTargetZones.map(
      (zone, idx) => {
        const subZoneLabel =
          zone !== 'GENERAL' ? TOILET_SUBZONE_LABEL_MAP[zone] : '';
        // Salin unit yang relevan (misal LCD / Scent Air / ESD) ke sub-zona hasil pemecahan
        const clonedUnits: Record<string, number> = {};
        for (const [unitId, qty] of Object.entries(loc.units)) {
          if (qty <= 0) continue;
          // Aturan SOP: Sanitary Bin (ESBD/ESB) tidak dimasukkan ke Men Room
          if (zone === 'MEN_ROOM' && (unitId === 'ESBD' || unitId === 'ESB')) {
            continue;
          }
          // Aturan SOP: Urinal Screen / EST urinoir tidak dipaksa ke Women Room jika ada unit lain
          if (zone === 'WOMEN_ROOM' && unitId === 'URINAL_SCREEN') {
            continue;
          }
          clonedUnits[unitId] = qty;
        }
        return {
          id: idx === 0 ? loc.id : makeLocationId(),
          floorKey: loc.floorKey,
          floorNumber: loc.floorNumber,
          floorLabel: loc.floorLabel,
          roomCategory: 'TOILET',
          roomName: 'TOILET',
          customDetailName: loc.customDetailName,
          subZone: zone,
          subZoneLabel,
          displayLocation: formatDisplayLocation(
            'TOILET',
            loc.customDetailName,
            zone,
            subZoneLabel
          ),
          units: clonedUnits,
          notes: loc.notes,
          diagnosticParams: createDefaultDiagnosticParams(
            'TOILET',
            zone,
            survey.segmen
          ),
          sortOrder: loc.sortOrder + idx * 0.1,
          updatedAtUtc: now,
        };
      }
    );

    onUpdateSurvey((prev) => {
      const idx = prev.locations.findIndex((item) => item.id === loc.id);
      if (idx === -1) return prev;
      const next = [...prev.locations];
      next.splice(idx, 1, ...expandedRows);
      // Normalisasi ulang sortOrder integer pada lantai tersebut
      let counter = 1;
      return {
        ...prev,
        locations: next.map((row) =>
          row.floorKey === loc.floorKey
            ? { ...row, sortOrder: counter++ }
            : row
        ),
      };
    });

    setSplittingLocId(null);
    void triggerHaptic('success');
  };

  const handleDuplicateLocation = (loc: SurveyLocationRow) => {
    const now = new Date().toISOString();
    const maxSort = activeFloorLocations.reduce(
      (max, l) => Math.max(max, l.sortOrder),
      0
    );
    const cloned: SurveyLocationRow = {
      ...loc,
      id: makeLocationId(),
      customDetailName: loc.customDetailName
        ? `${loc.customDetailName} (2)`
        : '2',
      displayLocation: formatDisplayLocation(
        loc.roomName,
        loc.customDetailName ? `${loc.customDetailName} (2)` : '2',
        loc.subZone,
        loc.subZoneLabel
      ),
      units: { ...loc.units },
      sortOrder: maxSort + 1,
      updatedAtUtc: now,
    };
    onUpdateSurvey((prev) => ({
      ...prev,
      locations: [...prev.locations, cloned],
    }));
  };

  const handleDeleteLocation = (locId: string) => {
    onUpdateSurvey((prev) => ({
      ...prev,
      locations: prev.locations.filter((l) => l.id !== locId),
    }));
    void triggerHaptic('light');
  };

  return (
    <div className="space-y-4">
      {/* =================================================================== */}
      {/* PANEL 1: PEMILIHAN LANTAI (DROPDOWN 1..N + QUICK JUMP CHIPS)        */}
      {/* =================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-800 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Pendataan Survei per Lantai
              </h2>
              <p className="text-xs text-slate-500">
                Pilih nomor lantai (1–{survey.totalFloors}), lalu tambahkan ruangan &amp; unit EcoCare di lantai tersebut
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSpecialFloorPicker((v) => !v)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-semibold text-slate-700 transition"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-700" />
            <span>Lantai Khusus (B1 / GF / MZ)</span>
          </button>
        </div>

        {/* Picker Lantai Khusus */}
        {showSpecialFloorPicker && (
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <span className="text-[11px] font-bold text-emerald-950 block">
              Aktifkan lantai khusus agar muncul di dropdown:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SPECIAL_FLOOR_METADATA) as SpecialFloorCode[]).map(
                (code) => {
                  const meta = SPECIAL_FLOOR_METADATA[code];
                  const active = survey.includeSpecialFloors.includes(code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleToggleSpecialFloor(code)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1 ${
                        active
                          ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{meta.floorLabel}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* Input Ketik Langsung Nomor Lantai + Dropdown Opsional + Salin Lantai */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-7">
            <label
              htmlFor="hycare-floor-type-input"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Ketik atau Pilih Lantai *
            </label>
            <div className="flex gap-2 items-stretch">
              <div className="relative flex-1 min-w-[140px]">
                <input
                  id="hycare-floor-type-input"
                  type="text"
                  list="hycare-floor-datalist"
                  value={floorInputText}
                  onFocus={(e) => {
                    isFloorInputFocusedRef.current = true;
                    e.currentTarget.select();
                  }}
                  onChange={(e) => handleFloorTextChange(e.target.value)}
                  onBlur={commitFloorInputNormalization}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitFloorInputNormalization();
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="Ketik: 1, 26, GF, B1..."
                  className={`w-full rounded-xl border-2 px-3.5 py-2.5 pr-24 text-sm font-extrabold outline-none transition ${
                    floorInputInvalid
                      ? 'border-amber-500 bg-amber-50/40 text-amber-950 focus:ring-2 focus:ring-amber-400/20'
                      : 'border-emerald-600/70 bg-emerald-50/30 text-slate-900 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-500/20'
                  }`}
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-extrabold">
                  {activeFloorOption.floorLabel}
                </span>
                <datalist id="hycare-floor-datalist">
                  {floorOptions.map((opt) => (
                    <option
                      key={opt.floorKey}
                      value={opt.isSpecial ? opt.floorKey : String(opt.floorNumber)}
                      label={opt.floorLabel}
                    />
                  ))}
                </datalist>
              </div>

              <select
                aria-label="Pilih lantai dari daftar"
                value={activeFloorOption.floorKey}
                onChange={(e) => onSelectFloorKey(e.target.value)}
                className="w-36 sm:w-44 rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-bold text-slate-700 focus:border-emerald-700 outline-none cursor-pointer"
              >
                {floorOptions.map((opt) => {
                  const stats = floorStatsMap.get(opt.floorKey);
                  const suffix = stats
                    ? ` (✓ ${stats.unitCount} unit)`
                    : '';
                  return (
                    <option key={opt.floorKey} value={opt.floorKey}>
                      {opt.floorLabel}
                      {suffix}
                    </option>
                  );
                })}
              </select>
            </div>
            {floorInputInvalid && (
              <p className="mt-1 text-[10px] font-semibold text-amber-700">
                Masukkan angka 1–200 atau kode lantai khusus (B3, B2, B1, LG, GF, MZ, RF).
              </p>
            )}
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Salin Ruangan dari Lantai Lain (Opsional)
            </label>
            <div className="flex gap-1.5">
              <select
                value={copySourceFloorKey}
                onChange={(e) => setCopySourceFloorKey(e.target.value)}
                disabled={populatedFloors.length === 0}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-600 disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">
                  {populatedFloors.length === 0
                    ? 'Belum ada lantai lain terdata'
                    : 'Pilih lantai sumber...'}
                </option>
                {populatedFloors
                  .filter((f) => f.floorKey !== activeFloorOption.floorKey)
                  .map((f) => (
                    <option key={f.floorKey} value={f.floorKey}>
                      {f.floorLabel} ({f.locationCount} lok · {f.unitCount} unit)
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleCopyFromFloor}
                disabled={!copySourceFloorKey}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition inline-flex items-center gap-1 shrink-0"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Salin</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick-Jump Chips untuk lantai yang sudah terdata */}
        {populatedFloors.length > 0 && (
          <div className="pt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">
              Lantai Terdata:
            </span>
            {populatedFloors.map((pf) => {
              const isSelected = pf.floorKey === activeFloorOption.floorKey;
              return (
                <button
                  key={pf.floorKey}
                  type="button"
                  onClick={() => onSelectFloorKey(pf.floorKey)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                      : 'bg-emerald-50/80 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <span>{pf.shortLabel}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isSelected
                        ? 'bg-emerald-900/60 text-emerald-100'
                        : 'bg-white text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {pf.unitCount} unit
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* PANEL 2: TAMBAH RUANGAN / ZONA SOP DI LANTAI AKTIF                  */}
      {/* =================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-xs font-extrabold">
              {activeFloorOption.floorLabel}
            </span>
            <span>Tambah Ruangan / Titik Lokasi</span>
          </h3>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Bisa detail hingga nama ruang &amp; zona toilet (Men/Women/Disabilitas)
          </span>
        </div>

        {/* Grid Pilihan Tipe Ruangan */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
          {ROOM_TEMPLATES.map((tpl) => {
            const active = selectedRoomCategory === tpl.roomCategory;
            return (
              <button
                key={tpl.roomCategory}
                type="button"
                onClick={() => setSelectedRoomCategory(tpl.roomCategory)}
                className={`px-2.5 py-2 rounded-xl border text-left text-xs font-semibold transition ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/30 shadow-2xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="block truncate">{tpl.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Input Nama Ruangan Spesifik + Sub-Zona Toilet SOP */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-8">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {selectedRoomCategory === 'CUSTOM'
                  ? 'Nama Ruangan Custom *'
                  : selectedRoomCategory === 'TOILET'
                  ? 'Keterangan Area Toilet (Opsional)'
                  : `Nama Spesifik ${activeTemplate.shortLabel} (Misal: Ruang Mawar, Konsultasi I)`}
              </label>
              <input
                type="text"
                value={customDetailName}
                onChange={(e) => setCustomDetailName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddLocation();
                  }
                }}
                placeholder={activeTemplate.detailPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-emerald-600 outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <button
                type="button"
                onClick={handleAddLocation}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {selectedRoomCategory === 'TOILET'
                    ? `Tambah ${selectedToiletZones.length} Zona Toilet`
                    : 'Tambahkan Ruangan'}
                </span>
              </button>
            </div>
          </div>

          {selectedRoomCategory === 'TOILET' && (
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-[11px] font-bold text-emerald-900">
                  Pemecahan SOP Zona Toilet (Centang yang tersedia di lantai ini):
                </span>
                <span className="text-[10px] text-slate-500">
                  Masing-masing dicatat terpisah agar unit seperti LCD/Scent Air jelas per ruangannya
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TOILET_SUBZONE_OPTIONS.map((opt) => {
                  const checked = selectedToiletZones.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleToiletZoneSelection(opt.value)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                        checked
                          ? 'bg-teal-700 text-white border-teal-800 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                      <span>{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* PANEL 3: DAFTAR RUANGAN & PENGISIAN UNIT ECOCARE DI LANTAI AKTIF    */}
      {/* =================================================================== */}
      <div className="space-y-3">
        {activeFloorLocations.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center space-y-2">
            <Building2 className="h-8 w-8 text-emerald-600/60 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800">
              Belum Ada Ruangan di {activeFloorOption.floorLabel}
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Pilih jenis ruangan di atas (misal <strong>Lobby</strong>,{' '}
              <strong>Toilet</strong> dengan pecahan Men/Women/Disabilitas, atau{' '}
              <strong>Ruang Meeting</strong> seperti Ruang Mawar), lalu isi unit EcoCare-nya.
            </p>
          </div>
        ) : (
          activeFloorLocations.map((loc, idx) => {
            const locTotal = getRowTotalUnits(loc);
            const activeUnitEntries = Object.entries(loc.units).filter(
              ([, qty]) => qty > 0
            );
            const template = ROOM_TEMPLATE_BY_CATEGORY[loc.roomCategory];
            const relevantSpecs = ECOCARE_UNIT_CATALOG.filter(
              (u) =>
                u.recommendedRooms.includes(loc.roomCategory) ||
                (loc.units[u.id] || 0) > 0
            );
            const searchFilter = (unitPickerFilter[loc.id] || '').trim().toLowerCase();
            const filteredCatalog = searchFilter
              ? ECOCARE_UNIT_CATALOG.filter(
                  (u) =>
                    u.excelHeader.toLowerCase().includes(searchFilter) ||
                    u.officialName.toLowerCase().includes(searchFilter) ||
                    u.shortLabel.toLowerCase().includes(searchFilter) ||
                    u.summaryInsight.toLowerCase().includes(searchFilter)
                )
              : ECOCARE_UNIT_CATALOG;

            return (
              <div
                key={loc.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
              >
                {/* Header Kartu Ruangan */}
                <div className="px-4 py-3 bg-gradient-to-r from-slate-50 via-emerald-50/40 to-white border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                    <span className="h-6 w-6 rounded-lg bg-emerald-800 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-extrabold text-slate-900 break-words">
                          {loc.displayLocation}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {template?.shortLabel || loc.roomCategory}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {locTotal} Unit
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Aksi Kartu */}
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDiagnosticIds((prev) => ({
                          ...prev,
                          [loc.id]: !prev[loc.id],
                        }))
                      }
                      title="Buka parameter kondisi lapangan untuk penentuan unit standar SOP EcoCare"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                        expandedDiagnosticIds[loc.id]
                          ? 'bg-emerald-700 text-white border-emerald-800 shadow-2xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span>Parameter SOP</span>
                      {loc.diagnosticParams && (
                        <Sparkles className="h-3 w-3 opacity-80" />
                      )}
                    </button>

                    {loc.roomCategory === 'TOILET' && (
                      <button
                        type="button"
                        onClick={() =>
                          setSplittingLocId(
                            splittingLocId === loc.id ? null : loc.id
                          )
                        }
                        title="Pecah toilet ini ke Men Room / Women Room / Toilet Disabilitas"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold transition"
                      >
                        <Split className="h-3.5 w-3.5" />
                        <span>Pecah Zona</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDuplicateLocation(loc)}
                      title="Duplikasi ruangan ini"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLocation(loc.id)}
                      title="Hapus ruangan ini"
                      className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Panel Feedback SOP */}
                {sopFeedback?.locId === loc.id && (
                  <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
                    <Info className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{sopFeedback.message}</span>
                  </div>
                )}

                {/* Panel Parameter Diagnostik SOP EcoCare */}
                {expandedDiagnosticIds[loc.id] && (
                  <RoomDiagnosticPanel
                    location={loc}
                    segmen={survey.segmen}
                    hariAktif={survey.hariAktif}
                    jamOperasional={survey.jamOperasional}
                    onParamsChange={(nextParams) =>
                      handleUpdateDiagnosticParams(loc.id, nextParams)
                    }
                    onApplyRecommendation={(recommendedUnits, autoNotes) =>
                      handleApplyDiagnosticRecommendation(
                        loc,
                        recommendedUnits,
                        autoNotes
                      )
                    }
                  />
                )}

                {/* Panel Pecah Zona Toilet (SOP) */}
                {splittingLocId === loc.id && (
                  <div className="px-4 py-3 bg-teal-50/80 border-b border-teal-200 space-y-2 text-xs">
                    <p className="font-bold text-teal-950">
                      Pecah baris Toilet ini menjadi sub-zona SOP terpisah (unit akan disalin sesuai SOP masing-masing zona):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {TOILET_SUBZONE_OPTIONS.filter((z) => z.value !== 'GENERAL').map(
                        (opt) => {
                          const selected = splitTargetZones.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setSplitTargetZones((prev) =>
                                  prev.includes(opt.value)
                                    ? prev.filter((x) => x !== opt.value)
                                    : [...prev, opt.value]
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                                selected
                                  ? 'bg-teal-700 text-white border-teal-800'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              {opt.shortLabel}
                            </button>
                          );
                        }
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSplitToiletRow(loc)}
                        disabled={splitTargetZones.length === 0}
                        className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs disabled:opacity-50"
                      >
                        Terapkan Pemecahan ({splitTargetZones.length} Zona)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSplittingLocId(null)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}

                {/* Body Kartu Ruangan */}
                <div className="p-4 space-y-3.5">
                  {/* Edit Nama Detail / Sub-Zona / Keterangan */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                    <div
                      className={
                        loc.roomCategory === 'TOILET'
                          ? 'sm:col-span-4'
                          : 'sm:col-span-6'
                      }
                    >
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Detail Nama Ruangan
                      </label>
                      <input
                        type="text"
                        value={loc.customDetailName}
                        onChange={(e) =>
                          handleUpdateLocationText(loc.id, {
                            customDetailName: e.target.value,
                          })
                        }
                        placeholder="Misal: Ruang Mawar / Sayap Timur"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-emerald-600 outline-none"
                      />
                    </div>

                    {loc.roomCategory === 'TOILET' && (
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Zona Toilet (SOP)
                        </label>
                        <select
                          value={loc.subZone}
                          onChange={(e) =>
                            handleUpdateLocationText(loc.id, {
                              subZone: e.target.value as ToiletSubZone,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold focus:border-emerald-600 outline-none"
                        >
                          {TOILET_SUBZONE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div
                      className={
                        loc.roomCategory === 'TOILET'
                          ? 'sm:col-span-5'
                          : 'sm:col-span-6'
                      }
                    >
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        KET (Catatan Teknis Ruangan)
                      </label>
                      <input
                        type="text"
                        value={loc.notes}
                        onChange={(e) =>
                          handleUpdateLocationText(loc.id, {
                            notes: e.target.value,
                          })
                        }
                        placeholder="Contoh: Pipa tanam, pasang dekat wastafel..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-emerald-600 outline-none"
                      />
                    </div>
                  </div>

                  {/* Unit Aktif di Ruangan Ini */}
                  {activeUnitEntries.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-600 block">
                        Unit EcoCare Terdata di Ruangan Ini:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeUnitEntries.map(([unitId, qty]) => {
                          const spec = UNIT_SPEC_BY_ID[unitId];
                          const catMeta = spec
                            ? UNIT_CATEGORY_META[spec.category]
                            : null;
                          return (
                            <div
                              key={unitId}
                              className="flex items-center justify-between gap-2 p-2 rounded-xl border border-emerald-200 bg-emerald-50/50"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-slate-900">
                                    {spec ? spec.excelHeader : unitId}
                                  </span>
                                  {catMeta && (
                                    <span
                                      className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${catMeta.bgBadge}`}
                                    >
                                      {spec.shortCodeParen}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {spec?.officialName || unitId}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetUnitQty(loc.id, unitId, qty - 1)
                                  }
                                  className="h-7 w-7 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-700"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={9999}
                                  value={qty}
                                  onChange={(e) =>
                                    handleSetUnitQty(
                                      loc.id,
                                      unitId,
                                      Number(e.target.value)
                                    )
                                  }
                                  className="w-12 h-7 rounded-lg border border-slate-300 bg-white text-center text-xs font-extrabold text-slate-900 outline-none focus:border-emerald-600"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetUnitQty(loc.id, unitId, qty + 1)
                                  }
                                  className="h-7 w-7 rounded-lg border border-emerald-600 bg-emerald-700 hover:bg-emerald-800 flex items-center justify-center text-white"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quick-Add Unit Chips */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-bold text-slate-600 block">
                      Tambah Cepat Unit EcoCare:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {relevantSpecs.map((spec) => {
                        const currQty = loc.units[spec.id] || 0;
                        return (
                          <button
                            key={spec.id}
                            type="button"
                            onClick={() =>
                              handleSetUnitQty(loc.id, spec.id, currQty + 1)
                            }
                            title={spec.summaryInsight}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 ${
                              currQty > 0
                                ? 'bg-emerald-700 text-white border-emerald-800 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/70'
                            }`}
                          >
                            <Plus className="h-3 w-3" />
                            <span>{spec.excelHeader}</span>
                            {currQty > 0 && (
                              <span className="ml-0.5 px-1 rounded bg-emerald-950/50 text-[10px]">
                                {currQty}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Dropdown Pencarian Semua 24 Unit EcoCare */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={unitPickerFilter[loc.id] || ''}
                        onChange={(e) =>
                          setUnitPickerFilter((prev) => ({
                            ...prev,
                            [loc.id]: e.target.value,
                          }))
                        }
                        placeholder="Cari unit lain (misal: EAF, EWB, B5000, S3000, EFL)..."
                        className="sm:w-56 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                      />
                      <div className="relative flex-1">
                        <select
                          value=""
                          onChange={(e) => {
                            const unitId = e.target.value;
                            if (!unitId) return;
                            handleSetUnitQty(
                              loc.id,
                              unitId,
                              (loc.units[unitId] || 0) + 1
                            );
                          }}
                          className="w-full appearance-none rounded-lg border border-slate-300 bg-slate-50 hover:bg-white px-3 py-1.5 pr-8 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-600 cursor-pointer"
                        >
                          <option value="">
                            + Pilih dari 24 Katalog Unit EcoCare...
                          </option>
                          {filteredCatalog.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.excelHeader} — {u.officialName} ({u.categoryLabel})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-2 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
