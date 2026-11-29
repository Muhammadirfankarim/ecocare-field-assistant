// src/components/RoomDiagnosticPanel.tsx
'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  SlidersHorizontal,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  HariAktif,
  KondisiPipa,
  KondisiScentingLobi,
  MetodePengeringTangan,
  PengharumRuang,
  RoomDiagnosticParams,
  SegmenGedung,
  SurveyLocationRow,
  TipeDispenserOtomatis,
  TipeHandDryer,
  TipeSabunShower,
  TipeSanitaryBin,
  TipeWastafel,
} from '@/types/floorSurvey';
import {
  createDefaultDiagnosticParams,
  evaluateRoomDiagnostic,
} from '@/lib/roomDiagnosticEngine';

export interface RoomDiagnosticPanelProps {
  location: SurveyLocationRow;
  segmen: SegmenGedung;
  hariAktif: HariAktif;
  jamOperasional: number;
  onParamsChange: (nextParams: RoomDiagnosticParams) => void;
  onApplyRecommendation: (
    units: Record<string, number>,
    autoNotes: string | null
  ) => void;
}

function Stepper({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
      <span className="text-[11px] font-semibold text-slate-700">{label}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          className="h-6 w-6 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
        >
          -
        </button>
        <input
          type="number"
          min={min}
          max={999}
          value={value}
          onChange={(e) =>
            onChange(Math.max(min, Math.min(999, Math.floor(Number(e.target.value) || 0))))
          }
          className="w-11 h-6 rounded border border-slate-200 text-center text-xs font-extrabold text-slate-900 outline-none focus:border-emerald-600"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(999, value + 1))}
          className="h-6 w-6 rounded border border-emerald-600 bg-emerald-700 hover:bg-emerald-800 text-xs font-bold text-white"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function RoomDiagnosticPanel({
  location,
  segmen,
  hariAktif,
  jamOperasional,
  onParamsChange,
  onApplyRecommendation,
}: RoomDiagnosticPanelProps) {
  const [includeAutoNotes, setIncludeAutoNotes] = useState<boolean>(true);

  const params: RoomDiagnosticParams = useMemo(() => {
    return (
      location.diagnosticParams ||
      createDefaultDiagnosticParams(
        location.roomCategory,
        location.subZone,
        segmen
      )
    );
  }, [location.diagnosticParams, location.roomCategory, location.subZone, segmen]);

  const patch = (partial: Partial<RoomDiagnosticParams>) => {
    onParamsChange({ ...params, ...partial });
  };

  const evaluation = useMemo(
    () =>
      evaluateRoomDiagnostic(
        location.roomCategory,
        location.subZone,
        segmen,
        params,
        hariAktif,
        jamOperasional
      ),
    [
      location.roomCategory,
      location.subZone,
      segmen,
      params,
      hariAktif,
      jamOperasional,
    ]
  );

  const totalRecommendedUnits = useMemo(
    () => Object.values(evaluation.units).reduce((sum, n) => sum + n, 0),
    [evaluation.units]
  );

  const isToilet = location.roomCategory === 'TOILET';
  const isWastafelOnly =
    location.roomCategory === 'WASHBASIN_WASTAFEL' ||
    (isToilet && location.subZone === 'WASTAFEL_AREA');
  const isToiletWithFixtures = isToilet && location.subZone !== 'WASTAFEL_AREA';
  const isLobbyOrWaiting =
    location.roomCategory === 'LOBBY' ||
    location.roomCategory === 'WAITING_ROOM';
  const isCorridorLift = location.roomCategory === 'CORRIDOR_LIFT';
  const isPantry = location.roomCategory === 'PANTRY_KITCHEN';
  const isGenericRoom =
    !isToilet &&
    !isWastafelOnly &&
    !isLobbyOrWaiting &&
    !isCorridorLift &&
    !isPantry;

  const canHaveUrinal =
    isToiletWithFixtures &&
    (location.subZone === 'MEN_ROOM' ||
      location.subZone === 'UNISEX_ROOM' ||
      location.subZone === 'VIP_TOILET' ||
      location.subZone === 'GENERAL');

  const canHaveSanitaryBin =
    isToiletWithFixtures && location.subZone !== 'MEN_ROOM';

  return (
    <div className="bg-emerald-50/40 border-b border-emerald-200/80 p-4 space-y-4 text-xs">
      {/* Header Panel Parameter */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-200/70">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-800 text-white">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </div>
          <h5 className="font-extrabold text-emerald-950 text-xs sm:text-sm">
            Parameter Kondisi Ruangan
          </h5>
        </div>
      </div>

      {/* =================================================================== */}
      {/* A. PARAMETER TOILET & WASTAFEL                                      */}
      {/* =================================================================== */}
      {(isToilet || isWastafelOnly) && (
        <div className="space-y-3">
          {isToiletWithFixtures && (
            <>
              {/* 1. Kondisi Pipa Kloset & Urinoir */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Droplets className="h-3.5 w-3.5 text-emerald-700" />
                    <span>1. Kondisi Pipa Kloset &amp; Urinoir</span>
                  </span>
                  {params.kondisiPipa !== 'NONE' && (
                    <Stepper
                      label="Jml Urinoir / Kloset"
                      value={params.jumlahUrinoirKloset}
                      min={1}
                      onChange={(v) => patch({ jumlahUrinoirKloset: v })}
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { val: 'PIPA_MANUAL', title: 'Pipa Luar (EST)' },
                      { val: 'PIPA_TANAM', title: 'Pipa Tanam / Marmer (EDST)' },
                      { val: 'NONE', title: 'Lewati' },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.val}
                      className={`px-3 py-2 rounded-xl border cursor-pointer flex items-center gap-2 transition ${
                        params.kondisiPipa === opt.val
                          ? 'border-emerald-600 bg-white shadow-2xs ring-1 ring-emerald-500/30'
                          : 'border-slate-200 bg-white/70 hover:bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`pipa-${location.id}`}
                        checked={params.kondisiPipa === opt.val}
                        onChange={() => patch({ kondisiPipa: opt.val as KondisiPipa })}
                        className="accent-emerald-700"
                      />
                      <strong className="text-slate-900">{opt.title}</strong>
                    </label>
                  ))}
                </div>
              </div>

              {/* 2. Urinal Screen, Seat Cleaner & Tisu Roll */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {canHaveUrinal && (
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={params.pasangUrinalScreen}
                        onChange={(e) =>
                          patch({ pasangUrinalScreen: e.target.checked })
                        }
                        className="accent-emerald-700"
                      />
                      <strong className="text-slate-900">Urinal Screen</strong>
                    </label>
                    {params.pasangUrinalScreen && (
                      <Stepper
                        label="Jumlah Mangkuk Urinoir"
                        value={params.jumlahUrinoir}
                        min={1}
                        onChange={(v) => patch({ jumlahUrinoir: v })}
                      />
                    )}
                  </div>
                )}

                <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={params.khawatirBakteriKloset}
                      onChange={(e) =>
                        patch({ khawatirBakteriKloset: e.target.checked })
                      }
                      className="accent-emerald-700"
                    />
                    <strong className="text-slate-900">Seat Cleaner (ESC)</strong>
                  </label>
                  {params.khawatirBakteriKloset && (
                    <div className="space-y-1.5 pt-1 border-t border-slate-100">
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={params.autoSeatCleanerTouchless}
                          onChange={(e) =>
                            patch({ autoSeatCleanerTouchless: e.target.checked })
                          }
                          className="accent-purple-700"
                        />
                        <span>Varian Touchless (Auto T900)</span>
                      </label>
                      <Stepper
                        label="Jumlah Bilik Kloset Duduk"
                        value={params.jumlahKlosetDuduk}
                        min={1}
                        onChange={(v) => patch({ jumlahKlosetDuduk: v })}
                      />
                    </div>
                  )}
                </div>

                {canHaveSanitaryBin && (
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={params.butuhSanitaryBin}
                        onChange={(e) =>
                          patch({ butuhSanitaryBin: e.target.checked })
                        }
                        className="accent-emerald-700"
                      />
                      <strong className="text-slate-900">
                        Sanitary Bin (ESBD / ESB)
                      </strong>
                    </label>
                    {params.butuhSanitaryBin && (
                      <div className="space-y-1.5 pt-1 border-t border-slate-100">
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              ['AUTOLID_SENSOR', 'ESBD Sensor Touchless'],
                              ['MANUAL_PEDAL', 'ESB Pedal Kaki'],
                            ] as const
                          ).map(([val, lbl]) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() =>
                                patch({ tipeSanitaryBin: val as TipeSanitaryBin })
                              }
                              className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition ${
                                params.tipeSanitaryBin === val
                                  ? 'bg-emerald-700 text-white border-emerald-800'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <Stepper
                          label="Jumlah Bilik / Kubikal"
                          value={params.jumlahKubikalWanita}
                          min={1}
                          onChange={(v) => patch({ jumlahKubikalWanita: v })}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={params.butuhTisuRoll}
                      onChange={(e) => patch({ butuhTisuRoll: e.target.checked })}
                      className="accent-emerald-700"
                    />
                    <strong className="text-slate-900">Tisu Roll (ETD)</strong>
                  </label>
                  {params.butuhTisuRoll && (
                    <Stepper
                      label="Jumlah Bilik Tisu"
                      value={params.jumlahBilikTisu}
                      min={1}
                      onChange={(v) => patch({ jumlahBilikTisu: v })}
                    />
                  )}
                </div>
              </div>
            </>
          )}

          {/* Sabun Wastafel */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-800">
                {isWastafelOnly ? '1.' : '2.'} Sabun Wastafel
              </span>
              {params.tipeWastafel !== 'NONE' && (
                <Stepper
                  label="Jumlah Titik Wastafel"
                  value={params.jumlahWastafel}
                  min={1}
                  onChange={(v) => patch({ jumlahWastafel: v })}
                />
              )}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {(
                [
                  { val: 'TRAFIK_PADAT', title: 'Trafik Padat (ESD 1L)' },
                  { val: 'TRAFIK_GREEN', title: 'Sabun Busa / Hemat Air (EFS)' },
                  { val: 'TOUCHLESS_AUTO', title: 'Sensor Otomatis (Auto)' },
                  { val: 'NONE', title: 'Lewati' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.val}
                  className={`px-3 py-2 rounded-xl border cursor-pointer flex items-center gap-2 transition ${
                    params.tipeWastafel === opt.val
                      ? 'border-sky-600 bg-white shadow-2xs ring-1 ring-sky-500/30'
                      : 'border-slate-200 bg-white/70 hover:bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name={`wastafel-${location.id}`}
                    checked={params.tipeWastafel === opt.val}
                    onChange={() =>
                      patch({ tipeWastafel: opt.val as TipeWastafel })
                    }
                    className="accent-sky-700"
                  />
                  <strong className="text-slate-900">{opt.title}</strong>
                </label>
              ))}
            </div>

            {params.tipeWastafel === 'TOUCHLESS_AUTO' && (
              <div className="p-2.5 rounded-xl bg-white border border-sky-200 space-y-1.5">
                <span className="text-[11px] font-bold text-sky-950 block">
                  Varian Otomatis:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                  {(
                    [
                      ['AUTO_STAINLESS', 'AK1205/C Stainless 304 (RS/VIP)'],
                      ['AUTO_AK1255', 'Auto Foam AK1255 (Kantor/Umum)'],
                      ['AUTO_1017T', 'Auto Foam 1017 T'],
                      ['AUTO_SP811_WALL', 'SP811/SP812 Dinding'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        patch({
                          tipeDispenserOtomatis: val as TipeDispenserOtomatis,
                        })
                      }
                      className={`px-2 py-1.5 rounded-lg border text-left text-[10px] font-bold transition ${
                        params.tipeDispenserOtomatis === val
                          ? 'bg-sky-700 text-white border-sky-800'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Pengering Tangan */}
          <div className="space-y-1.5">
            <span className="font-bold text-slate-800 block">
              {isWastafelOnly ? '2.' : '3.'} Pengering Tangan
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  ['MULTIFOLD_EMD', 'Tisu Lipat (EMD)'],
                  ['HAND_DRYER_EHD', 'Hand Dryer (EHD)'],
                  ['BOTH_EMD_EHD', 'Keduanya (EMD + EHD)'],
                  ['NONE', 'Lewati'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    patch({
                      metodePengeringTangan: val as MetodePengeringTangan,
                    })
                  }
                  className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold transition ${
                    params.metodePengeringTangan === val
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {(params.metodePengeringTangan === 'HAND_DRYER_EHD' ||
              params.metodePengeringTangan === 'BOTH_EMD_EHD') && (
              <div className="p-2.5 rounded-xl bg-white border border-emerald-200 space-y-1.5">
                <span className="text-[11px] font-bold text-emerald-950 block">
                  Varian Hand Dryer:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {(
                    [
                      ['JET_MINI_AK2822', 'Mini High-Speed AK2822'],
                      ['COFFEEMAKER', 'Coffeemaker ABS'],
                      ['HANDS_IN_DUAL', 'Dual-Jet Hands-In'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => patch({ tipeHandDryer: val as TipeHandDryer })}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold transition ${
                        params.tipeHandDryer === val
                          ? 'bg-emerald-700 text-white border-emerald-800'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 5. Pengharum Toilet, Shower & Hand Sanitizer */}
          {isToiletWithFixtures && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <span className="font-bold text-slate-800 block">
                  4. Pengharum
                </span>
                <select
                  value={params.pengharumRuang}
                  onChange={(e) =>
                    patch({ pengharumRuang: e.target.value as PengharumRuang })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white outline-none focus:border-emerald-600"
                >
                  <option value="LCD_SPRAY">LCD Spray (Standar Toilet)</option>
                  <option value="EAF_BLOWER">EAF Kipas Hening</option>
                  <option value="SCENT_A80">SC-008 A80 (Toilet VIP)</option>
                  <option value="SCENT_D300">SC-006 D300 (Toilet Luas)</option>
                  <option value="NONE">Lewati</option>
                </select>
                {params.pengharumRuang !== 'NONE' && (
                  <Stepper
                    label="Jumlah Unit"
                    value={params.jumlahTitikPengharum}
                    min={1}
                    onChange={(v) => patch({ jumlahTitikPengharum: v })}
                  />
                )}
              </div>

              <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.butuhSabunShower}
                    onChange={(e) =>
                      patch({ butuhSabunShower: e.target.checked })
                    }
                    className="accent-emerald-700"
                  />
                  <strong className="text-slate-900">
                    Shower Soap (SP 829 / SP 819)
                  </strong>
                </label>
                {params.butuhSabunShower && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['LUXURY_MILK', 'Luxury White Milk (VIP)'],
                          ['SABUN_3IN1', 'Sabun 3-in-1 (Gym/Staf)'],
                        ] as const
                      ).map(([val, lbl]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            patch({ tipeSabunShower: val as TipeSabunShower })
                          }
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold transition ${
                            params.tipeSabunShower === val
                              ? 'bg-emerald-700 text-white border-emerald-800'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <Stepper
                      label="Jumlah Bilik Shower"
                      value={params.jumlahShower}
                      min={1}
                      onChange={(v) => patch({ jumlahShower: v })}
                    />
                  </div>
                )}

                <label className="flex items-center gap-2 pt-1 border-t border-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.butuhHandSanitizer}
                    onChange={(e) =>
                      patch({ butuhHandSanitizer: e.target.checked })
                    }
                    className="accent-emerald-700"
                  />
                  <span className="font-semibold text-slate-800">
                    Hand Sanitizer (EHS)
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* B. PARAMETER LOBBY & RUANG TUNGGU                                   */}
      {/* =================================================================== */}
      {isLobbyOrWaiting && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Wind className="h-3.5 w-3.5 text-emerald-700" />
                <span>1. Scenting / Pengharum</span>
              </span>
              {params.kondisiScentingLobi !== 'NONE' && (
                <Stepper
                  label="Jumlah Unit"
                  value={params.jumlahTitikPengharum}
                  min={1}
                  onChange={(v) => patch({ jumlahTitikPengharum: v })}
                />
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {(
                [
                  ['STANDALONE_300', 'Sedang ≤300 m³ (D300)'],
                  ['FREESTANDING_3000', 'Besar ≤3.000 m³ (S3000)'],
                  ['HVAC_5000', 'HVAC ≤5.000 m³ (B5000)'],
                  ['SMALL_100', 'Kecil ≤100 m³ (A80)'],
                  ['WATERBASE_EWB', 'Medis / Sensitif (EWB)'],
                  ['NONE', 'Lewati'],
                ] as const
              ).map(([val, title]) => (
                <label
                  key={val}
                  className={`px-3 py-2 rounded-xl border cursor-pointer flex items-center gap-2 transition ${
                    params.kondisiScentingLobi === val
                      ? 'border-emerald-600 bg-white ring-1 ring-emerald-500/30'
                      : 'border-slate-200 bg-white/70 hover:bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name={`lobi-scent-${location.id}`}
                    checked={params.kondisiScentingLobi === val}
                    onChange={() =>
                      patch({ kondisiScentingLobi: val as KondisiScentingLobi })
                    }
                    className="accent-emerald-700"
                  />
                  <strong className="text-slate-900">{title}</strong>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.pintuMasukLicinDebu}
                  onChange={(e) =>
                    patch({ pintuMasukLicinDebu: e.target.checked })
                  }
                  className="accent-emerald-700"
                />
                <strong className="text-slate-900">
                  Keset Pintu Masuk (EDM)
                </strong>
              </label>
              {params.pintuMasukLicinDebu && (
                <Stepper
                  label="Jumlah Lembar Keset (EDM)"
                  value={params.jumlahPintuMasuk}
                  min={1}
                  onChange={(v) => patch({ jumlahPintuMasuk: v })}
                />
              )}
            </div>

            <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.butuhHandSanitizer}
                  onChange={(e) =>
                    patch({ butuhHandSanitizer: e.target.checked })
                  }
                  className="accent-emerald-700"
                />
                <strong className="text-slate-900">
                  Hand Sanitizer Lobi (EHS)
                </strong>
              </label>
              {params.butuhHandSanitizer && (
                <Stepper
                  label="Jumlah Unit EHS"
                  value={params.jumlahHandSanitizer}
                  min={1}
                  onChange={(v) => patch({ jumlahHandSanitizer: v })}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* C. PARAMETER KORIDOR & LIFT                                         */}
      {/* =================================================================== */}
      {isCorridorLift && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.ruangSempitLift}
                onChange={(e) => patch({ ruangSempitLift: e.target.checked })}
                className="accent-emerald-700"
              />
              <strong className="text-slate-900">
                Lift / Ruang Sempit (EAF)
              </strong>
            </label>
            {params.ruangSempitLift && (
              <Stepper
                label="Jumlah Sangkar Lift"
                value={params.jumlahLift}
                min={1}
                onChange={(v) => patch({ jumlahLift: v })}
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.koridorPublikTerbuka}
                onChange={(e) =>
                  patch({ koridorPublikTerbuka: e.target.checked })
                }
                className="accent-emerald-700"
              />
              <strong className="text-slate-900">
                Koridor Terbuka (LCD)
              </strong>
            </label>
            {params.koridorPublikTerbuka && (
              <Stepper
                label="Jumlah Titik Koridor (LCD)"
                value={params.jumlahTitikKoridor}
                min={1}
                onChange={(v) => patch({ jumlahTitikKoridor: v })}
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.butuhHandSanitizer}
                onChange={(e) =>
                  patch({ butuhHandSanitizer: e.target.checked })
                }
                className="accent-emerald-700"
              />
              <strong className="text-slate-900">
                Hand Sanitizer (EHS)
              </strong>
            </label>
            {params.butuhHandSanitizer && (
              <Stepper
                label="Jumlah Unit EHS"
                value={params.jumlahHandSanitizer}
                min={1}
                onChange={(v) => patch({ jumlahHandSanitizer: v })}
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.butuhKesetPintu}
                onChange={(e) => patch({ butuhKesetPintu: e.target.checked })}
                className="accent-emerald-700"
              />
              <strong className="text-slate-900">
                Keset Pintu (EDM)
              </strong>
            </label>
            {params.butuhKesetPintu && (
              <Stepper
                label="Jumlah Lembar EDM"
                value={params.jumlahPintuMasuk}
                min={1}
                onChange={(v) => patch({ jumlahPintuMasuk: v })}
              />
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* D. PARAMETER PANTRY / DAPUR / KANTIN                                */}
      {/* =================================================================== */}
      {isPantry && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.masalahLalat}
                onChange={(e) => patch({ masalahLalat: e.target.checked })}
                className="accent-amber-600"
              />
              <strong className="text-slate-900">
                Pengendali Lalat (EFL)
              </strong>
            </label>
            {params.masalahLalat && (
              <Stepper
                label="Jumlah Unit EFL"
                value={params.jumlahTitikLalat}
                min={1}
                onChange={(v) => patch({ jumlahTitikLalat: v })}
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.sabunPantryEkonomis}
                onChange={(e) =>
                  patch({ sabunPantryEkonomis: e.target.checked })
                }
                className="accent-amber-600"
              />
              <strong className="text-slate-900">
                Sabun Wastafel (ESD)
              </strong>
            </label>
            {params.sabunPantryEkonomis && (
              <Stepper
                label="Jumlah Wastafel Pantry"
                value={params.jumlahWastafel}
                min={1}
                onChange={(v) => patch({ jumlahWastafel: v })}
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.kesetMinyakDapur}
                onChange={(e) => patch({ kesetMinyakDapur: e.target.checked })}
                className="accent-amber-600"
              />
              <strong className="text-slate-900">
                Keset Dapur (EDM)
              </strong>
            </label>
            {params.kesetMinyakDapur && (
              <Stepper
                label="Jumlah Lembar EDM"
                value={params.jumlahPintuMasuk}
                min={1}
                onChange={(v) => patch({ jumlahPintuMasuk: v })}
              />
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={params.handSanitizerOlahMakanan}
                onChange={(e) =>
                  patch({ handSanitizerOlahMakanan: e.target.checked })
                }
                className="accent-amber-600"
              />
              <strong className="text-slate-900">
                Sabun Touchless Dapur (Auto)
              </strong>
            </label>
            <label className="flex items-center gap-2 pt-1 border-t border-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={params.metodePengeringTangan === 'MULTIFOLD_EMD'}
                onChange={(e) =>
                  patch({
                    metodePengeringTangan: e.target.checked
                      ? 'MULTIFOLD_EMD'
                      : 'NONE',
                  })
                }
                className="accent-amber-600"
              />
              <span className="font-semibold text-slate-800">
                Tisu Lipat (EMD)
              </span>
            </label>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* E. PARAMETER RUANGAN SPESIFIK (MEETING/KLINIK/LAKTASI/KERJA/CUSTOM) */}
      {/* =================================================================== */}
      {isGenericRoom && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-800">
                1. Pengharum Ruangan
              </span>
              {params.pengharumRuang !== 'NONE' && (
                <Stepper
                  label="Jumlah Unit"
                  value={params.jumlahTitikPengharum}
                  min={1}
                  onChange={(v) => patch({ jumlahTitikPengharum: v })}
                />
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {(
                [
                  ['SCENT_A80', 'Mini Scent A80 (Rapat/VIP)'],
                  ['EMB_ESSENTIAL', 'Microburst EMB (Essential)'],
                  ['EWB_WATERBASE', 'Waterbase EWB (Medis/Laktasi)'],
                  ['LCD_SPRAY', 'LCD Spray (Umum)'],
                  ['EAF_BLOWER', 'EAF Kipas Hening'],
                  ['NONE', 'Lewati'],
                ] as const
              ).map(([val, title]) => (
                <label
                  key={val}
                  className={`px-3 py-2 rounded-xl border cursor-pointer flex items-center gap-2 transition ${
                    params.pengharumRuang === val
                      ? 'border-emerald-600 bg-white ring-1 ring-emerald-500/30'
                      : 'border-slate-200 bg-white/70 hover:bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name={`room-scent-${location.id}`}
                    checked={params.pengharumRuang === val}
                    onChange={() =>
                      patch({ pengharumRuang: val as PengharumRuang })
                    }
                    className="accent-emerald-700"
                  />
                  <strong className="text-slate-900">{title}</strong>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.tipeWastafel !== 'NONE'}
                  onChange={(e) =>
                    patch({
                      tipeWastafel: e.target.checked
                        ? 'TRAFIK_GREEN'
                        : 'NONE',
                      jumlahWastafel: 1,
                    })
                  }
                  className="accent-emerald-700"
                />
                <strong className="text-slate-900">
                  Wastafel di Ruangan
                </strong>
              </label>
              {params.tipeWastafel !== 'NONE' && (
                <div className="space-y-1.5 pt-1 border-t border-slate-100">
                  <select
                    value={params.tipeWastafel}
                    onChange={(e) =>
                      patch({ tipeWastafel: e.target.value as TipeWastafel })
                    }
                    className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold bg-white"
                  >
                    <option value="TRAFIK_PADAT">ESD Sabun Cair</option>
                    <option value="TRAFIK_GREEN">EFS Sabun Busa Hemat Air</option>
                    <option value="TOUCHLESS_AUTO">Auto Soap Sensor Touchless</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={params.metodePengeringTangan === 'MULTIFOLD_EMD'}
                      onChange={(e) =>
                        patch({
                          metodePengeringTangan: e.target.checked
                            ? 'MULTIFOLD_EMD'
                            : 'NONE',
                        })
                      }
                      className="accent-emerald-700"
                    />
                    <span>Tisu Lipat (EMD)</span>
                  </label>
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.butuhHandSanitizer}
                  onChange={(e) =>
                    patch({ butuhHandSanitizer: e.target.checked })
                  }
                  className="accent-emerald-700"
                />
                <strong className="text-slate-900">
                  Hand Sanitizer (EHS)
                </strong>
              </label>
              {params.butuhHandSanitizer && (
                <Stepper
                  label="Jumlah Unit EHS"
                  value={params.jumlahHandSanitizer}
                  min={1}
                  onChange={(v) => patch({ jumlahHandSanitizer: v })}
                />
              )}
            </div>

            <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.butuhKesetPintu}
                  onChange={(e) => patch({ butuhKesetPintu: e.target.checked })}
                  className="accent-emerald-700"
                />
                <strong className="text-slate-900">
                  Keset Pintu (EDM)
                </strong>
              </label>
              {params.butuhKesetPintu && (
                <Stepper
                  label="Jumlah Lembar EDM"
                  value={params.jumlahPintuMasuk}
                  min={1}
                  onChange={(v) => patch({ jumlahPintuMasuk: v })}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* HASIL PREVIEW DIAGNOSTIK SOP & TOMBOL TERAPKAN                      */}
      {/* =================================================================== */}
      <div className="rounded-xl border border-emerald-300 bg-white p-3.5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-extrabold text-emerald-950 flex items-center gap-1.5 text-xs">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>
              Ringkasan Unit ({totalRecommendedUnits} Unit)
            </span>
          </span>
          {evaluation.lcdIntervalMinutes && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-50 border border-cyan-200 text-cyan-900 text-[10px] font-bold">
              <Clock className="h-3 w-3" />
              <span>Timer LCD: tiap {evaluation.lcdIntervalMinutes} mnt</span>
            </span>
          )}
        </div>

        {evaluation.technicalWarnings.length > 0 && (
          <div className="space-y-1">
            {evaluation.technicalWarnings.map((w, idx) => (
              <div
                key={idx}
                className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px] font-semibold flex items-start gap-1.5"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {evaluation.items.length === 0 ? (
          <p className="text-[11px] text-slate-500 italic">
            Belum ada unit dipilih — centang kondisi di atas atau tambah manual di bawah.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {evaluation.items.map((item) => (
              <span
                key={`${item.unitId}-${item.variantLabel}`}
                title={`${item.variantLabel} — ${item.rationale}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/70 text-[11px] font-extrabold text-emerald-950"
              >
                <span>{item.excelHeader}</span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-700 text-white text-[10px]">
                  × {item.qty}
                </span>
              </span>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAutoNotes}
              onChange={(e) => setIncludeAutoNotes(e.target.checked)}
              className="accent-emerald-700"
            />
            <span>Sertakan ringkasan SOP ke kolom KET</span>
          </label>

          <button
            type="button"
            onClick={() =>
              onApplyRecommendation(
                evaluation.units,
                includeAutoNotes ? evaluation.autoNotesSummary : null
              )
            }
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs shadow-sm transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              Terapkan ({totalRecommendedUnits} Unit)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
