// src/components/SurveyPremisesTable.tsx
'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Filter,
  Search,
  Check,
  Info,
} from 'lucide-react';
import {
  BuildingFloorSurvey,
  EcoCareUnitSpec,
  SurveyAnalyticsSummary,
} from '@/types/floorSurvey';
import {
  CORE_DEFAULT_COLUMN_IDS,
  UNIT_SPEC_BY_ID,
} from '@/lib/ecocareCatalog';
import {
  getRowTotalUnits,
  sortSurveyLocations,
} from '@/lib/floorSurveySchema';

export interface SurveyPremisesTableProps {
  survey: BuildingFloorSurvey;
  analytics: SurveyAnalyticsSummary;
  selectedUnitId: string | null;
  onSelectUnitId: (unitId: string | null) => void;
  onUpdateUnitCell: (locId: string, unitId: string, qty: number) => void;
  onUpdateNotesCell: (locId: string, notes: string) => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onCopySummary: () => void;
  copiedSummary: boolean;
  isExportingExcel: boolean;
}

export default function SurveyPremisesTable({
  survey,
  analytics,
  selectedUnitId,
  onSelectUnitId,
  onUpdateUnitCell,
  onUpdateNotesCell,
  onExportExcel,
  onExportCsv,
  onCopySummary,
  copiedSummary,
  isExportingExcel,
}: SurveyPremisesTableProps) {
  const [floorFilter, setFloorFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');
  const [showCoreColumnsAlways, setShowCoreColumnsAlways] =
    useState<boolean>(true);

  const displayColumns: EcoCareUnitSpec[] = useMemo(() => {
    if (!showCoreColumnsAlways && analytics.activeUnits.length > 0) {
      return analytics.activeUnits;
    }
    const coreSpecs = CORE_DEFAULT_COLUMN_IDS.map(
      (id) => UNIT_SPEC_BY_ID[id]
    ).filter(Boolean);
    const activeIds = new Set(analytics.activeUnits.map((u) => u.id));
    const coreIds = new Set(coreSpecs.map((u) => u.id));

    // Gabungkan 5 kolom inti (SCENT AIR D300, LCD, ESD, ETD, EMD) + unit aktif tambahan lainnya
    const extraActive = analytics.activeUnits.filter((u) => !coreIds.has(u.id));
    if (analytics.activeUnits.length === 0) {
      return coreSpecs;
    }
    return [
      ...coreSpecs.filter((c) => activeIds.has(c.id) || showCoreColumnsAlways),
      ...extraActive,
    ];
  }, [analytics.activeUnits, showCoreColumnsAlways]);

  const sortedLocations = useMemo(
    () => sortSurveyLocations(survey.locations),
    [survey.locations]
  );

  const filteredRows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return sortedLocations.filter((loc) => {
      const matchFloor =
        floorFilter === 'ALL' || loc.floorKey === floorFilter;
      const matchSearch =
        !q ||
        loc.displayLocation.toLowerCase().includes(q) ||
        loc.floorLabel.toLowerCase().includes(q) ||
        loc.notes.toLowerCase().includes(q);
      return matchFloor && matchSearch;
    });
  }, [sortedLocations, floorFilter, searchText]);

  const filteredColumnTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const col of displayColumns) {
      totals[col.id] = 0;
    }
    let grand = 0;
    for (const loc of filteredRows) {
      for (const col of displayColumns) {
        const qty = loc.units[col.id] || 0;
        if (qty > 0) {
          totals[col.id] += qty;
        }
      }
      grand += getRowTotalUnits(loc);
    }
    return { totals, grand };
  }, [filteredRows, displayColumns]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Banner Header Gaya Spreadsheet EcoCare */}
      <div className="bg-[#548235] text-white px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-black tracking-wide uppercase">
              SURVEY OF PREMISES
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
              {analytics.surveyedFloorCount} / {survey.totalFloors} Lantai Terdata
            </span>
            {analytics.isReconciled && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/40 text-emerald-100 text-[10px] font-bold">
                <CheckCircle2 className="h-3 w-3" />
                <span>Ter-rekonsiliasi ({analytics.grandTotalUnits} Unit)</span>
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm font-bold text-emerald-50 mt-0.5">
            TEMPAT : {(survey.namaGedung || 'GEDUNG BELUM DINAMAI').toUpperCase()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportExcel}
            disabled={isExportingExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#385723] hover:bg-emerald-50 font-extrabold text-xs shadow-sm transition disabled:opacity-60"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            <span>{isExportingExcel ? 'Menyiapkan Excel...' : 'Export Excel (.xlsx)'}</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 text-white border border-white/25 font-bold text-xs transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 text-white border border-white/25 font-bold text-xs transition"
          >
            {copiedSummary ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-200" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin Teks WA</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sub-Header Filter & Info */}
      <div className="px-4 sm:px-5 py-3 bg-[#E2EFDA] border-b border-emerald-200 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari ruangan, zona, atau catatan..."
              className="w-full rounded-lg border border-emerald-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-emerald-700"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-emerald-900" />
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-emerald-700 cursor-pointer"
            >
              <option value="ALL">
                Semua Lantai ({sortedLocations.length} Lokasi)
              </option>
              {analytics.floorSummaries.map((fl) => (
                <option key={fl.floorKey} value={fl.floorKey}>
                  {fl.floorLabel} ({fl.locationCount} lok · {fl.totalUnits} unit)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-emerald-950">
            <input
              type="checkbox"
              checked={showCoreColumnsAlways}
              onChange={(e) => setShowCoreColumnsAlways(e.target.checked)}
              className="rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
            />
            <span>Tampilkan 5 Kolom Standar (D300, LCD, ESD, ETD, EMD)</span>
          </label>
        </div>
      </div>

      {/* Petunjuk Interaktif */}
      <div className="px-4 sm:px-5 py-2 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 flex items-center justify-between flex-wrap gap-2">
        <span className="flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
          <span>
            Anda bisa <strong>mengubah angka langsung</strong> di sel tabel atau{' '}
            <strong>klik nama kolom unit</strong> untuk melihat penjelasan &amp; SOP detail di bawah.
          </span>
        </span>
        {selectedUnitId && (
          <button
            type="button"
            onClick={() => onSelectUnitId(null)}
            className="text-emerald-800 font-bold underline"
          >
            Reset Sorotan Kolom
          </button>
        )}
      </div>

      {/* Tabel Matriks Interaktif */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#A9D08E] text-slate-900">
              <th className="border border-slate-400/70 px-2.5 py-2.5 text-center font-extrabold w-10 sticky left-0 bg-[#A9D08E] z-10">
                NO
              </th>
              <th className="border border-slate-400/70 px-3 py-2.5 text-center font-extrabold min-w-[96px]">
                LANTAI
              </th>
              <th className="border border-slate-400/70 px-3 py-2.5 text-left font-extrabold min-w-[210px]">
                LOCATION
              </th>
              {displayColumns.map((col) => {
                const isSelected = selectedUnitId === col.id;
                return (
                  <th
                    key={col.id}
                    onClick={() =>
                      onSelectUnitId(isSelected ? null : col.id)
                    }
                    title={`Klik untuk melihat insight & SOP ${col.officialName}`}
                    className={`border border-slate-400/70 px-2.5 py-2 text-center font-extrabold min-w-[88px] cursor-pointer transition select-none ${
                      isSelected
                        ? 'bg-emerald-800 text-white'
                        : 'hover:bg-emerald-200/80'
                    }`}
                  >
                    <span className="block leading-tight">{col.excelHeader}</span>
                    <span
                      className={`block text-[9px] font-semibold mt-0.5 ${
                        isSelected ? 'text-emerald-200' : 'text-slate-700'
                      }`}
                    >
                      {col.shortCodeParen}
                    </span>
                  </th>
                );
              })}
              <th className="border border-slate-400/70 px-3 py-2.5 text-center font-extrabold min-w-[74px] bg-[#96C377]">
                TOTAL
              </th>
              <th className="border border-slate-400/70 px-3 py-2.5 text-left font-extrabold min-w-[180px]">
                KET
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={displayColumns.length + 5}
                  className="border border-slate-200 px-6 py-10 text-center text-slate-500"
                >
                  {sortedLocations.length === 0
                    ? 'Belum ada data ruangan/unit. Silakan isi data di tab "Input Survei (Per Lantai)" terlebih dahulu.'
                    : 'Tidak ada lokasi yang cocok dengan filter pencarian Anda.'}
                </td>
              </tr>
            ) : (
              filteredRows.map((loc, idx) => {
                const rowTotal = getRowTotalUnits(loc);
                return (
                  <tr
                    key={loc.id}
                    className={
                      idx % 2 === 1
                        ? 'bg-[#F8FAF6] hover:bg-emerald-50/40'
                        : 'bg-white hover:bg-emerald-50/40'
                    }
                  >
                    <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-slate-600 sticky left-0 bg-inherit z-10">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-center font-bold text-emerald-950 whitespace-nowrap">
                      {loc.floorLabel}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-bold text-slate-900">
                      {loc.displayLocation}
                    </td>
                    {displayColumns.map((col) => {
                      const val = loc.units[col.id] || 0;
                      const isSelected = selectedUnitId === col.id;
                      return (
                        <td
                          key={col.id}
                          className={`border border-slate-300 p-1 text-center ${
                            isSelected ? 'bg-emerald-50/80' : ''
                          }`}
                        >
                          <input
                            type="number"
                            min={0}
                            max={9999}
                            aria-label={`${col.excelHeader} di ${loc.floorLabel} ${loc.displayLocation}`}
                            value={val > 0 ? val : ''}
                            placeholder="—"
                            onChange={(e) => {
                              const parsed =
                                e.target.value === ''
                                  ? 0
                                  : Math.max(0, Math.floor(Number(e.target.value) || 0));
                              onUpdateUnitCell(loc.id, col.id, parsed);
                            }}
                            className={`w-full max-w-[64px] mx-auto rounded px-1.5 py-1 text-center text-xs outline-none transition ${
                              val > 0
                                ? 'font-extrabold text-emerald-950 bg-emerald-100/70 border border-emerald-300 focus:border-emerald-700'
                                : 'text-slate-400 bg-transparent hover:bg-slate-100 focus:bg-white focus:border focus:border-emerald-500'
                            }`}
                          />
                        </td>
                      );
                    })}
                    <td className="border border-slate-300 px-2.5 py-2 text-center font-extrabold text-slate-900 bg-emerald-50/50">
                      {rowTotal}
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="text"
                        value={loc.notes}
                        onChange={(e) =>
                          onUpdateNotesCell(loc.id, e.target.value)
                        }
                        placeholder="Catatan..."
                        className="w-full rounded px-2 py-1 text-xs text-slate-700 bg-transparent hover:bg-slate-100 focus:bg-white focus:border focus:border-emerald-500 outline-none"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          <tfoot>
            <tr className="bg-[#D9EAD3] font-extrabold text-slate-950">
              <td
                colSpan={3}
                className="border border-slate-400/80 px-3 py-2.5 text-center uppercase tracking-wider"
              >
                TOTAL {floorFilter === 'ALL' ? '' : `(${floorFilter})`}
              </td>
              {displayColumns.map((col) => {
                const colTotal = filteredColumnTotals.totals[col.id] || 0;
                const isSelected = selectedUnitId === col.id;
                return (
                  <td
                    key={col.id}
                    className={`border border-slate-400/80 px-2 py-2.5 text-center ${
                      isSelected ? 'bg-emerald-800 text-white' : ''
                    }`}
                  >
                    {colTotal}
                  </td>
                );
              })}
              <td className="border border-slate-400/80 px-2.5 py-2.5 text-center bg-[#C5DFB8] text-emerald-950">
                {filteredColumnTotals.grand}
              </td>
              <td className="border border-slate-400/80 px-3 py-2.5 text-[11px] font-semibold text-emerald-950">
                {filteredRows.length} Baris Lokasi
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
