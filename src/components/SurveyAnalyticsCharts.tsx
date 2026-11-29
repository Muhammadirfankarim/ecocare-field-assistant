// src/components/SurveyAnalyticsCharts.tsx
'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  BarChart3,
  Building2,
  Clock,
  Layers,
  MapPin,
  Package,
  PieChart as PieChartIcon,
} from 'lucide-react';
import { SurveyAnalyticsSummary } from '@/types/floorSurvey';
import { UNIT_CATEGORY_META } from '@/lib/ecocareCatalog';

export interface SurveyAnalyticsChartsProps {
  analytics: SurveyAnalyticsSummary;
}

export default function SurveyAnalyticsCharts({
  analytics,
}: SurveyAnalyticsChartsProps) {
  const [mounted, setMounted] = useState(false);
  const [compositionMode, setCompositionMode] = useState<'CATEGORY' | 'ROOM'>(
    'CATEGORY'
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const floorChartData = analytics.floorSummaries.map((fl) => ({
    name: fl.shortLabel,
    fullLabel: fl.floorLabel,
    lokasi: fl.locationCount,
    total: fl.totalUnits,
    SCENTING_AIR: fl.categoryTotals.SCENTING_AIR || 0,
    HAND_HYGIENE_TISSUE: fl.categoryTotals.HAND_HYGIENE_TISSUE || 0,
    RESTROOM_SANITATION: fl.categoryTotals.RESTROOM_SANITATION || 0,
    FLOOR_PEST_SUPPORT: fl.categoryTotals.FLOOR_PEST_SUPPORT || 0,
  }));

  const stackedSeriesCandidates = [
    {
      dataKey: 'SCENTING_AIR' as const,
      name: 'Pengharum',
      color: UNIT_CATEGORY_META.SCENTING_AIR.color,
    },
    {
      dataKey: 'HAND_HYGIENE_TISSUE' as const,
      name: 'Sabun & Tisu',
      color: UNIT_CATEGORY_META.HAND_HYGIENE_TISSUE.color,
    },
    {
      dataKey: 'RESTROOM_SANITATION' as const,
      name: 'Sanitasi Toilet',
      color: UNIT_CATEGORY_META.RESTROOM_SANITATION.color,
    },
    {
      dataKey: 'FLOOR_PEST_SUPPORT' as const,
      name: 'Proteksi Lantai & Area',
      color: UNIT_CATEGORY_META.FLOOR_PEST_SUPPORT.color,
    },
  ];

  const activeStackedSeries = stackedSeriesCandidates.filter((series) =>
    floorChartData.some((row) => row[series.dataKey] > 0)
  );

  const unitRankData = analytics.unitSummaries.map((u) => ({
    name: u.unit.excelHeader,
    officialName: u.unit.officialName,
    qty: u.totalQty,
    share: u.sharePercent,
    fill: UNIT_CATEGORY_META[u.unit.category].color,
  }));

  const pieData =
    compositionMode === 'CATEGORY'
      ? analytics.categoryComposition.map((c) => ({
          name: c.label,
          value: c.totalUnits,
          share: c.sharePercent,
          color: c.color,
        }))
      : analytics.roomComposition.map((r) => ({
          name: r.label,
          value: r.totalUnits,
          share: r.sharePercent,
          color: r.color,
        }));

  return (
    <div className="space-y-4">
      {/* =================================================================== */}
      {/* 4 KPI SUMMARY CARDS                                                 */}
      {/* =================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Cakupan Lantai
            </span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
              {analytics.surveyedFloorCount} / {analytics.totalFloors}
            </span>
            <span className="text-[11px] font-semibold text-emerald-700 mt-0.5 block">
              {analytics.floorCoveragePercent}% Lantai Terdata
            </span>
          </div>
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 shrink-0">
            <Layers className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Titik Lokasi / Zona
            </span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
              {analytics.totalLocations}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 mt-0.5 block">
              Ruang &amp; Sub-Zona SOP
            </span>
          </div>
          <div className="p-2 rounded-xl bg-teal-100 text-teal-800 shrink-0">
            <MapPin className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Total Unit EcoCare
            </span>
            <span className="text-xl sm:text-2xl font-black text-emerald-800 mt-1 block">
              {analytics.grandTotalUnits} Unit
            </span>
            <span className="text-[11px] font-semibold text-slate-500 mt-0.5 block">
              Tersebar di {analytics.activeUnitTypeCount} Jenis Produk
            </span>
          </div>
          <div className="p-2 rounded-xl bg-sky-100 text-sky-800 shrink-0">
            <Package className="h-4 w-4" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Setting Timer LCD
            </span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 mt-1 block">
              {analytics.lcdIntervalMinutes
                ? `${analytics.lcdIntervalMinutes} Mnt`
                : '—'}
            </span>
            <span className="text-[11px] font-semibold text-cyan-700 mt-0.5 block">
              {analytics.lcdIntervalMinutes
                ? 'Siklus servis 2 bln (6.000 spray)'
                : 'Belum ada unit LCD'}
            </span>
          </div>
          <div className="p-2 rounded-xl bg-cyan-100 text-cyan-800 shrink-0">
            <Clock className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* CHARTS GRID                                                         */}
      {/* =================================================================== */}
      {analytics.grandTotalUnits === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-2">
          <BarChart3 className="h-9 w-9 text-emerald-600/60 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">
            Grafik Visualisasi Akan Tampil Otomatis
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tambahkan minimal 1 ruangan dan jumlah unit EcoCare pada form lantai atau tabel di bawah untuk melihat distribusi unit per lantai, peringkat kebutuhan unit, dan komposisi ruangan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Chart 1: Stacked Bar Distribusi Unit per Lantai */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-emerald-700" />
                  <span>Distribusi Unit per Lantai (Stacked Kategori)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Menunjukkan beban unit di setiap lantai yang sudah disurvei
                </p>
              </div>
            </div>

            <div className="h-64 w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={floorChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#334155' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {activeStackedSeries.map((series, idx) => (
                      <Bar
                        key={series.dataKey}
                        dataKey={series.dataKey}
                        name={series.name}
                        stackId="a"
                        fill={series.color}
                        radius={
                          idx === activeStackedSeries.length - 1
                            ? [4, 4, 0, 0]
                            : [0, 0, 0, 0]
                        }
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 2: Horizontal Bar Peringkat Unit Produk */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="h-4 w-4 text-sky-700" />
                <span>Peringkat Kebutuhan per Jenis Unit EcoCare</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Total kuantitas unit yang dibutuhkan di seluruh gedung
              </p>
            </div>

            <div className="h-64 w-full">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={unitRankData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 10, fill: '#1e293b', fontWeight: 600 }}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} Unit`, 'Total']}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="qty" name="Jumlah Unit" radius={[0, 6, 6, 0]}>
                      {unitRankData.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart 3: Donut Komposisi Produk / Tipe Ruangan */}
          <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <PieChartIcon className="h-4 w-4 text-teal-700" />
                  <span>
                    Komposisi Proporsi Unit{' '}
                    {compositionMode === 'CATEGORY'
                      ? '(Berdasarkan Kategori Produk)'
                      : '(Berdasarkan Tipe Ruangan)'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Persentase pembagian total {analytics.grandTotalUnits} unit di gedung ini
                </p>
              </div>

              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setCompositionMode('CATEGORY')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    compositionMode === 'CATEGORY'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Per Kategori Produk
                </button>
                <button
                  type="button"
                  onClick={() => setCompositionMode('ROOM')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    compositionMode === 'ROOM'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Per Tipe Ruangan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 h-60 w-full relative">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={86}
                        paddingAngle={2}
                      >
                        {pieData.map((entry, idx) => (
                          <Cell key={`pie-${idx}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [`${value} Unit`, 'Total']}
                        contentStyle={{
                          borderRadius: '12px',
                          borderColor: '#cbd5e1',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-black text-slate-900 leading-none">
                    {analytics.grandTotalUnits}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                    Total Unit
                  </span>
                </div>
              </div>

              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {pieData.map((item) => (
                  <div
                    key={item.name}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-black text-slate-900">
                        {item.value} unit
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 ml-1">
                        ({item.share}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
