// src/components/UnitInsightLegend.tsx
'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Clock,
  Info,
  Layers,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  BuildingFloorSurvey,
  SurveyAnalyticsSummary,
} from '@/types/floorSurvey';
import {
  ECOCARE_UNIT_CATALOG,
  UNIT_CATEGORY_META,
} from '@/lib/ecocareCatalog';

export interface UnitInsightLegendProps {
  survey: BuildingFloorSurvey;
  analytics: SurveyAnalyticsSummary;
  selectedUnitId: string | null;
  onSelectUnitId: (unitId: string | null) => void;
}

export default function UnitInsightLegend({
  survey,
  analytics,
  selectedUnitId,
  onSelectUnitId,
}: UnitInsightLegendProps) {
  const [showFullDictionary, setShowFullDictionary] = useState<boolean>(false);
  const [dictSearch, setDictSearch] = useState<string>('');

  const filteredDictionary = ECOCARE_UNIT_CATALOG.filter((u) => {
    const q = dictSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.excelHeader.toLowerCase().includes(q) ||
      u.officialName.toLowerCase().includes(q) ||
      u.summaryInsight.toLowerCase().includes(q) ||
      u.categoryLabel.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* =================================================================== */}
      {/* PENJELASAN & INSIGHT UNIT TERDATA (BAWAH TABEL)                     */}
      {/* =================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border-b border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-800 text-white">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Penjelasan &amp; Insight Unit EcoCare Terdata
              </h3>
              <p className="text-xs text-slate-600">
                Fungsi unit, SOP pemasangan, spesifikasi teknis, dan titik lantai penempatan tiap produk
              </p>
            </div>
          </div>

          {analytics.lcdIntervalMinutes && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-950 text-xs font-bold self-start sm:self-auto">
              <Clock className="h-3.5 w-3.5 text-cyan-700" />
              <span>
                Timer LCD Disarankan: Tiap {analytics.lcdIntervalMinutes} Menit
              </span>
            </div>
          )}
        </div>

        {analytics.unitSummaries.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
            Belum ada unit EcoCare terdata pada survei ini. Tambahkan unit di form lantai atau isi langsung di tabel di atas untuk melihat insight lengkap tiap produk.
          </div>
        ) : (
          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {analytics.unitSummaries.map((item) => {
              const { unit, totalQty, sharePercent, locationBreakdown } = item;
              const catMeta = UNIT_CATEGORY_META[unit.category];
              const isHighlighted = selectedUnitId === unit.id;

              return (
                <div
                  key={unit.id}
                  onClick={() =>
                    onSelectUnitId(isHighlighted ? null : unit.id)
                  }
                  className={`rounded-2xl border p-4 transition cursor-pointer space-y-2.5 ${
                    isHighlighted
                      ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/30 shadow-md'
                      : 'border-slate-200 bg-slate-50/50 hover:border-emerald-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-slate-900">
                          {unit.officialName}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white text-[10px] font-extrabold">
                          {unit.shortCodeParen}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span
                          className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ${catMeta.bgBadge}`}
                        >
                          {catMeta.label}
                        </span>
                        <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-white border border-slate-200 text-slate-600">
                          {unit.hierarchyLabel}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-emerald-800 block leading-none">
                        {totalQty}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        Unit ({sharePercent}%)
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    <strong className="text-slate-900">Fungsi:</strong>{' '}
                    {unit.summaryInsight}
                  </p>

                  <div className="text-[11px] bg-white rounded-xl p-2.5 border border-slate-200/80 space-y-1">
                    <p className="text-slate-600">
                      <strong className="text-slate-800">SOP Pemasangan:</strong>{' '}
                      {unit.sopPlacement}
                    </p>
                    <p className="text-emerald-900 font-medium">
                      <strong>Spesifikasi:</strong> {unit.powerOrRefillSpec}
                      {unit.id === 'LCD' && analytics.lcdIntervalMinutes
                        ? ` • Interval ${analytics.lcdIntervalMinutes} menit (${survey.hariAktif}, ${survey.jamOperasional} jam/hari)`
                        : ''}
                    </p>
                  </div>

                  {/* Titik Lantai & Ruangan Penempatan */}
                  <div className="pt-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                      <MapPin className="h-3 w-3 text-emerald-600" />
                      <span>Penempatan ({locationBreakdown.length} Lokasi):</span>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {locationBreakdown.map((lb) => (
                        <span
                          key={lb.locationId}
                          className="px-2 py-0.5 rounded-md bg-emerald-100/70 text-emerald-950 border border-emerald-200 text-[10px] font-semibold"
                        >
                          {lb.floorLabel} · {lb.displayLocation} ({lb.qty})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* KAMUS REFERENSI LENGKAP 23 UNIT ECOCARE                             */}
      {/* =================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowFullDictionary((v) => !v)}
          className="w-full px-4 sm:px-6 py-3.5 bg-slate-50 hover:bg-slate-100/80 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-emerald-700" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-slate-900 block">
                Kamus Lengkap 23 Unit EcoCare Hygiene (Referensi Sales Lapangan)
              </span>
              <span className="text-[11px] text-slate-500">
                Buka untuk melihat arti kode seperti ETD, EMD, EST, EDST, ESBD, EAF, EWB, SCENT D300/A80/S3000/B5000
              </span>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              showFullDictionary ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showFullDictionary && (
          <div className="p-4 sm:p-5 border-t border-slate-200 space-y-3">
            <div className="relative max-w-md">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={dictSearch}
                onChange={(e) => setDictSearch(e.target.value)}
                placeholder="Cari kode atau fungsi unit (misal: ETD, marmer, lalat, laktasi)..."
                className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {filteredDictionary.map((u) => {
                const catMeta = UNIT_CATEGORY_META[u.category];
                const usedCount = analytics.unitTotals[u.id] || 0;
                return (
                  <div
                    key={u.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-slate-900">
                        {u.excelHeader}
                      </span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${catMeta.bgBadge}`}
                      >
                        {u.shortCodeParen}
                      </span>
                    </div>
                    <p className="font-semibold text-emerald-900 text-[11px]">
                      {u.officialName}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {u.summaryInsight}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      <strong>SOP:</strong> {u.sopPlacement}
                    </p>
                    {usedCount > 0 && (
                      <div className="pt-1 flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <Sparkles className="h-3 w-3" />
                        <span>Terpasang {usedCount} unit di survei ini</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
